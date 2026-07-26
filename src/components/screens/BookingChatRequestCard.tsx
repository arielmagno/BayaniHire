/**
 * In-chat booking: compact summary + worker actions while pending + employer lifecycle (start / complete).
 */

import {
  Briefcase,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  MessageSquareWarning,
  QrCode,
  Star,
  XCircle,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { BookingRecord } from '../../lib/bookingAPI';
import { subscribeBookingById, uploadBookingPhoto } from '../../lib/bookingAPI';
import {
  bookingScheduleWindow,
  bookingToGoogleCalendarUrl,
  bookingToIcsDownload,
  downloadIcsHref,
} from '../../lib/bookingCalendarIcs';
import {
  clientCompleteBookingLifecycle,
  completeWorkerBookingResponse,
} from '../../lib/bookingChatNotifications';
import { getUserProfile } from '../../lib/userAPI';
import { formatPHP } from '../../lib/utils';

function isPendingWorkerReview(b: BookingRecord): boolean {
  return b.status === 'pending_worker' || b.status === 'pending';
}

const MAX_COMPLETION_PHOTOS = 4;
const FEEDBACK_MIN = 10;

function statusLabel(status: BookingRecord['status']): { label: string; className: string } {
  switch (status) {
    case 'confirmed':
      return { label: 'Confirmed', className: 'bg-pos/15 text-pos border-pos/30' };
    case 'check_in_pending':
      return { label: 'Check-In Pending', className: 'bg-a50/15 text-a50 border-a50/35' };
    case 'in_progress':
      return { label: 'In Progress', className: 'bg-d10 text-d70 border-d30' };
    case 'declined':
      return { label: 'Declined', className: 'bg-neg/10 text-neg border-neg/25' };
    case 'changes_requested':
      return { label: 'Changes Requested', className: 'bg-a50/15 text-a50 border-a50/35' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-i0/10 text-i2 border-line' };
    case 'completed':
      return { label: 'Completed', className: 'bg-d10 text-d80 border-d30' };
    default:
      return { label: status, className: 'bg-i0/10 text-i2 border-line' };
  }
}

export interface BookingChatRequestCardProps {
  bookingId: string;
  currentUserId: string;
  /** System line from the message (fallback if booking missing). */
  summaryLine?: string;
  onOpenVerifiedStart?: (booking: BookingRecord) => Promise<void> | void;
}

export const BookingChatRequestCard: React.FC<BookingChatRequestCardProps> = ({
  bookingId,
  currentUserId,
  summaryLine,
  onOpenVerifiedStart,
}) => {
  const { refreshProfile } = useAuth();
  const [booking, setBooking] = useState<BookingRecord | null | undefined>(undefined);
  const [clientName, setClientName] = useState<string>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCompleteForm, setShowCompleteForm] = useState(false);
  const [completionFeedback, setCompletionFeedback] = useState('');
  const [completionRating, setCompletionRating] = useState(0);
  const [wouldRehire, setWouldRehire] = useState<boolean | null>(null);
  const [completionFiles, setCompletionFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!bookingId.trim()) {
      setBooking(null);
      return;
    }
    const unsub = subscribeBookingById(bookingId, setBooking);
    return () => unsub();
  }, [bookingId]);

  useEffect(() => {
    if (booking?.status !== 'in_progress') {
      setShowCompleteForm(false);
      setCompletionFeedback('');
      setCompletionRating(0);
      setWouldRehire(null);
      setCompletionFiles([]);
    }
  }, [booking?.status, booking?.id]);

  useEffect(() => {
    if (!booking?.clientId) return;
    let cancelled = false;
    void (async () => {
      try {
        const p = await getUserProfile(booking.clientId);
        if (!cancelled && p?.name) setClientName(p.name);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [booking?.clientId, booking?.workerId, currentUserId]);

  const schedule = useMemo(() => {
    if (!booking) return null;
    return bookingScheduleWindow({
      scheduledAt: booking.scheduledAt,
      durationHours: booking.durationHours,
    });
  }, [booking]);

  if (booking === undefined) {
    return (
      <div className="flex w-full max-w-md items-center justify-center gap-2 rounded-2xl border border-d60/35 bg-wh px-4 py-6 shadow-sm">
        <Loader2 className="size-5 animate-spin text-d60" />
        <span className="font-body text-sm text-i2">Loading booking...</span>
      </div>
    );
  }

  if (booking === null) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-d60/35 bg-wh px-4 py-3 shadow-sm">
        <div className="flex items-start gap-2">
          <Briefcase className="mt-0.5 size-4 shrink-0 text-d70" aria-hidden />
          <p className="text-left font-body text-sm leading-relaxed text-i0">
            {summaryLine ?? 'Booking not found.'}
          </p>
        </div>
      </div>
    );
  }

  const viewerIsWorker = currentUserId === booking.workerId;
  const viewerIsClient = currentUserId === booking.clientId;
  const pending = isPendingWorkerReview(booking);
  const st = statusLabel(booking.status);
  const jobTitle =
    booking.jobTitle?.trim() ||
    booking.description
      .split('\n')
      .map((part) => part.trim())
      .find(Boolean) ||
    'Work Booking';
  const scopeOfWork =
    booking.scopeOfWork?.trim() ||
    booking.description
      .split('\n')
      .slice(1)
      .join('\n')
      .trim() ||
    booking.description.trim() ||
    'Scope of work will be confirmed in chat.';
  const startDateLabel = schedule
    ? schedule.start.toLocaleString(undefined, {
        dateStyle: 'full',
        timeStyle: 'short',
      })
    : booking.scheduledAt.toDate().toLocaleString(undefined, {
        dateStyle: 'full',
        timeStyle: 'short',
      });
  const clientDisplayName = clientName.trim() || (viewerIsClient ? 'You' : 'Client');

  const calTitle = `HireHero · ${viewerIsWorker ? clientName || 'Booking' : 'Work'}`;
  const calDetails = `${booking.description}\n\nPayment: ${formatPHP(booking.totalSnapshot)}`;

  return (
    <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-d60/35 bg-wh shadow-md">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-d5 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-d60/15">
            <Briefcase className="size-4 text-d70" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="font-brand text-sm font-bold text-i0 truncate">Booking</p>
            <p className="font-body text-xs text-i2 truncate">
              {viewerIsWorker
                ? `${clientName || 'Employer'}`
                : viewerIsClient
                  ? 'Sent to worker'
                  : 'Details'}
            </p>
          </div>
        </div>
        {!pending ? (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 font-body text-xs font-bold uppercase tracking-wide ${st.className}`}
          >
            {st.label}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-a50/40 bg-a50/10 px-2.5 py-0.5 font-body text-xs font-bold uppercase tracking-wide text-a50">
            Pending
          </span>
        )}
      </div>

      {/* Official job summary */}
      <div className="space-y-3 px-4 py-3 font-body text-sm text-i1">
        <div className="overflow-hidden rounded-[22px] border-2 border-d60/25 bg-[linear-gradient(135deg,rgba(18,168,152,0.10),rgba(255,255,255,1),rgba(255,95,31,0.08))] shadow-sm">
          <div className="flex items-center gap-2 border-b border-d60/15 px-4 py-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-wh shadow-sm">
              <FileText className="size-4 text-d70" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="font-brand text-sm font-bold text-i0">Official Job Summary</p>
              <p className="font-body text-xs text-i2">
                Documented in thread for both client and worker
              </p>
            </div>
          </div>

          <div className="grid gap-3 px-4 py-4">
            <div className="rounded-2xl border border-wh/70 bg-wh/90 px-3 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-d70">Job Title</p>
              <p className="mt-1 font-brand text-lg font-extrabold leading-tight text-i0">
                {jobTitle}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-wh/70 bg-wh/85 px-3 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-d70">Start Date</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-i0">{startDateLabel}</p>
              </div>
              <div className="rounded-2xl border border-wh/70 bg-wh/85 px-3 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-d70">Client</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-i0">{clientDisplayName}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-wh/70 bg-wh/85 px-3 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-d70">Address</p>
              <div className="mt-1 flex gap-2 text-sm leading-relaxed text-i0">
                <MapPin className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
                <span>{(booking.location || '').trim() || 'Address will be confirmed in chat.'}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-wh/70 bg-wh/90 px-3 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-d70">Scope of Work</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-i0">
                {scopeOfWork}
              </p>
            </div>
          </div>
        </div>

        {booking.attachmentPhotoURL ? (
          <div className="overflow-hidden rounded-2xl border border-line bg-bg">
            <img src={booking.attachmentPhotoURL} alt="" className="max-h-44 w-full object-cover" />
          </div>
        ) : null}

        <div className="rounded-2xl border-2 border-d60/40 bg-d5/30 px-3 py-3">
          <p className="font-brand text-xs font-bold uppercase tracking-wide text-d70">Schedule</p>
          <p className="mt-1 font-brand text-base font-extrabold text-i0">
            {booking.bookingDateKeys.length > 0
              ? booking.bookingDateKeys.join(' · ')
              : `${booking.bookingDays} day${booking.bookingDays === 1 ? '' : 's'}`}
          </p>
          <p className="mt-1 text-sm font-semibold text-d70">
            Time: {booking.timeSlotLabel || '—'}
            {schedule
              ? ` · ${schedule.start.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
              : null}
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {schedule ? (
              <>
                <a
                  href={bookingToGoogleCalendarUrl({
                    title: calTitle,
                    details: calDetails,
                    location: booking.location,
                    start: schedule.start,
                    end: schedule.end,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 min-w-[8rem] items-center justify-center gap-2 rounded-xl border-2 border-d60 bg-wh px-4 py-3 font-body text-base font-bold text-d70 hover:bg-d5 min-h-[44px]"
                >
                  <CalendarDays className="size-4 shrink-0" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const u = booking.id ?? bookingId;
                    const { href, filename } = bookingToIcsDownload({
                      uid: `${u}-${schedule.start.getTime()}`,
                      title: calTitle,
                      description: calDetails,
                      location: booking.location,
                      start: schedule.start,
                      end: schedule.end,
                    });
                    downloadIcsHref(href, filename);
                  }}
                  className="inline-flex flex-1 min-w-[8rem] items-center justify-center gap-2 rounded-xl bg-d60 px-4 py-3 font-body text-base font-bold text-wh hover:bg-d70 min-h-[44px]"
                >
                  <CalendarDays className="size-4 shrink-0 text-wh" />
                  Download (.ics)
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-3 rounded-xl border border-g30/50 bg-g10/40 px-3 py-2.5">
          <span className="text-xs font-bold uppercase tracking-wide text-i2">Agreed Payment</span>
          <span className="font-brand text-xl font-extrabold text-a50">
            {formatPHP(booking.totalSnapshot)}
          </span>
        </div>

        {(booking.location || '').trim().length > 0 ? (
          <div className="flex gap-2 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
            <span className="leading-relaxed">{booking.location}</span>
          </div>
        ) : null}
      </div>

      {/* Enhanced worker status banners */}
      {!pending && viewerIsWorker && booking.status === 'confirmed' && !booking.jobStartedAt ? (
        <div className="mx-4 mb-3 rounded-2xl border-2 border-d60/40 bg-d5 px-4 py-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-d60 rounded-xl flex items-center justify-center">
              <Clock className="w-5 h-5 text-wh" />
            </div>
            <div className="flex-1">
              <p className="font-brand font-bold text-base text-d80 mb-1">Waiting for Client</p>
              <p className="font-body text-sm text-i1 leading-relaxed">
                The booking is confirmed. The client will start work and verify your presence with
                QR code when it's time to begin.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {!pending && viewerIsWorker && booking.status === 'check_in_pending' ? (
        <div className="mx-4 mb-3 rounded-2xl border-2 border-a50/40 bg-a10 px-4 py-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-a50 rounded-xl flex items-center justify-center animate-pulse">
              <QrCode className="w-5 h-5 text-wh" />
            </div>
            <div className="flex-1">
              <p className="font-brand font-bold text-base text-a60 mb-1">QR Check-In Required</p>
              <p className="font-body text-sm text-i1 leading-relaxed">
                The client has initiated verified start. Scan their QR code or use PIN to begin
                work.
              </p>
              {onOpenVerifiedStart ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    setBusy(true);
                    void Promise.resolve(onOpenVerifiedStart(booking))
                      .catch((e) =>
                        setError(e instanceof Error ? e.message : 'Could not open check-in.'),
                      )
                      .finally(() => setBusy(false));
                  }}
                  className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-a50 px-4 py-2.5 font-body text-sm font-bold text-wh shadow-md disabled:opacity-50 hover:bg-a60 transition-colors"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <QrCode className="size-4" />}
                  Open QR / PIN
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Read-only lifecycle (worker sees employer-driven progress only) */}
      {!pending &&
      viewerIsWorker &&
      booking.status !== 'declined' &&
      booking.status !== 'changes_requested' &&
      booking.status !== 'confirmed' &&
      booking.status !== 'check_in_pending' ? (
        <div className="mx-4 mb-3 rounded-xl border border-line bg-bg px-3 py-2.5 font-body text-xs text-i2">
          <p className="font-bold text-i0 text-sm">Work Progress</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-i1">
            {booking.jobStartedAt ? (
              <li>Started by client: {booking.jobStartedAt.toDate().toLocaleString()}</li>
            ) : booking.status === 'in_progress' ? (
              <li>Work is currently in progress.</li>
            ) : null}
            {booking.jobCompletedAt ? (
              <li>Completed by client: {booking.jobCompletedAt.toDate().toLocaleString()}</li>
            ) : null}
            {booking.status === 'completed' ? (
              <li className="font-semibold text-pos">
                Completed — the client's feedback appears here in real time.
              </li>
            ) : null}
          </ul>
          {booking.status === 'completed' ? (
            <div className="mt-4 space-y-3 rounded-2xl border-2 border-pos/35 bg-wh px-3 py-3 text-i0">
              <p className="font-brand text-xs font-bold uppercase tracking-wide text-d70">
                Client Feedback
              </p>
              {booking.completionRating != null ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`Rating ${booking.completionRating} out of 5`}
                  >
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`size-6 shrink-0 ${
                          i < (booking.completionRating ?? 0)
                            ? 'fill-g50 text-g50'
                            : 'fill-transparent text-i4'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-brand text-lg font-extrabold text-i0">
                    {booking.completionRating}/5
                  </span>
                </div>
              ) : (
                <p className="text-sm text-i2">No rating was recorded for this older booking.</p>
              )}
              {booking.wouldRehireWorker != null ? (
                <p className="rounded-xl bg-d5 px-3 py-2 font-body text-sm font-semibold text-i0">
                  {booking.wouldRehireWorker
                    ? 'Client would hire you again.'
                    : 'Client would not rehire at this time.'}
                </p>
              ) : null}
              {booking.completionFeedback?.trim() ? (
                <div>
                  <p className="text-xs font-bold uppercase text-i2">Comment</p>
                  <p className="mt-1 whitespace-pre-wrap font-body text-sm leading-relaxed text-i1">
                    {booking.completionFeedback}
                  </p>
                </div>
              ) : booking.completionRating != null ? null : (
                <p className="text-sm text-i2">No comment was recorded.</p>
              )}
              {booking.completionPhotoURLs && booking.completionPhotoURLs.length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase text-i2">Completion Photos</p>
                  <div className="grid grid-cols-2 gap-2">
                    {booking.completionPhotoURLs.map((url) => (
                      <div
                        key={url}
                        className="overflow-hidden rounded-xl border border-line bg-bg"
                      >
                        <img src={url} alt="" className="h-28 w-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          <p className="mt-3 text-[11px] leading-relaxed text-i3">
            As the worker, this progress view is read-only. Only the client can start and complete
            the work lifecycle.
          </p>
        </div>
      ) : null}

      {!pending && viewerIsClient && booking.status === 'completed' ? (
        <div className="mx-4 mb-3 rounded-2xl border-2 border-d60/30 bg-d5/40 px-3 py-3 font-body">
          <p className="font-brand text-xs font-bold uppercase tracking-wide text-d70">
            Your Submission
          </p>
          {booking.completionRating != null ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`size-5 shrink-0 ${
                      i < (booking.completionRating ?? 0)
                        ? 'fill-g50 text-g50'
                        : 'fill-transparent text-i4'
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-i0">{booking.completionRating}/5</span>
            </div>
          ) : null}
          {booking.wouldRehireWorker != null ? (
            <p className="mt-2 text-sm font-semibold text-i0">
              Rehire: {booking.wouldRehireWorker ? 'Yes' : 'No'}
            </p>
          ) : null}
          {booking.completionFeedback?.trim() ? (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-i1">
              {booking.completionFeedback}
            </p>
          ) : null}
          {booking.completionPhotoURLs && booking.completionPhotoURLs.length > 0 ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {booking.completionPhotoURLs.map((url) => (
                <img key={url} src={url} alt="" className="h-24 w-full rounded-xl object-cover" />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!pending && booking.workerMessage?.trim() ? (
        <div className="mx-4 mb-3 rounded-xl border border-line bg-bg px-3 py-2">
          <p className="font-body text-xs font-bold uppercase tracking-wide text-i2">
            Message from Worker
          </p>
          <p className="mt-1 whitespace-pre-wrap font-body text-sm text-i0">
            {booking.workerMessage}
          </p>
        </div>
      ) : null}

      {pending && viewerIsClient ? (
        <div className="mx-4 mb-3 rounded-xl border border-d30 bg-d10 px-3 py-2 font-body text-sm text-i1">
          Waiting for the worker's response. They can also reply from{' '}
          <strong>Incoming Bookings</strong>.
        </div>
      ) : null}

      {/* Enhanced client Start Work section */}
      {!pending && viewerIsClient && booking.status === 'confirmed' ? (
        <div className="border-t border-line bg-bg px-4 py-5">
          <div className="mb-3 flex items-start gap-2 bg-wh rounded-xl px-3 py-2.5 border border-d30">
            <Zap className="w-4 h-4 text-a50 flex-shrink-0 mt-0.5" />
            <p className="font-body text-xs text-i1 leading-relaxed">
              <strong className="text-i0">Ready to begin?</strong> Tap below to verify the worker's
              presence with QR code and officially start the work.
            </p>
          </div>
          {error ? <p className="mb-3 text-sm font-medium text-neg">{error}</p> : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              setBusy(true);
              void Promise.resolve(onOpenVerifiedStart?.(booking))
                .catch((e) => setError(e instanceof Error ? e.message : 'Could not save changes.'))
                .finally(() => setBusy(false));
            }}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-a50 py-4 font-brand text-base font-bold text-wh shadow-lg disabled:opacity-50 hover:shadow-xl transition-all active:scale-[0.98]"
          >
            {busy ? <Loader2 className="size-6 animate-spin" /> : <QrCode className="size-6" />}
            Start Work – QR Verification
          </button>
          <p className="mt-2 text-center font-body text-xs text-i3">
            Both you and the worker must be present at the job location
          </p>
        </div>
      ) : null}

      {!pending && viewerIsClient && booking.status === 'check_in_pending' ? (
        <div className="border-t border-line bg-bg px-4 py-5">
          <div className="mb-3 rounded-xl bg-a50/15 border-2 border-a50/30 px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-a50 rounded-lg flex items-center justify-center animate-pulse">
                <QrCode className="w-4 h-4 text-wh" />
              </div>
              <p className="font-brand font-bold text-sm text-a60">Check-In In Progress</p>
            </div>
            <p className="font-body text-xs text-i1 leading-relaxed">
              Show your QR code to the worker or have them enter the PIN to complete verification.
            </p>
          </div>
          {error ? <p className="mb-3 text-sm font-medium text-neg">{error}</p> : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              setBusy(true);
              void Promise.resolve(onOpenVerifiedStart?.(booking))
                .catch((e) => setError(e instanceof Error ? e.message : 'Could not save changes.'))
                .finally(() => setBusy(false));
            }}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-a50 py-4 font-body text-base font-bold text-wh shadow-md disabled:opacity-50 hover:bg-a60 transition-all"
          >
            {busy ? <Loader2 className="size-6 animate-spin" /> : <QrCode className="size-6" />}
            Open QR Check-In Screen
          </button>
        </div>
      ) : null}

      {/* Work in progress success banner */}
      {!pending && booking.status === 'in_progress' && booking.jobStartedAt ? (
        <div className="mx-4 mb-3 rounded-2xl border-2 border-pos/40 bg-pos-bg px-4 py-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-pos rounded-xl flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-wh" />
            </div>
            <div className="flex-1">
              <p className="font-brand font-bold text-base text-pos mb-1">Work In Progress</p>
              <p className="font-body text-sm text-i1 leading-relaxed mb-2">
                QR check-in completed successfully! Work started at{' '}
                {booking.jobStartedAt.toDate().toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
              {viewerIsClient && (
                <p className="font-body text-xs text-i2">
                  💡 You can mark this job as complete once the work is finished.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {!pending && viewerIsClient && booking.status === 'in_progress' ? (
        <div className="border-t border-line bg-bg px-4 py-4 space-y-3">
          {error ? <p className="text-sm font-medium text-neg">{error}</p> : null}

          {!showCompleteForm ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                setShowCompleteForm(true);
              }}
              className="flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-pos py-3.5 font-body text-base font-bold text-wh disabled:opacity-50 shadow-md"
            >
              <CheckCircle2 className="size-6" aria-hidden />
              Mark as Complete
            </button>
          ) : (
            <>
              <p className="font-brand text-base font-bold text-i0 leading-snug">
                Before completing the work, leave feedback for the worker
              </p>
              <div>
                <label className="font-body text-sm font-bold text-i0">Rating (1–5) *</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCompletionRating(n)}
                      className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border-2 font-brand text-lg font-extrabold transition-colors ${
                        completionRating === n
                          ? 'border-g50 bg-g10 text-g60'
                          : 'border-line bg-wh text-i2 hover:border-d60'
                      }`}
                      aria-label={`${n} stars`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-body text-sm font-bold text-i0">Feedback *</label>
                <textarea
                  value={completionFeedback}
                  onChange={(e) => setCompletionFeedback(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  disabled={busy}
                  placeholder={`Example: Great work, on time, and very professional. (Minimum ${FEEDBACK_MIN} characters)`}
                  className="mt-2 w-full resize-none rounded-2xl border-2 border-line bg-wh px-3 py-3 font-body text-base outline-none focus:border-d60 disabled:opacity-60"
                />
                <p className="mt-1 text-xs text-i3">{completionFeedback.trim().length} / 2000</p>
              </div>
              <div>
                <p className="font-body text-sm font-bold text-i0">
                  Would you hire this worker again? *
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setWouldRehire(true)}
                    className={`min-h-[52px] rounded-2xl border-2 font-body text-base font-bold transition-colors ${
                      wouldRehire === true
                        ? 'border-pos bg-pos/15 text-pos'
                        : 'border-line bg-wh text-i1 hover:border-pos/50'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setWouldRehire(false)}
                    className={`min-h-[52px] rounded-2xl border-2 font-body text-base font-bold transition-colors ${
                      wouldRehire === false
                        ? 'border-i2 bg-i0/10 text-i0'
                        : 'border-line bg-wh text-i1 hover:border-i2/40'
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
              <div>
                <p className="flex items-center gap-2 font-body text-sm font-bold text-i0">
                  <Camera className="size-5 text-d60" aria-hidden />
                  Completion Photos (optional, up to {MAX_COMPLETION_PHOTOS})
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={busy || completionFiles.length >= MAX_COMPLETION_PHOTOS}
                  className="mt-2 block w-full font-body text-sm"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []).filter((f) =>
                      f.type.startsWith('image/'),
                    );
                    setCompletionFiles((prev) =>
                      [...prev, ...picked].slice(0, MAX_COMPLETION_PHOTOS),
                    );
                    e.target.value = '';
                  }}
                />
                {completionFiles.length > 0 ? (
                  <ul className="mt-2 space-y-1 font-body text-sm text-i1">
                    {completionFiles.map((f, i) => (
                      <li
                        key={`${f.name}-${i}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{f.name}</span>
                        <button
                          type="button"
                          className="shrink-0 text-neg text-sm font-bold"
                          disabled={busy}
                          onClick={() =>
                            setCompletionFiles((prev) => prev.filter((_, j) => j !== i))
                          }
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    setShowCompleteForm(false);
                  }}
                  className="min-h-[48px] rounded-2xl border-2 border-line bg-wh font-body text-base font-semibold text-i0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    const fb = completionFeedback.trim();
                    if (fb.length < FEEDBACK_MIN) {
                      setError(`Feedback must be at least ${FEEDBACK_MIN} characters.`);
                      return;
                    }
                    if (completionRating < 1 || completionRating > 5) {
                      setError('Choose a rating from 1 to 5.');
                      return;
                    }
                    if (wouldRehire === null) {
                      setError('Select whether you would rehire this worker.');
                      return;
                    }
                    setBusy(true);
                    void (async () => {
                      try {
                        const urls: string[] = [];
                        for (const file of completionFiles) {
                          const u = await uploadBookingPhoto(currentUserId, file);
                          urls.push(u);
                        }
                        await clientCompleteBookingLifecycle(
                          booking.id ?? bookingId,
                          currentUserId,
                          {
                            feedback: fb,
                            rating: completionRating,
                            wouldRehire,
                            completionPhotoURLs: urls.length ? urls : undefined,
                          },
                        );
                        await refreshProfile();
                        setShowCompleteForm(false);
                      } catch (e) {
                        setError(e instanceof Error ? e.message : 'Could not save changes.');
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-pos py-3.5 font-body text-base font-bold text-wh shadow-md disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="size-6 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-6" />
                  )}
                  Confirm Completion
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {pending && viewerIsWorker ? (
        <div className="border-t border-line bg-bg px-4 py-4">
          <label className="font-body text-xs font-bold uppercase text-i2">
            Note for Client (optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            disabled={busy}
            placeholder="Example: Can we adjust the time or update the schedule?"
            className="mt-2 w-full resize-none rounded-xl border-2 border-line bg-wh px-3 py-2 font-body text-sm outline-none focus:border-d60 disabled:opacity-60"
          />
          {error ? <p className="mt-2 text-sm font-medium text-neg">{error}</p> : null}
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                setBusy(true);
                void completeWorkerBookingResponse({
                  bookingId: booking.id ?? bookingId,
                  workerId: currentUserId,
                  clientId: booking.clientId,
                  decision: 'confirmed',
                  workerMessage: note,
                })
                  .then(() => {
                    setNote('');
                    void refreshProfile();
                  })
                  .catch((e) =>
                    setError(e instanceof Error ? e.message : 'Could not save changes.'),
                  )
                  .finally(() => setBusy(false));
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-pos py-3 font-body text-base font-bold text-wh disabled:opacity-50 min-h-[44px]"
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-5" />
              )}
              Accept Booking
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                setBusy(true);
                void completeWorkerBookingResponse({
                  bookingId: booking.id ?? bookingId,
                  workerId: currentUserId,
                  clientId: booking.clientId,
                  decision: 'changes_requested',
                  workerMessage: note,
                })
                  .then(() => setNote(''))
                  .catch((e) =>
                    setError(e instanceof Error ? e.message : 'Could not save changes.'),
                  )
                  .finally(() => setBusy(false));
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-a50 py-3 font-body text-base font-bold text-a50 disabled:opacity-50 min-h-[44px]"
            >
              <MessageSquareWarning className="size-5" />
              Request Changes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                setBusy(true);
                void completeWorkerBookingResponse({
                  bookingId: booking.id ?? bookingId,
                  workerId: currentUserId,
                  clientId: booking.clientId,
                  decision: 'declined',
                  workerMessage: note,
                })
                  .then(() => setNote(''))
                  .catch((e) =>
                    setError(e instanceof Error ? e.message : 'Could not save changes.'),
                  )
                  .finally(() => setBusy(false));
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-neg/40 py-3 font-body text-base font-bold text-neg disabled:opacity-50 min-h-[44px]"
            >
              <XCircle className="size-5" />
              Decline
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
