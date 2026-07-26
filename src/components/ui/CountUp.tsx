/**
 * CountUp — animates a number from 0 to `value` on mount / when value changes.
 * Respects prefers-reduced-motion (jumps straight to the value). Uses a
 * localized thousands separator.
 */

import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import React, { useEffect } from 'react';
import { EASE_OUT } from '../../lib/motion';

interface CountUpProps {
  value: number;
  durationMs?: number;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({ value, durationMs = 900, className }) => {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: durationMs / 1000, ease: EASE_OUT });
    return () => controls.stop();
  }, [value, durationMs, mv]);

  return <motion.span className={className}>{text}</motion.span>;
};

export default CountUp;
