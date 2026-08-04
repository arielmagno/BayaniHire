/**
 * Bottom Navigation Component (V2 — Brand 2026)
 *
 * 5-tab layout with raised centre CTA.
 * Client (hirer): Apoy orange accents + Hire Worker.
 * Worker: Dagat accents + Sell Service.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Home, MessageCircle, Plus, Search, User, Wrench } from 'lucide-react';
import type { FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { hapticSelection } from '../../lib/haptics';
import { navTapScale, SPRING_SNAPPY, tapScale } from '../../lib/motion';
import { cn } from '../../lib/utils';

type Tab = 'home' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

export type BottomNavCenterMode = 'hirer' | 'worker';

interface BottomNavV2Props {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  messageCount?: number;
  /** Hirer: center = Hire Worker (job). Worker: center = Sell Service. */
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
  const handleNavigate = (tab: Tab) => {
    if (tab !== active) void hapticSelection(); // native tab-switch feedback
    onNavigate(tab);
  };
  const isWorker = centerMode === 'worker';
  const accentText = isWorker ? 'text-d60' : 'text-a50';
  const accentBg = isWorker ? 'bg-d60' : 'bg-a50';
  const accentShadow = isWorker ? 'shadow-sm' : 'shadow-apoy';

  const center =
    isWorker
      ? { id: 'mag-post' as Tab, Icon: Wrench, label: t('nav.publishService'), isCenter: true }
      : { id: 'mag-post' as Tab, Icon: Plus, label: t('nav.post'), isCenter: true };
  const TABS = [
    { id: 'home' as Tab, Icon: Home, label: t('nav.home') },
    { id: 'mapa' as Tab, Icon: Search, label: t('nav.hanap') },
    center,
    { id: 'mensahe' as Tab, Icon: MessageCircle, label: t('nav.messages') },
    { id: 'profile' as Tab, Icon: User, label: t('nav.profile') },
  ];

  return (
    <nav
      aria-label="HireHero primary navigation"
      data-nav-role={isWorker ? 'worker' : 'client'}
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

        if (isCenter) {
          return (
            <motion.button
              key={id}
              onClick={() => handleNavigate(id)}
              data-haptic="off"
              aria-label={label}
              data-tour={
                id === 'mag-post'
                  ? 'nav-post'
                  : id === 'mapa'
                    ? 'nav-swipe'
                    : id === 'home'
                      ? 'nav-home'
                      : id === 'mensahe'
                        ? 'nav-messages'
                        : id === 'profile'
                          ? 'nav-profile'
                          : undefined
              }
              whileTap={tapScale}
              transition={SPRING_SNAPPY}
              className="flex-1 flex flex-col items-center relative"
              style={{ marginTop: '-24px' }}
            >
              <motion.div
                animate={isActive ? { scale: 1.06 } : { scale: 1 }}
                transition={SPRING_SNAPPY}
                className={cn(
                  'w-14 h-14 rounded-full',
                  'flex items-center justify-center',
                  accentBg,
                  'border-[3px] border-wh',
                  accentShadow,
                )}
              >
                <Icon size={26} strokeWidth={2.8} className="text-wh" />
              </motion.div>
              <span className={cn('font-body font-bold text-[9.5px] mt-1 tracking-wide', accentText)}>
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
              whileTap={navTapScale}
              className="flex-1 flex flex-col items-center gap-0.5 py-3 relative min-h-[48px] justify-center opacity-45"
            >
              <Icon size={22} strokeWidth={1.8} className="text-i3" />
              <span className="font-body text-[9.5px] tracking-wide font-medium text-i3">{label}</span>
            </motion.button>
          );
        }

        return (
          <motion.button
            key={id}
            onClick={() => handleNavigate(id)}
            data-haptic="off"
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            data-tour={
              id === 'mapa'
                ? 'nav-swipe'
                : id === 'home'
                  ? 'nav-home'
                  : id === 'mensahe'
                    ? 'nav-messages'
                    : id === 'profile'
                      ? 'nav-profile'
                      : undefined
            }
            whileTap={navTapScale}
            transition={SPRING_SNAPPY}
            className="flex-1 flex flex-col items-center gap-0.5 py-3 relative min-h-[48px] justify-center"
          >
            <AnimatePresence>
              {isActive && (
                <motion.span
                  layoutId="nav-indicator"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 28 }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    'absolute top-0 left-1/2 -translate-x-1/2 h-[3px] rounded-b-full',
                    accentBg,
                  )}
                />
              )}
            </AnimatePresence>

            <motion.div
              animate={isActive ? { scale: 1.1, y: -1 } : { scale: 1, y: 0 }}
              transition={SPRING_SNAPPY}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.2 : 1.8}
                className={cn(
                  'transition-colors duration-200',
                  isActive ? accentText : 'text-i3',
                )}
              />
            </motion.div>
            <span
              className={cn(
                'font-body text-[9.5px] tracking-wide transition-colors duration-200',
                isActive ? cn('font-bold', accentText) : 'font-medium text-i3',
              )}
            >
              {label}
            </span>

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
