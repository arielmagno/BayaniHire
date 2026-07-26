/**
 * Branded screen header — Logo + optional subtitle + right actions
 */

import { ArrowLeft, Bell } from 'lucide-react';
import { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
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
  const { profile } = useAuth();
  const { unreadCount, openDrawer } = useNotifications();

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 pt-safe pb-3.5 font-body',
        dark ? 'bg-d90' : 'bg-wh border-b border-line',
        className,
      )}
    >
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Bumalik"
          className={cn(
            'w-11 h-11 rounded-full flex-shrink-0 flex items-center justify-center transition-colors',
            dark
              ? 'bg-wh/15 border border-wh/20 text-wh'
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
              dark ? 'text-wh/65' : 'text-i2',
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2.5 flex-shrink-0">
        {profile?.id && (
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open notifications"
            className={cn(
              'relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-150 active:scale-[0.97] border cursor-pointer focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              dark
                ? 'bg-wh/15 border-wh/20 text-wh hover:bg-wh/25'
                : 'bg-wh border-line text-i0 hover:bg-d5'
            )}
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neg px-1 text-xs font-bold text-wh ring-2 ring-wh animate-bounce-short">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        )}
        {right ? <div className="flex-shrink-0">{right}</div> : null}
      </div>
    </div>
  );
}
