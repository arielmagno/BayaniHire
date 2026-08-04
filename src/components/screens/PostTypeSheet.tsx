/**
 * PostTypeSheet — the center Apoy FAB chooser.
 *
 * Replaces the old "FAB routes straight to a form" behaviour with an honest
 * three-way choice that works for dual-role users without switching modes:
 *   • Mag-post ng Trabaho  (client — I need help)
 *   • Mag-alok ng Skill    (worker — I have a skill)
 *   • Urgent Job / Pasabog (broadcast — right now)
 *
 * Presentation mirrors UpgradeSheet (half-open sheet, Dagat scrim, spring).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Megaphone, Wrench, Zap } from 'lucide-react';
import type { FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { TranslationKey } from '../../locales/translations';
import { SHEET_TRANSITION, UI_TRANSITION } from '../../lib/motion';
import { cn } from '../../lib/utils';

interface PostTypeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onPostJob: () => void;
  onOfferSkill: () => void;
  onUrgent: () => void;
}

interface PostOption {
  id: 'job' | 'skill' | 'urgent';
  Icon: typeof Wrench;
  eyebrowKey: TranslationKey;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  tone: 'client' | 'worker' | 'urgent';
}

const OPTIONS: PostOption[] = [
  {
    id: 'job',
    Icon: Megaphone,
    eyebrowKey: 'post.jobEyebrow',
    titleKey: 'post.job',
    descKey: 'post.jobDesc',
    tone: 'client',
  },
  {
    id: 'skill',
    Icon: Wrench,
    eyebrowKey: 'post.skillEyebrow',
    titleKey: 'post.skill',
    descKey: 'post.skillDesc',
    tone: 'worker',
  },
  {
    id: 'urgent',
    Icon: Zap,
    eyebrowKey: 'post.urgentEyebrow',
    titleKey: 'post.urgent',
    descKey: 'post.urgentDesc',
    tone: 'urgent',
  },
];

const TONE: Record<PostOption['tone'], { chip: string; hover: string; eyebrow: string }> = {
  client: { chip: 'bg-a10 text-a50', hover: 'hover:border-a50 hover:bg-a10/60', eyebrow: 'text-a60' },
  worker: { chip: 'bg-d5 text-d60', hover: 'hover:border-d60 hover:bg-d5/70', eyebrow: 'text-d60' },
  urgent: { chip: 'bg-a10 text-a50', hover: 'hover:border-a30 hover:bg-a10/60', eyebrow: 'text-g50' },
};

export const PostTypeSheet: FC<PostTypeSheetProps> = ({
  isOpen,
  onClose,
  onPostJob,
  onOfferSkill,
  onUrgent,
}) => {
  const { t } = useTranslation();

  const handlers: Record<PostOption['id'], () => void> = {
    job: onPostJob,
    skill: onOfferSkill,
    urgent: onUrgent,
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[130] flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={UI_TRANSITION}
        >
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="absolute inset-0 bg-d90/50 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('post.sheetTitle')}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_TRANSITION}
            className="relative rounded-t-[26px] bg-wh px-5 pb-[calc(env(safe-area-inset-bottom,0px)+22px)] pt-3 shadow-toast"
          >
            <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-line" />
            <h2 className="text-center font-brand text-xl font-extrabold tracking-tight text-i0">
              {t('post.sheetTitle')}
            </h2>
            <p className="mb-4 text-center font-body text-sm font-semibold text-i2">
              {t('post.sheetSubtitle')}
            </p>

            <div className="flex flex-col gap-2.5">
              {OPTIONS.map(({ id, Icon, eyebrowKey, titleKey, descKey, tone }) => {
                const toneCls = TONE[tone];
                return (
                  <motion.button
                    key={id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose();
                      handlers[id]();
                    }}
                    className={cn(
                      'flex items-center gap-3.5 rounded-2xl border border-line bg-wh p-4 text-left transition-colors',
                      toneCls.hover,
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                        toneCls.chip,
                      )}
                    >
                      <Icon className="h-6 w-6" strokeWidth={2.4} aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          'block font-body text-[10.5px] font-extrabold uppercase tracking-[0.12em]',
                          toneCls.eyebrow,
                        )}
                      >
                        {t(eyebrowKey)}
                      </span>
                      <span className="block font-brand text-[15.5px] font-extrabold text-i0">
                        {t(titleKey)}
                      </span>
                      <span className="block font-body text-xs font-medium text-i2">
                        {t(descKey)}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PostTypeSheet;
