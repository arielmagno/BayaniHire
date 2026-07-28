/**
 * Own-profile command hub — Home-aligned workflow surface.
 * Role-specific: Hire view vs Offer-services view.
 * One clear next step (psychology: reduce choice overload).
 */

import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Plus,
  Sparkles,
  Star,
  Wallet,
  Wrench,
} from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { BookingRecord } from '../../lib/bookingAPI';
import { bookingStartDate, formatBookingCountdown } from '../../lib/bookingCountdown';
import { fadeUp } from '../../lib/motion';
import type { getProfileCompletion } from '../../lib/profileCompletion';
import { formatPHP } from '../../lib/utils';
import { BookingCountdown } from '../ui/BookingCountdown';

type CompletionResult = ReturnType<typeof getProfileCompletion>;
type CompletionAction = NonNullable<CompletionResult['items'][number]['action']>;

export interface ProfileCommandHubProps {
  role: 'worker' | 'client';
  completion: CompletionResult;
  activeJobsCount: number;
  totalHires: number;
  rating?: number;
  reviewCount?: number;
  /** Worker: open bookings needing attention */
  nextBookingLabel?: string | null;
  /** Confirmed booking start — shows live countdown */
  nextBookingStart?: Date | null;
  nextBookingLocation?: string | null;
  /** Client: first active job title */
  nextJobTitle?: string | null;
  onCompletionAction: (action: CompletionAction) => void;
  onPrimaryWorkflow: () => void;
  onSecondaryWorkflow: () => void;
  onOpenActiveWork?: () => void;
  onViewEarnings?: () => void;
}

function nextIncompleteItem(completion: CompletionResult) {
  return completion.items.find((i) => !i.done && i.action) ?? null;
}

