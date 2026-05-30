/**
 * SplashScreen — BayaniHire Global Revamp
 *
 * Design decisions:
 * - Universal tagline: appeals to workers AND employers of any nationality
 * - Animated SVG worker silhouettes (float upward) — culture-neutral, gender-diverse
 * - Language picker removed — auto-detect device locale instead
 * - "Get Started" CTA visible immediately at phase 2 — no forced wait
 * - Auto-dismiss at 4 s if user does not interact
 * - Filipino warmth preserved in brand name "Bayani" + orange/teal palette
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LogoBadge } from '../ui/Logo';

interface SplashScreenProps {
  onContinue: () => void;
  /** Kept for API compatibility — locale is now auto-detected, not user-selected */
  onLanguageSelect?: (lang: string) => void;
}

/* ─── Worker silhouette paths (SVG) — diverse trades ─── */
const SILHOUETTES = [
  {
    // Electrician with hard hat
    d: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-1 10h2c3.3 0 6 2.7 6 6v1H5v-1c0-3.3 2.7-6 6-6zm5 2l2-1.5V20h-2v-6z M18 6h4v2h-4z',
    x: '8%',
    delay: 0,
    duration: 18,
  },
  {
    // Carpenter with plank
    d: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-1 10h2c3.3 0 6 2.7 6 6v1H5v-1c0-3.3 2.7-6 6-6zm6 1l4 1v1l-4-1v-1z M4 13h4v1H4z',
    x: '22%',
    delay: 3,
    duration: 22,
  },
  {
    // Plumber / worker (female)
    d: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-3 10h6c3 0 5.5 2.5 5.5 5.5V19H3.5v-1.5C3.5 14.5 6 12 9 12zm3 7v-5',
    x: '52%',
    delay: 6,
    duration: 20,
  },
  {
    // Caregiver / cleaner
    d: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-1 10h2c2.8 0 5 2.2 5 5v2H6v-2c0-2.8 2.2-5 5-5z M8 14c-1.5 0-2.5 1-2.5 2.5v.5h5v-.5C10.5 15 9.5 14 8 14z',
    x: '70%',
    delay: 9,
    duration: 24,
  },
  {
    // Driver with wheel
    d: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-2 10h4c2.8 0 5 2.2 5 5v2H5v-2c0-2.8 2.2-5 5-5zm-1 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0zm3-1v2m-1.4-1.4 1.4 1.4m1.4-1.4-1.4 1.4',
    x: '88%',
    delay: 12,
    duration: 19,
  },
];

/* ─── Tagline words that animate in staggered ─── */
const TAGLINE_WORDS = ['Your Skills.', 'Your Schedule.', 'Your Paycheck.'];

/* ─── Component ─── */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue }) => {
  const [phase, setPhase] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Phase 0 → 1 (logo in) → 2 (tagline + CTA) → auto-dismiss */
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 300);
    const t2 = setTimeout(() => setPhase(2), 900);
    dismissTimer.current = setTimeout(() => onContinue(), 4000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [onContinue]);

  /* Cycle tagline words every 900ms */
  useEffect(() => {
    if (phase < 2) return;
    const interval = setInterval(() => {
      setWordIndex((i) => (i + 1) % TAGLINE_WORDS.length);
    }, 900);
    return () => clearInterval(interval);
  }, [phase]);

  const handleGetStarted = () => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    onContinue();
  };

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden"
      style={{
        background: 'linear-gradient(165deg, #031a16 0%, #062820 40%, #0a3d30 70%, #0f5240 100%)',
      }}
    >
      {/* ── Floating worker silhouettes ── */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
        style={{ opacity: 0.1 }}
      >
        {SILHOUETTES.map((s, i) => (
          <motion.g
            key={i}
            style={{ translateX: s.x }}
            initial={{ y: '110%', opacity: 0 }}
            animate={{
              y: ['110%', '80%', '50%', '20%', '-10%'],
              opacity: [0, 0.9, 1, 0.9, 0],
            }}
            transition={{
              duration: s.duration,
              delay: s.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
          >
            <circle cx="12" cy="32" r="22" fill="#12A898" opacity="0.3" />
            <path
              d={s.d}
              fill="none"
              stroke="#FFAA82"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0, 20) scale(1.8)"
            />
          </motion.g>
        ))}
      </svg>

      {/* ── Radial glow behind logo ── */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(18,168,152,0.18) 0%, transparent 70%)',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -60%)',
        }}
      />

      {/* ── Logo + brand name ── */}
      <motion.div
        className="text-center z-10"
        initial={{ opacity: 0, scale: 0.65, y: 28 }}
        animate={{
          opacity: phase >= 1 ? 1 : 0,
          scale: phase >= 1 ? 1 : 0.65,
          y: phase >= 1 ? 0 : 28,
        }}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <div className="mb-5 flex justify-center">
          <LogoBadge size={80} />
        </div>
        <h1
          className="font-brand font-bold text-white tracking-[-1.5px] leading-none mb-2"
          style={{ fontSize: 46 }}
        >
          Bayani<span style={{ color: '#FFAA82' }}>Hire</span>
        </h1>

        {/* ── Animated cycling tagline ── */}
        <div className="h-7 flex items-center justify-center overflow-hidden mt-2">
          <AnimatePresence mode="wait">
            <motion.p
              key={wordIndex}
              className="font-body font-semibold text-white/70 text-[15px] tracking-wide"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {TAGLINE_WORDS[wordIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* ── Subtitle ── */}
        <motion.p
          className="font-body text-[12.5px] text-white/45 mt-1.5 tracking-[0.3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 2 ? 1 : 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          Connect · Work · Earn
        </motion.p>
      </motion.div>

      {/* ── Get Started CTA ── */}
      <motion.div
        className="absolute bottom-14 z-10 w-full px-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{
          opacity: phase >= 2 ? 1 : 0,
          y: phase >= 2 ? 0 : 20,
        }}
        transition={{ duration: 0.45, delay: 0.3, ease: 'easeOut' }}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={handleGetStarted}
          className="w-full flex items-center justify-between rounded-2xl px-5 py-4 font-brand font-bold text-[15px] text-white"
          style={{
            background: 'linear-gradient(135deg, #FF5F1F 0%, #FFAA82 100%)',
            boxShadow: '0 14px 36px -8px rgba(255,95,31,0.55)',
          }}
        >
          <span>Get Started — It&apos;s Free</span>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'rgba(255,255,255,0.22)' }}
          >
            <ChevronRight className="w-4 h-4 text-white" />
          </div>
        </motion.button>

        <p className="text-center font-body text-[10.5px] text-white/35 mt-3">
          For workers, skilled laborers &amp; employers worldwide
        </p>
      </motion.div>

      {/* ── Progress indicator ── */}
      <motion.div
        className="absolute bottom-7 flex gap-1.5 items-center z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase >= 1 ? 1 : 0 }}
        transition={{ duration: 0.5, delay: 0.8 }}
      >
        {[28, 7, 7].map((w, i) => (
          <div
            key={i}
            style={{
              width: w,
              height: 7,
              borderRadius: 99,
              background: i === 0 ? '#FFAA82' : 'rgba(255,255,255,0.25)',
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};
