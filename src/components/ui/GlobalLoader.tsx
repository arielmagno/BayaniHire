import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { TranslationKey } from '../../locales/translations';
import { LogoBadge } from './Logo';

const LOADING_TEXT_KEYS: TranslationKey[] = [
  'loader.1',
  'loader.2',
  'loader.3',
  'loader.4',
  'loader.5',
  'loader.6',
  'loader.7',
  'loader.8',
  'loader.9',
  'loader.10',
  'loader.11',
  'loader.12',
];

export const GlobalLoader: React.FC = () => {
  const { t } = useTranslation();
  const [shuffledKeys, setShuffledKeys] = useState<TranslationKey[]>([]);
  const [textIndex, setTextIndex] = useState(0);

  useEffect(() => {
    // Shuffle the array on mount so it's fresh every time
    const shuffled = [...LOADING_TEXT_KEYS].sort(() => 0.5 - Math.random());
    setShuffledKeys(shuffled);
  }, []);

  useEffect(() => {
    if (shuffledKeys.length === 0) return;
    const interval = setInterval(() => {
      setTextIndex((prev) => (prev + 1) % shuffledKeys.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [shuffledKeys]);

  return (
    <div data-presence="immersive" className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-6 text-center bg-d90 font-body">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-8"
      >
        <LogoBadge size={76} />
      </motion.div>

      <div className="h-16 relative w-full max-w-sm flex items-center justify-center">
        <AnimatePresence mode="wait">
          {shuffledKeys.length > 0 && (
            <motion.p
              key={textIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="text-wh font-brand font-semibold text-[17px] leading-[1.4]"
            >
              {t(shuffledKeys[textIndex])}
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
              backgroundColor:
                textIndex % 3 === i ? 'var(--color-wh)' : 'var(--presence-ink-muted)',
              scaleX: textIndex % 3 === i ? 1 : 0.3,
            }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="h-[8px] w-7 rounded-full"
          />
        ))}
      </motion.div>
    </div>
  );
};