export const ProfileCommandHub: React.FC<ProfileCommandHubProps> = ({
  role,
  completion,
  activeJobsCount,
  totalHires,
  rating,
  reviewCount = 0,
  nextBookingLabel,
  nextBookingStart,
  nextBookingLocation,
  nextJobTitle,
  onCompletionAction,
  onPrimaryWorkflow,
  onSecondaryWorkflow,
  onOpenActiveWork,
  onViewEarnings,
}) => {
  const { t } = useTranslation();
  const isWorker = role === 'worker';
  const next = nextIncompleteItem(completion);
  const pct = completion.percent;
  const needsSetup = pct < 100 && next?.action;
  const nextLabel = next ? t(next.labelKey) : '';

  return (
    <motion.section
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="space-y-4"
      aria-label={isWorker ? 'Worker workspace' : 'Client workspace'}
    >
      {/* Active work first — setup never outranks a live job */}
      {(nextBookingLabel || nextJobTitle || activeJobsCount > 0) && (
        <button
          type="button"
          onClick={onOpenActiveWork}
          className="flex w-full items-start gap-3 rounded-[28px] border-2 border-d60/35 bg-wh p-4 text-left shadow-sm transition-colors hover:bg-d5/30 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-d60 text-wh">
            <CalendarDays className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-body text-[11px] font-bold uppercase tracking-wide text-d70">
              {isWorker ? t('profile.hub.nextWork') : t('profile.hub.activeHiring')}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="truncate font-brand text-[15px] font-bold text-i0">
                {isWorker
                  ? nextBookingLabel || t('profile.hub.myBookingsActive', { count: activeJobsCount })
                  : nextJobTitle || t('profile.hub.myJobPostsDesc', { count: activeJobsCount })}
              </span>
              {nextBookingStart ? <BookingCountdown target={nextBookingStart} active /> : null}
            </span>
            {nextBookingLocation ? (
              <span className="mt-1 block truncate font-body text-xs text-i2">
                {nextBookingLocation}
              </span>
            ) : (
              <span className="mt-1 block font-body text-xs text-i2">
                {t('profile.hub.tapContinue')}
              </span>
            )}
          </span>
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-d60" aria-hidden />
        </button>
      )}

      {needsSetup ? (
        <div className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-d5/60 px-4 py-3">
            <div className="min-w-0">
              <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d70">
                {t('completion.continue')}
              </p>
              <p className="mt-0.5 truncate font-brand text-[15px] font-bold text-i0">
                {nextLabel}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-wh px-2.5 py-1 font-brand text-xs font-extrabold tabular-nums text-d60">
              {pct}%
            </span>
          </div>
          <div className="px-4 py-3">
            <p className="mb-3 font-body text-sm leading-relaxed text-i2">
              {isWorker ? t('completion.workerHint') : t('completion.clientHint')}
            </p>
            {next?.hintKey ? (
              <p className="mb-3 font-body text-xs text-i3">{t(next.hintKey)}</p>
            ) : null}
            <button
              type="button"
              onClick={() => onCompletionAction(next!.action!)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-a50 bg-a50 px-4 font-body text-sm font-bold text-wh transition-transform active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              {nextLabel}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onPrimaryWorkflow}
          className="flex min-h-[108px] flex-col items-start justify-between rounded-[28px] border-2 border-d60 bg-d60 p-4 text-left text-wh shadow-sm focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-wh/20">
            {isWorker ? <Wrench className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </span>
          <span>
            <span className="block font-brand text-[15px] font-bold leading-tight">
              {isWorker ? t('profile.hub.offerService') : t('profile.hub.postNeed')}
            </span>
            <span className="mt-0.5 block font-body text-[11px] text-wh/80">
              {isWorker ? t('profile.hub.offerServiceDesc') : t('profile.hub.postNeedDesc')}
            </span>
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onSecondaryWorkflow}
          className="flex min-h-[108px] flex-col items-start justify-between rounded-[28px] border border-line bg-wh p-4 text-left shadow-sm focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-d5 text-d60">
            {isWorker ? <ClipboardList className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
          </span>
          <span>
            <span className="block font-brand text-[15px] font-bold leading-tight text-i0">
              {isWorker ? t('profile.hub.myBookings') : t('profile.hub.myJobPosts')}
            </span>
            <span className="mt-0.5 block font-body text-[11px] text-i2">
              {isWorker
                ? activeJobsCount > 0
                  ? t('profile.hub.myBookingsActive', { count: activeJobsCount })
                  : t('profile.hub.myBookingsDesc')
                : t('profile.hub.myJobPostsDesc', { count: activeJobsCount })}
            </span>
          </span>
        </motion.button>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-[28px] border border-line bg-wh p-3 shadow-sm">
        <div className="rounded-2xl bg-bg px-2 py-3 text-center">
          <p className="font-brand text-xl font-extrabold tabular-nums text-i0">
            {isWorker ? (rating != null && rating > 0 ? rating.toFixed(1) : '—') : activeJobsCount}
          </p>
          <p className="mt-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-i2">
            {isWorker ? t('profile.hub.rating') : t('profile.hub.active')}
          </p>
        </div>
        <div className="rounded-2xl bg-bg px-2 py-3 text-center">
          <p className="font-brand text-xl font-extrabold tabular-nums text-i0">
            {isWorker ? reviewCount : totalHires}
          </p>
          <p className="mt-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-i2">
            {isWorker ? t('profile.hub.reviews') : t('profile.hub.hires')}
          </p>
        </div>
        <button
          type="button"
          onClick={isWorker ? onViewEarnings : onPrimaryWorkflow}
          className="rounded-2xl bg-g10 px-2 py-3 text-center focus:outline-none focus:ring-2 focus:ring-d60"
        >
          {isWorker ? (
            <>
              <Wallet className="mx-auto h-5 w-5 text-g50" aria-hidden />
              <p className="mt-1 font-body text-[10px] font-semibold uppercase tracking-wide text-g60">
                {t('profile.hub.earnings')}
              </p>
            </>
          ) : (
            <>
              <Star className="mx-auto h-5 w-5 fill-g50 text-g50" aria-hidden />
              <p className="mt-1 font-brand text-sm font-extrabold text-i0">
                {rating != null && rating > 0 ? rating.toFixed(1) : 'N/A'}
              </p>
              <p className="font-body text-[10px] font-semibold uppercase tracking-wide text-i2">
                {t('profile.hub.rating')}
              </p>
            </>
          )}
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-d30/40 bg-d5/50 px-3.5 py-3">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
        <p className="font-body text-xs leading-relaxed text-i1">
          {isWorker ? t('profile.hub.tipWorker') : t('profile.hub.tipClient')}
        </p>
      </div>
    </motion.section>
  );
};

export function formatNextBookingLabel(booking: BookingRecord): string {
  const title = booking.jobTitle || booking.scopeOfWork || 'Upcoming booking';
  const when =
    booking.bookingDateKeys?.[0] ||
    (booking.scheduledAt ? booking.scheduledAt.toDate().toLocaleDateString() : '');
  const total =
    booking.agreedProposal?.total ??
    (booking.totalSnapshot > 0 ? booking.totalSnapshot : undefined);
  const pending =
    booking.status === 'pending_worker' ||
    booking.status === 'pending' ||
    booking.status === 'changes_requested';
  const accepted = Boolean(booking.agreedProposal?.acceptedAt);
  const money =
    total != null
      ? ` · ${formatPHP(total)}${pending || !accepted ? ' proposed' : ''}`
      : '';
  const start = bookingStartDate(booking);
  const countdown =
    !pending && start
      ? ` · ${formatBookingCountdown(start)}`
      : '';
  return when ? `${title} · ${when}${money}${countdown}` : `${title}${money}${countdown}`;
}

export function bookingTrackMeta(booking: BookingRecord): {
  start: Date | null;
  location: string | null;
  showCountdown: boolean;
} {
  const pending =
    booking.status === 'pending_worker' ||
    booking.status === 'pending' ||
    booking.status === 'changes_requested';
  const showCountdown = ['confirmed', 'check_in_pending', 'in_progress'].includes(booking.status);
  return {
    start: bookingStartDate(booking),
    location: booking.location?.trim() || null,
    showCountdown: showCountdown && !pending,
  };
}
