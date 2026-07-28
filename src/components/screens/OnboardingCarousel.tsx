/**
 * OnboardingCarousel — HireHero Brand 2026 (Kapít)
 * Skilled blue-collar heroes · visible icons · safe-area · land on AuthGate
 */

import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import {
  ChevronRight,
  Handshake,
  HeartHandshake,
  Sparkles,
  Wallet,
  Wrench,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Logo } from '../ui/Logo';

const AUTO_ADVANCE_MS = 9000;

interface OnboardingCarouselProps {
  onComplete: () => void;
  onSkip?: () => void;
}

type Slide = {
  id: number;
  image: string;
  imagePosition: string;
  iconBg: string;
  Icon: typeof Sparkles;
  eyebrow: string;
  headline: string;
  sub: string;
};

const slides: Slide[] = [
  {
    id: 0,
    image: '/onboarding/worker-carpenter.jpg',
    imagePosition: 'object-[center_22%]',
    iconBg: 'bg-a50',
    Icon: Wrench,
    eyebrow: 'Skilled work, your pace',
    headline: 'Trade skills.\nReal pay.',
    sub: 'Offer carpentry, wiring, masonry, and more to neighbors nearby. Work when you can — keep every peso.',
  },
  {
    id: 1,
    image: '/onboarding/worker-electrician.jpg',
    imagePosition: 'object-[center_28%]',
    iconBg: 'bg-d60',
    Icon: HeartHandshake,
    eyebrow: 'Swipe · Match · Meet',
    headline: 'Like Tinder.\nFor skilled work.',
    sub: 'Swipe electricians, builders, cleaners, and cooks near you. Match only when you both say yes.',
  },
  {
    id: 2,
    image: '/onboarding/worker-construction.jpg',
    imagePosition: 'object-[center_35%]',
    iconBg: 'bg-a50',
    Icon: Wallet,
    eyebrow: 'Pay when it\'s done',
    headline: 'No middleman.\nJust bayanihan.',
    sub: 'Chat in-app, agree on the rate, pay after the work. Your barangay, your skilled hustle.',
  },
];

