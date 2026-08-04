import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  MessageSquare,
  Phone,
  Star,
  Loader2,
  Clock,
} from 'lucide-react';
import type { BookingRecord } from '../../lib/bookingAPI';
import { fetchBooking } from '../../lib/bookingAPI';
import type { JobApplication, JobPosting } from '../../types/matching';
import { formatPHP } from '../../lib/utils';
import { db } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { LogoBadge } from '../ui/Logo';
import { BookingCountdown } from '../ui/BookingCountdown';
import { BookingTransactionActions } from './BookingTransactionActions';
import { useAuth } from '../../context/AuthContext';
import { bookingStartDate } from '../../lib/bookingCountdown';

type JobDetailType = 'booking' | 'application';

interface WorkerJobDetailScreenProps {
  type: JobDetailType;
  booking?: BookingRecord;
  employerName?: string;
  application?: JobApplication;
  onBack: () => void;
  onCall?: (phone: string) => void;
  onMessageEmployer: () => void;
  onViewJob?: (jobId: string) => void;
  onViewInEarnings?: () => void;
}

function previewDateLine(b: BookingRecord): string {
  if (b.bookingDateKeys && b.bookingDateKeys.length > 0) {
    const head = b.bookingDateKeys.slice(0, 3).join(' · ');
    return b.bookingDateKeys.length > 3 ? `${head}…` : head;
  }
  return `${b.bookingDays} day${b.bookingDays !== 1 ? 's' : ''}`;
}

function bucketOf(b: BookingRecord): 'incoming' | 'active' | 'wip' | 'done' | 'archive' {
  const s = b.status;
  if (s === 'pending_worker' || s === 'pending' || s === 'changes_requested') return 'incoming';
  if (s === 'confirmed' || s === 'check_in_pending') return 'active';
  if (s === 'in_progress') return 'wip';
  if (s === 'completed') return 'done';
  return 'archive';
}

function statusPresentation(b: BookingRecord): { pill: string; shortLabel: string } {
  switch (bucketOf(b)) {
    case 'incoming':
      return { pill: 'bg-a10 text-a60', shortLabel: 'Needs reply' };
    case 'active':
      return { pill: 'bg-pos-bg text-pos', shortLabel: 'Confirmed' };
    case 'wip':
      return { pill: 'bg-d5 text-d70', shortLabel: 'In progress' };
    case 'done':
      return { pill: 'bg-pos-bg text-pos', shortLabel: 'Done' };
    default:
      return { pill: 'bg-bg text-i2', shortLabel: 'Closed' };
  }
}

function applicationStatusPresentation(app: JobApplication): { pill: string; label: string } {
  switch (app.status) {
    case 'accepted':
      return { pill: 'bg-pos-bg text-pos', label: 'Accepted' };
    case 'rejected':
      return { pill: 'bg-neg-bg text-neg', label: 'Declined' };
    case 'withdrawn':
      return { pill: 'bg-bg text-i2', label: 'Withdrawn' };
    case 'viewed':
    case 'shortlisted':
      return { pill: 'bg-d5 text-d70', label: app.status === 'viewed' ? 'Viewed' : 'Shortlisted' };
    default:
      return { pill: 'bg-g10 text-g60', label: 'Waiting' };
  }
}

function appliedAtLabel(application: JobApplication): string {
  const raw = application.appliedAt as
    | { toDate?: () => Date; seconds?: number }
    | Date
    | string
    | number
    | undefined;
  if (!raw) return '—';
  let d: Date;
  if (raw instanceof Date) d = raw;
  else if (typeof raw === 'object' && typeof raw.toDate === 'function') d = raw.toDate();
  else if (typeof raw === 'object' && typeof raw.seconds === 'number')
    d = new Date(raw.seconds * 1000);
  else d = new Date(raw as string | number);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">{label}</p>
        <div className="mt-0.5 font-body text-[15px] font-semibold leading-snug text-i0">
          {children}
        </div>
      </div>
    </div>
  );
}

