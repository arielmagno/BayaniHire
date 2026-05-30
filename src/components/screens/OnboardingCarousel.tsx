/**
 * OnboardingCarousel — BayaniHire Global Revamp 2026
 *
 * Design decisions:
 * - Slide 1: Workers — universal skilled-labor value prop (English-first)
 * - Slide 2: Employers/Clients — post a job, hire today
 * - Slide 3: Unified Join CTA — dual role cards (Worker / Employer)
 * - "Skip" replaces "Laktawan" — internationally accessible
 * - Stats updated to "Members" (inclusive of employers)
 * - Copy: English-first with Filipino warmth ("Bayani") preserved in brand
 * - New illustrations: diverse, culture-neutral, all trades
 * - Auto-advance every 10 s with animated progress bar
 * - Swipe gesture support
 */

import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import {
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  MapPin,
  MessageSquare,
  QrCode,
  Shield,
  Star,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

const AUTO_ADVANCE_MS = 10000;

interface OnboardingCarouselProps {
  onComplete: () => void;
  onSkip?: () => void;
}

/* ─────────────────────────── slide data ─────────────────────────── */
const slides = [
  {
    id: 0,
    image: '/onboarding1.png',
    accent: '#FF5F1F',
    accentLight: '#FFF0EA',
    overlayFrom: 'from-[#0a1628]/0',
    overlayTo: 'to-[#0a1628]/90',
    eyebrow: '⚡ For Skilled Workers & Laborers',
    headline: 'Turn Your\nSkills Into\nIncome',
    sub: 'Plumber, carpenter, electrician, caregiver — whatever you do best, find jobs near you in minutes. No middlemen. No commission.',
    stats: [
      { value: '50k+', label: 'Members' },
      { value: '$0', label: 'Commission fee' },
      { value: '4.8★', label: 'Average rating' },
    ],
    pills: ['Set your own rate', 'Direct booking', 'Work on your terms'],
  },
  {
    id: 1,
    image: '/onboarding2.png',
    accent: '#12A898',
    accentLight: '#E6F7F5',
    overlayFrom: 'from-[#0a1f1e]/0',
    overlayTo: 'to-[#0a1f1e]/92',
    eyebrow: '🏗️ For Employers & Home Owners',
    headline: 'Hire Skilled\nWorkers in\nMinutes',
    sub: 'Post a job, browse verified workers nearby, and book directly — no agency, no markup, no hassle.',
    features: [
      { Icon: QrCode, label: 'Verified Workers', sub: 'Trusted profiles' },
      { Icon: Zap, label: 'Instant Booking', sub: 'Done in seconds' },
      { Icon: MessageSquare, label: 'Direct Chat', sub: 'No gatekeepers' },
      { Icon: DollarSign, label: 'Pay on Completion', sub: 'Safe & secure' },
      { Icon: MapPin, label: 'Nearby Only', sub: 'Local & fast' },
      { Icon: Star, label: 'Review System', sub: 'Quality guaranteed' },
    ],
  },
  {
    id: 2,
    image: '/onboarding3.png',
    accent: '#F59E0B',
    accentLight: '#FFFBEB',
    overlayFrom: 'from-[#1a0a00]/0',
    overlayTo: 'to-[#1a0a00]/90',
    eyebrow: '🌐 Join the BayaniHire Community',
    headline: 'Work Starts\nHere,\nRight Now',
    sub: 'Whether you\'re finding work or finding workers — get started for free in under 2 minutes.',
    roles: [
      {
        label: "I'm a Worker",
        icon: Wrench,
        bullets: [
          'Set your skills & your rate',
          'Get hired today',
          'Build your reputation',
        ],
      },
      {
        label: "I'm an Employer",
        icon: Briefcase,
        bullets: [
          'Post a job for free',
          'Browse verified workers',
          'Book & pay securely',
        ],
      },
    ],
    trust: 'Trusted by 50,000+ workers and employers worldwide',
  },
] as const;

/* ─────────────────────────── component ─────────────────────────── */
export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({
  onComplete,
  onSkip,
}) => {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const progressAnim = useAnimation();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStartX = useRef<number>(0);
  const isLast = current === slides.length - 1;
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const triggerHaptic = async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (Capacitor.isPluginAvailable('Haptics')) {
          const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
          await Haptics.impact({ style: ImpactStyle.Light });
        } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(8);
        }
      } catch {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(8);
        }
      }
    };
    void triggerHaptic();
  }, [current]);

  /* ── auto-advance ── */
  const startProgress = useCallback(() => {
    progressAnim.set({ scaleX: 0 });
    void progressAnim.start({
      scaleX: 1,
      transition: { duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' },
    });
  }, [progressAnim]);

  const advance = useCallback(
    (dir: 1 | -1 = 1) => {
      setDirection(dir);
      setCurrent((prev) => {
        const next = prev + dir;
        if (next >= slides.length) {
          onComplete();
          return prev;
        }
        if (next < 0) return 0;
        return next;
      });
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

  /* ── swipe handling ── */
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
    enter: (d: number) => ({ opacity: 0, x: d * 60 }),
    center: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] as const } },
    exit: (d: number) => ({ opacity: 0, x: d * -60, transition: { duration: 0.35 } }),
  };

  const slide = slides[current];

  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden bg-i0 select-none"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      {/* ── full-bleed background image ── */}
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
            className="w-full h-full object-cover object-top"
            style={{ opacity: 0.45 }}
            draggable={false}
          />
          {/* Dark wash for legibility */}
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(6,28,24,0.62)' }}
          />
          {/* Gradient scrim — strongest at bottom */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#041a17]/98 via-[#041a17]/50 to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* ── top bar: dots + skip ── */}
      <div
        className="absolute top-0 inset-x-0 z-20 pt-safe flex items-center justify-between px-5 pt-4 pb-2"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
      >
        {/* dot indicators with progress bar */}
        <div className="flex items-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className="relative overflow-hidden rounded-full"
              style={{ width: i === current ? 32 : 8, height: 8, transition: 'width 0.3s' }}
            >
              {/* track */}
              <div className="absolute inset-0 rounded-full bg-wh/30" />
              {/* fill */}
              {i === current ? (
                <motion.div
                  animate={progressAnim}
                  className="absolute inset-0 rounded-full origin-left"
                  style={{ backgroundColor: slide.accent }}
                />
              ) : (
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: i < current ? slide.accent : 'rgba(255,255,255,0.25)' }}
                />
              )}
            </button>
          ))}
        </div>

        {onSkip && !isLast && (
          <button
            type="button"
            onClick={onSkip}
            className="font-body text-sm font-semibold text-wh/70 hover:text-wh transition-colors px-2 py-1"
          >
            Skip
          </button>
        )}
      </div>

      {/* ── slide content ── */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={`content-${current}`}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-x-0 bottom-0 z-10 px-6 pb-safe"
          style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}
        >
          {current === 0 && <SlideContent0 slide={slides[0]} advance={advance} />}
          {current === 1 && <SlideContent1 slide={slides[1]} advance={advance} onComplete={onComplete} />}
          {current === 2 && <SlideContent2 slide={slides[2]} onComplete={onComplete} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

/* ─────────────────────── Slide 0: Workers — "Turn Your Skills Into Income" ─────────────────────── */
const SlideContent0: React.FC<{
  slide: typeof slides[0];
  advance: (d?: 1 | -1) => void;
}> = ({ slide, advance }) => (
  <div className="space-y-5">
    {/* eyebrow */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold font-body"
      style={{ backgroundColor: slide.accent + '30', color: slide.accent, border: `1px solid ${slide.accent}55` }}
    >
      {slide.eyebrow}
    </motion.div>

    {/* headline */}
    <motion.h1
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="font-brand font-extrabold text-wh leading-[1.05] tracking-tight"
      style={{ fontSize: 'clamp(38px, 10vw, 52px)', whiteSpace: 'pre-line' }}
    >
      {slide.headline}
    </motion.h1>

    {/* sub */}
    <motion.p
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="font-body text-base text-wh/80 leading-relaxed"
    >
      {slide.sub}
    </motion.p>

    {/* stats row */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="flex gap-3"
    >
      {slide.stats.map((s) => (
        <div
          key={s.label}
          className="flex-1 rounded-2xl border border-wh/20 bg-wh/15 backdrop-blur-md px-3 py-3 text-center"
        >
          <p className="font-brand font-extrabold text-xl text-wh">{s.value}</p>
          <p className="font-body text-[10px] text-wh/60 mt-0.5 leading-tight">{s.label}</p>
        </div>
      ))}
    </motion.div>

    {/* pills */}
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="flex flex-wrap gap-2"
    >
      {slide.pills.map((p) => (
        <span
          key={p}
          className="flex items-center gap-1 rounded-full px-3 py-1.5 font-body text-xs font-semibold text-wh backdrop-blur-sm border border-wh/25"
          style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
        >
          <CheckCircle2 className="w-3 h-3 flex-shrink-0" style={{ color: slide.accent }} />
          {p}
        </span>
      ))}
    </motion.div>

    <NextCTA slide={slide} onClick={() => advance(1)} label="See how employers hire you →" />
  </div>
);

/* ─────────────────────── Slide 1: Employers — "Hire Skilled Workers in Minutes" ─────────────────────── */
const SlideContent1: React.FC<{
  slide: typeof slides[1];
  advance: (d?: 1 | -1) => void;
  onComplete: () => void;
}> = ({ slide, advance }) => (
  <div className="space-y-4">
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold font-body"
      style={{ backgroundColor: slide.accent + '30', color: slide.accent, border: `1px solid ${slide.accent}55` }}
    >
      {slide.eyebrow}
    </motion.div>

    <motion.h1
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="font-brand font-extrabold text-wh leading-[1.05] tracking-tight"
      style={{ fontSize: 'clamp(34px, 9vw, 48px)', whiteSpace: 'pre-line' }}
    >
      {slide.headline}
    </motion.h1>

    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.22 }}
      className="font-body text-sm text-wh/75 leading-relaxed"
    >
      {slide.sub}
    </motion.p>

    {/* feature grid 3×2 */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-3 gap-2"
    >
      {slide.features.map(({ Icon, label, sub }) => (
        <div
          key={label}
          className="flex flex-col items-start gap-1.5 rounded-2xl border border-wh/20 bg-wh/15 backdrop-blur-md p-3"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: slide.accent + '25', border: `1px solid ${slide.accent}40` }}
          >
            <Icon className="w-4 h-4" style={{ color: slide.accent }} />
          </div>
          <p className="font-brand font-bold text-xs text-wh leading-tight">{label}</p>
          <p className="font-body text-[10px] text-wh/55 leading-tight">{sub}</p>
        </div>
      ))}
    </motion.div>

    <NextCTA slide={slide} onClick={() => advance(1)} label="Join the community →" />
  </div>
);

