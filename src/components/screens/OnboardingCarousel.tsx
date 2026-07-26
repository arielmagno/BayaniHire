/**
 * OnboardingCarousel — HireHero Brand 2026
 *
 * Side-hustle community: swipe to match skills, pay after the job.
 * Real people photos · short creative copy · subtle teal wash · lucide icons.
 */

import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import {
  ChevronRight,
  Clock,
  Handshake,
  HeartHandshake,
  Sparkles,
  Wallet,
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
  accent: string;
  Icon: typeof Sparkles;
  eyebrow: string;
  headline: string;
  sub: string;
};

const slides: Slide[] = [
  {
    id: 0,
    image: '/onboarding1.jpg',
    imagePosition: 'object-[center_30%]',
    accent: '#FF5F1F',
    Icon: Clock,
    eyebrow: 'Side hustle, your pace',
    headline: 'Free time.\nNo pressure.',
    sub: 'Use your extra hours to offer side gigs to neighbors — build cabinets, cook a meal, tutor a kid. Keep every peso.',
  },
  {
    id: 1,
    image: '/onboarding2.jpg',
    imagePosition: 'object-[center_28%]',
    accent: '#12A898',
    Icon: HeartHandshake,
    eyebrow: 'Swipe · Match · Meet',
    headline: 'Like Tinder.\nFor skills.',
    sub: 'Swipe someone who cooks, cleans Airbnbs, or builds cabinets. Match only when you both say yes.',
  },
  {
    id: 2,
    image: '/onboarding3.jpg',
    imagePosition: 'object-[center_40%]',
    accent: '#F0A500',
    Icon: Wallet,
    eyebrow: 'Pay when it\'s done',
    headline: 'No middleman.\nJust bayanihan.',
    sub: 'Chat in-app, agree on the rate, pay after the work. Your barangay, your side hustle.',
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

  // Mirror `current` in a ref so `advance` can decide about completion
  // WITHOUT calling the parent's onComplete inside a setState updater
  // (React forbids updating a parent while this component renders).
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
      className="fixed inset-0 z-[100] overflow-hidden bg-[#0a1f1c] select-none"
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
          {/* Subtle teal wash — photo stays visible */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,87,77,0.18) 0%, rgba(4,46,41,0.28) 42%, rgba(4,26,24,0.88) 100%)',
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/70 via-black/35 to-transparent" />
        </motion.div>
      </AnimatePresence>

      <div
        className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-5"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className="relative overflow-hidden rounded-full"
              style={{
                width: i === current ? 28 : 7,
                height: 7,
                transition: 'width 0.25s ease',
              }}
            >
              <div className="absolute inset-0 rounded-full bg-wh/30" />
              {i === current ? (
                <motion.div
                  animate={progressAnim}
                  className="absolute inset-0 rounded-full origin-left bg-a50"
                />
              ) : (
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    backgroundColor: i < current ? '#FF5F1F' : 'transparent',
                  }}
                />
              )}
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
            className="inline-flex items-center gap-2 mb-3.5"
          >
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center backdrop-blur-sm"
              style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
            >
              <slide.Icon className="w-4 h-4" style={{ color: slide.accent }} strokeWidth={2.4} />
            </span>
            <span className="font-body text-[11px] font-bold uppercase tracking-[0.14em] text-wh/70">
              {slide.eyebrow}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="font-brand font-extrabold text-wh leading-[1.06] tracking-tight whitespace-pre-line mb-3"
            style={{ fontSize: 'clamp(32px, 8.5vw, 44px)' }}
          >
            {slide.headline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="font-body text-[15px] text-wh/78 leading-relaxed max-w-[34ch] mb-6"
          >
            {slide.sub}
          </motion.p>

          {current === 2 ? <FinalHints /> : <SwipeHint accent={slide.accent} index={current} />}

          {current < 2 ? (
            <NextButton accent={slide.accent} label="Continue" onClick={() => advance(1)} />
          ) : (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
              whileTap={{ scale: 0.97 }}
              onClick={onComplete}
              className="w-full flex items-center justify-between rounded-2xl px-5 py-4 font-brand font-extrabold text-[15px] text-wh"
              style={{
                background: 'linear-gradient(135deg, #FF5F1F 0%, #E54D0D 100%)',
                boxShadow: '0 12px 28px -6px rgba(255,95,31,0.4)',
              }}
            >
              <span>Start swiping — free</span>
              <span className="w-9 h-9 rounded-xl bg-wh/20 flex items-center justify-center">
                <Handshake className="w-5 h-5" />
              </span>
            </motion.button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

function SwipeHint({ accent, index }: { accent: string; index: number }) {
  const labels =
    index === 0
      ? ['Your free time', 'No pressure', 'Help neighbors']
      : ['Swipe right', 'Skill match', 'Chat direct'];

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
          className="rounded-full border border-wh/20 bg-black/25 backdrop-blur-sm px-3 py-1.5 font-body text-xs font-semibold text-wh/90"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle" style={{ backgroundColor: accent }} />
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
      <div className="rounded-2xl border border-wh/15 bg-black/30 backdrop-blur-sm px-3.5 py-3">
        <Sparkles className="w-4 h-4 text-a50 mb-1.5" strokeWidth={2.3} />
        <p className="font-brand font-bold text-sm text-wh">I offer skills</p>
        <p className="font-body text-[11px] text-wh/55 mt-0.5">Side jobs near you</p>
      </div>
      <div className="rounded-2xl border border-wh/15 bg-black/30 backdrop-blur-sm px-3.5 py-3">
        <Handshake className="w-4 h-4 text-d30 mb-1.5" strokeWidth={2.3} />
        <p className="font-brand font-bold text-sm text-wh">I need help</p>
        <p className="font-body text-[11px] text-wh/55 mt-0.5">Match &amp; pay after</p>
      </div>
    </motion.div>
  );
}

function NextButton({
  accent,
  label,
  onClick,
}: {
  accent: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.28 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="w-full flex items-center justify-between rounded-2xl border border-wh/25 bg-black/30 backdrop-blur-sm px-5 py-4 font-body font-bold text-sm text-wh"
    >
      <span>{label}</span>
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${accent}35` }}
      >
        <ChevronRight className="w-4 h-4" style={{ color: accent }} />
      </span>
    </motion.button>
  );
}

export default OnboardingCarousel;
