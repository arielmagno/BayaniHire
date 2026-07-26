/**
 * SplashScreen — HireHero Brand 2026
 * Real worker photo · subtle teal wash · side-hustle community pitch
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
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-[#0a1f1c]">
      <img
        src="/onboarding1.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-[center_18%]"
        draggable={false}
      />
      {/* Subtle teal — keep the person readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(165deg, rgba(8,87,77,0.22) 0%, rgba(4,46,41,0.35) 45%, rgba(4,26,24,0.82) 100%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

      <motion.div
        className="relative z-10 flex-1 flex flex-col items-center justify-end px-8 text-center pb-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 16 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Logo size={26} showWordmark variant="white" className="justify-center mb-6" />

        <h1
          className="font-brand font-extrabold text-wh tracking-tight leading-[1.08] mb-3 max-w-[18ch]"
          style={{ fontSize: 'clamp(28px, 7.5vw, 36px)' }}
        >
          Side hustle on your free time
        </h1>
        <p className="font-body text-sm text-wh/72 leading-relaxed max-w-[30ch]">
          No pressure — offer gigs to neighbors, swipe to match, pay after the job.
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
          className="w-full flex items-center justify-between rounded-2xl px-5 py-4 font-brand font-extrabold text-[15px] text-wh"
          style={{
            background: 'linear-gradient(135deg, #FF5F1F 0%, #E54D0D 100%)',
            boxShadow: '0 12px 28px -6px rgba(255,95,31,0.4)',
          }}
        >
          <span>Enter the community</span>
          <span className="w-9 h-9 rounded-xl bg-wh/20 flex items-center justify-center">
            <ChevronRight className="w-5 h-5" />
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
};
