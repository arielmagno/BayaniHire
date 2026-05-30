/**
 * Branded screen header — Logo + optional subtitle + right actions
 */

import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Logo } from './Logo';

interface BrandScreenHeaderProps {
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  dark?: boolean;
  className?: string;
}

export function BrandScreenHeader({
  subtitle,
  onBack,
  right,
  dark = false,
  className,
}: BrandScreenHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3.5',
        dark ? 'bg-gradient-to-b from-d90 to-d80' : 'bg-wh border-b border-line',
        className,
      )}
    >
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Bumalik"
          className={cn(
            'w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center transition-colors',
            dark
              ? 'bg-white/15 border border-white/20 text-wh'
              : 'bg-wh border border-line text-i0 hover:bg-d5',
          )}
        >
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
      ) : null}

      <div className="flex-1 min-w-0">
        <Logo
          size={20}
          showWordmark
          showTagline={false}
          variant={dark ? 'white' : 'color'}
        />
        {subtitle ? (
          <p
            className={cn(
              'font-body text-xs font-medium mt-0.5 truncate',
              dark ? 'text-white/65' : 'text-i2',
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      {right ? <div className="flex-shrink-0">{right}</div> : null}
    </div>
  );
}
