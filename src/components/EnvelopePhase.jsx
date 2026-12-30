import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Heart, MailOpen } from 'lucide-react';
import { assets, envelope as copy } from '../config/content';
import ActionButton from './ui';

const FLAPS = ['top', 'right', 'bottom', 'left'];
const CONFETTI_COLORS = ['#e3c98f', '#c9a96e', '#f5efe6', '#e7b7b3', '#a44a52', '#7a1c24'];

function seeded(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makeConfetti(count = 52) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (seeded(i + 1) - 0.5) * 0.45;
    const distance = 95 + seeded(i + 11) * 225;
    return {
      id: i,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - 35,
      rot: (seeded(i + 21) - 0.5) * 620,
      delay: seeded(i + 31) * 0.12,
      duration: 0.95 + seeded(i + 41) * 0.65,
      width: 4 + seeded(i + 51) * 5,
      height: 7 + seeded(i + 61) * 7,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: seeded(i + 71) > 0.58,
    };
  });
}

function EnvelopeArt() {
  return (
    <img
      src={assets.envelope}
      alt=""
      aria-hidden="true"
      draggable="false"
      className="env-art-img"
    />
  );
}

export default function EnvelopePhase({ onNext }) {
  const [opened, setOpened] = useState(false);
  const confetti = useMemo(() => makeConfetti(), []);

  const openEnvelope = () => {
    if (opened) return;
    setOpened(true);
  };

  return (
    <section className="env-phase relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 pb-10 pt-16 sm:pt-14">
      <div className="env-levitate">
        <button
          type="button"
          className={`env-perspective ${opened ? 'env-opened' : ''}`}
          onClick={openEnvelope}
          disabled={opened}
          aria-label={opened ? 'Opened birthday envelope' : 'Open the birthday envelope'}
          aria-expanded={opened}
        >
          <div className="env-art">
            <div className="env-base-art">
              <EnvelopeArt />
            </div>

            {FLAPS.map((side) => (
              <div key={side} className={`env-flap env-flap--${side}`}>
                <div className="flap-face flap-face--front">
                  <EnvelopeArt />
                </div>
                <div className="flap-face flap-face--back" aria-hidden="true" />
              </div>
            ))}

            <motion.div
              className="wish-card"
              initial={false}
              animate={
                opened
                  ? { opacity: 1, y: '0%', z: 74, scale: 1, rotate: 0 }
                  : { opacity: 0, y: '15%', z: -90, scale: 0.84, rotate: -4.5 }
              }
              transition={
                opened
                  ? { type: 'spring', stiffness: 150, damping: 17, mass: 0.9, delay: 0.36 }
                  : { duration: 0.2 }
              }
              aria-hidden={!opened}
            >
              <span className="wish-card-pin wish-card-pin--left" aria-hidden="true" />
              <span className="wish-card-pin wish-card-pin--right" aria-hidden="true" />
              <span className="wish-card-seal" aria-hidden="true">
                <Heart size={17} strokeWidth={1.5} fill="currentColor" />
              </span>

              <p className="wish-eyebrow">{copy.card.eyebrow}</p>
              <h1 className="wish-title">{copy.card.title}</h1>
              <p className="wish-name">{copy.card.name}</p>
              <div className="wish-message">
                {copy.card.message.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
              <div className="wish-sign">
                <span>{copy.card.closing}</span>
                <strong>{copy.card.signature}</strong>
              </div>
            </motion.div>
          </div>
        </button>
        <div className={`env-shadow ${opened ? 'env-shadow--out' : ''}`} aria-hidden="true" />
      </div>

      {opened && (
        <div className="confetti-burst" aria-hidden="true">
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className="confetti-piece"
              style={{
                '--dx': `${piece.dx}px`,
                '--dy': `${piece.dy}px`,
                '--rot': `${piece.rot}deg`,
                '--delay': `${piece.delay}s`,
                '--dur': `${piece.duration}s`,
                '--w': `${piece.width}px`,
                '--h': `${piece.height}px`,
                '--c': piece.color,
                '--radius': piece.round ? '999px' : '1.5px',
              }}
            />
          ))}
        </div>
      )}

      <div className="relative mt-4 flex h-20 w-full items-start justify-center sm:mt-5">
        <AnimatePresence mode="wait" initial={false}>
          {!opened ? (
            <motion.button
              key="tap-prompt"
              type="button"
              onClick={openEnvelope}
              className="tap-prompt"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
              transition={{ delay: 0.45, duration: 0.5 }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.span
                animate={{ opacity: [0.55, 1, 0.55], y: [0, -2, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <MailOpen size={16} strokeWidth={1.6} aria-hidden="true" />
              </motion.span>
              {copy.prompt}
            </motion.button>
          ) : (
            <motion.div
              key="next"
              className="flex flex-col items-center gap-1.5"
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { delay: 1.05, type: 'spring', stiffness: 230, damping: 22 },
              }}
            >
              <ActionButton size="md" onClick={onNext} className="min-w-[150px]">
                {copy.nextLabel}
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </ActionButton>
              <motion.p
                className="hidden font-hand text-base text-cream/55 sm:block"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.45, duration: 0.5 }}
              >
                {copy.nextHint}
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
