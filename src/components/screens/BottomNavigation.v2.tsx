/**
 * Bottom Navigation Component (V2 — Brand 2026)
 *
 * 5-tab layout with centre raised "Mag-Post" Apoy CTA.
 * Glass-morphic background, spring-animated active indicator,
 * safe-area-inset padding for modern iOS/Android devices.
 */

import { motion, AnimatePresence } from 'framer-motion';
import { Handshake, Home, MessageCircle, Plus, User, Wrench } from 'lucide-react';
import type { FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';

type Tab = 'home' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

export type BottomNavCenterMode = 'hirer' | 'worker';

interface BottomNavV2Props {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  messageCount?: number;
  /** Hirer: center = Mag-Post (job). Worker: center = Alok (skill offering). */
  centerMode?: BottomNavCenterMode;
  className?: string;
  /** When set (e.g. peeking a non-matched profile), Mensahe tab is inactive. */
  mensaheDisabled?: boolean;
  onMensaheBlocked?: () => void;
}

export const BottomNavV2: FC<BottomNavV2Props> = ({
  active,
  onNavigate,
  messageCount = 0,
  centerMode = 'hirer',
  className,
  mensaheDisabled = false,
  onMensaheBlocked,
}) => {
  const { t } = useTranslation();
  const center =
    centerMode === 'worker'
      ? { id: 'mag-post' as Tab, Icon: Wrench, label: t('nav.publishService'), isCenter: true }
      : { id: 'mag-post' as Tab, Icon: Plus, label: t('nav.post'), isCenter: true };
  const TABS = [
    { id: 'home' as Tab, Icon: Home, label: t('nav.home') },
    { id: 'mapa' as Tab, Icon: Handshake, label: t('nav.swipe') },
    center,
    { id: 'mensahe' as Tab, Icon: MessageCircle, label: t('nav.messages') },
    { id: 'profile' as Tab, Icon: User, label: t('nav.profile') },
  ];

  return (
    <nav
      data-presence="operational"
      aria-label="HireHero primary navigation"
      className={cn(
        'fixed bottom-0 left-0 right-0 z-50',
        'bg-wh border-t border-line',
        'flex items-center',
        'shadow-nav',
        'font-body',
        className,
      )}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', minHeight: '68px' }}
    >
      {TABS.map((tab) => {
        const { id, Icon, label } = tab;
        const isCenter = 'isCenter' in tab && tab.isCenter === true;
        const isActive = active === id;

        // Centre "Mag-Post" — raised Apoy button
        if (isCenter) {
          return (
            <motion.button
              key={id}
              onClick={() => onNavigate(id)}
              aria-label={label}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              className="flex-1 flex flex-col items-center relative"
              style={{ marginTop: '-24px' }}
            >
              <motion.div
                animate={isActive ? { scale: 1.08 } : { scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className={cn(
                  'w-14 h-14 rounded-full',
                  'flex items-center justify-center',
                  'bg-a50',
                  'border-[3px] border-wh',
                  'shadow-apoy',
                )}
              >
                <Icon size={26} strokeWidth={2.8} className="text-wh" />
              </motion.div>
              <span className="font-body font-bold text-[9.5px] text-a50 mt-1 tracking-wide">
                {label}
              </span>
            </motion.button>
          );
        }

        if (id === 'mensahe' && mensaheDisabled) {
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => onMensaheBlocked?.()}
              aria-label={label}
              aria-disabled
              whileTap={{ scale: 0.93 }}
              className="flex-1 flex flex-col items-center gap-0.5 py-3 relative min-h-[48px] justify-center opacity-45"
            >
              <Icon size={22} strokeWidth={1.8} className="text-i3" />
              <span className="font-body text-[9.5px] tracking-wide font-medium text-i3">{label}</span>
            </motion.button>
          );
        }

        // Regular tab
        return (
          <motion.button
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="flex-1 flex flex-col items-center gap-0.5 py-3 relative min-h-[48px] justify-center"
          >
            {/* Animated active pill */}
            <AnimatePresence>
              {isActive && (
                <motion.span
                  layoutId="nav-indicator"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 28 }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] bg-d60 rounded-b-full"
                />
              )}
            </AnimatePresence>

            <motion.div
              animate={isActive ? { scale: 1.12, y: -1 } : { scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.2 : 1.8}
                className={cn(
                  'transition-colors duration-200',
                  isActive ? 'text-d60' : 'text-i3',
                )}
              />
            </motion.div>
            <span
              className={cn(
                'font-body text-[9.5px] tracking-wide transition-colors duration-200',
                isActive ? 'font-bold text-d60' : 'font-medium text-i3',
              )}
            >
              {label}
            </span>

            {/* Unread badge for messages */}
            {id === 'mensahe' && messageCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-2 right-[calc(50%-18px)]
                           min-w-[16px] h-4 rounded-full bg-neg border-2 border-wh
                           text-wh font-body font-bold text-[9.5px]
                           flex items-center justify-center px-1"
              >
                {messageCount > 9 ? '9+' : messageCount}
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </nav>
  );
};
