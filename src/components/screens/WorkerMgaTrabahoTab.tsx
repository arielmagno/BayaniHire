/**
 * Mga Trabaho — worker bookings + job applications (BayaniHire Brand 2026).
 * Single list with filters: Active, Pending, Completed, Archived.
 */

import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  ChevronRight,
  FileText,
  ImageIcon,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BookingRecord } from '../../lib/bookingAPI';
import { formatSkillOfferingRate } from '../../lib/skillOfferingFormat';
import { formatPHP } from '../../lib/utils';
import type { JobApplication, SkillOffering } from '../../types/matching';
import { Chip } from '../ui/GrabUI';

type WorkFilter = 'active' | 'pending' | 'completed' | 'archived';

function incomingStatuses(b: BookingRecord): boolean {
  return b.status === 'pending_worker' || b.status === 'pending';
}

function bucketOf(b: BookingRecord): 'incoming' | 'active' | 'wip' | 'done' | 'archive' {
  if (incomingStatuses(b)) return 'incoming';
  if (b.status === 'confirmed' || b.status === 'check_in_pending') return 'active';
  if (b.status === 'in_progress') return 'wip';
  if (b.status === 'completed') return 'done';
  return 'archive';
}

function bookingMatchesFilter(b: BookingRecord, f: WorkFilter): boolean {
  const k = bucketOf(b);
  if (f === 'pending') return k === 'incoming';
  if (f === 'active') return k === 'active' || k === 'wip';
  if (f === 'completed') return k === 'done';
  return k === 'archive';
}

function applicationMatchesFilter(app: JobApplication, f: WorkFilter): boolean {
  const s = app.status;
  if (f === 'pending') return s === 'pending' || s === 'viewed' || s === 'shortlisted';
  if (f === 'active') return s === 'accepted';
  if (f === 'completed') return false;
  return s === 'rejected' || s === 'withdrawn';
}

function appliedAtMillis(app: JobApplication): number {
  const v = app.appliedAt;
  if (v == null) return 0;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'object' && 'toDate' in v && typeof v.toDate === 'function') {
    return v.toDate().getTime();
  }
  if (
    typeof v === 'object' &&
    v !== null &&
    'seconds' in v &&
    typeof (v as { seconds: unknown }).seconds === 'number'
  ) {
    return (v as { seconds: number }).seconds * 1000;
  }
  return 0;
}

function formatAppliedShort(app: JobApplication): string {
  const ms = appliedAtMillis(app);
  if (!ms) return '';
  const date = new Date(ms);
  const now = Date.now();
  const diffH = Math.floor((now - ms) / (1000 * 60 * 60));
  if (diffH < 24) return diffH <= 0 ? 'Just now' : `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d ago`;
}

function applicationTitle(app: JobApplication): string {
  if (app.jobTitle?.trim()) return app.jobTitle.trim();
  const skill = (app as { skillCategory?: string }).skillCategory?.trim();
  if (skill) return `Job: ${skill}`;
  return 'Job Application';
}

function applicationStatusPresentation(app: JobApplication): { pill: string; label: string } {
  switch (app.status) {
    case 'accepted':
      return { pill: 'bg-pos-bg text-pos border-pos/40', label: 'Accepted' };
    case 'rejected':
      return { pill: 'bg-neg-bg text-neg border-neg/40', label: 'Declined' };
    case 'withdrawn':
      return { pill: 'bg-bg text-i2 border-line', label: 'Withdrawn' };
    case 'viewed':
    case 'shortlisted':
      return { pill: 'bg-d5 text-d70 border-d30', label: app.status === 'viewed' ? 'Viewed' : 'Shortlisted' };
    default:
      return { pill: 'bg-g10 text-g60 border-g50/30', label: 'Waiting' };
  }
}

