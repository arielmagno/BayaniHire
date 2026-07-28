import { Capacitor } from '@capacitor/core';
import { LayoutGroup, motion } from 'framer-motion';
import { UserRound, Wrench } from 'lucide-react';
import React, { useId } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SNAPPY } from '../../lib/motion';
import { cn } from '../../lib/utils';

export type UserMode = 'client' | 'worker';

interface ModeToggleProps {
  currentMode: UserMode;
  onChange: (mode: UserMode) => void;
  className?: string;
}

async function lightHaptic() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    if (!Capacitor.isPluginAvailable('Haptics')) return;
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    /* ignore */
  }
}

/**
 * Shared Client → Worker role switcher (Home + Profile).
 * Sliding pill + spring — Client = light Apoy, Worker = solid Dagat.
 */
export const ModeToggle: React.FC<ModeToggleProps> = ({
  currentMode,
  onChange,
  className = '',
}) => {
  const { t } = useTranslation();
  const pillId = useId();

  const select = (mode: UserMode) => {
    if (mode === currentMode) return;
    void lightHaptic();
    onChange(mode);
  };

  return (
    <LayoutGroup id={pillId}>
      <div
        className={cn(
          'inline-flex w-full items-center gap-1 rounded-full border border-line bg-bg p-1 font-body',
          className,
        )}
        role="tablist"
        aria-label={t('profile.roleSwitchLabel')}
      >
        <motion.button
          type="button"
          role="tab"
          aria-selected={currentMode === 'client'}
          whileTap={{ scale: 0.97 }}
          onClick={() => select('client')}
          className={cn(
            'relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
            currentMode === 'client' ? 'text-a60' : 'text-i2 hover:text-a60',
          )}
        >
          {currentMode === 'client' ? (
            <motion.span
              layoutId={`${pillId}-pill`}
              className="absolute inset-0 rounded-full border border-a30/50 bg-a20 shadow-sm"
              transition={SPRING_SNAPPY}
              aria-hidden
            />
          ) : null}
          <UserRound className="relative z-10 h-4 w-4" aria-hidden />
          <span className="relative z-10">{t('mode.hire')}</span>
        </motion.button>

        <motion.button
          type="button"
          role="tab"
          aria-selected={currentMode === 'worker'}
          whileTap={{ scale: 0.97 }}
          onClick={() => select('worker')}
          className={cn(
            'relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
            currentMode === 'worker' ? 'text-wh' : 'text-i2 hover:text-d70',
          )}
        >
          {currentMode === 'worker' ? (
            <motion.span
              layoutId={`${pillId}-pill`}
              className="absolute inset-0 rounded-full border border-d70 bg-d60 shadow-sm"
              transition={SPRING_SNAPPY}
              aria-hidden
            />
          ) : null}
          <Wrench className="relative z-10 h-4 w-4" aria-hidden />
          <span className="relative z-10">{t('mode.offer')}</span>
        </motion.button>
      </div>
    </LayoutGroup>
  );
};
