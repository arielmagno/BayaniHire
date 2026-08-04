/**
 * ProfileSavedCard — the profile entry point into the saved "Interests"
 * collection. Always visible (even when empty) so it's a discoverable home for
 * jobs bookmarked / workers favorited. Counts come from the Firestore-synced
 * useSavedStore.
 */

import { Bookmark, ChevronRight } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { useSavedStore } from '../../store';

interface ProfileSavedCardProps {
  onOpen: () => void;
}

export const ProfileSavedCard: React.FC<ProfileSavedCardProps> = ({ onOpen }) => {
  const { t } = useTranslation();
  const jobCount = useSavedStore((s) => s.jobIds.size);
  const workerCount = useSavedStore((s) => s.workerIds.size);
  const total = jobCount + workerCount;

  const subtitle =
    total === 0
      ? t('saved.profileEmptySubtitle')
      : t('saved.profileCountSubtitle', { jobs: jobCount, workers: workerCount });

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full min-h-14 items-center gap-3 rounded-2xl border border-line bg-wh px-4 py-3.5 text-left shadow-xs transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-a10 text-a50">
        <Bookmark className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-brand text-[15px] font-bold text-i0">{t('saved.title')}</p>
        <p className="font-body text-xs text-i2">{subtitle}</p>
      </div>
      {total > 0 ? (
        <span className="rounded-full bg-a10 px-2 py-0.5 font-body text-xs font-extrabold text-a60">
          {total}
        </span>
      ) : null}
      <ChevronRight className="h-5 w-5 shrink-0 text-i3" aria-hidden />
    </button>
  );
};

export default ProfileSavedCard;
