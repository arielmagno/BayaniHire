/**
 * Bottom Navigation Component (V2)
 *
 * Redesigned bottom navigation with new styling
 */

import { Map, MessageCircle, User, Zap } from 'lucide-react';
import type { FC } from 'react';
import { cn } from '../../lib/utils';

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile';

interface BottomNavV2Props {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  matchCount?: number;
  className?: string;
}

const TABS = [
  { id: 'for-you' as Tab, Icon: Zap, label: 'Para Sa Iyo' },
  { id: 'komunidad' as Tab, Icon: Map, label: 'Komunidad' },
  { id: 'matches' as Tab, Icon: MessageCircle, label: 'Matches' },
  { id: 'profile' as Tab, Icon: User, label: 'Profile' },
];

export const BottomNavV2: FC<BottomNavV2Props> = ({
  active,
  onNavigate,
  matchCount = 0,
  className,
}) => {
  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 h-[68px] bg-white border-t border-[#E2DDD8]',
        'flex items-center z-50',
        className,
      )}
    >
      {TABS.map(({ id, Icon, label }) => {
        const isActive = active === id;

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
                           w-7 h-[3px] bg-[#12A898] rounded-b-full"
              />
            )}

            <Icon
              size={20}
              strokeWidth={isActive ? 2 : 1.8}
              className={cn(
                'transition-all duration-200',
                isActive ? 'text-[#12A898] scale-110' : 'text-[#B5AFA8]',
              )}
            />
            <span
              className={cn(
                'font-body text-[9.5px] tracking-wide transition-colors duration-200',
                isActive ? 'font-bold text-[#12A898]' : 'font-medium text-[#7A6E63]',
              )}
            >
              {label}
            </span>

            {/* Unread badge */}
            {id === 'matches' && matchCount > 0 && (
              <span
                className="absolute top-1.5 right-[calc(50%-20px)]
                           min-w-[16px] h-4 rounded-full bg-[#D93025] border-2 border-white
                           text-white font-body font-bold text-[9px]
                           flex items-center justify-center px-1"
              >
                {matchCount > 9 ? '9+' : matchCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
