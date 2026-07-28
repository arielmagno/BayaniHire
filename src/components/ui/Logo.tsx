/**
 * HireHero Logo — "Kapít" brand mark
 * Interlocking H: two stems (worker + client) locked by two crossbars.
 * Vector, no raster asset. Replaces the stock-clipart handshake PNG.
 */

import { type FC, useId } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';

type MarkVariant = 'color' | 'white' | 'reverse' | 'mono' | 'mono-white' | 'dagat';

const MARK_INK: Record<MarkVariant, [string, string]> = {
  color: ['#0D8073', '#E54D0D'],
  white: ['#FFFFFF', '#FF7A45'],
  reverse: ['#FFFFFF', '#FFD4C2'],
  mono: ['#1A1209', '#1A1209'],
  'mono-white': ['#FFFFFF', '#FFFFFF'],
  /** Full Dagat mark — use on Apoy / orange surfaces for contrast */
  dagat: ['#042E29', '#0D8073'],
};

interface LogoBadgeProps {
  size?: number;
  /** 'mono' / 'mono-white' add the weave gap so the grip reads in one colour. */
  variant?: MarkVariant;
  className?: string;
}

export const LogoBadge: FC<LogoBadgeProps> = ({ size = 36, variant = 'color', className }) => {
  const maskId = useId();
  const [a, b] = MARK_INK[variant];
  const weave = variant === 'mono' || variant === 'mono-white';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn('flex-shrink-0 select-none', className)}
      style={{ width: size, height: size }}
    >
      {weave && (
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <rect x="23" y="27" width="30" height="17" rx="8.5" fill="#000" />
        </mask>
      )}
      <rect x="44" y="10" width="12" height="44" rx="6" fill={b} />
      <rect x="26" y="30" width="24" height="11" rx="5.5" fill={b} />
      <g mask={weave ? `url(#${maskId})` : undefined}>
        <rect x="8" y="10" width="12" height="44" rx="6" fill={a} />
        <rect x="14" y="23" width="24" height="11" rx="5.5" fill={a} />
      </g>
    </svg>
  );
};

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  /**
   * - color: default on light
   * - white: on Dagat / dark shells
   * - on-apoy: full Dagat green wordmark + mark (contrast on Apoy orange)
   * - dark / mono: utility
   */
  variant?: 'color' | 'white' | 'dark' | 'mono' | 'on-apoy';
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
  const onDark = variant === 'white';
  const onApoy = variant === 'on-apoy';
  const inkColor = onApoy ? 'text-d90' : onDark ? 'text-wh' : 'text-d90';
  const accentColor = onApoy ? 'text-d60' : onDark ? 'text-a40' : 'text-a50';
  const taglineColor = onDark ? 'text-wh/60' : onApoy ? 'text-d70/80' : 'text-i2';
  const markVariant: MarkVariant =
    variant === 'white'
      ? 'white'
      : variant === 'mono'
        ? 'mono'
        : variant === 'on-apoy'
          ? 'dagat'
          : 'color';

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <LogoBadge size={size * 1.55} variant={markVariant} />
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