/** Status badge — bookings */
function statusPresentation(b: BookingRecord): {
  pill: string;
  shortLabel: string;
} {
  const bucket = bucketOf(b);
  switch (bucket) {
    case 'incoming':
      return { pill: 'bg-a10 text-a50 border-a30', shortLabel: 'Incoming' };
    case 'active':
      return { pill: 'bg-pos-bg text-pos border-pos', shortLabel: 'Scheduled' };
    case 'wip':
      return { pill: 'bg-d5 text-d70 border-d30', shortLabel: 'In Progress' };
    case 'done':
      return { pill: 'bg-pos-bg text-pos border-pos', shortLabel: 'Done' };
    default:
      return { pill: 'bg-bg text-i2 border-line', shortLabel: 'Archive' };
  }
}

export interface WorkerMgaTrabahoTabProps {
  bookings: BookingRecord[];
  employerNames: Record<string, string>;
  applications: JobApplication[];
  bookingsLoading?: boolean;
  onCall: (phone: string) => void;
  onMessage: (userId: string) => void;
  onViewJob: (jobId: string) => void;
  /** Natapos na booking → buksan Total Earnings at i-highlight ang hilera */
  onViewBookingInEarnings?: (bookingId: string) => void;
  /** Own worker: skill / service offerings */
  skillOfferings?: SkillOffering[];
  skillOfferingsLoading?: boolean;
  skillOfferingInterest?: Record<string, number>;
  onCreateSkillOffering?: () => void;
  onEditSkillOffering?: (offering: SkillOffering) => void;
  onDeleteSkillOffering?: (offering: SkillOffering) => Promise<void>;
  onOpenSkillInterestInbox?: () => void;
}

function previewDateLine(b: BookingRecord): string {
  if (b.bookingDateKeys.length > 0) {
    const head = b.bookingDateKeys.slice(0, 3).join(' · ');
    return b.bookingDateKeys.length > 3 ? `${head}…` : head;
  }
  return `${b.bookingDays} day${b.bookingDays !== 1 ? 's' : ''}`;
}

function bookingRowKey(b: BookingRecord, i: number): string {
  if (b.id && b.id.trim().length > 0) return b.id;
  return `bk-${b.clientId}-${b.updatedAt?.toMillis?.() ?? i}`;
}

