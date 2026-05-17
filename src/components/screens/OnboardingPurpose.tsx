import { motion } from 'framer-motion';
import { ArrowRight, Handshake, UserCircle, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { Card } from '../ui';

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
      title: 'Naghahanap ako ng trabahante',
      description: 'Kailangan ko ng tulong sa bahay o project',
      color: 'from-blue-500 to-blue-600',
    },
    {
      id: 'offer-services' as Purpose,
      icon: Wrench,
      title: 'Nag-aalok ako ng serbisyo',
      description: 'Ako ay manggagawa o service provider',
      color: 'from-[#12A898] to-[#0D8073]',
    },
    ...(FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
      ? [
          {
            id: 'both' as Purpose,
            icon: Handshake,
            title: 'Pareho',
            description: 'Nag-aalok at humihingi ng serbisyo',
            color: 'from-[#F0A500] to-[#C88600]',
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
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col p-6">
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
          <div className="w-2 h-2 rounded-full bg-gray-300" />
          <div className="w-2 h-2 rounded-full bg-gray-300" />
        </div>
        <p className="text-center text-sm text-gray-500 mt-2">Step 1 of 3</p>
      </div>

      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Bakit ka nandito?</h1>
        <p className="text-gray-600">Piliin kung anong gusto mo gawin sa BayaniHire</p>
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
                  cursor-pointer overflow-hidden border-2 transition-all
                  ${
                    selected === option.id
                      ? 'border-[#16A696] shadow-lg scale-105'
                      : 'border-transparent hover:border-gray-300'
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
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-gray-900 mb-1">{option.title}</h3>
                    <p className="text-sm text-gray-600">{option.description}</p>
                  </div>
                  <ArrowRight className="w-6 h-6 text-gray-400 ml-2" />
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Skip Button */}
      {onSkip && (
        <motion.button
          className="mt-8 text-gray-500 hover:text-gray-700 text-sm underline"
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
