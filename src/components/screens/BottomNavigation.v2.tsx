/**
 * Bottom Navigation Component (V2 - Revamp 2026)
 *
 * 5-tab layout with center raised "Mag-Post" button
 * Taglish labels, familiar service marketplace UX
 */

import { Heart, Home, MessageCircle, Plus, User } from 'lucide-react';
import type { FC } from 'react';
import { cn } from '../../lib/utils';

type Tab = 'tahanan' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

interface BottomNavV2Props {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  messageCount?: number;
  className?: string;
}

const TABS = [
  { id: 'tahanan' as Tab, Icon: Home, label: 'Tahanan' },
  { id: 'mapa' as Tab, Icon: Heart, label: 'Swipe' },
  { id: 'mag-post' as Tab, Icon: Plus, label: 'Mag-Post', isCenter: true },
  { id: 'mensahe' as Tab, Icon: MessageCircle, label: 'Mensahe' },
  { id: 'profile' as Tab, Icon: User, label: 'Profile' },
];

export const BottomNavV2: FC<BottomNavV2Props> = ({
  active,
  onNavigate,
  messageCount = 0,
  className,
}) => {
  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 h-[68px] bg-white border-t border-line',
        'flex items-center z-50',
        className,
      )}
    >
      {TABS.map(({ id, Icon, label, isCenter }) => {
        const isActive = active === id;

        // Center "Mag-Post" button with special styling
        if (isCenter) {
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              aria-label={label}
              className="flex-1 flex flex-col items-center relative -top-4"
            >
              {/* Raised circular button */}
              <div
                className={cn(
                  'w-14 h-14 rounded-full shadow-[0_4px_16px_rgba(255,95,31,0.3)]',
                  'flex items-center justify-center transition-all',
                  'bg-gradient-to-br from-a50 to-a60',
                  'border-4 border-white',
                  'hover:scale-105 active:scale-95',
                )}
              >
                <Icon size={26} strokeWidth={2.5} className="text-white" />
              </div>
              <span className="font-body font-bold text-[9.5px] text-a50 mt-1 tracking-wide">
                {label}
              </span>
            </button>
          );
        }

        // Regular tabs
        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 relative
                       transition-transform active:scale-95"
          >
            {/* Active indicator bar */}
            {isActive && (
              <span
                className="absolute top-0 left-1/2 -translate-x-1/2
                           w-7 h-[3px] bg-d60 rounded-b-full"
              />
            )}

            <Icon
              size={20}
              strokeWidth={isActive ? 2 : 1.8}
              className={cn(
                'transition-all duration-200',
                isActive ? 'text-d60 scale-110' : 'text-i3',
              )}
            />
            <span
              className={cn(
                'font-body text-[9.5px] tracking-wide transition-colors duration-200',
                isActive ? 'font-bold text-d60' : 'font-medium text-i2',
              )}
            >
              {label}
            </span>

            {/* Unread badge for messages */}
            {id === 'mensahe' && messageCount > 0 && (
              <span
                className="absolute top-1.5 right-[calc(50%-20px)]
                           min-w-[16px] h-4 rounded-full bg-neg border-2 border-white
                           text-white font-body font-bold text-[9px]
                           flex items-center justify-center px-1"
              >
                {messageCount > 9 ? '9+' : messageCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
