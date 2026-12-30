import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';
import { assets, book as copy, sisterName } from '../config/content';
import { makeCornerCutout } from '../utils/photoStrip';
import ActionButton from './ui';

const FLIP_MS = 720;
const PAGE_WIDTH_RATIO = 0.41; // page width as a fraction of the whole book width

function fillName(value) {
  return String(value).replace(/\{name\}/g, sisterName);
}

function PageContent({
  page,
  pageNo,
  side,
  faceClass = '',
  showShade = false,
  animatedShade = false,
  shadeOpacity = 0,
}) {
  return (
    <div className={`book-page book-page--${side} ${faceClass}`}>
      <div className="page-inner">
        {page.kicker && <p className="page-kicker">{fillName(page.kicker)}</p>}
        {page.title && <h3 className="page-title">{fillName(page.title)}</h3>}
        {page.title && <span className="page-rule" aria-hidden="true" />}

        {page.quote && <blockquote className="page-quote">{fillName(page.quote)}</blockquote>}

        {page.photoSlot && (
          <div
            className="photo-slot"
            aria-label={`Empty photo slot: ${page.photoSlot.label || 'photo'}`}
          >
            <span className="photo-corner photo-corner--tl" aria-hidden="true" />
            <span className="photo-corner photo-corner--tr" aria-hidden="true" />
            <span className="photo-corner photo-corner--bl" aria-hidden="true" />
            <span className="photo-corner photo-corner--br" aria-hidden="true" />
            <ImagePlus className="photo-slot-icon" strokeWidth={1.15} aria-hidden="true" />
            <span className="photo-slot-label">{page.photoSlot.label || 'photo'}</span>
          </div>
        )}

        {page.body?.map((paragraph, i) => (
          <p key={i} className="page-body">
            {fillName(paragraph)}
          </p>
        ))}

        {page.list && (
          <ul className="page-list">
            {page.list.map((item, i) => (
              <li key={i}>{fillName(item)}</li>
            ))}
          </ul>
        )}

        {page.photoSlot?.caption && (
          <p className="photo-caption">{fillName(page.photoSlot.caption)}</p>
        )}
        {page.signoff && <p className="page-signoff">{fillName(page.signoff)}</p>}

        <div className="page-footer">
          {page.footer ? (
            <span className="page-footer-text">{fillName(page.footer)}</span>
          ) : (
            <span />
          )}
          <span className="page-number">{String(pageNo).padStart(2, '0')}</span>
        </div>
      </div>

      {showShade && (
        <span
          className={`leaf-shade ${animatedShade ? 'leaf-shade--animated' : ''}`}
          style={animatedShade ? undefined : { opacity: shadeOpacity }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default function BookPhase({ onNext }) {
  const spreads = copy.spreads;
  const total = spreads.length;

  const [index, setIndex] = useState(0);
  const [flip, setFlip] = useState(null);
  const [bookSrc, setBookSrc] = useState(null);
  const shellRef = useRef(null);
  const flipRef = useRef(null);
  const indexRef = useRef(0);
  const pointerRef = useRef(null);
  const flipIdRef = useRef(0);

  flipRef.current = flip;
  indexRef.current = index;

  const startFlip = useCallback(
    (dir) => {
      if (flipRef.current) return;
      const from = indexRef.current;
      if (dir === 'next' && from >= total - 1) return;
      if (dir === 'prev' && from <= 0) return;
      flipIdRef.current += 1;
      const id = flipIdRef.current;
      // Mount the leaf at its start angle, then move it on the next frame so the
      // browser has a first style to transition from.
      setFlip({ dir, from, progress: 0, mode: 'animate', id });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlip((current) =>
            current && current.id === id ? { ...current, progress: 1 } : current,
          );
        });
      });
    },
    [total],
  );

  const onLeafTransitionEnd = (event) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    const current = flipRef.current;
    if (!current) return;
    if (current.mode === 'animate') {
      const nextIndex = current.dir === 'next' ? current.from + 1 : current.from - 1;
      setIndex(Math.max(0, Math.min(total - 1, nextIndex)));
    }
    setFlip(null);
  };

  // Remove the white studio surround of 3.jpg in memory so the pages sit in the book.
  useEffect(() => {
    let alive = true;
    makeCornerCutout(assets.book)
      .then((src) => {
        if (alive) setBookSrc(src);
      })
      .catch(() => {
        if (alive) setBookSrc(assets.book);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Keyboard arrows are a nice extra for desktop visitors.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'ArrowRight') startFlip('next');
      if (event.key === 'ArrowLeft') startFlip('prev');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startFlip]);

  const makePointerHandlers = (dir) => ({
    onPointerDown: (event) => {
      if (flipRef.current) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const from = indexRef.current;
      if (dir === 'next' && from >= total - 1) return;
      if (dir === 'prev' && from <= 0) return;

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is optional */
      }
      const bookWidth = shellRef.current?.getBoundingClientRect().width || 600;
      pointerRef.current = {
        dir,
        from,
        startX: event.clientX,
        lastX: event.clientX,
        lastT: performance.now(),
        velocity: 0,
        moved: false,
        progress: 0,
        pageWidth: Math.max(120, bookWidth * PAGE_WIDTH_RATIO),
      };
    },
    onPointerMove: (event) => {
      const pointer = pointerRef.current;
      if (!pointer || pointer.dir !== dir) return;
      const now = performance.now();
      const dx = event.clientX - pointer.startX;

      if (!pointer.moved && Math.abs(dx) > 7) {
        pointer.moved = true;
        flipIdRef.current += 1;
        setFlip({
          dir,
          from: pointer.from,
          progress: 0,
          mode: 'drag',
          id: flipIdRef.current,
        });
      }
      if (!pointer.moved) return;

      const raw = dir === 'next' ? -dx / pointer.pageWidth : dx / pointer.pageWidth;
      const progress = Math.max(0, Math.min(1, raw));
      const dt = Math.max(1, now - pointer.lastT);
      pointer.velocity = (event.clientX - pointer.lastX) / dt;
      pointer.lastX = event.clientX;
      pointer.lastT = now;
      pointer.progress = progress;

      setFlip((current) => (current ? { ...current, progress } : current));
    },
    onPointerUp: (event) => {
      const pointer = pointerRef.current;
      pointerRef.current = null;
      if (!pointer || pointer.dir !== dir) return;

      if (!pointer.moved) {
        startFlip(dir);
        return;
      }

      const flickNext = dir === 'next' ? pointer.velocity < -0.4 : pointer.velocity > 0.4;
      const complete = pointer.progress > 0.24 || flickNext;
      setFlip((current) =>
        current
          ? { ...current, progress: complete ? 1 : 0, mode: complete ? 'animate' : 'cancel' }
          : current,
      );
    },
    onPointerCancel: () => {
      const pointer = pointerRef.current;
      pointerRef.current = null;
      if (!pointer || !pointer.moved) return;
      setFlip((current) =>
        current ? { ...current, progress: 0, mode: 'cancel' } : current,
      );
    },
    onClick: (event) => {
      // Keyboard activation (Enter/Space) for the edge buttons.
      if (event.detail === 0) startFlip(dir);
    },
  });

  let leftPage = spreads[index].left;
  let leftNo = index * 2 + 1;
  let rightPage = spreads[index].right;
  let rightNo = index * 2 + 2;
  let leaf = null;

  if (flip) {
    const from = flip.from;
    if (flip.dir === 'next') {
      leftPage = spreads[from].left;
      leftNo = from * 2 + 1;
      rightPage = spreads[from + 1].right;
      rightNo = (from + 1) * 2 + 2;
      leaf = {
        front: spreads[from].right,
        frontNo: from * 2 + 2,
        back: spreads[from + 1].left,
        backNo: (from + 1) * 2 + 1,
      };
    } else {
      leftPage = spreads[from - 1].left;
      leftNo = (from - 1) * 2 + 1;
      rightPage = spreads[from].right;
      rightNo = from * 2 + 2;
      leaf = {
        front: spreads[from - 1].right,
        frontNo: (from - 1) * 2 + 2,
        back: spreads[from].left,
        backNo: from * 2 + 1,
      };
    }
  }

  const isFlipping = Boolean(flip);
  const isDragging = flip?.mode === 'drag';
  const canPrev = index > 0 && !isFlipping;
  const canNext = index < total - 1 && !isFlipping;
  const progress = Math.max(0, Math.min(1, flip?.progress ?? 0));
  const rotation = flip ? (flip.dir === 'next' ? -180 * progress : -180 * (1 - progress)) : 0;
  const shadeOpacity = Math.sin(Math.PI * progress) * 0.55;

  return (
    <section className="book-phase relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-3 pb-6 pt-14 sm:pb-8 sm:pt-14">
      <div
        ref={shellRef}
        className="book-shell relative select-none"
        role="group"
        aria-label={`Memory book, spread ${index + 1} of ${total}. ${copy.hint}.`}
      >
        {bookSrc && (
          <img
            src={bookSrc}
            alt="Open red velvet spiral notebook with cream pages"
            className="book-base pointer-events-none absolute inset-0 h-full w-full"
            draggable="false"
          />
        )}

        <div className="book-pages">
          <PageContent page={leftPage} pageNo={leftNo} side="left" />
          <PageContent page={rightPage} pageNo={rightNo} side="right" />

          {leaf && (
            <div
              key={flip.id}
              className={`book-leaf book-leaf--${flip.dir} ${isDragging ? '' : 'is-animating'}`}
              style={{
                transform: `rotateY(${rotation}deg)`,
                transition: isDragging
                  ? 'none'
                  : `transform ${FLIP_MS}ms cubic-bezier(0.3, 0.72, 0.2, 1)`,
              }}
              onTransitionEnd={onLeafTransitionEnd}
            >
              <PageContent
                page={leaf.front}
                pageNo={leaf.frontNo}
                side="right"
                faceClass="leaf-face leaf-face--front"
                showShade
                animatedShade={flip.mode === 'animate'}
                shadeOpacity={shadeOpacity}
              />
              <PageContent
                page={leaf.back}
                pageNo={leaf.backNo}
                side="left"
                faceClass="leaf-face leaf-face--back"
                showShade
                animatedShade={flip.mode === 'animate'}
                shadeOpacity={shadeOpacity}
              />
            </div>
          )}
        </div>

        {/* The gold rings stay in front, so the pages appear to turn around them. */}
        {bookSrc && (
          <img
            src={bookSrc}
            alt=""
            aria-hidden="true"
            className="book-rings pointer-events-none absolute inset-0 h-full w-full"
            draggable="false"
          />
        )}

        <button
          type="button"
          className="book-edge book-edge--left"
          aria-label="Previous page"
          disabled={!canPrev}
          {...makePointerHandlers('prev')}
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="book-edge book-edge--right"
          aria-label="Next page"
          disabled={!canNext}
          {...makePointerHandlers('next')}
        >
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex w-full max-w-[520px] items-center justify-center gap-2 px-2 sm:gap-4">
        <ActionButton
          variant="outline"
          size="sm"
          onClick={() => startFlip('prev')}
          disabled={!canPrev}
          className="min-w-[86px] sm:min-w-[112px]"
          aria-label={copy.prevLabel}
        >
          <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" />
          {copy.prevLabel}
        </ActionButton>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5" aria-hidden="true">
          <span className="font-ui text-[10px] uppercase tracking-[0.28em] text-cream/65">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <div className="flex items-center gap-1.5">
            {spreads.map((spread, i) => (
              <span
                key={spread.id || i}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === index ? 'w-5 bg-gold' : 'w-1.5 bg-cream/25'
                }`}
              />
            ))}
          </div>
        </div>

        <ActionButton
          variant="outline"
          size="sm"
          onClick={() => startFlip('next')}
          disabled={!canNext}
          className="min-w-[92px] sm:min-w-[124px]"
          aria-label={copy.nextPageLabel}
        >
          {copy.nextPageLabel}
          <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </ActionButton>
      </div>

      <motion.div
        className="mt-4"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.45 }}
      >
        <ActionButton size="md" onClick={onNext} className="min-w-[150px]">
          {copy.nextLabel}
          <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
        </ActionButton>
      </motion.div>

      <span className="sr-only" aria-live="polite">
        {`Spread ${index + 1} of ${total}`}
      </span>
    </section>
  );
}
