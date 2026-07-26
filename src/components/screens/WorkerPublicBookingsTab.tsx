/**
 * Employer-facing HireHero work history on a freelancer profile (Upwork-style list + detail).
 * Data comes from bookingPublicSnapshots — participant-maintained only; walang pangalan ng individual employer.
 */

import { ArrowLeft, Briefcase, CalendarDays, ChevronRight, Loader2, Star } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { BookingPublicSnapshot } from '../../lib/bookingPublicSnapshot';
import { formatPHP } from '../../lib/utils';
import { LogoBadge } from '../ui/Logo';

type PublicBookingBucket = 'scheduled' | 'ongoing' | 'done';

type PublicFilter = 'all' | PublicBookingBucket;

function bucketOf(s: BookingPublicSnapshot): PublicBookingBucket {
  if (s.bookingStatus === 'completed') return 'done';
  if (s.bookingStatus === 'in_progress') return 'ongoing';
  return 'scheduled';
}

function statusPresentation(s: BookingPublicSnapshot): {
  pill: string;
  shortLabel: string;
} {
  const b = bucketOf(s);
  if (b === 'done') {
    return { pill: 'bg-pos-bg text-pos border-pos', shortLabel: 'Done' };
  }
  if (b === 'ongoing') {
    return { pill: 'bg-d5 text-d70 border-d30', shortLabel: 'In Progress' };
  }
  return { pill: 'bg-pos-bg text-pos border-pos', shortLabel: 'Scheduled' };
}

function pricingLabel(mode: BookingPublicSnapshot['pricingMode']): string {
  switch (mode) {
    case 'full_day':
      return 'Full day';
    case 'half_day':
      return 'Half day';
    case 'hourly':
      return 'Hourly';
    default:
      return 'Booking';
  }
}

function previewDateLine(s: BookingPublicSnapshot): string {
  if (s.bookingDateKeys.length > 0) {
    const head = s.bookingDateKeys.slice(0, 3).join(' · ');
    return s.bookingDateKeys.length > 3 ? `${head}…` : head;
  }
  return `${s.bookingDays} day${s.bookingDays !== 1 ? 's' : ''}`;
}

