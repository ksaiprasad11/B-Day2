import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  CameraOff,
  Download,
  LoaderCircle,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { assets, camera as copy } from '../config/content';
import ActionButton from './ui';
import { playShutter, playTick } from '../utils/audio';
import {
  FRAME,
  captureImageFile,
  captureVideoFrame,
  compositeStrip,
  loadImage,
  makeCameraCutout,
  wait,
} from '../utils/photoStrip';

const SPRING_POP = { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 };
const VIEW_TRANSITION = { duration: 0.36, ease: [0.22, 1, 0.36, 1] };

function makeThumb(canvas) {
  try {
    canvas.thumb = canvas.toDataURL('image/jpeg', 0.68);
  } catch {
    canvas.thumb = '';
  }
  return canvas;
}

export default function CameraPhase({ onNext }) {
  const [cameraSrc, setCameraSrc] = useState(null);
  const [view, setView] = useState('camera'); // camera | result
  const [mode, setMode] = useState(copy.defaultMode);
  const [captures, setCaptures] = useState([]);
  const [cameraState, setCameraState] = useState('checking'); // checking | prompt | requesting | on | denied | unavailable
  const [countdown, setCountdown] = useState(null);
  const [counting, setCounting] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState(copy.defaultFilter);
  const [frameReady, setFrameReady] = useState(0);
  const [canvasEl, setCanvasEl] = useState(null);
  const [videoEl, setVideoEl] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const frameImgRef = useRef(null);
  const capturesRef = useRef([]);
  const countdownAbortRef = useRef(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const sessionRef = useRef(0);
  const hadCameraRef = useRef(false);
  const wantCameraRef = useRef(false);
  const timeoutIdsRef = useRef([]);

  const target = mode;

  // The result panel mounts after the camera view exits, so track its canvas
  // with a callback ref. This re-runs the draw effect at the right moment.
  const setCanvasNode = useCallback((node) => {
    canvasRef.current = node;
    setCanvasEl(node);
  }, []);

  const setVideoNode = useCallback((node) => {
    videoRef.current = node;
    setVideoEl(node);
  }, []);

  const clearTimers = useCallback(() => {
    timeoutIdsRef.current.forEach((id) => clearTimeout(id));
    timeoutIdsRef.current = [];
  }, []);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) stream.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        /* pause may fail if already stopped */
      }
      video.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      return;
    }
    if (streamRef.current) {
      setCameraState('on');
      return;
    }

    const session = sessionRef.current;
    setError('');
    setNotice('');
    setCameraState('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      // The user may have left the camera view while the browser was asking.
      if (session !== sessionRef.current || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        /* autoplay is best-effort; the stream still renders */
      }

      if (session !== sessionRef.current || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        return;
      }

      hadCameraRef.current = true;
      setCameraState('on');
    } catch (err) {
      if (session !== sessionRef.current) return;
      stopStream();
      setCameraState('denied');
      const name = err?.name || '';
      if (name !== 'NotAllowedError' && name !== 'PermissionDeniedError' && name !== 'AbortError') {
        setError(copy.cameraError);
      }
    }
  }, [stopStream]);

  // One-time setup: in-memory cut-out of 4.jpg, preload 5.jpg, cleanup on leave.
  useEffect(() => {
    mountedRef.current = true;
    let alive = true;

    makeCameraCutout(assets.camera)
      .then((src) => {
        if (alive) setCameraSrc(src);
      })
      .catch(() => {
        if (alive) setCameraSrc(assets.camera);
      });

    loadImage(assets.frame)
      .then((img) => {
        if (!alive) return;
        frameImgRef.current = img;
        setFrameReady((n) => n + 1);
      })
      .catch(() => {
        if (alive) setError(copy.uploadError);
      });

    return () => {
      alive = false;
      mountedRef.current = false;
      sessionRef.current += 1;
      countdownAbortRef.current = true;
      busyRef.current = false;
      clearTimers();
      stopStream();
    };
  }, [clearTimers, stopStream]);

  // Ask only when needed. If permission is already granted, start straight away.
  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setCameraState('unavailable');
        return;
      }
      try {
        if (navigator.permissions?.query) {
          const permission = await navigator.permissions.query({ name: 'camera' });
          if (cancelled) return;
          if (permission.state === 'granted') {
            startCamera();
            return;
          }
          if (permission.state === 'denied') {
            setCameraState('denied');
            return;
          }
        }
      } catch {
        /* Permissions API is optional; fall through to the prompt. */
      }
      if (!cancelled) setCameraState((state) => (state === 'checking' ? 'prompt' : state));
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [startCamera]);

  // Retake: restart the camera once the new <video> element is really mounted.
  useEffect(() => {
    if (view === 'camera' && videoEl && wantCameraRef.current) {
      wantCameraRef.current = false;
      startCamera();
    }
  }, [view, videoEl, startCamera]);

  // Final composite, also re-run when the filter changes.
  useEffect(() => {
    if (view !== 'result' || !frameReady || !canvasEl) return;
    const frame = frameImgRef.current;
    const photos = capturesRef.current;
    if (!frame || !photos.length) return;

    const raf = requestAnimationFrame(() => {
      compositeStrip(canvasEl, frame, photos, filter);
    });
    return () => cancelAnimationFrame(raf);
  }, [view, filter, frameReady, captures, canvasEl]);

  const finishToResult = useCallback(
    (nextCaptures) => {
      countdownAbortRef.current = true;
      busyRef.current = false;
      clearTimers();
      sessionRef.current += 1; // invalidate any pending camera request
      stopStream();
      setCameraState((state) => (state === 'unavailable' || state === 'denied' ? state : 'prompt'));
      setCounting(false);
      setCountdown(null);
      capturesRef.current = nextCaptures;
      setCaptures(nextCaptures);
      setView('result');
    },
    [clearTimers, stopStream],
  );

  const takePhoto = useCallback(() => {
    const video = videoRef.current;
    const frame = video ? captureVideoFrame(video) : null;
    if (!frame) {
      busyRef.current = false;
      setCounting(false);
      setCountdown(null);
      setError(copy.cameraError);
      return;
    }

    makeThumb(frame);
    playShutter();
    try {
      navigator.vibrate?.(8);
    } catch {
      /* vibration is optional */
    }
    setFlashKey((k) => k + 1);

    const nextCaptures = [...capturesRef.current, frame];
    capturesRef.current = nextCaptures;
    setCaptures(nextCaptures);

    if (nextCaptures.length >= target) {
      const id = setTimeout(() => {
        if (mountedRef.current) finishToResult(nextCaptures);
      }, 640);
      timeoutIdsRef.current.push(id);
    } else {
      busyRef.current = false;
      setCounting(false);
    }
  }, [finishToResult, target]);

  const handleShutter = useCallback(async () => {
    if (busyRef.current || view !== 'camera' || cameraState !== 'on') return;
    if (capturesRef.current.length >= target) return;

    busyRef.current = true;
    countdownAbortRef.current = false;
    setError('');
    setNotice('');
    setCounting(true);

    for (const value of copy.countdown) {
      if (countdownAbortRef.current || !mountedRef.current) {
        busyRef.current = false;
        setCounting(false);
        setCountdown(null);
        return;
      }
      setCountdown(value);
      playTick();
      await wait(copy.countdownMs);
    }

    if (countdownAbortRef.current || !mountedRef.current) {
      busyRef.current = false;
      setCounting(false);
      setCountdown(null);
      return;
    }

    setCountdown(null);
    await wait(130);
    if (countdownAbortRef.current || !mountedRef.current) {
      busyRef.current = false;
      setCounting(false);
      return;
    }
    takePhoto();
  }, [cameraState, takePhoto, target, view]);

  const changeMode = (value) => {
    if (value === mode || counting) return;
    setMode(value);
    capturesRef.current = [];
    setCaptures([]);
    setError('');
    setNotice('');
  };

  const openFilePicker = () => {
    if (counting) return;
    fileInputRef.current?.click();
  };

  const handleFiles = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;

    const files = selected.slice(0, target);
    if (selected.length > target) setNotice(copy.fileTooManyHint);
    busyRef.current = true;
    setError('');

    try {
      const canvases = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) throw new Error('Not an image');
        const canvas = await captureImageFile(file);
        canvases.push(makeThumb(canvas));
      }
      if (!canvases.length) throw new Error('No images');
      const filled = Array.from({ length: target }, (_, i) => canvases[i % canvases.length]);
      finishToResult(filled);
    } catch {
      busyRef.current = false;
      setError(copy.uploadError);
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'birthday-strip.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, 'image/png');
  };

  const handleRetake = () => {
    countdownAbortRef.current = true;
    clearTimers();
    busyRef.current = false;
    setCounting(false);
    setCountdown(null);
    setError('');
    setNotice('');
    setFilter(copy.defaultFilter);
    capturesRef.current = [];
    setCaptures([]);
    if (hadCameraRef.current) {
      wantCameraRef.current = true;
      setCameraState('requesting');
    }
    setView('camera');
  };

  const cameraOn = cameraState === 'on';
  const shutterDisabled = !cameraOn || counting || captures.length >= target;

  return (
    <section className="camera-phase relative min-h-[100svh] w-full overflow-x-clip">
      <AnimatePresence mode="wait" initial={false}>
        {view === 'camera' ? (
          <motion.div
            key="camera-view"
            className="camera-view relative flex min-h-[100svh] w-full flex-col items-center justify-center px-0 pb-6 pt-14 sm:pb-8 sm:pt-14"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: VIEW_TRANSITION }}
            exit={{ opacity: 0, y: -10, scale: 0.985, filter: 'blur(6px)', transition: { duration: 0.3 } }}
          >
            <header className="mb-2 px-5 text-center sm:mb-4">
              <p className="phase-kicker">{copy.kicker}</p>
              <h2 className="camera-title">{copy.title}</h2>
            </header>

            <div className="camera-stage">
              {cameraSrc && (
                <img
                  src={cameraSrc}
                  alt="Red retro digital camera with a red gingham wrist strap"
                  className="camera-art"
                  draggable="false"
                />
              )}

              <div className="lcd-viewport">
                <video
                  ref={setVideoNode}
                  className={`lcd-video ${cameraOn ? 'is-visible' : ''}`}
                  autoPlay
                  playsInline
                  muted
                  aria-hidden="true"
                />

                <AnimatePresence mode="wait" initial={false}>
                  {!cameraOn && (
                    <motion.div
                      key={cameraState}
                      className="lcd-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.25 } }}
                      exit={{ opacity: 0, transition: { duration: 0.18 } }}
                    >
                      {cameraState === 'checking' || cameraState === 'requesting' ? (
                        <>
                          <LoaderCircle className="lcd-spinner" strokeWidth={1.6} aria-hidden="true" />
                          <p>{copy.checkingLabel}</p>
                        </>
                      ) : cameraState === 'prompt' ? (
                        <>
                          <Camera className="lcd-icon" strokeWidth={1.4} aria-hidden="true" />
                          <p>{copy.prompt}</p>
                          <button type="button" className="lcd-cta" onClick={startCamera}>
                            {copy.enableLabel}
                          </button>
                        </>
                      ) : (
                        <>
                          <CameraOff className="lcd-icon" strokeWidth={1.4} aria-hidden="true" />
                          <p>{cameraState === 'unavailable' ? copy.unavailableText : copy.deniedText}</p>
                          <button type="button" className="lcd-cta" onClick={openFilePicker}>
                            <Upload size={11} strokeWidth={2} aria-hidden="true" />
                            {copy.uploadLabel}
                          </button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {cameraOn && (
                  <div className="lcd-hud" aria-hidden="true">
                    <div className="lcd-hud-top">
                      <span className="lcd-live">
                        <i />
                        {copy.lcdLive}
                      </span>
                      <span className="lcd-date">B&apos;DAY &apos;26</span>
                    </div>
                    <div className="lcd-hud-bottom">
                      <div className="lcd-thumbs">
                        {captures.map((capture, i) =>
                          capture.thumb ? (
                            <img key={i} src={capture.thumb} alt="" draggable="false" />
                          ) : null,
                        )}
                      </div>
                      <span className="lcd-counter">
                        {captures.length}/{target}
                      </span>
                    </div>
                  </div>
                )}

                <AnimatePresence>
                  {countdown !== null && (
                    <motion.div
                      key={countdown}
                      className="lcd-countdown"
                      initial={{ opacity: 0, scale: 1.7 }}
                      animate={{ opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 330, damping: 20 } }}
                      exit={{ opacity: 0, scale: 0.55, transition: { duration: 0.16 } }}
                      aria-live="assertive"
                    >
                      <span>{countdown}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {cameraSrc && (
                <motion.button
                  type="button"
                  className={`camera-ok-hotspot ${!shutterDisabled ? 'is-ready' : ''}`}
                  onClick={handleShutter}
                  disabled={shutterDisabled}
                  aria-label={`${copy.captureLabel} — OK button on the camera`}
                  title={`${copy.captureLabel} (OK)`}
                  whileTap={{ scale: 0.92 }}
                />
              )}
            </div>

            <div className="camera-controls mt-2 flex w-full max-w-[700px] flex-col items-center gap-3 px-4 sm:mt-4 sm:gap-4">
              <div
                className="mode-toggle"
                role="group"
                aria-label="Number of photos in the strip"
              >
                {copy.modes.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`mode-pill ${mode === item.value ? 'is-active' : ''}`}
                    aria-pressed={mode === item.value}
                    disabled={counting}
                    onClick={() => changeMode(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex w-full items-center justify-center gap-3 sm:gap-6">
                <ActionButton
                  variant="outline"
                  size="sm"
                  onClick={openFilePicker}
                  disabled={counting}
                  className="min-w-[140px] sm:min-w-[168px]"
                >
                  <Upload size={14} strokeWidth={2} aria-hidden="true" />
                  {copy.uploadLabel}
                </ActionButton>

                <motion.button
                  type="button"
                  className="shutter-button"
                  onClick={handleShutter}
                  disabled={shutterDisabled}
                  aria-label={copy.captureLabel}
                  whileHover={shutterDisabled ? undefined : { scale: 1.06 }}
                  whileTap={shutterDisabled ? undefined : { scale: 0.9 }}
                  transition={SPRING_POP}
                >
                  <span className="shutter-button__ring" aria-hidden="true" />
                  <span className="shutter-button__core" aria-hidden="true" />
                </motion.button>

                <div className="hidden min-w-[168px] flex-col leading-tight sm:flex">
                  <span className="font-display text-sm text-cream/90">
                    {target === 2 ? 'Two little moments' : 'Four little moments'}
                  </span>
                  <span className="font-hand text-lg text-cream/55">{copy.shutterHint}</span>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFiles}
              />

              <div className="min-h-[20px] px-4 text-center" aria-live="polite">
                {error ? (
                  <p role="alert" className="font-ui text-xs text-[#ffb4ae]">
                    {error}
                  </p>
                ) : (
                  <p className="hidden font-hand text-base text-cream/45 sm:block">{copy.uploadHint}</p>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="result-view"
            className="result-view relative flex min-h-[100svh] w-full flex-col items-center justify-center px-4 pb-8 pt-14 sm:pt-12"
            initial={{ opacity: 0, y: 54, scale: 0.9, rotate: 1.8 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              rotate: 0,
              transition: { type: 'spring', stiffness: 130, damping: 18, mass: 0.9 },
            }}
            exit={{ opacity: 0, y: -12, scale: 0.98, filter: 'blur(6px)', transition: { duration: 0.3 } }}
          >
            <header className="mb-3 px-4 text-center sm:mb-4">
              <p className="phase-kicker">{copy.resultKicker}</p>
              <h2 className="camera-title">{copy.resultTitle}</h2>
              <p className="mt-1 font-hand text-lg text-cream/60 sm:text-xl">{copy.resultSubtitle}</p>
            </header>

            <div className="result-frame-wrap">
              <canvas
                ref={setCanvasNode}
                width={FRAME.width * FRAME.exportScale}
                height={FRAME.height * FRAME.exportScale}
                className="result-canvas"
                role="img"
                aria-label="Your photo strip in the vintage burgundy scrapbook frame"
              />
              <motion.div
                className="develop-flash"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.05, delay: 0.12, ease: 'easeOut' }}
                aria-hidden="true"
              />
            </div>

            <div className="mt-4 flex flex-col items-center gap-2.5">
              <div className="filter-toggle" role="group" aria-label="Photo filter">
                {copy.filters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`mode-pill ${filter === item.id ? 'is-active' : ''}`}
                    aria-pressed={filter === item.id}
                    onClick={() => setFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {notice && <p className="font-hand text-base text-cream/55">{notice}</p>}
              {error && (
                <p role="alert" className="font-ui text-xs text-[#ffb4ae]">
                  {error}
                </p>
              )}
            </div>

            <div className="mt-4 flex max-w-[760px] flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
              <ActionButton variant="outline" size="sm" onClick={handleRetake} className="min-w-[104px]">
                <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
                {copy.retakeLabel}
              </ActionButton>
              <ActionButton size="sm" onClick={handleDownload} className="min-w-[190px] sm:min-w-[220px]">
                <Download size={14} strokeWidth={2} aria-hidden="true" />
                {copy.downloadLabel}
              </ActionButton>
              <ActionButton size="sm" onClick={onNext} className="min-w-[106px]">
                {copy.nextLabel}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </ActionButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* White shutter flash, drawn above everything in this phase. */}
      {flashKey > 0 && (
        <motion.div
          key={flashKey}
          className="capture-flash"
          initial={{ opacity: 0.94 }}
          animate={{ opacity: [0.94, 0.72, 0] }}
          transition={{ duration: 0.5, times: [0, 0.22, 1], ease: 'easeOut' }}
          aria-hidden="true"
        />
      )}
    </section>
  );
}
