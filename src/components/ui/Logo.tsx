/**
 * BayaniHire Logo Components (V2)
 *
 * Custom SVG logo with brand colors and optional wordmark
 */

import type { FC } from 'react';
import { cn } from '../../lib/utils';

interface LogoBadgeProps {
  size?: number;
}

/**
 * Logo Badge (Icon only)
 * Used in navigation, cards, and small spaces
 */
export const LogoBadge: FC<LogoBadgeProps> = ({ size = 36 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="BayaniHire logo"
  >
    {/* Badge background */}
    <rect width="40" height="40" rx="12" fill="#12A898" />

    {/* B — vertical bar */}
    <rect x="11" y="9" width="4" height="22" rx="2" fill="white" />

    {/* B — top bump */}
    <path d="M15 9H22C24.2 9 26 10.8 26 13C26 15.2 24.2 17 22 17H15V9Z" fill="white" />
    <path d="M15 11H21.5C22.9 11 24 12.1 24 13.5C24 14.1 23.7 14.6 23.3 15H15V11Z" fill="#12A898" />

    {/* B — bottom bump */}
    <path d="M15 17H22.5C25 17 27 19 27 21.5C27 24 25 26 22.5 26H15V17Z" fill="white" />
    <path
      d="M15 19.5H22C23.4 19.5 24.5 20.6 24.5 22C24.5 23.4 23.4 24.5 22 24.5H15V19.5Z"
      fill="#12A898"
    />

    {/* Apoy accent — verification/trust dot */}
    <circle cx="31" cy="10" r="6" fill="#FF5F1F" />
    <path
      d="M28.5 10L30.3 11.8L33.5 8"
      stroke="white"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  variant?: 'color' | 'white' | 'dark';
  className?: string;
}

/**
 * Full Logo with Wordmark
 * Used in headers, splash screens, and branding
 */
export const Logo: FC<LogoProps> = ({
  size = 22,
  showWordmark = true,
  variant = 'color',
  className,
}) => {
  const textColor = variant === 'white' ? 'text-white' : 'text-i0';
  const accentColor = variant === 'white' ? 'text-a30' : 'text-a50';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoBadge size={size * 1.6} />
      {showWordmark && (
        <span
          className={cn('font-brand font-bold tracking-[-0.04em] leading-none', textColor)}
          style={{ fontSize: size }}
        >
          Bayani<span className={accentColor}>Hire</span>
        </span>
      )}
    </div>
  );
};
