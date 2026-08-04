/**
 * Home "Interests" preview — a single compact card summarising what the user
 * saved (jobs bookmarked / workers favorited). Tapping opens the full Saved
 * screen. Renders nothing when the collection is empty so Home stays clean.
 */

import { motion } from 'framer-motion';
import { Bookmark, ChevronRight } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fadeUp } from '../../lib/motion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { cn } from '../../lib/utils';
import { useSavedStore } from '../../store';
import type {
  SavedJobSnapshot,
  SavedWorkerSnapshot,
} from '../../lib/savedItemsAPI';

interface HomeSavedPreviewProps {
  isHirer: boolean;
  onOpenSaved: () => void;
}

export const HomeSavedPreview: React.FC<HomeSavedPreviewProps> = ({
  isHirer,
  onOpenSaved,
}) => {
  const { t } = useTranslation();
  const items = useSavedStore((s) => s.items);

  if (items.length === 0) return null;

  const preview = items.slice(0, 4);

  return (
    <motion.section variants={fadeUp}>
      <button
        type="button"
        onClick={onOpenSaved}
        className="flex w-full min-h-12 flex-col gap-2.5 rounded-[28px] border border-line bg-wh px-4 py-3.5 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              isHirer ? 'bg-a10 text-a50' : 'bg-d5 text-d60',
            )}
          >
            <Bookmark className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-bold text-i0">{t('home.savedTitle')}</p>
            <p className="font-body text-xs text-i2">
              {t('home.savedCount', { count: items.length })}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-i3" aria-hidden />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {preview.map((item) => {
            const label =
              item.type === 'job'
                ? (item.snapshot as SavedJobSnapshot).title
                : formatPublicDisplayName((item.snapshot as SavedWorkerSnapshot).name);
            return (
              <span
                key={item.id}
                className={cn(
                  'max-w-[46%] truncate rounded-full px-2.5 py-1 font-body text-[11px] font-bold',
                  item.type === 'job' ? 'bg-a10 text-a60' : 'bg-d5 text-d70',
                )}
              >
                {label}
              </span>
            );
          })}
        </div>
      </button>
    </motion.section>
  );
};

export default HomeSavedPreview;
