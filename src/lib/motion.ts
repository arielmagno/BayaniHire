/**
 * Shared motion language for HireHero.
 *
 * A small, consistent set of spring presets, easings, and variants so every
 * screen animates with the same "personality" — professional, quick, and
 * calm rather than bouncy or gimmicky. Import these instead of hand-tuning
 * transitions per component.
 */

import type { Transition, Variants } from 'framer-motion';

/** Standard easing for enter/exit fades — decisive, slightly eased-out. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Snappy spring for taps, toggles, and small UI state changes. */
export const SPRING_SNAPPY: Transition = { type: 'spring', stiffness: 420, damping: 32 };

/** Softer spring for entrances of larger surfaces (cards, sheets). */
export const SPRING_SOFT: Transition = { type: 'spring', stiffness: 260, damping: 26 };

/** Fade + rise, used for section entrances. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

/** Fade only (no movement) — for content that shouldn't shift layout. */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.35, ease: EASE_OUT } },
};

/** Parent that reveals its children in a gentle stagger. */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

/** Standard press feedback for interactive cards/buttons. */
export const tapScale = { scale: 0.97 };

/**
 * Tab / screen shell transition — fade only (no horizontal slide).
 * Horizontal slides fight Suspense fallbacks and feel broken on mobile.
 */
export const screenFade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.22, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } },
};

export const SCREEN_FADE_TRANSITION: Transition = {
  duration: 0.22,
  ease: EASE_OUT,
};
