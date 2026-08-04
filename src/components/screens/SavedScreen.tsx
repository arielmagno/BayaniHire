/**
 * SavedScreen — the "Interests" collection.
 *
 * Everything the user bookmarked, split into two tabs:
 *   • Jobs    — job posts a worker saved to revisit / apply
 *   • Workers — workers a client favorited to hire later
 *
 * Rows render from the saved snapshot (instant, offline-friendly); tapping
 * opens the live detail. Backed by the Firestore-synced useSavedStore.
 */

import { motion } from 'framer-motion';
import { Bookmark, ChevronRight, Heart, MapPin, Star, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fadeUp } from '../../lib/motion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { cn, formatJobBudget } from '../../lib/utils';
import {
  useSavedStore,
  type SavedItem,
} from '../../store';
import type {
  SavedJobSnapshot,
  SavedWorkerSnapshot,
} from '../../lib/savedItemsAPI';
import { Avatar } from '../ui/Avatar';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { ScreenSkeleton } from '../ui/ScreenSkeleton';

type SavedTab = 'jobs' | 'workers';

interface SavedScreenProps {
  onBack: () => void;
  onViewJob: (jobId: string) => void;
  onViewWorker: (workerId: string) => void;
  initialTab?: SavedTab;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({
  onBack,
  onViewJob,
  onViewWorker,
  initialTab = 'jobs',
}) => {
  const { t } = useTranslation();
  const items = useSavedStore((s) => s.items);
  const loaded = useSavedStore((s) => s.loaded);
  const remove = useSavedStore((s) => s.remove);

  const savedJobs = useMemo(() => items.filter((i) => i.type === 'job'), [items]);
  const savedWorkers = useMemo(
    () => items.filter((i) => i.type === 'worker'),
    [items],
  );

  // Land on the tab that actually has content when the requested one is empty.
  const [tab, setTab] = useState<SavedTab>(() => {
    if (initialTab === 'jobs' && savedJobs.length === 0 && savedWorkers.length > 0)
      return 'workers';
    if (initialTab === 'workers' && savedWorkers.length === 0 && savedJobs.length > 0)
      return 'jobs';
    return initialTab;
  });

  const rows = tab === 'jobs' ? savedJobs : savedWorkers;

  const tabs: { id: SavedTab; label: string; count: number }[] = [
    { id: 'jobs', label: t('saved.tabJobs'), count: savedJobs.length },
    { id: 'workers', label: t('saved.tabWorkers'), count: savedWorkers.length },
  ];

  return (
    <div className="flex h-screen flex-col bg-bg font-body">
      <BrandScreenHeader subtitle={t('saved.title')} onBack={onBack} />

      {/* Segmented Jobs / Workers */}
      <div className="px-4 pt-3">
        <div className="flex gap-1 rounded-2xl bg-d5 p-1">
          {tabs.map((tabDef) => {
            const active = tab === tabDef.id;
            return (
              <button
                key={tabDef.id}
                type="button"
                onClick={() => setTab(tabDef.id)}
                aria-pressed={active}
                className={cn(
                  'flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60',
                  active ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:text-i0',
                )}
              >
                {tabDef.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] font-extrabold',
                    active ? 'bg-a10 text-a60' : 'bg-line/60 text-i2',
                  )}
                >
                  {tabDef.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-24 pt-3">
        {!loaded ? (
          <ScreenSkeleton variant="generic" />
        ) : rows.length === 0 ? (
          <EmptyState tab={tab} />
        ) : (
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.04 } } }}
            className="space-y-2.5"
          >
            {rows.map((item) =>
              item.type === 'job' ? (
                <SavedJobRow
                  key={item.id}
                  item={item}
                  onOpen={() => onViewJob(item.refId)}
                  onRemove={() => void remove('job', item.refId)}
                />
              ) : (
                <SavedWorkerRow
                  key={item.id}
                  item={item}
                  onOpen={() => onViewWorker(item.refId)}
                  onRemove={() => void remove('worker', item.refId)}
                />
              ),
            )}
          </motion.ul>
        )}
      </div>
    </div>
  );
};