export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({
  onComplete,
  onSkip,
}) => {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const progressAnim = useAnimation();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStartX = useRef(0);
  const isLast = current === slides.length - 1;

  const currentRef = useRef(0);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  const startProgress = useCallback(() => {
    progressAnim.set({ scaleX: 0 });
    void progressAnim.start({
      scaleX: 1,
      transition: { duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' },
    });
  }, [progressAnim]);

  const advance = useCallback(
    (dir: 1 | -1 = 1) => {
      const next = currentRef.current + dir;
      if (next >= slides.length) {
        onComplete();
        return;
      }
      setDirection(dir);
      setCurrent(Math.max(0, next));
    },
    [onComplete],
  );

  useEffect(() => {
    startProgress();
    timerRef.current = setTimeout(() => advance(1), AUTO_ADVANCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [current, advance, startProgress]);

  const goTo = (idx: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setDirection(idx > current ? 1 : -1);
    setCurrent(idx);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const dx = dragStartX.current - e.clientX;
    if (Math.abs(dx) < 40) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    advance(dx > 0 ? 1 : -1);
  };

  const slideVariants = {
    enter: (d: number) => ({ opacity: 0, x: d * 40 }),
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.38, ease: [0.4, 0, 0.2, 1] as const },
    },
    exit: (d: number) => ({
      opacity: 0,
      x: d * -40,
      transition: { duration: 0.26 },
    }),
  };

  const slide = slides[current];

  return (
    <div
      data-presence="immersive"
      className="fixed inset-0 z-[100] overflow-hidden bg-d90 font-body select-none"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={`bg-${current}`}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-0"
        >
          <img
            src={slide.image}
            alt=""
            className={`w-full h-full object-cover ${slide.imagePosition}`}
            draggable={false}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-d90/35 via-d90/45 to-d90" />
        </motion.div>
      </AnimatePresence>

      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-5 pt-safe">
        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            >
              <span
                className={`relative block h-2 overflow-hidden rounded-full bg-wh/30 ${
                  i === current ? 'w-7' : 'w-2'
                }`}
              >
                {i === current ? (
                  <motion.span
                    animate={progressAnim}
                    className="absolute inset-0 rounded-full origin-left bg-a40"
                  />
                ) : (
                  <span
                    className={`absolute inset-0 rounded-full ${i < current ? 'bg-a40' : ''}`}
                  />
                )}
              </span>
            </button>
          ))}
        </div>

        {onSkip && !isLast ? (
          <button
            type="button"
            onClick={onSkip}
            className="font-body text-sm font-semibold text-wh/75 hover:text-wh transition-colors min-h-[44px] px-2"
          >
            Skip
          </button>
        ) : (
          <span className="w-12" />
        )}
      </div>

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={`content-${current}`}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-x-0 bottom-0 z-10 px-6"
          style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
        >
          <Logo size={17} showWordmark variant="white" className="mb-5" />

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="inline-flex items-center gap-2.5 mb-3.5"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${slide.iconBg} text-wh shadow-sm`}
            >
              <slide.Icon className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden />
            </span>
            <span className="font-body text-xs font-bold uppercase tracking-[0.14em] text-wh">
              {slide.eyebrow}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="font-brand font-extrabold text-wh leading-[1.06] tracking-[-0.04em] whitespace-pre-line mb-3"
            style={{ fontSize: 'clamp(32px, 8.5vw, 44px)' }}
          >
            {slide.headline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="font-body text-[15px] text-wh/85 leading-relaxed max-w-[34ch] mb-6"
          >
            {slide.sub}
          </motion.p>

          {current === 2 ? <FinalHints /> : <SwipeHint index={current} />}

          {current < 2 ? (
            <NextButton label="Continue" onClick={() => advance(1)} />
          ) : (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
              whileTap={{ scale: 0.97 }}
              onClick={onComplete}
              className="min-h-14 w-full flex items-center justify-between rounded-2xl bg-a50 px-5 py-3 font-body font-bold text-[15px] text-wh shadow-apoy hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            >
              <span>Continue to sign in</span>
              <span className="w-9 h-9 rounded-xl bg-wh/25 flex items-center justify-center text-wh">
                <Handshake className="w-5 h-5" aria-hidden />
              </span>
            </motion.button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

function SwipeHint({ index }: { index: number }) {
  const labels =
    index === 0
      ? ['Skilled trades', 'Your schedule', 'Keep every peso']
      : ['Swipe right', 'Skill match', 'Chat direct'];

  const dots = index === 0 ? 'bg-a40' : 'bg-d30';

  return (
    <motion.ul
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.22 }}
      className="flex flex-wrap gap-2 mb-5"
    >
      {labels.map((label) => (
        <li
          key={label}
          className="rounded-full border border-wh/25 bg-d90/85 px-3 py-1.5 font-body text-xs font-semibold text-wh"
        >
          <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle ${dots}`} />
          {label}
        </li>
      ))}
    </motion.ul>
  );
}

function FinalHints() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.22 }}
      className="grid grid-cols-2 gap-2 mb-5"
    >
      <div className="rounded-2xl border border-wh/20 bg-d90/90 px-3.5 py-3">
        <span className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-a50 text-wh">
          <Sparkles className="h-4 w-4" strokeWidth={2.4} aria-hidden />
        </span>
        <p className="font-brand font-bold text-sm text-wh">I offer skills</p>
        <p className="font-body text-[11px] text-wh/65 mt-0.5">Side jobs near you</p>
      </div>
      <div className="rounded-2xl border border-wh/20 bg-d90/90 px-3.5 py-3">
        <span className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-d60 text-wh">
          <Handshake className="h-4 w-4" strokeWidth={2.4} aria-hidden />
        </span>
        <p className="font-brand font-bold text-sm text-wh">I need help</p>
        <p className="font-body text-[11px] text-wh/65 mt-0.5">Match &amp; pay after</p>
      </div>
    </motion.div>
  );
}

function NextButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.28 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="min-h-14 w-full flex items-center justify-between rounded-2xl bg-a50 px-5 py-3 font-body font-bold text-sm text-wh shadow-apoy hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
    >
      <span>{label}</span>
      <span className="w-9 h-9 rounded-xl bg-wh/25 flex items-center justify-center text-wh">
        <ChevronRight className="w-5 h-5" aria-hidden />
      </span>
    </motion.button>
  );
}

export default OnboardingCarousel;
