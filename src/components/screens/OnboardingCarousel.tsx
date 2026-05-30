/**
 * OnboardingCarousel — BayaniHire 2026 Enterprise Redesign
 *
 * Design decisions:
 * - Full-bleed hero illustrations (AI-generated, culturally authentic)
 * - Auto-advance every 5 s with a thin animated progress bar under each dot
 * - No large "Next" button — replaced by a subtle floating chevron CTA
 * - Swipe gesture support via pointer events
 * - Emotional, benefit-first copy for part-time / side-hustle workers
 */

import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  DollarSign,
  MapPin,
  MessageSquare,
  QrCode,
  Shield,
  Star,
  TrendingUp,
  Users,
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
    accent: '#FF5F1F',        // Araw orange
    accentLight: '#FFF0EA',
    overlayFrom: 'from-[#0a1628]/0',
    overlayTo: 'to-[#0a1628]/90',
    eyebrow: 'Para sa Mga Bayani ng Pamilya',
    headline: 'Kumita sa\nTamang Skills\nMo',
    sub: 'Plomero, karpintero, elektriko — kahit anong husay, may trabaho para sa iyo sa iyong komunidad ngayon.',
    stats: [
      { value: '50k+', label: 'Registered workers' },
      { value: '₱0', label: 'Commission fee' },
      { value: '4.8★', label: 'Average rating' },
    ],
    pills: ['Walang middleman', 'Direct booking', 'Real skills, real pay'],
  },
  {
    id: 1,
    image: '/onboarding2.png',
    accent: '#12A898',        // Dagat teal
    accentLight: '#E6F7F5',
    overlayFrom: 'from-[#0a1f1e]/0',
    overlayTo: 'to-[#0a1f1e]/92',
    eyebrow: 'Bakit Kami Naiiba',
    headline: 'Ikaw ang\nNagtatakda\nng Presyo',
    sub: 'Itakda ang sariling rate. Direktang makipag-usap sa employer. Walang bayad sa amin — lahat ng kita, sa iyo.',
    features: [
      { Icon: DollarSign, label: '100% ng Kita', sub: 'Zero komisyon' },
      { Icon: QrCode, label: 'Verified ID', sub: 'Mas mapagkakatiwalaan' },
      { Icon: MessageSquare, label: 'Direct Chat', sub: 'Walang gatekeeper' },
      { Icon: TrendingUp, label: 'Track Kita', sub: 'Real-time earnings' },
      { Icon: MapPin, label: 'Malapit Lang', sub: 'Lokal na trabaho' },
      { Icon: Zap, label: 'Instant Book', sub: 'Trabaho ngayon din' },
    ],
  },
  {
    id: 2,
    image: '/onboarding3.png',
    accent: '#F59E0B',        // Gold
    accentLight: '#FFFBEB',
    overlayFrom: 'from-[#1a0a00]/0',
    overlayTo: 'to-[#1a0a00]/90',
    eyebrow: 'Sumali sa Komunidad',
    headline: 'Trabaho Tuwing\nKailangan,\nSaan Ka Man',
    sub: 'Side hustle o full-time — ang BayaniHire ang pinakamadaling paraan para mahanap ng trabaho sa iyong lugar.',
    roles: [
      {
        label: 'Para sa Manggagawa',
        icon: Users,
        bullets: ['Mag-set ng sariling schedule', 'Kumita sa part-time o full-time', 'Build community reputation'],
      },
      {
        label: 'Para sa Employer',
        icon: Shield,
        bullets: ['Mahanap ng verified worker', 'Direktang book in seconds', 'Bayad tuwing tapos na'],
      },
    ],
    trust: 'Pinagkakatiwalaan ng 50,000+ Pilipino sa buong bansa',
  },
];

/* ─────────────────────────── component ─────────────────────────── */
export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({
  onComplete,
  onSkip,
}) => {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1); // 1=forward, -1=back
  const progressAnim = useAnimation();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStartX = useRef<number>(0);
  const isLast = current === slides.length - 1;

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
    center: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] } },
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
          {/* Brand-teal wash — tames illustration colors, ensures text legibility */}
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(6,28,24,0.62)' }}
          />
          {/* Gradient scrim — strongest at bottom where UI lives */}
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
            Laktawan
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
          {current === 0 && <SlideContent0 slide={slide} onComplete={onComplete} isLast={isLast} advance={advance} />}
          {current === 1 && <SlideContent1 slide={slide} isLast={isLast} advance={advance} onComplete={onComplete} />}
          {current === 2 && <SlideContent2 slide={slide} onComplete={onComplete} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

/* ─────────────────────── Slide 0: Hero — "Kumita sa Tamang Skills Mo" ─────────────────────── */
const SlideContent0: React.FC<{
  slide: typeof slides[0];
  isLast: boolean;
  advance: (d?: 1 | -1) => void;
  onComplete: () => void;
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
      <Star className="w-3 h-3" fill="currentColor" />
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
      {slide.stats?.map((s) => (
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
      {slide.pills?.map((p) => (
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

    {/* subtle next */}
    <NextCTA slide={slide} onClick={() => advance(1)} label="Alamin ang pagkakaiba →" />
  </div>
);

/* ─────────────────────── Slide 1: Features — "Ikaw ang Nagtatakda ng Presyo" ─────────────────────── */
const SlideContent1: React.FC<{
  slide: typeof slides[1];
  isLast: boolean;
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
      <Zap className="w-3 h-3" />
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

    {/* feature grid 3x2 */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-3 gap-2"
    >
      {slide.features?.map(({ Icon, label, sub }) => (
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

    <NextCTA slide={slide} onClick={() => advance(1)} label="Sumali sa komunidad →" />
  </div>
);

/* ─────────────────────── Slide 2: Community — Final CTA ─────────────────────── */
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
      <MapPin className="w-3 h-3" />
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

    {/* role cards */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-2 gap-3"
    >
      {slide.roles?.map(({ label, icon: Icon, bullets }) => (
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

    {/* primary CTA — only on last slide */}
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
        Simulan Ngayon
        <ChevronRight className="w-5 h-5" />
      </motion.button>
      <p className="text-center font-body text-[10px] text-wh/45">
        Sa pag-continue, sumasang-ayon ka sa aming{' '}
        <span className="text-wh/70 underline">Terms</span> at{' '}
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
