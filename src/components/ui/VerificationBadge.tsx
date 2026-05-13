/**
 * Verification Badge Component (V2)
 *
 * Displays verification tier badges for users
 */

import type { FC } from 'react';
import { Shield, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

const TIERS = {
  1: { label: 'Verified', color: 'bg-d50', borderColor: 'border-d50' },
  2: { label: 'ID Verified', color: 'bg-d60', borderColor: 'border-d60' },
  3: { label: 'Certified Pro', color: 'bg-d70', borderColor: 'border-d70' },
  4: { label: 'Fully Verified', color: 'bg-d80', borderColor: 'border-d80' },
} as const;

interface VerificationBadgeProps {
  tier: 1 | 2 | 3 | 4;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

/**
 * Verification Badge
 * Shows user's verification tier with shield icon
 */
export const VerificationBadge: FC<VerificationBadgeProps> = ({
  tier,
  size = 'sm',
  showLabel = true,
  className,
}) => {
  const { label, color, borderColor } = TIERS[tier];

  const sizeClasses = {
    sm: 'text-[9.5px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  const iconSize = {
    sm: 10,
    md: 12,
    lg: 14,
  };

  if (!showLabel) {
    // Icon only mode
    return (
      <div
        className={cn(
          'inline-flex items-center justify-center rounded-full',
          color,
          size === 'sm' ? 'w-5 h-5' : size === 'md' ? 'w-6 h-6' : 'w-7 h-7',
          className,
        )}
      >
        <ShieldCheck size={iconSize[size]} strokeWidth={2.5} className="text-white" />
      </div>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-white rounded-full font-body font-semibold',
        color,
        sizeClasses[size],
        className,
      )}
    >
      <ShieldCheck size={iconSize[size]} strokeWidth={2.5} />
      {label}
    </span>
  );
};

interface VerificationCheckmarkProps {
  tier: 1 | 2 | 3 | 4;
  size?: number;
  className?: string;
}

/**
 * Simple Verification Checkmark
 * Used inline next to names
 */
export const VerificationCheckmark: FC<VerificationCheckmarkProps> = ({
  tier,
  size = 14,
  className,
}) => {
  const { color } = TIERS[tier];
  const bgColor = color.replace('bg-', '');

  return (
    <ShieldCheck
      size={size}
      strokeWidth={2.5}
      className={cn(className)}
      style={{ color: `var(--color-${bgColor})` }}
    />
  );
};

interface VerificationLevelProps {
  tier: 1 | 2 | 3 | 4;
  className?: string;
}

/**
 * Verification Level Indicator
 * Shows progress bars for verification completion
 */
export const VerificationLevel: FC<VerificationLevelProps> = ({ tier, className }) => {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between">
        <span className="font-body font-semibold text-sm text-i0">Verification Level {tier}</span>
        <VerificationBadge tier={tier} size="sm" />
      </div>

      {/* Progress bars */}
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              level <= tier ? 'bg-d60' : 'bg-line',
            )}
          />
        ))}
      </div>

      <p className="font-body text-xs text-i2">
        {tier === 1 && 'Basic verification complete'}
        {tier === 2 && 'Government ID verified'}
        {tier === 3 && 'Professional certifications verified'}
        {tier === 4 && 'Fully verified with background check'}
      </p>
    </div>
  );
};
