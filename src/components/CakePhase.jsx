import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { cake as copy } from '../config/content';

const CANDLES = [
  { x: 162, pattern: 'url(#candleCream)' },
  { x: 210, pattern: 'url(#candleBlush)' },
  { x: 258, pattern: 'url(#candleBurgundy)' },
];

const VIEW_W = 420;
const VIEW_H = 440;

// Anchor for smoke and sparkles: just above each flame (SVG units → percentages).
const FLAME_ANCHOR = { y: 78 };

const BOTTOM_DRIPS = [
  [78, 20, 24],
  [101, 24, 40],
  [128, 22, 28],
  [153, 26, 46],
  [181, 24, 30],
  [207, 26, 42],
  [235, 22, 28],
  [260, 26, 44],
  [286, 22, 30],
  [311, 24, 40],
  [336, 20, 24],
];

const MIDDLE_DRIPS = [
  [103, 16, 18],
  [121, 18, 28],
  [143, 18, 22],
  [164, 20, 32],
  [186, 18, 24],
  [208, 20, 30],
  [230, 18, 22],
  [252, 20, 34],
  [274, 18, 22],
  [295, 18, 28],
  [313, 16, 18],
];

const TOP_DRIPS = [
  [136, 12, 16],
  [150, 15, 24],
  [168, 15, 18],
  [186, 16, 28],
  [206, 16, 20],
  [226, 16, 26],
  [245, 15, 18],
  [263, 15, 24],
  [280, 12, 16],
];

const BOTTOM_PEARLS = Array.from({ length: 17 }, (_, i) => 72 + i * 17.25);
const MIDDLE_PEARLS = Array.from({ length: 13 }, (_, i) => 104 + i * 17.7);
const TOP_PEARLS = Array.from({ length: 10 }, (_, i) => 138 + i * 16);

const SPARKLE_COLORS = ['#f7e7bf', '#e3c98f', '#ffffff', '#e7b7b3'];
const rand = (min, max) => min + Math.random() * (max - min);

