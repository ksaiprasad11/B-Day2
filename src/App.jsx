import { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Agentation } from 'agentation';
import { assets, phases } from './config/content';
import BookPhase from './components/BookPhase';
import CakePhase from './components/CakePhase';
import CameraPhase from './components/CameraPhase';
import EnvelopePhase from './components/EnvelopePhase';

const EASE = [0.22, 1, 0.36, 1];
const PHASE_TRANSITION = { duration: 0.6, ease: EASE };

const phaseVariants = {
  initial: { opacity: 0, filter: 'blur(12px)', scale: 0.985, y: 16 },
  enter: { opacity: 1, filter: 'blur(0px)', scale: 1, y: 0, transition: PHASE_TRANSITION },
  exit: { opacity: 0, filter: 'blur(12px)', scale: 1.015, y: -16, transition: PHASE_TRANSITION },
};

const PARTICLE_COLORS = ['#e3c98f', '#f5efe6', '#c9a96e', '#e7b7b3'];

function seeded(seed) {
  const x = Math.sin(seed * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
}

function Background() {
  return (
    <div className="app-bg" aria-hidden="true">
      <img src={assets.background} alt="" />
      <div className="app-bg-vignette" />
    </div>
  );
}

function AmbientParticles() {
  const particles = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const sparkle = i % 4 === 0;
        const size = sparkle ? 6 + seeded(i + 2) * 7 : 2 + seeded(i + 2) * 4;
        return {
          id: i,
          kind: sparkle ? 'sparkle' : 'dust',
          left: seeded(i + 1) * 100,
          size,
          duration: 16 + seeded(i + 3) * 20,
          delay: -(seeded(i + 4) * 30),
          drift: (seeded(i + 5) - 0.5) * 150,
          opacity: sparkle ? 0.5 + seeded(i + 6) * 0.35 : 0.22 + seeded(i + 6) * 0.32,
          color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        };
      }),
    [],
  );

  return (
    <div className="ambient-particles" aria-hidden="true">
      {particles.map((particle) => (
        <span
          key={particle.id}
          className={`particle particle--${particle.kind}`}
          style={{
            left: `${particle.left}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            '--duration': `${particle.duration}s`,
            '--delay': `${particle.delay}s`,
            '--drift': `${particle.drift}px`,
            '--opacity': particle.opacity,
            '--color': particle.color,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState(0);
  const current = phases[phase];

  const goNext = () => setPhase((value) => Math.min(phases.length - 1, value + 1));
  const replay = () => setPhase(0);

  return (
    <>
    <MotionConfig reducedMotion="user">
      <div className="app relative min-h-[100svh] w-full overflow-x-hidden">
        <Background />
        <AmbientParticles />

        <div className="phase-indicator" aria-hidden="true">
          <div className="flex items-center gap-1.5">
            {phases.map((item, i) => (
              <span
                key={item.id}
                className={`phase-dot ${i === phase ? 'is-active' : ''} ${
                  i < phase ? 'is-past' : ''
                }`}
              />
            ))}
          </div>
          <span className="phase-indicator-label">
            {String(phase + 1).padStart(2, '0')} / {String(phases.length).padStart(2, '0')}
            <span className="mx-2 text-gold/50">·</span>
            {current.label}
          </span>
        </div>
        <span className="sr-only" aria-live="polite">
          {`Step ${phase + 1} of ${phases.length}: ${current.label}`}
        </span>

        <main className="relative z-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              className="phase-frame w-full"
              variants={phaseVariants}
              initial="initial"
              animate="enter"
              exit="exit"
              role="region"
              aria-label={current.label}
            >
              {phase === 0 && <EnvelopePhase onNext={goNext} />}
              {phase === 1 && <BookPhase onNext={goNext} />}
              {phase === 2 && <CameraPhase onNext={goNext} />}
              {phase === 3 && <CakePhase onReplay={replay} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
    {process.env.NODE_ENV === 'development' && <Agentation />}
    </>
  );
}
