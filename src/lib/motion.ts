/**
 * HireHero shared motion language (Kapít — July 2026).
 *
 * Durations mirror tokens.css:
 *   --dur-tap 150ms · --dur-ui 200ms · --dur-sheet 320ms · --ease-brand
 * Springs: stiffness 400–500, damping 20–35.
 * Prefer transform/opacity only. Honor prefers-reduced-motion via MotionConfig.
 */

import type { Transition, Variants } from 'framer-motion';

/** Matches `--ease-brand` in tokens.css */
export const EASE_BRAND = [0.25, 0.46, 0.45, 0.94] as const;

/** Legacy alias — same curve as EASE_BRAND for existing imports */
export const EASE_OUT = EASE_BRAND;

export const DUR_TAP = 0.15;
export const DUR_UI = 0.2;
export const DUR_SHEET = 0.32;
/** Entrance fades (DESIGN_SYSTEM: ~300ms) */
export const DUR_FADE = 0.3;

/** Snappy spring — taps, toggles, nav indicator */
export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 32,
};

/** Soft spring — drawers, larger surfaces */
export const SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 28,
};

/** Sheet / modal overlay timing */
export const SHEET_TRANSITION: Transition = {
  duration: DUR_SHEET,
  ease: EASE_BRAND,
};

/** Short UI fade (lists, chrome) */
export const UI_TRANSITION: Transition = {
  duration: DUR_UI,
  ease: EASE_BRAND,
};

/** Fade + rise — section entrances */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DUR_FADE, ease: EASE_BRAND },
  },
};

/** Fade only — content that shouldn't shift layout */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: DUR_FADE, ease: EASE_BRAND },
  },
};

/** Parent that reveals children in a gentle stagger */
export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

/** Button / card press — design: whileTap 0.97 */
export const tapScale = { scale: 0.97 };

/** Nav tab press — design: 0.93 */
export const navTapScale = { scale: 0.93 };

/**
 * Tab / screen shell — fade only (no horizontal slide).
 * Uses --dur-ui so Suspense + route changes stay snappy.
 */
// Screen-to-screen transition. A subtle rise+settle (not a bare cross-fade)
// reads as a native page push rather than a web route swap. Transform/opacity
// only; honors prefers-reduced-motion via the app-level MotionConfig.
export const screenFade: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DUR_UI, ease: EASE_BRAND },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DUR_TAP, ease: EASE_BRAND },
  },
};

export const SCREEN_FADE_TRANSITION: Transition = {
  duration: DUR_UI,
  ease: EASE_BRAND,
};
