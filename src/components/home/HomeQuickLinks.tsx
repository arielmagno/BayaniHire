import { motion } from 'framer-motion';
import { PanelRight } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fadeUp } from '../../lib/motion';
import { cn } from '../../lib/utils';
import {
  getPinnedShortcuts,
  shortcutIcon,
  shortcutLabelKey,
  type HomeShortcutId,
} from './homeShortcuts';

export interface HomeQuickLinksProps {
  isHirer: boolean;
  onOpenAll: () => void;
  onSelect: (id: HomeShortcutId) => void;
}

export const HomeQuickLinks: React.FC<HomeQuickLinksProps> = ({
  isHirer,
  onOpenAll,
  onSelect,
}) => {
  const { t } = useTranslation();
  const pinned = getPinnedShortcuts(isHirer);
  const accentText = isHirer ? 'text-a60' : 'text-d60';
  const accentSoft = isHirer ? 'bg-a10 text-a60 hover:bg-a20/60' : 'bg-d5 text-d60 hover:bg-d10/70';
  const iconChip = isHirer ? 'bg-a10 text-a60' : 'bg-d5 text-d60';
  const tileHover = isHirer ? 'hover:bg-a10' : 'hover:bg-d5';

  return (
    <motion.section variants={fadeUp} data-tour="home-quick-links">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-brand text-base font-bold text-i0">{t('home.shortcuts.heading')}</h2>
        <button
          type="button"
          onClick={onOpenAll}
          className={cn(
            'flex min-h-11 items-center gap-1.5 rounded-xl px-2 font-body text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
            accentText,
            isHirer ? 'hover:bg-a10' : 'hover:bg-d5',
          )}
        >
          <PanelRight className="h-4 w-4" aria-hidden />
          {t('home.shortcuts.viewAll')}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {pinned.map((item) => {
          const Icon = shortcutIcon(item, isHirer);
          const label = t(shortcutLabelKey(item, isHirer));
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelect(item.id)}
              aria-label={label}
              className={cn(
                'flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[20px] border border-line bg-wh px-1.5 py-2.5 text-center shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                tileHover,
              )}
            >
              <span
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl',
                  iconChip,
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="line-clamp-2 font-body text-[10px] font-bold leading-tight text-i1">
                {label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
};

export default HomeQuickLinks;
