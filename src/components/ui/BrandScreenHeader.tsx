/**
 * Branded screen header — Logo + optional subtitle + right actions
 */

import { ArrowLeft, Bell } from 'lucide-react';
import { ReactNode, useState, useEffect } from 'react';
import { cn } from '../../lib/utils';
import { Logo } from './Logo';
import { useAuth } from '../../context/AuthContext';
import { subscribeToNotifications } from '../../lib/notificationAPI';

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
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!profile?.id) {
      setUnreadCount(0);
      return;
    }
    const unsubscribe = subscribeToNotifications(profile.id, (notifications) => {
      const unread = notifications.filter((n) => !n.isRead).length;
      setUnreadCount(unread);
    });
    return unsubscribe;
  }, [profile?.id]);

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

      <div className="flex items-center gap-2.5 flex-shrink-0">
        {profile?.id && (
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('open-notifications'));
            }}
            aria-label="Open notifications"
            className={cn(
              'relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 border cursor-pointer',
              dark
                ? 'bg-white/15 border-white/20 text-wh hover:bg-white/25'
                : 'bg-wh border-line text-i0 hover:bg-d5'
            )}
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neg px-1 text-[10px] font-bold text-white ring-2 ring-white animate-bounce-short">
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
