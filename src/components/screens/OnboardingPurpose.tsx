import { motion } from 'framer-motion';
import { ArrowRight, Handshake, UserCircle, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { Card } from '../ui';
import { Logo } from '../ui/Logo';

interface OnboardingPurposeProps {
  onSelect: (purpose: 'need-help' | 'offer-services' | 'both') => void;
  onSkip?: () => void;
}

type Purpose = 'need-help' | 'offer-services' | 'both';

export const OnboardingPurpose: React.FC<OnboardingPurposeProps> = ({ onSelect, onSkip }) => {
  const [selected, setSelected] = useState<Purpose | null>(null);

  const options = [
    {
      id: 'need-help' as Purpose,
      icon: UserCircle,
      title: 'I need to hire someone',
      description: 'Looking for help with a project or task',
      color: 'from-a40 to-a50',
    },
    {
      id: 'offer-services' as Purpose,
      icon: Wrench,
      title: 'I offer my services',
      description: 'I am a worker or service provider',
      color: 'from-d50 to-d70',
    },
    ...(FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
      ? [
          {
            id: 'both' as Purpose,
            icon: Handshake,
            title: 'Both',
            description: 'I hire and offer services',
            color: 'from-g50 to-g60',
          },
        ]
      : []),
  ];

  const handleSelect = (purpose: Purpose) => {
    setSelected(purpose);
    // Auto-advance after selection
    setTimeout(() => onSelect(purpose), 300);
  };

  return (
    <div data-presence="immersive" className="min-h-screen bg-d90 flex flex-col p-6 font-body">
      <Logo size={18} variant="white" className="mb-6" />
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-center gap-2">
          <div className="w-6 h-2 rounded-full bg-a40" />
          <div className="w-2 h-2 rounded-full bg-wh/25" />
          <div className="w-2 h-2 rounded-full bg-wh/25" />
        </div>
        <p className="text-center text-sm text-wh/65 mt-2">Step 1 of 3</p>
      </div>

      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-brand text-[34px] font-extrabold tracking-[-0.04em] text-wh mb-2">
          Why are you here?
        </h1>
        <p className="text-wh/70">Choose how you want to use HireHero</p>
      </motion.div>

      {/* Options */}
      <div className="flex-1 flex flex-col gap-4 max-w-md mx-auto w-full">
        {options.map((option, index) => {
          const Icon = option.icon;
          return (
            <motion.div
              key={option.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card
                interactive
                padding="none"
                className={`
                  min-h-[104px] cursor-pointer overflow-hidden rounded-[28px] bg-[var(--presence-surface)] border transition-all
                  ${
                    selected === option.id
                      ? 'border-a40 shadow-apoy scale-[1.02]'
                      : 'border-wh/15 hover:border-d30'
                  }
                `}
                onClick={() => handleSelect(option.id)}
              >
                <div className="flex items-center p-5">
                  <div
                    className={`
                    w-16 h-16 rounded-2xl flex items-center justify-center
                    bg-gradient-to-br ${option.color} mr-4 flex-shrink-0
                  `}
                  >
                    <Icon className="w-8 h-8 text-wh" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand text-xl font-bold tracking-[-0.02em] text-wh mb-1">
                      {option.title}
                    </h3>
                    <p className="text-sm text-wh/65">{option.description}</p>
                  </div>
                  <ArrowRight className="w-6 h-6 text-wh/55 ml-2" />
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Skip Button */}
      {onSkip && (
        <motion.button
          className="mt-8 min-h-11 text-wh/65 hover:text-wh text-sm underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
          onClick={onSkip}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Skip for now
        </motion.button>
      )}
    </div>
  );
};