function CakeSvg({ blown, onBlow }) {
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="cake-svg"
      role="img"
      aria-label="A three-tier birthday cake with three lit candles"
    >
      <defs>
        <linearGradient id="plateGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b693c" />
          <stop offset="0.22" stopColor="#e8d2a6" />
          <stop offset="0.5" stopColor="#fff5e2" />
          <stop offset="0.78" stopColor="#d6b57c" />
          <stop offset="1" stopColor="#846337" />
        </linearGradient>
        <linearGradient id="tierBurgundy" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3c090e" />
          <stop offset="0.2" stopColor="#8b2631" />
          <stop offset="0.48" stopColor="#701923" />
          <stop offset="0.8" stopColor="#511017" />
          <stop offset="1" stopColor="#2a0609" />
        </linearGradient>
        <linearGradient id="tierBurgundyLight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4b0c12" />
          <stop offset="0.22" stopColor="#a0323d" />
          <stop offset="0.5" stopColor="#801f2a" />
          <stop offset="0.8" stopColor="#5e131b" />
          <stop offset="1" stopColor="#34070b" />
        </linearGradient>
        <linearGradient id="creamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.55" stopColor="#f4e6d0" />
          <stop offset="1" stopColor="#dfc6a5" />
        </linearGradient>
        <linearGradient id="creamTierGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9ad8c" />
          <stop offset="0.2" stopColor="#f7ecda" />
          <stop offset="0.52" stopColor="#fff8ec" />
          <stop offset="0.82" stopColor="#efdcc2" />
          <stop offset="1" stopColor="#bd9c78" />
        </linearGradient>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8d6b38" />
          <stop offset="0.25" stopColor="#ecd49c" />
          <stop offset="0.5" stopColor="#c9a96e" />
          <stop offset="0.75" stopColor="#f2dda9" />
          <stop offset="1" stopColor="#866433" />
        </linearGradient>
        <radialGradient id="goldPearl" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff4d5" />
          <stop offset="0.45" stopColor="#d8b77d" />
          <stop offset="1" stopColor="#8b6938" />
        </radialGradient>
        <linearGradient id="flameOuter" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#e85a22" />
          <stop offset="0.45" stopColor="#ffa43b" />
          <stop offset="1" stopColor="#ffe08a" />
        </linearGradient>
        <linearGradient id="flameInner" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffd466" />
          <stop offset="1" stopColor="#fffbe2" />
        </linearGradient>
        <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ff9d3c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
        </radialGradient>
        <pattern id="candleCream" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect width="10" height="10" fill="#f8ecd9" />
          <rect width="3.4" height="10" fill="#c9a96e" />
        </pattern>
        <pattern id="candleBlush" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect width="10" height="10" fill="#e9b4ae" />
          <rect width="3.4" height="10" fill="#c9a96e" />
        </pattern>
        <pattern id="candleBurgundy" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect width="10" height="10" fill="#f8ecd9" />
          <rect width="3.4" height="10" fill="#8a2630" />
        </pattern>
        <clipPath id="clipBottomTier">
          <rect x="58" y="286" width="304" height="103" rx="24" />
        </clipPath>
        <clipPath id="clipMiddleTier">
          <rect x="92" y="214" width="236" height="88" rx="20" />
        </clipPath>
        <clipPath id="clipTopTier">
          <rect x="126" y="158" width="168" height="68" rx="18" />
        </clipPath>
        <filter id="cakeShadowBlur" x="-30%" y="-150%" width="160%" height="400%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      {/* Plate and shadow */}
      <ellipse cx="210" cy="419" rx="150" ry="13" fill="#050001" opacity="0.65" filter="url(#cakeShadowBlur)" />
      <ellipse cx="210" cy="400" rx="170" ry="23" fill="#1c0407" opacity="0.5" />
      <ellipse cx="210" cy="396" rx="168" ry="22" fill="url(#plateGrad)" />
      <ellipse cx="210" cy="392" rx="146" ry="15" fill="#f8eedc" opacity="0.88" />
      <ellipse cx="210" cy="393" rx="130" ry="11.5" fill="#fffaf0" opacity="0.55" />
      <path
        d="M 54 398 C 98 416 322 416 366 398"
        fill="none"
        stroke="#fff6df"
        strokeOpacity="0.35"
        strokeWidth="1.4"
      />

      {/* ── Bottom tier ─────────────────────────────── */}
      <rect x="58" y="286" width="304" height="103" rx="24" fill="url(#tierBurgundy)" />
      <g clipPath="url(#clipBottomTier)">
        <rect x="58" y="366" width="304" height="8" fill="url(#goldGrad)" />
        <rect x="58" y="374" width="304" height="3" fill="#2a0609" opacity="0.35" />
        {BOTTOM_PEARLS.map((x, i) => (
          <circle key={i} cx={x} cy="382.5" r="2.5" fill="url(#goldPearl)" />
        ))}
      </g>
      <g fill="url(#creamGrad)">
        {BOTTOM_DRIPS.map(([x, w, h]) => (
          <rect key={x} x={x - w / 2} y="290" width={w} height={h} rx={w / 2} />
        ))}
        <ellipse cx="210" cy="291" rx="152" ry="16" />
      </g>
      <ellipse cx="210" cy="288" rx="120" ry="8" fill="#fffaf0" opacity="0.45" />

      {/* ── Middle tier ─────────────────────────────── */}
      <rect x="92" y="214" width="236" height="88" rx="20" fill="url(#tierBurgundyLight)" />
      <g clipPath="url(#clipMiddleTier)">
        <rect x="92" y="285" width="236" height="7" fill="url(#goldGrad)" />
        <rect x="92" y="292" width="236" height="2.5" fill="#2a0609" opacity="0.32" />
        {MIDDLE_PEARLS.map((x, i) => (
          <circle key={i} cx={x} cy="298" r="2.2" fill="url(#goldPearl)" />
        ))}
      </g>
      <g fill="url(#creamGrad)">
        {MIDDLE_DRIPS.map(([x, w, h]) => (
          <rect key={x} x={x - w / 2} y="219" width={w} height={h} rx={w / 2} />
        ))}
        <ellipse cx="210" cy="220" rx="120" ry="12" />
      </g>
      <ellipse cx="210" cy="217.5" rx="90" ry="6" fill="#fffaf0" opacity="0.45" />

      {/* ── Top tier ────────────────────────────────── */}
      <rect x="126" y="158" width="168" height="68" rx="18" fill="url(#creamTierGrad)" />
      <g clipPath="url(#clipTopTier)">
        <rect x="126" y="210" width="168" height="7" fill="url(#goldGrad)" />
        <rect x="126" y="217" width="168" height="2.5" fill="#2a0609" opacity="0.28" />
        {TOP_PEARLS.map((x, i) => (
          <circle key={i} cx={x} cy="222" r="2" fill="url(#goldPearl)" />
        ))}
      </g>
      <g fill="url(#tierBurgundyLight)">
        {TOP_DRIPS.map(([x, w, h]) => (
          <rect key={x} x={x - w / 2} y="164" width={w} height={h} rx={w / 2} />
        ))}
        <ellipse cx="210" cy="165" rx="84" ry="10.5" />
      </g>
      <ellipse cx="210" cy="162.5" rx="58" ry="4.5" fill="#b34a54" opacity="0.35" />

      {/* ── Candles + flames ────────────────────────── */}
      {CANDLES.map((candle, i) => {
        const isBlown = blown[i];
        const cx = candle.x;
        return (
          <g
            key={cx}
            className={`candle-group ${isBlown ? 'is-blown' : ''}`}
            role="button"
            tabIndex={isBlown ? -1 : 0}
            aria-label={isBlown ? `Candle ${i + 1} is blown out` : `Blow out candle ${i + 1}`}
            aria-pressed={isBlown}
            onClick={() => onBlow(i)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onBlow(i);
              }
            }}
          >
            <ellipse cx={cx} cy="168" rx="8" ry="3" fill="#210407" opacity="0.35" />
            <rect x={cx - 6} y="102" width="12" height="67" rx="5.5" fill={candle.pattern} />
            <rect x={cx - 6} y="102" width="3" height="67" rx="1.5" fill="#ffffff" opacity="0.22" />
            <rect x={cx - 6.5} y="100" width="13" height="5" rx="2.5" fill="#f4e3c9" />
            <line x1={cx} y1="94" x2={cx} y2="102" stroke="#3a2319" strokeWidth="2" strokeLinecap="round" />

            <g className="flame-group" style={{ '--flame-delay': `${i * -0.19}s` }}>
              <circle className="flame-glow" cx={cx} cy="83" r="32" fill="url(#flameGlow)" />
              <g className="flame-flicker">
                <path
                  d={`M ${cx} 60 C ${cx + 15} 77 ${cx + 14} 95 ${cx} 103 C ${cx - 14} 95 ${cx - 15} 77 ${cx} 60 Z`}
                  fill="url(#flameOuter)"
                />
                <path
                  d={`M ${cx} 76 C ${cx + 7} 85 ${cx + 6} 96 ${cx} 101 C ${cx - 6} 96 ${cx - 7} 85 ${cx} 76 Z`}
                  fill="url(#flameInner)"
                />
              </g>
            </g>

            {/* Large invisible hit area for easy tapping on phones. */}
            <rect
              x={cx - 22}
              y="52"
              width="44"
              height="124"
              fill="transparent"
              pointerEvents="all"
            />
          </g>
        );
      })}
    </svg>
  );
}

