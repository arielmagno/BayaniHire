/**
 * RoleSelectionScreen — HireHero Brand 2026
 * Worker / Client / Both after successful authentication
 */

import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, Check, Users, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import type { AccountType } from '../../types/matching';
import { Logo } from '../ui/Logo';
import { cn } from '../../lib/utils';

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
      title: 'I offer skills',
      tagalog: 'Become a Worker',
      description: 'Show your trades, set your rate, and get hired nearby.',
      accent: 'bg-d60',
      benefits: ['Set your own rate', 'Showcase skills', 'Track earnings', 'Get hired faster'],
    },
    {
      id: 'hiring-manager' as RoleOption,
      icon: Briefcase,
      title: 'I need help',
      tagalog: 'Become a Client',
      description: 'Find verified skilled workers in your barangay and book work.',
      accent: 'bg-a50',
      benefits: ['Verified workers', 'Fast booking', 'Pay after the job', 'Chat direct'],
    },
    ...(FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
      ? [
          {
            id: 'both' as RoleOption,
            icon: Users,
            title: 'Both roles',
            tagalog: 'Worker and Client',
            description: 'Offer services and hire others with the same account.',
            accent: 'bg-d70',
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
    setTimeout(() => onSelect(role), 400);
  };

  return (
    <div data-presence="focused" className="min-h-dvh flex flex-col bg-wh font-body pt-safe">
      <div className="mx-auto w-full max-w-md flex-1 px-5 pb-8">
        <Logo size={18} className="mx-auto mt-2" />

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-7 mt-6 text-center"
        >
          <h1 className="font-brand text-[32px] font-extrabold leading-tight tracking-[-0.04em] text-i0 mb-2">
            {userName ? `Kumusta, ${userName.split(' ')[0]}!` : 'Welcome!'}
          </h1>
          <p className="font-body text-base leading-relaxed text-i2">
            How will you use HireHero?
          </p>
        </motion.div>

        <div className="flex flex-col gap-3">
          {roles.map((role, index) => {
            const Icon = role.icon;
            const isSelected = selected === role.id;

            return (
              <motion.button
                key={role.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelect(role.id)}
                className={cn(
                  'w-full overflow-hidden rounded-[28px] border-2 bg-wh text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2',
                  isSelected ? 'border-a50 shadow-sm' : 'border-line hover:border-d30',
                )}
              >
                <div className="flex items-start gap-3.5 px-4 py-4">
                  <span
                    className={cn(
                      'mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-wh',
                      role.accent,
                    )}
                  >
                    <Icon size={24} strokeWidth={2.2} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-brand text-lg font-bold tracking-tight text-i0">
                          {role.title}
                        </h3>
                        <p className="font-body text-sm font-semibold text-d60">{role.tagalog}</p>
                      </div>
                      {isSelected ? (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-a50 text-wh">
                          <Check size={16} strokeWidth={3} aria-hidden />
                        </span>
                      ) : (
                        <ArrowRight size={20} className="mt-1 shrink-0 text-i3" aria-hidden />
                      )}
                    </div>
                    <p className="mt-2 font-body text-sm leading-snug text-i2">{role.description}</p>
                    <ul className="mt-3 grid grid-cols-2 gap-1.5">
                      {role.benefits.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-1.5 font-body text-xs text-i1"
                        >
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-d60" aria-hidden />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <p className="mt-6 text-center font-body text-xs leading-relaxed text-i3">
          {FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
            ? 'You can change this later in profile settings.'
            : 'Need both roles? Create a separate account for each.'}
        </p>
      </div>
      <div style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} />
    </div>
  );
};

export default RoleSelectionScreen;
