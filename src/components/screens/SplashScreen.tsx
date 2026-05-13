/**
 * SplashScreen (Grab-style)
 * Progressive animation with Bayani branding
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Logo, LogoBadge } from '../ui/Logo';

interface SplashScreenProps {
  onContinue: () => void;
  onLanguageSelect: (lang: string) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue, onLanguageSelect }) => {
  const [phase, setPhase] = useState(0);
  const [language, setLanguage] = useState('en');

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'tl', label: 'Tagalog' },
    { code: 'ceb', label: 'Cebuano' },
  ];

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 900),
      setTimeout(() => onContinue(), 2800),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onContinue]);

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center"
      style={{
        background: 'linear-gradient(170deg, #042E29 0%, #08574D 45%, #12A898 100%)',
      }}
    >
      {/* Main content */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, scale: 0.65, y: 28 }}
        animate={{
          opacity: phase >= 1 ? 1 : 0,
          scale: phase >= 1 ? 1 : 0.65,
          y: phase >= 1 ? 0 : 28,
        }}
        transition={{
          duration: 0.6,
          ease: [0.34, 1.56, 0.64, 1],
        }}
      >
        <div className="mb-4.5">
          <LogoBadge size={76} />
        </div>
        <h1 className="font-brand font-bold text-[42px] text-white tracking-[-1.5px] leading-none mb-2.5">
          Bayani<span style={{ color: '#FFAA82' }}>Hire</span>
        </h1>
        <p className="font-body text-[14px] text-white/65 leading-[1.65] tracking-[0.2px]">
          Connecting Filipino Workers
          <br />
          with Opportunities
        </p>
      </motion.div>

      {/* Language selector */}
      <motion.div
        className="flex gap-2 mt-9"
        initial={{ opacity: 0, y: 16 }}
        animate={{
          opacity: phase >= 2 ? 1 : 0,
          y: phase >= 2 ? 0 : 16,
        }}
        transition={{
          duration: 0.4,
          delay: 0.1,
          ease: 'easeOut',
        }}
      >
        {languages.map(({ code, label }) => (
          <button
            key={code}
            onClick={() => {
              setLanguage(code);
              onLanguageSelect(code);
            }}
            className="font-body font-semibold text-[12.5px] text-white px-4 py-2 rounded-full cursor-pointer transition-all duration-200"
            style={{
              background: language === code ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.1)',
              border:
                language === code
                  ? '1.5px solid rgba(255,255,255,.52)'
                  : '1.5px solid rgba(255,255,255,.2)',
            }}
          >
            {label}
          </button>
        ))}
      </motion.div>

      {/* Progress dots */}
      <motion.div
        className="absolute bottom-11 flex gap-1.5 items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase >= 1 ? 1 : 0 }}
        transition={{
          duration: 0.5,
          delay: 0.8,
        }}
      >
        {[28, 7, 7].map((w, i) => (
          <div
            key={i}
            style={{
              width: w,
              height: 7,
              borderRadius: 99,
              background: i === 0 ? '#fff' : 'rgba(255,255,255,.35)',
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};
