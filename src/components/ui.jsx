import { motion } from 'framer-motion';

const SPRING = { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 };

const base =
  'inline-flex select-none items-center justify-center gap-2 rounded-full font-ui font-medium uppercase tracking-[0.16em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2a070a] disabled:pointer-events-none disabled:opacity-35';

const variants = {
  gold: 'border border-gold-light/60 bg-gradient-to-b from-[#e3c98f] via-[#c9a96e] to-[#ad8a4f] text-[#2a070a] shadow-[0_10px_26px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.4)] hover:from-[#eddaa8] hover:via-[#d5b67e] hover:to-[#b8965b]',
  outline:
    'border border-gold/45 bg-[#2a070a]/55 text-cream backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.25)] hover:border-gold/80 hover:bg-[#4a0e12]/70',
  ghost: 'border border-cream/15 bg-cream/[0.04] text-cream/85 hover:border-gold/50 hover:text-cream',
};

const sizes = {
  sm: 'px-4 py-2 text-[10px] sm:text-[11px]',
  md: 'px-5 py-3 text-[11px] sm:px-6 sm:text-xs',
  lg: 'px-6 py-3.5 text-xs sm:px-8 sm:py-4 sm:text-sm',
};

/**
 * Pill button with spring hover / press feedback.
 * Use `as={motion.a}` etc. if you need another element.
 */
export default function ActionButton({
  children,
  variant = 'gold',
  size = 'md',
  className = '',
  as: Component = motion.button,
  ...props
}) {
  const isButton = Component === motion.button;
  return (
    <Component
      type={isButton ? 'button' : undefined}
      whileHover={{ y: -2, scale: 1.025 }}
      whileTap={{ y: 0, scale: 0.955 }}
      transition={SPRING}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
