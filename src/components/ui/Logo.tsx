/**
 * HireHero Logo — Match Handshake brand mark
 * Uses the approved artwork (light + dark skintone handshake + hard hat).
 */

import { type FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';

/** Approved mark extracted from brand/logo-concepts/hirehero-logo-option-4-match-handshake.png */
export const HIREHERO_MARK_SRC = '/brand/hirehero-mark-512.png';

interface LogoBadgeProps {
  size?: number;
  /** Kept for API compatibility; mark artwork is identical across variants. */
  variant?: 'dark' | 'light' | 'fire';
  className?: string;
}

export const LogoBadge: FC<LogoBadgeProps> = ({ size = 36, className }) => {
  return (
    <img
      src={HIREHERO_MARK_SRC}
      width={size}
      height={size}
      alt=""
      aria-hidden
      draggable={false}
      className={cn('flex-shrink-0 select-none object-contain', className)}
      style={{ width: size, height: size }}
    />
  );
};

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  variant?: 'color' | 'white' | 'dark';
  className?: string;
}

export const Logo: FC<LogoProps> = ({
  size = 22,
  showWordmark = true,
  showTagline = false,
  variant = 'color',
  className,
}) => {
  const { t } = useTranslation();
  const inkColor = variant === 'white' ? 'text-wh' : 'text-d90';
  const accentColor = variant === 'white' ? 'text-g30' : 'text-a50';
  const taglineColor = variant === 'white' ? 'text-white/60' : 'text-i3';

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <LogoBadge size={size * 1.55} />
      {showWordmark && (
        <div className="min-w-0">
          <span
            className={cn(
              'font-brand font-extrabold tracking-[-0.04em] leading-none block truncate',
              inkColor,
            )}
            style={{ fontSize: size }}
          >
            Hire<span className={accentColor}>Hero</span>
          </span>
          {showTagline && (
            <span
              className={cn(
                'font-body font-semibold uppercase tracking-[0.14em] leading-none mt-0.5 block',
                taglineColor,
              )}
              style={{ fontSize: Math.max(8, size * 0.38) }}
            >
              {t('brand.tagline')}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
