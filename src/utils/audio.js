// Tiny synthesized sounds for the retro camera (Web Audio API, no audio files).

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function noiseBurst(ctx, { start, duration, gain, type, frequency }) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

/** Soft, camera-like shutter click: a mechanical tick, a short noise snap, and a tiny wind-down. */
export function playShutter() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const t = ctx.currentTime;

  noiseBurst(ctx, { start: t, duration: 0.07, gain: 0.11, type: 'bandpass', frequency: 2300 });
  noiseBurst(ctx, { start: t + 0.075, duration: 0.09, gain: 0.07, type: 'highpass', frequency: 1400 });

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(190, t);
  osc.frequency.exponentialRampToValueAtTime(70, t + 0.07);
  amp.gain.setValueAtTime(0.055, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.1);

  const whirr = ctx.createOscillator();
  const wamp = ctx.createGain();
  whirr.type = 'triangle';
  whirr.frequency.setValueAtTime(420, t + 0.11);
  whirr.frequency.linearRampToValueAtTime(260, t + 0.26);
  wamp.gain.setValueAtTime(0.0001, t + 0.11);
  wamp.gain.linearRampToValueAtTime(0.025, t + 0.13);
  wamp.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  whirr.connect(wamp).connect(ctx.destination);
  whirr.start(t + 0.11);
  whirr.stop(t + 0.3);
}

/** Quiet countdown tick. */
export function playTick() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(740, t);
  osc.frequency.exponentialRampToValueAtTime(560, t + 0.06);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(0.035, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}