export default function CakePhase({ onReplay }) {
  const [blown, setBlown] = useState([false, false, false]);
  const [puffs, setPuffs] = useState([]);
  const [sparkles, setSparkles] = useState([]);
  const idRef = useRef(0);
  const timersRef = useRef([]);
  const allBlown = blown.every(Boolean);

  useEffect(
    () => () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    },
    [],
  );

  const later = useCallback((fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const blowCandle = useCallback(
    (index) => {
      if (blown[index]) return;
      setBlown((current) => {
        if (current[index]) return current;
        const next = [...current];
        next[index] = true;
        return next;
      });

      const candle = CANDLES[index];
      const left = (candle.x / VIEW_W) * 100;
      const top = (FLAME_ANCHOR.y / VIEW_H) * 100;

      const newPuffs = Array.from({ length: 5 }, () => {
        idRef.current += 1;
        return {
          id: `puff-${idRef.current}`,
          left,
          top,
          delay: rand(0, 0.16),
          size: rand(10, 20),
          drift: rand(-16, 16),
          rise: rand(38, 62),
        };
      });

      const newSparkles = Array.from({ length: 11 }, (_, i) => {
        idRef.current += 1;
        const angle = (i / 11) * Math.PI * 2 + rand(-0.25, 0.25);
        const distance = rand(26, 62);
        return {
          id: `spark-${idRef.current}`,
          left,
          top,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          delay: rand(0, 0.08),
          size: rand(4, 9),
          spin: rand(-140, 140),
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        };
      });

      setPuffs((current) => [...current, ...newPuffs]);
      setSparkles((current) => [...current, ...newSparkles]);

      const puffIds = new Set(newPuffs.map((p) => p.id));
      const sparkleIds = new Set(newSparkles.map((s) => s.id));
      later(() => {
        setPuffs((current) => current.filter((p) => !puffIds.has(p.id)));
      }, 1750);
      later(() => {
        setSparkles((current) => current.filter((s) => !sparkleIds.has(s.id)));
      }, 1050);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* vibration is optional */
      }
    },
    [blown, later],
  );

  const hintText = allBlown ? copy.wishMade : copy.hint;

  return (
    <section className="cake-phase relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden px-5 py-12">
      <div className="cake-backdrop" aria-hidden="true" />

      <motion.button
        type="button"
        className="cake-replay"
        onClick={onReplay}
        aria-label={copy.replayLabel}
        title={copy.replayLabel}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        whileHover={{ scale: 1.05, y: -1 }}
        whileTap={{ scale: 0.94 }}
      >
        <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">{copy.replayLabel}</span>
      </motion.button>

      <div className="relative z-10 flex w-full max-w-[560px] flex-col items-center text-center">
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="phase-kicker">{copy.eyebrow}</p>
          <h2 className="cake-title">{copy.title}</h2>
          <div className="mt-2 flex min-h-[30px] items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={allBlown ? 'made' : 'hint'}
                className={`font-hand text-xl sm:text-2xl ${allBlown ? 'cake-hint--made' : 'text-cream/65'}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
                aria-live="polite"
              >
                {hintText}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.header>

        <motion.div
          className="cake-scene"
          initial={{ opacity: 0, scale: 0.86, y: 26 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.28, type: 'spring', stiffness: 105, damping: 17, mass: 0.9 }}
        >
          <div className="cake-aura" aria-hidden="true" />
          <CakeSvg blown={blown} onBlow={blowCandle} />

          <div className="puff-layer" aria-hidden="true">
            {puffs.map((puff) => (
              <span
                key={puff.id}
                className="smoke-puff"
                style={{
                  left: `${puff.left}%`,
                  top: `${puff.top}%`,
                  '--size': `${puff.size}px`,
                  '--delay': `${puff.delay}s`,
                  '--drift': `${puff.drift}px`,
                  '--rise': `${puff.rise}px`,
                }}
              />
            ))}
            {sparkles.map((sparkle) => (
              <span
                key={sparkle.id}
                className="sparkle-bit"
                style={{
                  left: `${sparkle.left}%`,
                  top: `${sparkle.top}%`,
                  '--dx': `${sparkle.dx}px`,
                  '--dy': `${sparkle.dy}px`,
                  '--size': `${sparkle.size}px`,
                  '--spin': `${sparkle.spin}deg`,
                  '--delay': `${sparkle.delay}s`,
                  '--c': sparkle.color,
                }}
              />
            ))}
          </div>
        </motion.div>

        <motion.div
          className="reveal-tag-wrap"
          initial={{ opacity: 0, y: 18, scale: 0.93 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.95, type: 'spring', stiffness: 185, damping: 20 }}
        >
          <span className="reveal-tag-tail reveal-tag-tail--left" aria-hidden="true" />
          <span className="reveal-tag-tail reveal-tag-tail--right" aria-hidden="true" />
          <div className="reveal-tag">{copy.tag}</div>
        </motion.div>
      </div>
    </section>
  );
}