function PublicBookingDetailPanel({ s, onBack }: { s: BookingPublicSnapshot; onBack: () => void }) {
  const sp = statusPresentation(s);
  return (
    <div data-presence="operational" className="flex min-h-[50vh] flex-col font-body">
      <div className="sticky top-0 z-[1] flex items-center gap-2 border-b border-line bg-wh py-3 pl-2 pr-2">
        <button
          type="button"
          onClick={onBack}
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-d60 bg-wh text-d60 transition-colors hover:bg-d5 active:scale-[0.98]"
          aria-label="Back to list"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">
            Profile · Bookings · Details
          </p>
          <h3 className="truncate font-brand text-2xl font-bold text-i0 leading-tight">
            HireHero booking
          </h3>
        </div>
      </div>

      <div className="flex-1 space-y-5 px-1 py-6">
        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1.5 font-body text-sm font-bold uppercase tracking-wide ${sp.pill}`}
            >
              {sp.shortLabel}
            </span>
            <span className="rounded-full border border-line bg-bg px-3 py-1.5 font-body text-sm font-bold text-i2">
              {pricingLabel(s.pricingMode)}
            </span>
          </div>
          <p className="mt-4 font-brand text-2xl font-extrabold text-g50 leading-none">
            {formatPHP(s.totalSnapshot)}
          </p>
          <p className="mt-3 font-body text-sm font-bold uppercase tracking-wide text-i3">
            Work details shared publicly by worker and employer — no individual client names shown.
          </p>
          <p className="mt-3 whitespace-pre-wrap font-body text-base leading-relaxed text-i1">
            {s.headline}
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <h4 className="font-brand text-xl font-bold text-i0">Schedule</h4>
          <div className="mt-4 flex gap-3 font-body text-base text-i1">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-d60" aria-hidden />
            <div>
              <p className="font-semibold text-i0">{previewDateLine(s)}</p>
              {s.timeSlotLabel ? (
                <p className="mt-2">
                  <span className="font-bold text-i0">Time: </span>
                  {s.timeSlotLabel}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {s.bookingStatus === 'completed' && s.completionRating != null ? (
          <div className="rounded-[28px] border border-pos bg-pos-bg/80 p-5">
            <p className="font-brand text-sm font-bold uppercase tracking-wide text-pos">
              Employer rating · public
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-0.5" aria-hidden>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`size-7 ${i < s.completionRating! ? 'fill-g50 text-g50' : 'fill-transparent text-i3'}`}
                  />
                ))}
              </div>
              <span className="font-brand text-2xl font-extrabold text-i0">
                {s.completionRating}/5
              </span>
            </div>
            <p className="mt-4 font-body text-xs leading-relaxed text-i2">
              Full feedback text is not shown here — both parties' privacy is protected.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export interface WorkerPublicBookingsTabProps {
  snapshots: BookingPublicSnapshot[];
  loading?: boolean;
  /**
   * Public freelancer profile (visitor): hide scheduled + explainer; Upwork-style active/completed only.
   */
  visitorUpworkStyle?: boolean;
}

export const WorkerPublicBookingsTab: React.FC<WorkerPublicBookingsTabProps> = ({
  snapshots,
  loading,
  visitorUpworkStyle = false,
}) => {
  const [bookingFilter, setBookingFilter] = useState<PublicFilter>('all');
  const [detailId, setDetailId] = useState<string | null>(null);

  const baseSnapshots = useMemo(() => {
    if (!visitorUpworkStyle) return snapshots;
    return snapshots.filter((s) => {
      const k = bucketOf(s);
      return k === 'ongoing' || k === 'done';
    });
  }, [snapshots, visitorUpworkStyle]);

  const counts = useMemo(() => {
    let scheduled = 0;
    let ongoing = 0;
    let done = 0;
    baseSnapshots.forEach((s) => {
      const k = bucketOf(s);
      if (k === 'scheduled') scheduled += 1;
      else if (k === 'ongoing') ongoing += 1;
      else done += 1;
    });
    return { scheduled, ongoing, done, total: baseSnapshots.length };
  }, [baseSnapshots]);

  const sorted = useMemo(() => {
    return [...baseSnapshots].sort(
      (a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0),
    );
  }, [baseSnapshots]);

  const filteredRows = useMemo(() => {
    if (bookingFilter === 'all') return sorted;
    return sorted.filter((s) => bucketOf(s) === bookingFilter);
  }, [sorted, bookingFilter]);

  const detail = detailId !== null ? (sorted.find((s) => s.bookingId === detailId) ?? null) : null;

  const filterChips: { id: PublicFilter; label: string; count: number }[] = visitorUpworkStyle
    ? [
        { id: 'all', label: 'All', count: counts.total },
        { id: 'ongoing', label: 'In Progress', count: counts.ongoing },
        { id: 'done', label: 'Done', count: counts.done },
      ]
    : [
        { id: 'all', label: 'All', count: counts.total },
        { id: 'scheduled', label: 'Scheduled', count: counts.scheduled },
        { id: 'ongoing', label: 'In Progress', count: counts.ongoing },
        { id: 'done', label: 'Done', count: counts.done },
      ];

  useEffect(() => {
    if (!visitorUpworkStyle || bookingFilter !== 'scheduled') return;
    setBookingFilter('all');
  }, [visitorUpworkStyle, bookingFilter]);

  if (loading) {
    return (
      <div data-presence="operational" className="flex justify-center py-16 font-body">
        <Loader2 className="size-10 animate-spin text-d60" aria-hidden />
      </div>
    );
  }

  if (detail) {
    return <PublicBookingDetailPanel s={detail} onBack={() => setDetailId(null)} />;
  }

  return (
    <div data-presence="operational" className="pb-10 font-body">
      {!visitorUpworkStyle ? (
        <div className="mb-5 rounded-[28px] border border-line border-l-4 border-l-d60 bg-d5 px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <LogoBadge size={24} />
            <p className="font-brand text-base font-semibold text-d60">Work History on HireHero</p>
          </div>
          <p className="mt-1 font-body text-sm leading-relaxed text-i2">
            Bookings accepted by the worker that are <strong>scheduled</strong>, currently{' '}
            <strong>in progress</strong>, or <strong>completed</strong>.
          </p>
        </div>
      ) : (
        <div className="mb-4 flex items-center gap-2">
          <LogoBadge size={24} />
          <p className="font-brand text-sm font-bold text-i0">Work history</p>
        </div>
      )}

      <div className="scrollbar-hide mb-6 flex gap-2 overflow-x-auto pb-2">
        {filterChips.map((c) => {
          const sel = bookingFilter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setBookingFilter(c.id)}
              className={`shrink-0 rounded-full border-2 px-5 py-3 font-body text-base font-bold transition-colors min-h-[44px] ${
                sel
                  ? 'border-d60 bg-d60 text-wh'
                  : 'border-line bg-wh text-i1 hover:border-d60/50 hover:bg-d5'
              }`}
            >
              {c.label}
              <span
                className={`ml-1.5 rounded-full px-2 py-0.5 text-xs ${sel ? 'bg-wh/25 text-wh' : 'bg-bg text-i2'}`}
              >
                {c.count}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="space-y-4">
        {filteredRows.map((s) => {
          const sp = statusPresentation(s);
          return (
            <li key={s.bookingId}>
              <button
                type="button"
                onClick={() => setDetailId(s.bookingId)}
                className="card-grab flex w-full min-h-[96px] items-stretch gap-4 rounded-[28px] border border-line bg-wh p-5 text-left shadow-sm transition-colors hover:border-d60/40 active:border-d60 focus-visible:outline focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-d60/12 text-d70">
                  <Briefcase className="size-6" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-1 font-body text-sm font-bold uppercase tracking-wide ${sp.pill}`}
                    >
                      {sp.shortLabel}
                    </span>
                    <span className="font-body text-sm font-bold uppercase tracking-wide text-i3">
                      {pricingLabel(s.pricingMode)}
                    </span>
                    {s.completionRating != null ? (
                      <span className="flex items-center gap-0.5 font-body text-sm font-bold text-i0">
                        <Star className="size-4 fill-g50 text-g50" aria-hidden />
                        {s.completionRating}/5
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-3 font-brand text-xl font-semibold leading-tight text-i0">
                    {s.headline}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 font-body text-sm font-medium text-i3">
                      <CalendarDays className="size-4 shrink-0" aria-hidden />
                      {previewDateLine(s)}
                    </span>
                    <span className="font-brand text-xl font-extrabold text-g50">
                      {formatPHP(s.totalSnapshot)}
                    </span>
                  </div>
                </div>
                <ChevronRight className="mt-8 size-5 shrink-0 text-i3 self-start" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>

      {filteredRows.length === 0 ? (
        <div className="mt-10 rounded-[28px] border-2 border-dashed border-line bg-bg px-6 py-12 text-center">
          <Briefcase className="mx-auto size-14 text-i3 opacity-70" aria-hidden />
          <p className="mt-4 font-brand text-xl font-bold text-i0 leading-snug">
            {visitorUpworkStyle ? 'No active or completed work shown yet' : 'No public work history here yet'}
          </p>
          <p className="mt-2 font-body text-sm leading-relaxed text-i2">
            {visitorUpworkStyle ? (
              <>
                Only bookings that are <strong>currently in progress</strong> or{' '}
                <strong>completed</strong> are shown here. Check the <strong>Services Offered</strong> tab.
              </>
            ) : (
              <>
                When the worker accepts and progresses a booking, it appears here as active / in progress / done
                — <strong>private pending requests are not shown</strong>.
              </>
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default WorkerPublicBookingsTab;
