import { motion } from 'framer-motion';
import { Award, CheckCircle2, ChevronRight, Circle } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fadeUp } from '../../lib/motion';
import type { ProfileCompletionResult } from '../../lib/profileCompletion';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';

export interface ProfileCompletionCardProps {
  completion: ProfileCompletionResult;
  onContinue?: () => void;
  onItemAction?: (action: NonNullable<ProfileCompletionResult['items'][number]['action']>) => void;
  compact?: boolean;
  isHirer?: boolean;
}

export const ProfileCompletionCard: React.FC<ProfileCompletionCardProps> = ({
  completion,
  onContinue,
  onItemAction,
  compact = false,
  isHirer = false,
}) => {
  const { t } = useTranslation();
  const { percent, isComplete, missing, items } = completion;
  const shown = compact ? missing.slice(0, 2) : missing;
  const accentText = isHirer ? 'text-a60' : 'text-d60';
  const accentStroke = isHirer ? 'stroke-a50' : 'stroke-d60';
  const accentSoftStroke = isHirer ? 'stroke-a10' : 'stroke-d5';
  const chipClass = isHirer ? 'bg-a10 text-a60' : 'bg-d5 text-d60';
  const hoverClass = isHirer ? 'hover:bg-a10' : 'hover:bg-d5';

  if (isComplete) {
    return (
      <motion.section
        variants={fadeUp}
        className="overflow-hidden rounded-[28px] border border-pos/30 bg-pos-bg p-4 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pos text-wh">
            <Award className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-bold text-i0">{t('completion.badgeTitle')}</p>
            <p className="font-body text-xs text-i2">{t('completion.badgeDesc')}</p>
          </div>
          <span className="rounded-full bg-wh px-2.5 py-1 font-brand text-sm font-extrabold text-pos">
            100%
          </span>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      variants={fadeUp}
      className="overflow-hidden rounded-[28px] border border-line bg-wh p-4 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn('font-body text-[11px] font-bold uppercase tracking-wide', accentText)}>
            {t('completion.eyebrow')}
          </p>
          <h2 className="mt-0.5 font-brand text-base font-bold text-i0">
            {t('completion.title')}
          </h2>
          <p className="mt-1 font-body text-xs leading-relaxed text-i2">
            {t('completion.subtitle', { count: missing.length })}
          </p>
        </div>
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 56 56" aria-hidden>
            <circle cx="28" cy="28" r="24" fill="none" className={accentSoftStroke} strokeWidth="5" />
            <motion.circle
              cx="28"
              cy="28"
              r="24"
              fill="none"
              className={accentStroke}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 24}
              initial={{ strokeDashoffset: 2 * Math.PI * 24 }}
              animate={{
                strokeDashoffset: 2 * Math.PI * 24 * (1 - percent / 100),
              }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </svg>
          <span className={cn('font-brand text-sm font-extrabold', accentText)}>{percent}%</span>
        </div>
      </div>

      <ul className="space-y-1.5">
        {shown.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={!item.action || !onItemAction}
              onClick={() => item.action && onItemAction?.(item.action)}
              className={cn(
                'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors disabled:cursor-default disabled:hover:bg-transparent focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                hoverClass,
              )}
            >
              <Circle className="h-4 w-4 shrink-0 text-i3" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-body text-sm font-semibold text-i0">
                  {t(item.labelKey)}
                </span>
                <span className="block font-body text-[11px] text-i2">{t(item.hintKey)}</span>
              </span>
              {item.action && onItemAction ? (
                <ChevronRight className="h-4 w-4 shrink-0 text-i3" aria-hidden />
              ) : null}
            </button>
          </li>
        ))}
      </ul>

      {!compact && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          {items
            .filter((item) => item.done)
            .slice(0, 4)
            .map((item) => (
              <span
                key={item.id}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-[10px] font-bold',
                  chipClass,
                )}
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden />
                {t(item.labelKey)}
              </span>
            ))}
        </div>
      )}

      {onContinue && (
        <Button
          type="button"
          variant={isHirer ? 'primary' : 'secondary'}
          size="sm"
          fullWidth
          className="mt-3"
          onClick={onContinue}
        >
          {t('completion.continue')}
        </Button>
      )}
    </motion.section>
  );
};

export default ProfileCompletionCard;