/* ─────────────────────── Slide 2: Unified Join CTA ─────────────────────── */
const SlideContent2: React.FC<{
  slide: typeof slides[2];
  onComplete: () => void;
}> = ({ slide, onComplete }) => (
  <div className="space-y-4">
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold font-body"
      style={{ backgroundColor: slide.accent + '30', color: slide.accent, border: `1px solid ${slide.accent}55` }}
    >
      {slide.eyebrow}
    </motion.div>

    <motion.h1
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="font-brand font-extrabold text-wh leading-[1.05] tracking-tight"
      style={{ fontSize: 'clamp(32px, 9vw, 46px)', whiteSpace: 'pre-line' }}
    >
      {slide.headline}
    </motion.h1>

    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.22 }}
      className="font-body text-sm text-wh/75 leading-relaxed"
    >
      {slide.sub}
    </motion.p>

    {/* dual role cards */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-2 gap-3"
    >
      {slide.roles.map(({ label, icon: Icon, bullets }) => (
        <div
          key={label}
          className="rounded-2xl border border-wh/20 bg-wh/15 backdrop-blur-md p-3.5 flex flex-col gap-2"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: slide.accent + '25' }}
          >
            <Icon className="w-4 h-4" style={{ color: slide.accent }} />
          </div>
          <p className="font-brand font-bold text-sm text-wh leading-tight">{label}</p>
          <ul className="space-y-1">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: slide.accent }} />
                <span className="font-body text-[11px] text-wh/70 leading-snug">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </motion.div>

    {/* trust badge */}
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45 }}
      className="flex items-center gap-2 rounded-2xl border border-wh/20 bg-wh/15 backdrop-blur-md px-4 py-3"
    >
      <Shield className="w-5 h-5 flex-shrink-0" style={{ color: slide.accent }} />
      <p className="font-body text-xs text-wh/80 leading-snug">{slide.trust}</p>
    </motion.div>

    {/* primary CTA */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.55 }}
      className="space-y-2 pt-1"
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onComplete}
        className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-brand font-extrabold text-base text-wh shadow-xl transition-colors"
        style={{
          background: `linear-gradient(135deg, ${slide.accent} 0%, #FF5F1F 100%)`,
          boxShadow: `0 12px 32px -6px ${slide.accent}70`,
        }}
      >
        Get Started — It&apos;s Free
        <ChevronRight className="w-5 h-5" />
      </motion.button>
      <p className="text-center font-body text-[10px] text-wh/45">
        By continuing, you agree to our{' '}
        <span className="text-wh/70 underline">Terms</span> &amp;{' '}
        <span className="text-wh/70 underline">Privacy Policy</span>
      </p>
    </motion.div>
  </div>
);

/* ─────────────────────── Shared: subtle next arrow ─────────────────────── */
const NextCTA: React.FC<{
  slide: typeof slides[number];
  onClick: () => void;
  label: string;
}> = ({ slide, onClick, label }) => (
  <motion.button
    type="button"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: 0.6 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className="flex items-center gap-2 rounded-2xl border border-wh/20 bg-wh/15 backdrop-blur-md px-4 py-3 font-body text-sm font-semibold text-wh/90 hover:bg-wh/22 transition-colors w-full justify-between"
  >
    <span>{label}</span>
    <div
      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: slide.accent + '30' }}
    >
      <ChevronRight className="w-4 h-4" style={{ color: slide.accent }} />
    </div>
  </motion.button>
);

export default OnboardingCarousel;
