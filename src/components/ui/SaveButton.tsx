/**
 * SaveButton — one toggle for the whole "Interests" feature.
 *
 * Workers get a Heart (favorite), jobs get a Bookmark (saved/interested). Both
 * write to the Firestore-synced saved store and confirm with a toast. Used on
 * Home cards, the nearby preview sheet, and detail screens so the save gesture
 * and wording stay identical everywhere.
 */

import { Bookmark, Heart } from 'lucide-react';
import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { hapticMedium, hapticSuccess } from '../../lib/haptics';
import { cn } from '../../lib/utils';
import type { JobPosting, UserProfile } from '../../types/matching';
import { useIsJobSaved, useIsWorkerSaved, useSavedStore } from '../../store';
import { useApoyToast, useErrorToast, useInfoToast } from './Toast';

type SaveTarget =
  | { kind: 'job'; job: JobPosting }
  | { kind: 'worker'; worker: UserProfile };

interface SaveButtonProps {
  target: SaveTarget;
  /** 'overlay' floats on imagery (white pill); 'plain' sits inline on a surface. */
  variant?: 'overlay' | 'plain';
  size?: 'sm' | 'md';
  className?: string;
  /** Called instead of saving when there's no signed-in user (e.g. guests). */
  onRequireAuth?: () => void;
}

export const SaveButton: FC<SaveButtonProps> = ({
  target,
  variant = 'overlay',
  size = 'md',
  className,
  onRequireAuth,
}) => {
  const { t } = useTranslation();
  const apoyToast = useApoyToast();
  const infoToast = useInfoToast();
  const errorToast = useErrorToast();
  const uid = useSavedStore((s) => s._uid);
  const toggleJob = useSavedStore((s) => s.toggleJob);
  const toggleWorker = useSavedStore((s) => s.toggleWorker);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(false);

  const isJob = target.kind === 'job';
  const refId = isJob ? target.job.id : target.worker.id;
  const savedJob = useIsJobSaved(isJob ? refId : undefined);
  const savedWorker = useIsWorkerSaved(isJob ? undefined : refId);
  const saved = isJob ? savedJob : savedWorker;

  const Icon = isJob ? Bookmark : Heart;
  const iconPx = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  // Brand touch target ≥44px even on compact cards
  const boxPx = 'min-h-11 min-w-11';

  const label = saved
    ? isJob
      ? t('saved.removeJobA11y')
      : t('saved.removeWorkerA11y')
    : isJob
      ? t('saved.addJobA11y')
      : t('saved.addWorkerA11y');

  const triggerPop = () => {
    setPop(true);
    window.setTimeout(() => setPop(false), 280);
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (busy) return;
    if (!uid) {
      void hapticMedium();
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        infoToast(t('saved.signInRequired'), t('saved.signInRequiredDesc'));
      }
      return;
    }

    setBusy(true);
    try {
      const nowSaved = isJob
        ? await toggleJob(target.job)
        : await toggleWorker(target.worker);
      triggerPop();
      if (nowSaved) {
        void hapticSuccess();
        apoyToast(
          t('saved.savedToast'),
          isJob ? t('saved.savedJobToastDesc') : t('saved.savedWorkerToastDesc'),
        );
      } else {
        void hapticMedium();
        infoToast(t('saved.removedToast'));
      }
    } catch (err) {
      console.error('[SaveButton]', err);
      errorToast(t('saved.errorToast'), t('saved.errorToastDesc'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={saved}
      aria-busy={busy}
      disabled={busy}
      data-haptic="off"
      className={cn(
        'flex items-center justify-center rounded-full transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.92] disabled:opacity-70',
        boxPx,
        variant === 'overlay'
          ? 'bg-wh/95 shadow-sm hover:bg-wh'
          : 'bg-bg hover:bg-line/60',
        className,
      )}
    >
      <Icon
        className={cn(
          iconPx,
          'transition-transform duration-200 ease-out',
          pop && 'scale-125',
          saved ? 'fill-a50 text-a50' : 'text-i3',
        )}
        strokeWidth={2.2}
        aria-hidden
      />
    </button>
  );
};

export default SaveButton;