export const WorkerJobDetailScreen: React.FC<WorkerJobDetailScreenProps> = ({
  type,
  booking,
  employerName = 'Employer',
  application,
  onBack,
  onCall,
  onMessageEmployer,
  onViewJob,
  onViewInEarnings,
}) => {
  const { user } = useAuth();
  const [jobPost, setJobPost] = useState<JobPosting | null>(null);
  const [loadingJob, setLoadingJob] = useState(false);
  const [liveBooking, setLiveBooking] = useState<BookingRecord | undefined>(booking);

  useEffect(() => {
    setLiveBooking(booking);
  }, [booking]);

  const activeBooking = liveBooking ?? booking;
  const isBooking = type === 'booking' && !!activeBooking;
  const isApp = type === 'application' && application;

  useEffect(() => {
    if (type === 'application' && application?.jobId) {
      setLoadingJob(true);
      const fetchJob = async () => {
        try {
          const docRef = doc(db, 'jobs', application.jobId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const jd = docSnap.data();
            let startDate: Date | undefined;
            if (jd.startDate) {
              if (jd.startDate.toDate) startDate = jd.startDate.toDate();
              else if (jd.startDate.seconds) startDate = new Date(jd.startDate.seconds * 1000);
              else startDate = new Date(jd.startDate);
            }
            setJobPost({ ...jd, id: docSnap.id, startDate } as JobPosting);
          }
        } catch (err) {
          console.error('Error fetching job details in detail screen:', err);
        } finally {
          setLoadingJob(false);
        }
      };
      void fetchJob();
    } else {
      setJobPost(null);
    }
  }, [type, application?.jobId]);

  if (isApp && loadingJob) {
    return (
      <div data-presence="focused" className="flex h-screen items-center justify-center bg-wh">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-d60" />
          <p className="font-body text-sm font-semibold text-i2">Loading details...</p>
        </div>
      </div>
    );
  }

  const sp = isBooking ? statusPresentation(activeBooking!) : null;
  const asp = isApp ? applicationStatusPresentation(application!) : null;
  const statusLabel = isBooking ? sp!.shortLabel : asp!.label;
  const statusPillClass = isBooking ? sp!.pill : asp!.pill;

  const clientDisplayName = isBooking
    ? employerName
    : jobPost?.hirerName || application!.employerName || 'Employer';

  const pendingPay =
    isBooking &&
    (activeBooking!.status === 'pending_worker' ||
      activeBooking!.status === 'pending' ||
      activeBooking!.status === 'changes_requested');

  const payAmount = isBooking
    ? formatPHP(activeBooking!.agreedProposal?.total ?? activeBooking!.totalSnapshot)
    : (() => {
        const raw = jobPost?.budget || application!.budget;
        if (!raw) return '—';
        const base =
          raw.min === raw.max
            ? formatPHP(raw.min)
            : `${formatPHP(raw.min)} – ${formatPHP(raw.max)}`;
        const suffix =
          raw.type === 'hourly' ? '/hr' : raw.type === 'daily' ? '/day' : '';
        return `${base}${suffix}`;
      })();

  const jobTitle = isBooking
    ? activeBooking!.jobTitle?.trim() || 'Booking'
    : jobPost?.title || 'Application';

  const whenLine = isBooking
    ? [
        previewDateLine(activeBooking!),
        activeBooking!.timeSlotLabel || null,
      ]
        .filter(Boolean)
        .join(' · ')
    : appliedAtLabel(application!);

  const whereLine = isBooking
    ? activeBooking!.location?.trim() || 'Location TBD'
    : jobPost?.location?.address ||
      application!.location?.address ||
      jobPost?.location?.city ||
      application!.location?.city ||
      'Near you';

  const desc = isBooking
    ? activeBooking!.description?.trim() || ''
    : jobPost?.description?.trim() || '';

  const showCountdown =
    isBooking &&
    ['confirmed', 'check_in_pending', 'in_progress'].includes(activeBooking!.status);
  const startAt = isBooking ? bookingStartDate(activeBooking!) : null;

  return (
    <div data-presence="focused" className="flex min-h-screen flex-col bg-bg font-body text-i0">
      <div className="sticky top-0 z-50 flex items-center gap-3 border-b border-line bg-wh px-4 pb-3 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-brand text-lg font-bold text-i0">
            {isBooking ? 'Booking' : 'Application'}
          </h2>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 font-body text-[11px] font-bold ${statusPillClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {/* One card — everything that matters */}
        <section className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm">
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-brand text-xl font-extrabold leading-tight text-i0">
                  {jobTitle}
                </h3>
                <p className="mt-1 font-body text-sm text-i2">with {clientDisplayName}</p>
              </div>
              {showCountdown ? <BookingCountdown target={startAt} active /> : null}
            </div>

            <div className="rounded-2xl bg-g10 px-4 py-3">
              <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i2">
                {pendingPay ? 'Proposed pay' : isBooking ? 'Agreed pay' : 'Budget'}
              </p>
              <p className="font-brand text-2xl font-extrabold text-g60">{payAmount}</p>
            </div>

            <div className="space-y-4">
              <DetailRow icon={<CalendarDays className="size-4" />} label="When">
                {whenLine}
              </DetailRow>
              <DetailRow icon={<MapPin className="size-4" />} label="Where">
                {whereLine}
              </DetailRow>
              {desc ? (
                <DetailRow icon={<Clock className="size-4" />} label="What">
                  <p className="whitespace-pre-wrap font-normal text-i1 line-clamp-4">{desc}</p>
                </DetailRow>
              ) : null}
            </div>

            {isBooking && activeBooking!.attachmentPhotoURL ? (
              <img
                src={activeBooking!.attachmentPhotoURL}
                alt=""
                className="max-h-48 w-full rounded-2xl border border-line object-cover"
              />
            ) : null}

            {isApp && application!.coverLetter ? (
              <p className="rounded-2xl bg-bg px-3 py-2.5 font-body text-sm italic text-i2">
                “{application!.coverLetter}”
              </p>
            ) : null}

            {isApp &&
            ((jobPost?.skillsRequired && jobPost.skillsRequired.length > 0) ||
              (application!.skillsRequired && application!.skillsRequired.length > 0)) ? (
              <div className="flex flex-wrap gap-1.5">
                {((jobPost?.skillsRequired || application!.skillsRequired) ?? []).map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-d5 px-2.5 py-1 font-body text-xs font-semibold text-d70"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : null}

            {isBooking && (activeBooking!.jobStartedAt || activeBooking!.jobCompletedAt) ? (
              <p className="font-body text-xs text-i2">
                {activeBooking!.jobStartedAt
                  ? `Started ${activeBooking!.jobStartedAt.toDate().toLocaleString()}`
                  : null}
                {activeBooking!.jobStartedAt && activeBooking!.jobCompletedAt ? ' · ' : null}
                {activeBooking!.jobCompletedAt
                  ? `Done ${activeBooking!.jobCompletedAt.toDate().toLocaleString()}`
                  : null}
              </p>
            ) : null}

            {isBooking && activeBooking!.status === 'completed' ? (
              <div className="rounded-2xl border border-pos/30 bg-pos-bg/40 px-3 py-3">
                <p className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-pos">
                  Feedback
                </p>
                {activeBooking!.completionRating != null ? (
                  <div className="mb-2 flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`size-4 ${
                            i < activeBooking!.completionRating!
                              ? 'fill-g50 text-g50'
                              : 'fill-transparent text-i3'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-brand text-sm font-bold text-i0">
                      {activeBooking!.completionRating}/5
                    </span>
                  </div>
                ) : null}
                {activeBooking!.wouldRehireWorker != null ? (
                  <p className="font-body text-sm text-i1">
                    {activeBooking!.wouldRehireWorker
                      ? 'Would hire again'
                      : 'Would not rehire for now'}
                  </p>
                ) : null}
                {activeBooking!.completionFeedback?.trim() ? (
                  <p className="mt-1 font-body text-sm text-i2">
                    {activeBooking!.completionFeedback}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

        {/* Actions only — not more cards */}
        <div className="space-y-3 pb-6">
          {isBooking && activeBooking && user?.uid ? (
            <BookingTransactionActions
              booking={activeBooking}
              currentUserId={user.uid}
              hideProposalSummary
              onChanged={() => {
                if (!activeBooking.id) return;
                void fetchBooking(activeBooking.id).then((b) => {
                  if (b) setLiveBooking(b);
                });
              }}
            />
          ) : null}

          {isApp && onViewJob && application!.jobId ? (
            <button
              type="button"
              onClick={() => onViewJob(application!.jobId!)}
              className="flex min-h-[50px] w-full items-center justify-center rounded-2xl border-2 border-d60 bg-wh font-body text-base font-bold text-d70"
            >
              View job post
            </button>
          ) : null}

          {isBooking &&
          onViewInEarnings &&
          activeBooking!.status === 'completed' &&
          activeBooking!.id ? (
            <button
              type="button"
              onClick={onViewInEarnings}
              className="flex min-h-[50px] w-full items-center justify-center rounded-2xl border-2 border-g50 bg-g10 font-body text-base font-bold text-g60"
            >
              View in earnings
            </button>
          ) : null}

          {isApp &&
          onCall &&
          application!.status === 'accepted' &&
          application!.employerPhone ? (
            <button
              type="button"
              onClick={() => onCall(application!.employerPhone!)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-pos font-body text-base font-bold text-wh"
            >
              <Phone className="size-4 shrink-0" />
              Call employer
            </button>
          ) : null}

          <button
            type="button"
            onClick={onMessageEmployer}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-a50 font-body text-base font-bold text-wh"
          >
            <MessageSquare className="size-4 shrink-0" />
            Message
          </button>
        </div>
      </div>
    </div>
  );
};