function BookingDetailPanel({
  b,
  employerName,
  onBack,
  onMessageEmployer,
  onViewInEarnings,
}: {
  b: BookingRecord;
  employerName: string;
  onBack: () => void;
  onMessageEmployer: () => void;
  onViewInEarnings?: () => void;
}) {
  const sp = statusPresentation(b);
  return (
    <div className="flex min-h-[60vh] flex-col">
      <div className="sticky top-0 z-[1] flex items-center gap-2 border-b border-line bg-wh py-2.5 pl-2 pr-2">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-d60 bg-wh text-d60 transition-colors hover:bg-d5 active:scale-[0.98]"
          aria-label="Balik sa listahan"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-brand text-base font-bold text-i0 leading-tight">Booking Details</h3>
          <p className="truncate font-body text-[11px] font-semibold text-d60">{employerName}</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 px-1 py-4">
        <div className="rounded-2xl border-2 border-line bg-wh px-4 py-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide ${sp.pill}`}
            >
              {sp.shortLabel}
            </span>
          </div>
          <p className="mt-3 font-brand text-lg font-extrabold text-g50 leading-none">{formatPHP(b.totalSnapshot)}</p>
          <p className="mt-2 font-body text-[10px] font-bold uppercase tracking-wide text-i3">Work Description</p>
          <p className="mt-1 whitespace-pre-wrap font-body text-sm leading-relaxed text-i1">{b.description || '—'}</p>
        </div>

        <div className="rounded-2xl border-2 border-line bg-wh px-4 py-4 shadow-sm">
          <h4 className="font-brand text-sm font-bold text-i0">Schedule &amp; Location</h4>
          <div className="mt-3 flex gap-2.5 font-body text-xs text-i1">
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
            <div>
              <p className="font-semibold text-i0">{previewDateLine(b)}</p>
              {b.timeSlotLabel ? (
                <p className="mt-1">
                  <span className="font-bold text-i0">Time: </span>
                  {b.timeSlotLabel}
                </p>
              ) : null}
            </div>
          </div>
          {(b.location || '').trim() ? (
            <p className="mt-3 flex gap-2.5 font-body text-xs text-i1">
              <MapPin className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
              <span>{b.location}</span>
            </p>
          ) : null}
        </div>

        {b.attachmentPhotoURL ? (
          <div className="overflow-hidden rounded-2xl border-2 border-line bg-wh shadow-sm">
            <p className="flex items-center gap-2 border-b border-line bg-d5/50 px-3 py-2 font-body text-[10px] font-bold uppercase tracking-wide text-d70">
              <ImageIcon className="size-3.5 shrink-0" aria-hidden />
              Photo from employer
            </p>
            <div className="overflow-hidden rounded-b-[18px] bg-bg">
              <img src={b.attachmentPhotoURL} alt="" className="max-h-56 w-full object-cover" />
            </div>
          </div>
        ) : null}

        {b.jobStartedAt ? (
          <div className="rounded-xl border border-line bg-bg px-3 py-2 font-body text-xs">
            <span className="font-bold text-i0">Started: </span>
            <span className="text-i1">{b.jobStartedAt.toDate().toLocaleString()}</span>
          </div>
        ) : null}
        {b.jobCompletedAt ? (
          <div className="rounded-xl border border-line bg-bg px-3 py-2 font-body text-xs">
            <span className="font-bold text-i0">Completed: </span>
            <span className="text-i1">{b.jobCompletedAt.toDate().toLocaleString()}</span>
          </div>
        ) : null}

        {b.status === 'completed' ? (
          <div className="rounded-2xl border-2 border-pos bg-pos-bg/80 px-4 py-4">
            <p className="flex items-center gap-2 font-brand text-xs font-bold uppercase tracking-wide text-pos">
              <Star className="size-4 fill-g50 text-g50" aria-hidden />
              Employer Feedback
            </p>
            {b.completionRating != null ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5" aria-hidden>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`size-5 ${i < b.completionRating! ? 'fill-g50 text-g50' : 'fill-transparent text-i4'}`}
                    />
                  ))}
                </div>
                <span className="font-brand text-lg font-extrabold text-i0">{b.completionRating}/5</span>
              </div>
            ) : (
              <p className="mt-2 font-body text-xs text-i2">No rating yet (older booking).</p>
            )}
            {b.wouldRehireWorker != null ? (
              <p className="mt-3 rounded-xl border border-pos/40 bg-wh px-3 py-3 font-body text-sm font-semibold leading-snug text-i0">
                {b.wouldRehireWorker
                  ? 'Employer said: they would hire you again.'
                  : 'Employer said: not rehiring at this time.'}
              </p>
            ) : null}
            {b.completionFeedback?.trim() ? (
              <p className="mt-3 whitespace-pre-wrap font-body text-xs leading-relaxed text-i2">{b.completionFeedback}</p>
            ) : null}
            {b.completionPhotoURLs && b.completionPhotoURLs.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {b.completionPhotoURLs.map((url) => (
                  <button
                    key={url}
                    type="button"
                    className="overflow-hidden rounded-xl border border-line bg-wh focus-visible:outline focus-visible:ring-2 focus-visible:ring-d60"
                    onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
                  >
                    <img src={url} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {b.workerMessage?.trim() ? (
          <div className="rounded-2xl border-2 border-d30/50 bg-d5 px-4 py-3 font-body text-xs text-i1">
            <span className="font-bold text-i0">Your message: </span>
            {b.workerMessage}
          </div>
        ) : null}

        {b.status === 'completed' && onViewInEarnings ? (
          <button
            type="button"
            onClick={onViewInEarnings}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-g50 bg-g10 font-body text-sm font-bold text-g70 transition-colors hover:bg-g50/25"
          >
            <Briefcase className="size-4 shrink-0" aria-hidden />
            View this booking in Earnings
          </button>
        ) : null}

        <button
          type="button"
          onClick={onMessageEmployer}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-d60 bg-wh font-body text-sm font-semibold text-d60 transition-colors hover:bg-d5"
        >
          <MessageSquare className="size-4 shrink-0" aria-hidden />
          Message Employer
        </button>
      </div>
    </div>
  );
}

function SkillOfferingDetailPanel({
  offering,
  interestCount,
  onBack,
  onEdit,
  onDelete,
  onOpenInterestInbox,
}: {
  offering: SkillOffering;
  interestCount: number;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenInterestInbox?: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="flex min-h-[60vh] flex-col">
      <div className="sticky top-0 z-[1] flex items-center gap-2 border-b border-line bg-wh py-2.5 pl-2 pr-2">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-d60 bg-wh text-d60 transition-colors hover:bg-d5 active:scale-[0.98]"
          aria-label="Back to list"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-brand text-base font-bold text-i0 leading-tight">Service Offering Details</h3>
          <p className="truncate font-body text-[11px] font-semibold text-d60">Manage your active service offering</p>
        </div>
      </div>

      <div className="flex-1 space-y-5 px-1 py-4">
        {/* Unified Service Offering Details Card */}
        <div className="bg-wh rounded-[24px] border border-line shadow-lg overflow-hidden divide-y divide-line">
          {/* Header section (Service Title & Rate) */}
          <div className="p-6 bg-gradient-to-br from-wh to-d5/20 space-y-3">
            <span className="font-brand text-xs font-bold uppercase tracking-widest text-d60">Service Offering Summary</span>
            <h3 className="font-brand font-black text-3xl text-i0 leading-tight break-words">{offering.title}</h3>
            
            <div className="flex flex-wrap items-center gap-3 pt-1.5">
              <span className="font-brand text-xl font-extrabold text-g50">
                {formatSkillOfferingRate(offering)}
              </span>
              <button
                type="button"
                onClick={onOpenInterestInbox}
                disabled={!onOpenInterestInbox}
                className="flex items-center gap-1.5 font-body text-xs font-bold text-a50 bg-a10/80 hover:bg-a50/15 border border-a50/20 px-3 py-1.5 rounded-full transition-all active:scale-[0.97] disabled:pointer-events-none disabled:bg-d5 disabled:text-d60 disabled:border-line/50"
              >
                <Users className="size-3.5 shrink-0 text-a50" aria-hidden />
                <span>{interestCount} client{interestCount === 1 ? '' : 's'} interested</span>
              </button>
            </div>
          </div>

          {/* Description details */}
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Description</span>
              <p className="text-base text-i1 font-body leading-relaxed whitespace-pre-wrap">{offering.description || 'No description provided.'}</p>
            </div>

            {offering.skills.length > 0 && (
              <div className="space-y-2">
                <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Associated Skills</span>
                <div className="flex flex-wrap gap-2">
                  {offering.skills.map((s) => (
                    <span key={s} className="px-3 py-1.5 rounded-xl bg-d5 text-d80 text-sm font-semibold border border-line">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {offering.serviceArea?.trim() && (
              <div className="space-y-1.5 pt-1">
                <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Service Area / Coverage</span>
                <p className="text-base text-i1 font-body font-semibold flex items-center gap-2">
                  <MapPin className="size-4 text-d60 shrink-0" aria-hidden />
                  <span>{offering.serviceArea.trim()}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-d60 bg-wh font-body text-sm font-semibold text-d60 transition-colors hover:bg-d5 active:scale-[0.98]"
          >
            Edit offering
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (
                !window.confirm(
                  'Delete this offering? Any client interest will also be removed.',
                )
              ) {
                return;
              }
              setDeleting(true);
              void (async () => {
                try {
                  await onDelete();
                } finally {
                  setDeleting(false);
                }
              })();
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-neg/40 bg-neg-bg font-body text-sm font-semibold text-neg transition-colors hover:opacity-90 disabled:opacity-50 active:scale-[0.98]"
          >
            <Trash2 className="size-4 shrink-0" aria-hidden />
            {deleting ? 'Deleting…' : 'Delete offering'}
          </button>
        </div>
      </div>
    </div>
  );
}

type ListRow =
  | { kind: 'booking'; b: BookingRecord; index: number; sortMs: number }
  | { kind: 'application'; app: JobApplication; sortMs: number };

export const WorkerMgaTrabahoTab: React.FC<WorkerMgaTrabahoTabProps> = ({
  bookings,
  employerNames,
  applications,
  bookingsLoading,
  onCall,
  onMessage,
  onViewJob,
  onViewBookingInEarnings,
  skillOfferings = [],
  skillOfferingsLoading = false,
  skillOfferingInterest = {},
  onCreateSkillOffering,
  onEditSkillOffering,
  onDeleteSkillOffering,
  onOpenSkillInterestInbox,
}) => {
  const [mainFilter, setMainFilter] = useState<WorkFilter>('pending');
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [offeringDetailId, setOfferingDetailId] = useState<string | null>(null);

  const sortedBookings = useMemo(() => {
    return [...bookings].sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  }, [bookings]);

  const counts = useMemo(() => {
    const c = { active: 0, pending: 0, completed: 0, archived: 0 };
    bookings.forEach((b) => {
      (['active', 'pending', 'completed', 'archived'] as const).forEach((f) => {
        if (bookingMatchesFilter(b, f)) c[f] += 1;
      });
    });
    applications.forEach((app) => {
      (['active', 'pending', 'completed', 'archived'] as const).forEach((f) => {
        if (applicationMatchesFilter(app, f)) c[f] += 1;
      });
    });
    return c;
  }, [bookings, applications]);

  const mergedRows = useMemo(() => {
    const out: ListRow[] = [];
    sortedBookings.forEach((b, i) => {
      if (bookingMatchesFilter(b, mainFilter)) {
        out.push({
          kind: 'booking',
          b,
          index: i,
          sortMs: b.updatedAt?.toMillis?.() ?? 0,
        });
      }
    });
    applications.forEach((app) => {
      if (applicationMatchesFilter(app, mainFilter)) {
        out.push({ kind: 'application', app, sortMs: appliedAtMillis(app) });
      }
    });
    out.sort((a, b) => b.sortMs - a.sortMs);
    return out;
  }, [sortedBookings, applications, mainFilter]);

  const detailBooking =
    detailKey !== null ? sortedBookings.find((b, i) => bookingRowKey(b, i) === detailKey) ?? null : null;

  const offeringDetail =
    offeringDetailId !== null ? skillOfferings.find((o) => o.id === offeringDetailId) ?? null : null;

  const filterChips: { id: WorkFilter; label: string; count: number }[] = [
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'completed', label: 'Done', count: counts.completed },
    { id: 'archived', label: 'Archive', count: counts.archived },
  ];

  const emptyCopy: Record<WorkFilter, { title: string; body: string }> = {
    active: {
      title: 'No active items',
      body: 'Scheduled / in-progress bookings and accepted applications show here.',
    },
    pending: {
      title: 'Nothing pending',
      body: 'Incoming bookings and job applications waiting on the employer appear here.',
    },
    completed: {
      title: 'No completed bookings yet',
      body: 'Finished bookings and employer feedback will appear in Done.',
    },
    archived: {
      title: 'Archive is empty',
      body: 'Cancelled bookings and rejected or withdrawn applications are stored here.',
    },
  };

  return (
    <div className="-mx-5 w-[calc(100%+2.5rem)] px-5 pb-10">
      <p className="mb-3 font-body text-[13px] leading-snug text-i2">
        <span className="font-semibold text-i0">My Jobs</span> — tap a card to open full details.
      </p>

      {!detailBooking && !offeringDetail ? (
        <section className="mb-6 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-brand text-base font-bold text-i0 flex items-center gap-2 min-w-0">
              <span>My Service Offerings</span>
            </h2>
            {onCreateSkillOffering ? (
              <button
                type="button"
                onClick={onCreateSkillOffering}
                className="shrink-0 font-body text-sm font-bold text-a50 hover:underline"
              >
                + Add Offering
              </button>
            ) : null}
          </div>
          {skillOfferingsLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="size-8 animate-spin text-d60" aria-hidden />
            </div>
          ) : skillOfferings.length === 0 ? (
            <p className="rounded-xl border border-line bg-bg px-3 py-3 font-body text-sm text-i2">
              No service offerings posted yet. Add one so clients can find and inquire about your services.
            </p>
          ) : (
            <ul className="space-y-2">
              {skillOfferings.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailKey(null);
                      setOfferingDetailId(o.id);
                    }}
                    className="flex w-full min-h-[72px] items-stretch gap-3 rounded-[14px] border border-[#E2DDD8] bg-wh p-3.5 text-left shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-transform active:scale-[0.99] hover:border-d60/35 focus-visible:outline focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-brand text-[15px] font-bold text-i0 leading-snug line-clamp-2">{o.title}</p>
                      <p className="mt-0.5 font-body text-xs font-semibold text-a50">{formatSkillOfferingRate(o)}</p>
                      <p className="mt-1 font-body text-[11px] font-bold text-d60">
                        <Users className="inline size-3 align-text-bottom mr-0.5" aria-hidden />
                        {skillOfferingInterest[o.id] ?? 0} interested
                      </p>
                    </div>
                    <ChevronRight className="mt-5 size-4 shrink-0 text-i3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {offeringDetail && onEditSkillOffering && onDeleteSkillOffering ? (
        <SkillOfferingDetailPanel
          offering={offeringDetail}
          interestCount={skillOfferingInterest[offeringDetail.id] ?? 0}
          onBack={() => setOfferingDetailId(null)}
          onEdit={() => {
            onEditSkillOffering(offeringDetail);
          }}
          onDelete={async () => {
            await onDeleteSkillOffering(offeringDetail);
            setOfferingDetailId(null);
          }}
          onOpenInterestInbox={onOpenSkillInterestInbox}
        />
      ) : bookingsLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-10 animate-spin text-d60" aria-hidden />
        </div>
      ) : detailBooking ? (
        <BookingDetailPanel
          b={detailBooking}
          employerName={employerNames[detailBooking.clientId] ?? 'Employer'}
          onBack={() => setDetailKey(null)}
          onMessageEmployer={() => void onMessage(detailBooking.clientId)}
          onViewInEarnings={
            detailBooking.status === 'completed' && detailBooking.id && onViewBookingInEarnings
              ? () => onViewBookingInEarnings(detailBooking.id as string)
              : undefined
          }
        />
      ) : (
        <>
          <div className="mb-4 flex w-full flex-wrap gap-2">
            {filterChips.map((c) => (
              <Chip
                key={c.id}
                label={`${c.label} · ${c.count}`}
                active={mainFilter === c.id}
                color="#12A898"
                onClick={() => {
                  setMainFilter(c.id);
                  setDetailKey(null);
                  setOfferingDetailId(null);
                }}
              />
            ))}
          </div>

          <ul className="w-full space-y-3">
            {mergedRows.map((row) => {
              if (row.kind === 'booking') {
                const { b, index } = row;
                const emp = employerNames[b.clientId] ?? 'Employer';
                const sp = statusPresentation(b);
                const k = bookingRowKey(b, index);
                return (
                  <li key={`bk-${k}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setOfferingDetailId(null);
                        setDetailKey(k);
                      }}
                      className="flex w-full min-h-[88px] items-stretch gap-3 rounded-[14px] border border-[#E2DDD8] bg-wh p-4 text-left shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-transform active:scale-[0.99] hover:border-d60/35 focus-visible:outline focus-visible:ring-2 focus-visible:ring-d60"
                    >
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-d60/12 text-d70">
                        <Briefcase className="size-5" aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-body text-[9px] font-bold uppercase tracking-wide ${sp.pill}`}
                          >
                            {sp.shortLabel}
                          </span>
                          {b.completionRating != null ? (
                            <span className="flex items-center gap-0.5 font-body text-[10px] font-bold text-i0">
                              <Star className="size-3 fill-g50 text-g50" aria-hidden />
                              {b.completionRating}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 font-brand text-[15px] font-bold text-i0 leading-snug">{emp}</p>
                        <p className="mt-0.5 font-body text-[13px] text-i2 leading-relaxed">{b.description || 'Booking'}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                          <span className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-i3">
                            <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                            {previewDateLine(b)}
                          </span>
                          <span className="font-brand text-[15px] font-extrabold text-g50">{formatPHP(b.totalSnapshot)}</span>
                        </div>
                      </div>
                      <ChevronRight className="mt-6 size-5 shrink-0 text-i3 self-start" aria-hidden />
                    </button>
                  </li>
                );
              }

              const { app } = row;
              const asp = applicationStatusPresentation(app);
              const sub = formatAppliedShort(app);
              const jobIdForOpen = app.jobId?.trim() ? app.jobId : '';
              const openJob = jobIdForOpen ? () => onViewJob(jobIdForOpen) : undefined;
              return (
                <li key={`app-${app.id}`} className="w-full">
                  <div
                    role={openJob ? 'button' : undefined}
                    tabIndex={openJob ? 0 : undefined}
                    onClick={openJob}
                    onKeyDown={(e) => {
                      if (!openJob) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openJob();
                      }
                    }}
                    className={`w-full rounded-[14px] border border-[#E2DDD8] bg-wh p-4 text-left shadow-[0_2px_12px_rgba(0,0,0,0.06)] ${
                      openJob ? 'cursor-pointer transition-transform active:scale-[0.99] hover:border-d60/35' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-g10 text-g60">
                        <FileText className="size-5" aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-body text-[9px] font-bold uppercase tracking-wide ${asp.pill}`}
                          >
                            {asp.label}
                          </span>
                          {sub ? (
                            <span className="font-body text-[10px] font-semibold text-i3">{sub}</span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 font-brand text-[15px] font-bold leading-tight text-i0">
                          {applicationTitle(app)}
                        </p>
                        <p className="mt-0.5 font-body text-[13px] text-i2 leading-relaxed">
                          {app.employerName?.trim() || 'Employer'}
                        </p>
                        {typeof app.budget?.min === 'number' && typeof app.budget?.max === 'number' ? (
                          <p className="mt-1 font-body text-[12px] font-semibold text-g50">
                            {formatPHP(app.budget.min)}–{formatPHP(app.budget.max)}
                          </p>
                        ) : null}
                        {openJob ? (
                          <p className="mt-2 font-body text-[11px] font-semibold text-d60">Tap to view the job post →</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 flex w-full flex-wrap gap-2 border-t border-line/80 pt-3">
                      {jobIdForOpen ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewJob(jobIdForOpen);
                          }}
                          className="min-h-[40px] rounded-[12px] border-2 border-line bg-wh px-4 font-body text-[13px] font-bold text-i0 hover:border-d60/40"
                        >
                          View Post
                        </button>
                      ) : null}
                      {app.status === 'accepted' && app.employerPhone ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCall(app.employerPhone!);
                          }}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[12px] border-2 border-d60 bg-wh px-4 font-body text-[13px] font-bold text-d60"
                        >
                          <Phone className="size-3.5 shrink-0" aria-hidden />
                          Call
                        </button>
                      ) : null}
                      {app.employerId ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onMessage(app.employerId);
                          }}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-[12px] bg-a50 px-4 font-body text-[13px] font-bold text-wh hover:bg-a60 sm:flex-none"
                        >
                          <MessageSquare className="size-3.5 shrink-0" aria-hidden />
                          Message
                          {app.unreadMessages != null && app.unreadMessages > 0 ? (
                            <span className="ml-0.5 rounded-full bg-wh px-1.5 py-0.5 text-[10px] font-bold text-a50">
                              {app.unreadMessages}
                            </span>
                          ) : null}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {mergedRows.length === 0 ? (
            <div className="mt-10 w-full rounded-[14px] border-2 border-dashed border-line bg-bg px-4 py-10 text-center">
              <Briefcase className="mx-auto size-11 text-i3 opacity-70" aria-hidden />
              <p className="mt-3 font-brand text-base font-bold text-i0 leading-snug">{emptyCopy[mainFilter].title}</p>
              <p className="mt-1.5 font-body text-xs leading-relaxed text-i2">{emptyCopy[mainFilter].body}</p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};