const EmptyState: React.FC<{ tab: SavedTab }> = ({ tab }) => {
  const { t } = useTranslation();
  const Icon = tab === 'jobs' ? Bookmark : Heart;
  return (
    <div className="mt-16 flex flex-col items-center px-6 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-a10 text-a50">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <p className="font-brand text-base font-bold text-i0">
        {tab === 'jobs' ? t('saved.emptyJobsTitle') : t('saved.emptyWorkersTitle')}
      </p>
      <p className="mt-1 font-body text-sm leading-snug text-i2">
        {tab === 'jobs' ? t('saved.emptyJobsDesc') : t('saved.emptyWorkersDesc')}
      </p>
    </div>
  );
};

const RemoveButton: React.FC<{ onRemove: () => void; label: string }> = ({
  onRemove,
  label,
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onRemove();
    }}
    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-i3 transition-colors hover:bg-neg-bg hover:text-neg focus:outline-none focus:ring-2 focus:ring-d60"
  >
    <Trash2 className="h-4 w-4" aria-hidden />
  </button>
);

const SavedJobRow: React.FC<{
  item: SavedItem;
  onOpen: () => void;
  onRemove: () => void;
}> = ({ item, onOpen, onRemove }) => {
  const { t } = useTranslation();
  const s = item.snapshot as SavedJobSnapshot;
  const budget =
    s.budgetMin != null || s.budgetMax != null
      ? formatJobBudget({
          min: s.budgetMin ?? 0,
          max: s.budgetMax ?? 0,
          type: s.budgetType ?? 'negotiable',
        })
      : null;
  const area = s.city || s.address;

  return (
    <motion.li variants={fadeUp}>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        }}
        className="flex w-full cursor-pointer items-start gap-3 rounded-[24px] border border-line bg-wh px-3.5 py-3 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-a10 text-a50">
          <Bookmark className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-brand text-[15px] font-bold leading-snug text-i0">
            {s.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-xs text-i2">
            {budget ? <span className="font-bold text-g60">{budget}</span> : null}
            {area ? (
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3 text-a50" aria-hidden />
                {area}
              </span>
            ) : null}
          </div>
          {s.skill ? (
            <span className="mt-1.5 inline-flex w-fit max-w-full truncate rounded-full bg-a10 px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-a60">
              {s.skill}
            </span>
          ) : null}
        </div>
        <RemoveButton onRemove={onRemove} label={t('saved.removeJobA11y')} />
        <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-i3" aria-hidden />
      </div>
    </motion.li>
  );
};

const SavedWorkerRow: React.FC<{
  item: SavedItem;
  onOpen: () => void;
  onRemove: () => void;
}> = ({ item, onOpen, onRemove }) => {
  const { t } = useTranslation();
  const s = item.snapshot as SavedWorkerSnapshot;
  const name = formatPublicDisplayName(s.name);
  const rate =
    s.dailyRate && s.dailyRate > 0
      ? `₱${s.dailyRate.toLocaleString()}/day`
      : s.hourlyRate && s.hourlyRate > 0
        ? `₱${s.hourlyRate.toLocaleString()}/hr`
        : null;

  return (
    <motion.li variants={fadeUp}>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen();
          }
        }}
        className="flex w-full cursor-pointer items-center gap-3 rounded-[24px] border border-line bg-wh px-3.5 py-3 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <Avatar src={s.photoURL} name={name || s.name} size={44} verified={false} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-brand text-[15px] font-bold text-i0">{name}</p>
          {s.skill ? (
            <p className="truncate font-body text-xs font-semibold text-d70">{s.skill}</p>
          ) : null}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-[11px] text-i2">
            {s.rating != null && s.rating > 0 ? (
              <span className="inline-flex items-center gap-0.5 font-bold text-i0">
                <Star className="h-3 w-3 fill-g50 text-g50" aria-hidden />
                {s.rating.toFixed(1)}
              </span>
            ) : (
              <span>{t('home.reviewsNew')}</span>
            )}
            {rate ? <span className="font-bold text-d60">{rate}</span> : null}
            {s.city ? (
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3 text-d60" aria-hidden />
                {s.city}
              </span>
            ) : null}
          </div>
        </div>
        <RemoveButton onRemove={onRemove} label={t('saved.removeWorkerA11y')} />
        <ChevronRight className="h-4 w-4 shrink-0 text-i3" aria-hidden />
      </div>
    </motion.li>
  );
};

export default SavedScreen;
