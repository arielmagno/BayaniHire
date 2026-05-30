/**
 * BayaniHire Logo Components — Official 2026 Brand Mark
 * Hammer + Community mark (from brand asset suite)
 */

import type { FC } from 'react';
import { cn } from '../../lib/utils';

interface LogoBadgeProps {
  size?: number;
  variant?: 'dark' | 'light' | 'fire';
  className?: string;
}

const MARK_VIEWBOX = '0 0 100 100';

function MarkPaths({ variant }: { variant: 'dark' | 'light' | 'fire' }) {
  if (variant === 'light') {
    return (
      <>
        <circle cx="50" cy="50" r="48" fill="#EBF9F7" />
        <rect x="18" y="46" width="58" height="22" rx="5" fill="#12A898" />
        <rect x="44" y="62" width="13" height="28" rx="4.5" fill="#12A898" />
        <rect x="18" y="56" width="58" height="2" rx="1" fill="rgba(0,0,0,0.1)" />
        <circle cx="27" cy="30" r="7.5" fill="#22BFB0" />
        <path
          d="M19 44 Q27 37 35 44"
          stroke="#22BFB0"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="50" cy="24" r="8.5" fill="#0D8073" />
        <path
          d="M41 44 Q50 35 59 44"
          stroke="#0D8073"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="73" cy="30" r="7.5" fill="#22BFB0" />
        <path
          d="M65 44 Q73 37 81 44"
          stroke="#22BFB0"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M34 29 Q50 18 66 29"
          stroke="rgba(13,128,115,0.4)"
          strokeWidth="2"
          fill="none"
        />
        <circle cx="74" cy="57" r="5" fill="#F0A500" />
        <text x="74" y="60.5" textAnchor="middle" fill="white" fontSize="7" fontWeight="800">
          ★
        </text>
      </>
    );
  }

  if (variant === 'fire') {
    return (
      <>
        <circle cx="50" cy="50" r="48" fill="rgba(0,0,0,0.15)" />
        <rect x="18" y="46" width="58" height="22" rx="5" fill="white" />
        <rect x="44" y="62" width="13" height="28" rx="4.5" fill="white" />
        <rect x="18" y="56" width="58" height="2" rx="1" fill="rgba(0,0,0,0.08)" />
        <circle cx="27" cy="30" r="7.5" fill="rgba(255,255,255,0.8)" />
        <path
          d="M19 44 Q27 37 35 44"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="50" cy="24" r="8.5" fill="white" />
        <path
          d="M41 44 Q50 35 59 44"
          stroke="white"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="73" cy="30" r="7.5" fill="rgba(255,255,255,0.8)" />
        <path
          d="M65 44 Q73 37 81 44"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M34 29 Q50 18 66 29"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="2"
          fill="none"
        />
        <circle cx="74" cy="57" r="5" fill="#F0A500" />
        <text x="74" y="60.5" textAnchor="middle" fill="white" fontSize="7" fontWeight="800">
          ★
        </text>
      </>
    );
  }

  return (
    <>
      <circle cx="50" cy="50" r="48" fill="#0A5549" />
      <circle cx="50" cy="50" r="48" fill="url(#bh-logo-glow)" opacity="0.6" />
      <defs>
        <radialGradient id="bh-logo-glow" cx="35%" cy="25%">
          <stop offset="0%" stopColor="#22BFB0" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#042E29" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="18" y="46" width="58" height="22" rx="5" fill="white" />
      <rect x="44" y="62" width="13" height="28" rx="4.5" fill="white" />
      <rect x="18" y="56" width="58" height="2" rx="1" fill="rgba(0,0,0,0.12)" />
      <circle cx="27" cy="30" r="7.5" fill="#6DD4C9" />
      <path
        d="M19 44 Q27 37 35 44"
        stroke="#6DD4C9"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="50" cy="24" r="8.5" fill="white" />
      <path
        d="M41 44 Q50 35 59 44"
        stroke="white"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="73" cy="30" r="7.5" fill="#6DD4C9" />
      <path
        d="M65 44 Q73 37 81 44"
        stroke="#6DD4C9"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M34 29 Q50 18 66 29"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="74" cy="57" r="5" fill="#F0A500" />
      <text x="74" y="60.5" textAnchor="middle" fill="white" fontSize="7" fontWeight="800">
        ★
      </text>
    </>
  );
}

export const LogoBadge: FC<LogoBadgeProps> = ({
  size = 36,
  variant = 'dark',
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox={MARK_VIEWBOX}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden
    className={cn('flex-shrink-0', className)}
  >
    <title>BayaniHire</title>
    <MarkPaths variant={variant} />
  </svg>
);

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
  const bayaniColor = variant === 'white' ? 'text-wh' : 'text-d90';
  const accentColor = variant === 'white' ? 'text-g50' : 'text-a50';
  const taglineColor = variant === 'white' ? 'text-white/60' : 'text-i3';
  const badgeVariant = variant === 'white' ? 'fire' : 'dark';

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <LogoBadge size={size * 1.55} variant={badgeVariant} />
      {showWordmark && (
        <div className="min-w-0">
          <span
            className={cn(
              'font-brand font-extrabold tracking-[-0.04em] leading-none block truncate',
              bayaniColor,
            )}
            style={{ fontSize: size }}
          >
            Bayani<span className={accentColor}>Hire</span>
          </span>
          {showTagline && (
            <span
              className={cn(
                'font-body font-semibold uppercase tracking-[0.14em] leading-none mt-0.5 block',
                taglineColor,
              )}
              style={{ fontSize: Math.max(8, size * 0.38) }}
            >
              Ang Bayani ng Trabaho
            </span>
          )}
        </div>
      )}
    </div>
  );
};
