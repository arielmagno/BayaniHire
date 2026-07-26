import { AnimatePresence, motion } from 'framer-motion';
import { PanelRight, X } from 'lucide-react';
import React, { useMemo } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SOFT } from '../../lib/motion';
import { LogoBadge } from '../ui/Logo';
import {
  getShortcutsForRole,
  HOME_SHORTCUT_GROUP_KEYS,
  shortcutDescKey,
  shortcutIcon,
  shortcutLabelKey,
  type HomeShortcutGroup,
  type HomeShortcutId,
} from './homeShortcuts';

export interface HomeShortcutsSidebarProps {
  open: boolean;
  isHirer: boolean;
  onClose: () => void;
  onSelect: (id: HomeShortcutId) => void;
}

const GROUP_ORDER: HomeShortcutGroup[] = ['discover', 'work', 'trust', 'growth'];

export const HomeShortcutsSidebar: React.FC<HomeShortcutsSidebarProps> = ({
  open,
  isHirer,
  onClose,
  onSelect,
}) => {
  const { t } = useTranslation();

  const grouped = useMemo(() => {
    const roleShortcuts = getShortcutsForRole(isHirer);
    return GROUP_ORDER.map((group) => ({
      group,
      items: roleShortcuts.filter((s) => s.group === group),
    })).filter((section) => section.items.length > 0);
  }, [isHirer]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label={t('common.close')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] cursor-pointer bg-d90"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="home-shortcuts-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SOFT}
            data-presence="operational"
            className="fixed inset-y-0 right-0 z-[101] flex h-screen w-full max-w-[420px] flex-col border-l border-line bg-wh shadow-card"
          >
            <div className="shrink-0 border-b border-line bg-wh px-5 pb-4 pt-safe">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <LogoBadge size={36} />
                  <div>
                    <p className="font-body text-[11px] font-bold uppercase tracking-[0.24em] text-d60/70">
                      HireHero
                    </p>
                    <h2
                      id="home-shortcuts-title"
                      className="mt-1 flex items-center gap-2 font-brand text-[22px] font-black text-i0"
                    >
                      <PanelRight className="h-5 w-5 text-d60" aria-hidden />
                      {t('home.shortcuts.sidebarTitle')}
                    </h2>
                    <p className="mt-1 font-body text-sm text-i2">
                      {t('home.shortcuts.sidebarSubtitle')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-bg focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 pb-28">
              <div className="space-y-6">
                {grouped.map((section) => (
                  <section key={section.group}>
                    <h3 className="mb-2 px-1 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                      {t(HOME_SHORTCUT_GROUP_KEYS[section.group])}
                    </h3>
                    <ul className="space-y-2">
                      {section.items.map((item) => {
                        const Icon = shortcutIcon(item, isHirer);
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                onSelect(item.id);
                                onClose();
                              }}
                              className="flex min-h-11 w-full items-center gap-3 rounded-[20px] border border-line bg-wh px-3 py-3 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                            >
                              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                                <Icon className="h-5 w-5" aria-hidden />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-brand text-[15px] font-bold text-i0">
                                  {t(shortcutLabelKey(item, isHirer))}
                                </span>
                                <span className="mt-0.5 block font-body text-xs text-i2">
                                  {t(shortcutDescKey(item, isHirer))}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default HomeShortcutsSidebar;
