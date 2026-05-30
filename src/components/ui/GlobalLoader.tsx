import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { LogoBadge } from './Logo';

const LOADING_TEXTS = [
  'Naghahanap ng worker na malapit sayo...',
  'Tinitingnan kung may malapit na kliyente sa iyong lugar...',
  'Hinahanda ang mga best matches mo...',
  'Nagpapakulo ng kape bago maghanap ng trabaho...',
  'Kalkal mode sa mga pwedeng pagkakitaan...',
  'Wait lang, inaayos pa namin ang mga raket...',
  'Sinusuyod ang buong barangay para sa\'yo...',
  'Chill ka muna, parating na ang grasya...',
  'Konting kembot na lang, andyan na...',
  'Nagre-ready na ang mga Bayani natin...',
  'Nilalabas ang red carpet para sa\'yo...',
  'Sinisilip ang mga available na diskarte...',
];

export const GlobalLoader: React.FC = () => {
  const [shuffledTexts, setShuffledTexts] = useState<string[]>([]);
  const [textIndex, setTextIndex] = useState(0);

  useEffect(() => {
    // Shuffle the array on mount so it's fresh every time
    const shuffled = [...LOADING_TEXTS].sort(() => 0.5 - Math.random());
    setShuffledTexts(shuffled);
  }, []);

  useEffect(() => {
    if (shuffledTexts.length === 0) return;
    const interval = setInterval(() => {
      setTextIndex((prev) => (prev + 1) % shuffledTexts.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [shuffledTexts]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-d80 to-d60">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-8 drop-shadow-lg"
      >
        <LogoBadge size={76} />
      </motion.div>
      
      <div className="h-16 relative w-full max-w-sm flex items-center justify-center">
        <AnimatePresence mode="wait">
          {shuffledTexts.length > 0 && (
            <motion.p
              key={textIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="text-wh font-brand font-semibold text-[17px] leading-[1.4] drop-shadow-md"
            >
              {shuffledTexts[textIndex]}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        className="absolute bottom-11 flex gap-2 items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{
              backgroundColor: textIndex % 3 === i ? '#ffffff' : 'rgba(255,255,255,0.35)',
              width: textIndex % 3 === i ? 28 : 8,
            }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="h-[8px] rounded-full"
          />
        ))}
      </motion.div>
    </div>
  );
};
