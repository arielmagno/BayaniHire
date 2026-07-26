/**
 * RoleSelectionScreen Component
 * Ask user to choose between Worker, Employer, or Both roles
 * Shown after successful authentication
 */

import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, Users, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import type { AccountType } from '../../types/matching';
import { Logo } from '../ui/Logo';

interface RoleSelectionScreenProps {
  onSelect: (role: AccountType | 'both') => void;
  userName?: string;
}

type RoleOption = AccountType | 'both';

export const RoleSelectionScreen: React.FC<RoleSelectionScreenProps> = ({ onSelect, userName }) => {
  const [selected, setSelected] = useState<RoleOption | null>(null);

  const roles = [
    {
      id: 'freelancer' as RoleOption,
      icon: Wrench,
      title: 'Become a Worker',
      tagalog: 'Offer your services',
      description: 'Offer your skills and find ways to earn as a Worker',
      gradient: 'from-d60 to-d80',
      benefits: [
        'Set your own rate',
        'Showcase your portfolio',
        'Get hired faster',
        'Track your earnings',
      ],
    },
    {
      id: 'hiring-manager' as RoleOption,
      icon: Briefcase,
      title: 'Become a Client',
      tagalog: 'Hire skilled workers',
      description: 'Find and hire talented workers in your community as a Client',
      gradient: 'from-d70 to-d90',
      benefits: [
        'Verified workers',
        'Fast & easy booking',
        'Zero commission fees',
        'Direct communication',
      ],
    },
    ...(FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
      ? [
          {
            id: 'both' as RoleOption,
            icon: Users,
            title: 'Both Roles',
            tagalog: 'Worker and Client',
            description: 'Offer services and hire others using the same account',
            gradient: 'from-g50 to-g60',
            benefits: [
              'Dual profile access',
              'Switch roles anytime',
              'Unlock all features',
              'Community networking',
            ],
          },
        ]
      : []),
  ];

  const handleSelect = (role: RoleOption) => {
    setSelected(role);
    // Auto-advance after short delay
    setTimeout(() => onSelect(role), 400);
  };

  return (
    <div data-presence="focused" className="min-h-screen bg-wh flex flex-col p-6 font-body">
      <Logo size={18} className="mx-auto" />
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8 mt-6"
      >
        <h1 className="font-brand font-extrabold text-[32px] tracking-[-0.04em] text-i0 mb-2 leading-tight">
          {userName ? `Kumusta, ${userName.split(' ')[0]}!` : 'Welcome!'}
        </h1>
        <p className="font-body text-base text-i2 leading-relaxed">
          How will you use HireHero?
        </p>
      </motion.div>

      {/* Role cards */}
      <div className="flex-1 flex flex-col gap-4 max-w-md mx-auto w-full">
        {roles.map((role, index) => {
          const Icon = role.icon;
          const isSelected = selected === role.id;

          return (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.15 }}
            >
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelect(role.id)}
                className={`
                  min-h-[164px] w-full overflow-hidden rounded-[28px] border transition-all duration-200
                  ${
                    isSelected
                      ? 'border-a50 shadow-premium scale-[1.02]'
                      : 'border-line hover:border-d30 hover:shadow-premium'
                  }
                `}
              >
                {/* Gradient header */}
                <div className={`bg-gradient-to-br ${role.gradient} px-5 py-5 relative`}>
                  {/* Decorative elements */}
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-wh/10 rounded-full blur-2xl" />

                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-wh/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-wh/30">
                        <Icon size={28} strokeWidth={2} className="text-wh" />
                      </div>
                      <div className="text-left">
                        <h3 className="font-brand font-bold tracking-[-0.02em] text-xl text-wh mb-0.5">
                          {role.title}
                        </h3>
                        <p className="font-body text-sm text-wh/80">{role.tagalog}</p>
                      </div>
                    </div>
                    <ArrowRight
                      size={24}
                      strokeWidth={2.5}
                      className={`text-wh transition-transform ${
                        isSelected ? 'translate-x-1' : ''
                      }`}
                    />
                  </div>
                </div>

                {/* Benefits list */}
                <div className="bg-wh px-5 py-4">
                  <p className="font-body text-sm text-i2 mb-3">{role.description}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {role.benefits.map((benefit, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="mt-1 w-1 h-1 rounded-full bg-d60 flex-shrink-0" />
                        <span className="font-body text-xs text-i1 text-left leading-tight">
                          {benefit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.button>
            </motion.div>
          );
        })}
      </div>

      {/* Helper text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="text-center font-body text-xs text-i3 mt-6 leading-relaxed space-y-2 max-w-md mx-auto"
      >
        <p>
          {FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
            ? 'You can change this later in your profile settings'
            : 'You will need separate accounts to be both a worker and a client — please choose one for now.'}
        </p>
        {!FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED && (
          <p className="text-i2">
            If you need both roles, create a separate account for each.
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default RoleSelectionScreen;
