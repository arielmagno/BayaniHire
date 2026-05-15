/**
 * OnboardingCarousel Component
 * 3-slide splash screens showcasing BayaniHire's unique value props
 * 100% aligned with brand guidelines
 */

import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode,
  DollarSign,
  MessageSquare,
  TrendingUp,
  Users,
  Shield,
  ArrowRight,
  Zap,
  ChevronLeft,
} from 'lucide-react';
import React, { useState } from 'react';

interface OnboardingCarouselProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({
  onComplete,
  onSkip,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      id: 1,
      title: 'Trabaho Dito, Bayani Rito',
      subtitle: 'Direktang koneksyon sa skilled Filipino workers',
      description: 'Find carpenters, plumbers, electricians in your area',
      gradient: 'from-d80 via-d60 to-d50',
      illustration: 'connection',
      features: [
        'Walang middleman',
        'Walang komisyon',
        'Direct messaging',
      ],
    },
    {
      id: 2,
      title: 'What Makes Us Different',
      subtitle: 'Built for the Filipino Community',
      description: 'Features designed for kababayan, by kababayan',
      gradient: 'from-wh via-d5 to-d10',
      illustration: 'features',
      features: [
        { icon: QrCode, text: 'QR Code Verification', subtext: 'Instant identity check' },
        { icon: DollarSign, text: 'Zero Commission', subtext: 'Keep 100% of earnings' },
        { icon: MessageSquare, text: 'Direct Chat', subtext: 'No gatekeepers' },
        { icon: TrendingUp, text: 'Track Earnings', subtext: 'Real-time updates' },
        { icon: Zap, text: 'You Set the Price', subtext: 'Control your rates' },
        { icon: Shield, text: 'Community Trust', subtext: 'Real verified reviews' },
      ],
    },
    {
      id: 3,
      title: 'Join the Bayani Community',
      subtitle: 'Whether you offer or need services',
      description: 'Over 50,000 successful connections made',
      gradient: 'from-g50 via-d60 to-a50',
      illustration: 'community',
      features: [
        { role: 'worker', label: 'Mag-alok ng serbisyo', benefits: ['Set your own rates', 'Build your reputation', 'Get hired faster'] },
        { role: 'employer', label: 'Humanap ng tulong', benefits: ['Find verified workers', 'Book instantly', 'No commission fees'] },
      ],
    },
  ];

  const currentSlideData = slides[currentSlide];
  const isLastSlide = currentSlide === slides.length - 1;

  const handleNext = () => {
    if (isLastSlide) {
      onComplete();
    } else {
      setCurrentSlide((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col relative overflow-hidden">
      {/* Skip button */}
      {onSkip && !isLastSlide && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          onClick={onSkip}
          className="absolute top-6 right-6 z-50 font-body text-sm font-semibold text-i2 hover:text-d60 transition-colors"
        >
          Skip
        </motion.button>
      )}

      {/* Back button */}
      {currentSlide > 0 && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={handlePrev}
          className="absolute top-6 left-6 z-50 w-10 h-10 rounded-full bg-wh shadow-lg flex items-center justify-center hover:bg-d5 transition-colors"
        >
          <ChevronLeft size={20} className="text-i0" />
        </motion.button>
      )}

      {/* Progress indicators */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2">
        {slides.map((_, index) => (
          <div
            key={index}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === currentSlide
                ? 'w-8 bg-d60'
                : index < currentSlide
                ? 'w-4 bg-d60/50'
                : 'w-4 bg-line'
            }`}
          />
        ))}
      </div>

      {/* Slide content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          className="flex-1 flex flex-col"
        >
          {currentSlide === 0 && <Slide1 data={currentSlideData} />}
          {currentSlide === 1 && <Slide2 data={currentSlideData} />}
          {currentSlide === 2 && <Slide3 data={currentSlideData} />}
        </motion.div>
      </AnimatePresence>

      {/* Bottom CTA */}
      <div className="p-6 bg-wh border-t border-line">
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleNext}
          className="w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-4 px-6 flex items-center justify-center gap-3 shadow-lg transition-colors"
        >
          <span>{isLastSlide ? 'Simulan Ngayon' : 'Next'}</span>
          <ArrowRight size={20} strokeWidth={2.5} />
        </motion.button>

        {isLastSlide && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center text-xs text-i3 mt-3 font-body"
          >
            By continuing, you agree to our{' '}
            <span className="text-d60 font-semibold">Terms</span> &{' '}
            <span className="text-d60 font-semibold">Privacy Policy</span>
          </motion.p>
        )}
      </div>
    </div>
  );
};

// ============= SLIDE 1: What BayaniHire Is =============
const Slide1: React.FC<{ data: any }> = ({ data }) => (
  <div className={`flex-1 bg-gradient-to-br ${data.gradient} px-6 pt-24 pb-12 flex flex-col`}>
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="text-center mb-8"
    >
      <h1 className="font-brand font-bold text-[38px] leading-[1.1] text-wh mb-3 tracking-tight">
        {data.title}
      </h1>
      <p className="font-body text-[17px] text-wh/90 leading-relaxed mb-2">
        {data.subtitle}
      </p>
      <p className="font-body text-[15px] text-wh/70">
        {data.description}
      </p>
    </motion.div>

    {/* Illustration: Handshake */}
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4, duration: 0.6 }}
      className="flex-1 flex items-center justify-center mb-8"
    >
      <div className="relative">
        {/* Decorative circles */}
        <div className="absolute -top-4 -left-4 w-24 h-24 bg-wh/10 rounded-full blur-2xl" />
        <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-a30/20 rounded-full blur-2xl" />
        
        {/* Main illustration */}
        <div className="relative bg-wh/20 backdrop-blur-sm rounded-3xl p-8 border border-wh/30">
          <Users size={80} strokeWidth={1.5} className="text-wh" />
        </div>
      </div>
    </motion.div>

    {/* Feature pills */}
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="flex flex-wrap justify-center gap-3"
    >
      {data.features.map((feature: string, index: number) => (
        <div
          key={index}
          className="bg-wh/20 backdrop-blur-sm border border-wh/30 rounded-full px-4 py-2 font-body text-sm font-semibold text-wh"
        >
          {feature}
        </div>
      ))}
    </motion.div>
  </div>
);

// ============= SLIDE 2: Unique Features =============
const Slide2: React.FC<{ data: any }> = ({ data }) => (
  <div className={`flex-1 bg-gradient-to-br ${data.gradient} px-6 pt-24 pb-12 flex flex-col`}>
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="text-center mb-8"
    >
      <h1 className="font-brand font-bold text-[38px] leading-[1.1] text-i0 mb-3 tracking-tight">
        {data.title}
      </h1>
      <p className="font-body text-[17px] text-i1 leading-relaxed mb-2">
        {data.subtitle}
      </p>
      <p className="font-body text-[15px] text-i2">
        {data.description}
      </p>
    </motion.div>

    {/* Feature grid */}
    <div className="flex-1 grid grid-cols-2 gap-4">
      {data.features.map((feature: any, index: number) => {
        const Icon = feature.icon;
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.1 }}
            className="bg-wh rounded-2xl p-4 shadow-sm border border-line flex flex-col items-start"
          >
            <div className="w-12 h-12 rounded-xl bg-d60 flex items-center justify-center mb-3">
              <Icon size={24} strokeWidth={2} className="text-wh" />
            </div>
            <h3 className="font-body font-bold text-sm text-i0 mb-1 leading-tight">
              {feature.text}
            </h3>
            <p className="font-body text-xs text-i3 leading-snug">
              {feature.subtext}
            </p>
          </motion.div>
        );
      })}
    </div>
  </div>
);

// ============= SLIDE 3: Join Community =============
const Slide3: React.FC<{ data: any }> = ({ data }) => (
  <div className={`flex-1 bg-gradient-to-br ${data.gradient} px-6 pt-24 pb-12 flex flex-col`}>
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="text-center mb-8"
    >
      <h1 className="font-brand font-bold text-[38px] leading-[1.1] text-wh mb-3 tracking-tight">
        {data.title}
      </h1>
      <p className="font-body text-[17px] text-wh/90 leading-relaxed mb-2">
        {data.subtitle}
      </p>
      <p className="font-body text-[15px] text-wh/80">
        {data.description}
      </p>
    </motion.div>

    {/* Role cards */}
    <div className="flex-1 flex flex-col gap-4">
      {data.features.map((item: any, index: number) => (
        <motion.div
          key={item.role}
          initial={{ opacity: 0, x: index === 0 ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 + index * 0.2 }}
          className="bg-wh/95 backdrop-blur-sm rounded-2xl p-5 border border-wh shadow-lg flex-1"
        >
          <h3 className="font-brand font-bold text-xl text-i0 mb-3">
            {item.label}
          </h3>
          <ul className="space-y-2">
            {item.benefits.map((benefit: string, i: number) => (
              <li key={i} className="flex items-start gap-2">
                <div className="mt-0.5 w-5 h-5 rounded-full bg-d60 flex items-center justify-center flex-shrink-0">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5 + index * 0.2 + i * 0.1 }}
                  >
                    <Users size={12} strokeWidth={3} className="text-wh" />
                  </motion.div>
                </div>
                <span className="font-body text-sm text-i1 leading-snug">
                  {benefit}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>

    {/* Trust badge */}
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.8 }}
      className="mt-6 bg-wh/20 backdrop-blur-sm border border-wh/30 rounded-xl p-4 flex items-center justify-center gap-3"
    >
      <Shield size={24} strokeWidth={2} className="text-wh" />
      <div className="text-left">
        <p className="font-body font-bold text-sm text-wh">
          Trusted by 50,000+ Filipinos
        </p>
        <p className="font-body text-xs text-wh/80">
          Join the community today
        </p>
      </div>
    </motion.div>
  </div>
);

export default OnboardingCarousel;
