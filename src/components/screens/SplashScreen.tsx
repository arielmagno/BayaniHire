/**
 * SplashScreen — HireHero Brand 2026
 * Skilled worker hero · safe-area · side-hustle community pitch
 */

import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '../ui/Logo';

interface SplashScreenProps {
  onContinue: () => void;
  onLanguageSelect?: (lang: string) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue }) => {
  const [ready, setReady] = useState(false);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t1 = setTimeout(() => setReady(true), 280);
    dismissTimer.current = setTimeout(() => onContinue(), 4000);
    return () => {
      clearTimeout(t1);
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [onContinue]);

  const handleGetStarted = () => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    onContinue();
  };

  return (
    <div
      data-presence="immersive"
      className="absolute inset-0 flex flex-col overflow-hidden bg-d90 font-body"
    >
      <img
        src="/onboarding/worker-carpenter.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-[center_20%]"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-d90/30 via-d90/45 to-d90" />

      <motion.div
        className="relative z-10 flex-1 flex flex-col items-center justify-end px-8 text-center pb-6 pt-safe"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 16 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Logo size={26} showWordmark variant="white" className="justify-center mb-6" />

        <h1
          className="font-brand font-extrabold text-wh tracking-[-0.04em] leading-[1.08] mb-3 max-w-[18ch]"
          style={{ fontSize: 'clamp(28px, 7.5vw, 36px)' }}
        >
          Skilled work on your free time
        </h1>
        <p className="font-body text-sm text-wh/80 leading-relaxed max-w-[30ch]">
          No pressure — offer trades to neighbors, swipe to match, pay after the job.
        </p>
      </motion.div>

      <motion.div
        className="relative z-10 w-full px-6"
        style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 14 }}
        transition={{ duration: 0.45, delay: 0.12 }}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handleGetStarted}
          className="min-h-14 w-full flex items-center justify-between rounded-2xl bg-a50 px-5 py-3 font-body font-bold text-[15px] text-wh shadow-apoy transition-colors hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
        >
          <span>Enter the community</span>
          <span className="w-9 h-9 rounded-xl bg-wh/25 flex items-center justify-center text-wh">
            <ChevronRight className="w-5 h-5" aria-hidden />
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
};
