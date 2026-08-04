/**
 * Worker My Bookings — pending requests + active + recent work in one place.
 * Previously only showed pending_worker, which made “1 in progress” look empty.
 */

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { BookingRecord, BookingStatus } from '../../lib/bookingAPI';
import { subscribeWorkerAllBookings } from '../../lib/bookingAPI';
import {
  bookingScheduleWindow,
  bookingToGoogleCalendarUrl,
  bookingToIcsDownload,
  downloadIcsHref,
} from '../../lib/bookingCalendarIcs';
import { completeWorkerBookingResponse } from '../../lib/bookingChatNotifications';
import { cn, formatPHP } from '../../lib/utils';
import { getUserProfile } from '../../lib/userAPI';
import { BookingCountdown } from '../ui/BookingCountdown';
import { EmptyPanel } from '../ui/EmptyPanel';
import { LogoBadge } from '../ui/Logo';
import { bookingStartDate } from '../../lib/bookingCountdown';

interface WorkerBookingRequestsScreenProps {
  onBack: () => void;
  /** Open full booking workflow (confirmed / in progress / etc.) */
  onOpenBooking?: (booking: BookingRecord, clientName: string) => void;
  /** Escape hatch when empty — e.g. skill interest inbox */
  onOpenInterests?: () => void;
}

type TabId = 'needs_you' | 'active' | 'past';

const NEEDS_YOU: BookingStatus[] = ['pending_worker', 'pending', 'changes_requested'];
const ACTIVE: BookingStatus[] = ['confirmed', 'check_in_pending', 'in_progress'];

function statusLabel(status: BookingStatus): { label: string; className: string } {
  switch (status) {
    case 'pending_worker':
    case 'pending':
      return { label: 'Needs your reply', className: 'bg-a50/15 text-a50' };
    case 'changes_requested':
      return { label: 'Changes requested', className: 'bg-a50/15 text-a50' };
    case 'confirmed':
      return { label: 'Confirmed', className: 'bg-pos/15 text-pos' };
    case 'check_in_pending':
      return { label: 'Check-in', className: 'bg-a50/15 text-a50' };
    case 'in_progress':
      return { label: 'In progress', className: 'bg-d5 text-d70' };
    case 'completed':
      return { label: 'Completed', className: 'bg-pos/10 text-pos' };
    case 'declined':
      return { label: 'Declined', className: 'bg-neg/10 text-neg' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-bg text-i2' };
    default:
      return { label: status, className: 'bg-bg text-i2' };
  }
}

function bookingTitle(b: BookingRecord): string {
  return b.jobTitle || b.scopeOfWork || b.description?.slice(0, 48) || 'Booking';
}

export function WorkerBookingRequestsScreen({
  onBack,
  onOpenBooking,
  onOpenInterests,
}: WorkerBookingRequestsScreenProps) {
  const { user } = useAuth();
  const [rows, setRows] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>('needs_you');
  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [clientNames, setClientNames] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeWorkerAllBookings(user.uid, (list) => {
      setRows(list);
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid]);

  const needsYou = useMemo(
    () => rows.filter((b) => NEEDS_YOU.includes(b.status)),
    [rows],
  );
  const active = useMemo(() => rows.filter((b) => ACTIVE.includes(b.status)), [rows]);
  const past = useMemo(
    () => rows.filter((b) => !NEEDS_YOU.includes(b.status) && !ACTIVE.includes(b.status)),
    [rows],
  );

  const [tabReady, setTabReady] = useState(false);
  // Land on the first tab that has work so “1 in progress” isn’t an empty Needs-you screen
  useEffect(() => {
    if (loading || tabReady) return;
    if (needsYou.length > 0) setTab('needs_you');
    else if (active.length > 0) setTab('active');
    else setTab('past');
    setTabReady(true);
  }, [loading, tabReady, needsYou.length, active.length]);

  const visible =
    tab === 'needs_you' ? needsYou : tab === 'active' ? active : past;

  useEffect(() => {
    const ids = [...new Set(rows.map((b) => b.clientId).filter(Boolean))];
    let cancelled = false;
    ids.forEach((id) => {
      if (clientNames[id]) return;
      void (async () => {
        try {
          const p = await getUserProfile(id);
          if (!cancelled && p?.name) {
            setClientNames((m) => ({ ...m, [id]: p.name }));
          }
        } catch {
          /* ignore */
        }
      })();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate names once per id
  }, [rows]);

  const schedule = useMemo(() => {
    if (!selected) return null;
    return bookingScheduleWindow({
      scheduledAt: selected.scheduledAt,
      durationHours: selected.durationHours,
    });
  }, [selected]);

  async function respond(decision: 'confirmed' | 'declined' | 'changes_requested') {
    if (!user?.uid || !selected?.id) return;
    const bookingId = selected.id;
    const note = message;
    const clientId = selected.clientId;
    setBusy(true);
    setError(null);
    try {
      await completeWorkerBookingResponse({
        bookingId,
        workerId: user.uid,
        clientId,
        decision,
        workerMessage: note,
      });
      setSelected(null);
      setMessage('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update.');
    } finally {
      setBusy(false);
    }
  }

  function openRow(b: BookingRecord) {
    const name = clientNames[b.clientId] ?? 'Client';
    if (NEEDS_YOU.includes(b.status)) {
      setSelected(b);
      setMessage(b.workerMessage ?? '');
      setError(null);
      return;
    }
    onOpenBooking?.(b, name);
  }

  return (
    <div
      data-presence="operational"
      className="absolute inset-0 z-50 flex flex-col overflow-hidden bg-bg font-body text-i0"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line bg-wh px-4 py-3 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 items-center justify-center rounded-xl border border-line text-i0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <h1 className="font-brand text-xl font-bold text-i0">My bookings</h1>
          <p className="truncate font-body text-sm text-i2">
            Requests, confirmed work, and recent jobs
          </p>
        </div>
      </header>

      <div className="shrink-0 border-b border-line bg-wh px-4 py-2">
        <div
          className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-bg p-1"
          role="tablist"
          aria-label="Booking filters"
        >
          {(
            [
              { id: 'needs_you' as const, label: 'Needs you', count: needsYou.length },
              { id: 'active' as const, label: 'Active', count: active.length },
              { id: 'past' as const, label: 'Past', count: past.length },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 font-body text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                tab === t.id ? 'bg-d60 text-wh shadow-sm' : 'text-i2 hover:bg-wh hover:text-i0',
              )}
            >
              {t.label}
              {t.count > 0 ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                    tab === t.id ? 'bg-wh/20' : 'bg-d5 text-d70',
                  )}
                >
                  {t.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-8 animate-spin text-d60" />
          </div>
        ) : visible.length === 0 ? (
          <EmptyPanel
            icon={CalendarDays}
            title={
              tab === 'needs_you'
                ? 'No requests waiting on you'
                : tab === 'active'
                  ? 'No active bookings'
                  : 'No past bookings yet'
            }
            description={
              tab === 'needs_you'
                ? 'When a client taps Book on your profile or in chat, new requests show here for you to accept.'
                : tab === 'active'
                  ? 'Accepted bookings and work in progress will appear in this tab.'
                  : 'Finished and cancelled bookings will land here.'
            }
            tip={
              <p>
                <span className="font-semibold text-i0">Tip: </span>
                “Interested” on a service is not a booking yet — those live under Interests. Ask the
                client to Book so you get a real schedule and payment amount.
              </p>
            }
            actionLabel={onOpenInterests ? 'Open Interests' : undefined}
            onAction={onOpenInterests}
            actionVariant="secondary"
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((b) => {
              const name = clientNames[b.clientId] ?? 'Client';
              const st = statusLabel(b.status);
              const firstKey = b.bookingDateKeys?.[0];
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => openRow(b)}
                    className="flex w-full min-h-11 items-start gap-3 rounded-[20px] border border-line bg-wh p-4 text-left shadow-sm transition-colors hover:border-d60/50 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-d5 text-d60">
                      {NEEDS_YOU.includes(b.status) ? (
                        <Clock className="h-5 w-5" aria-hidden />
                      ) : (
                        <CalendarDays className="h-5 w-5" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-brand text-[15px] font-bold text-i0">
                          {bookingTitle(b)}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-body text-[10px] font-bold',
                            st.className,
                          )}
                        >
                          {st.label}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate font-body text-sm text-i2">
                        {name}
                        {firstKey ? ` · ${firstKey}` : ''}
                        {b.location ? ` · ${b.location}` : ''}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-brand text-sm font-extrabold text-g60">
                          {formatPHP(b.totalSnapshot || b.agreedProposal?.total || 0)}
                          {NEEDS_YOU.includes(b.status) ? (
                            <span className="ml-1 font-body text-[10px] font-bold uppercase text-i2">
                              proposed
                            </span>
                          ) : null}
                        </span>
                        {['confirmed', 'check_in_pending', 'in_progress'].includes(b.status) ? (
                          <BookingCountdown target={bookingStartDate(b)} active />
                        ) : null}
                      </span>
                    </span>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-i3" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-[1000] flex items-end justify-center bg-i0/45 p-4 sm:items-center"
          role="dialog"
          aria-modal
        >
          <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[20px] bg-wh p-5 shadow-toast">
            <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
              Booking request
            </p>
            <h2 className="mt-1 font-brand text-2xl font-bold text-i0">
              {clientNames[selected.clientId] ?? 'Client'}
            </h2>

            {selected.description ? (
              <p className="mt-4 whitespace-pre-wrap rounded-2xl border border-line bg-d5/40 p-4 font-body text-base leading-relaxed text-i0">
                {selected.description}
              </p>
            ) : null}

            {selected.attachmentPhotoURL ? (
              <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-bg">
                <img
                  src={selected.attachmentPhotoURL}
                  alt=""
                  className="max-h-48 w-full object-cover"
                />
              </div>
            ) : null}

            <div className="mt-4 rounded-2xl border border-d60/40 bg-d5/40 px-4 py-3">
              <p className="font-brand text-sm font-bold uppercase tracking-wide text-d70">
                Schedule
              </p>
              <p className="mt-1 font-brand text-xl font-extrabold leading-tight text-i0">
                {selected.bookingDateKeys.length > 0
                  ? selected.bookingDateKeys.join(' · ')
                  : `${selected.bookingDays} day(s)`}
              </p>
              <p className="mt-1 font-body text-base font-semibold text-d70">
                {selected.timeSlotLabel || '—'}
                {schedule
                  ? ` · ${schedule.start.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`
                  : null}
              </p>
              {schedule ? (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <a
                    href={bookingToGoogleCalendarUrl({
                      title: `HireHero · ${clientNames[selected.clientId] ?? 'Booking'}`,
                      details: `${selected.description}\n\nPayment: ${formatPHP(selected.totalSnapshot)}`,
                      location: selected.location,
                      start: schedule.start,
                      end: schedule.end,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-d60 bg-wh px-4 py-3 font-body text-sm font-bold text-d70 hover:bg-d5"
                  >
                    <CalendarDays className="size-4 shrink-0" />
                    Google Calendar
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const { href, filename } = bookingToIcsDownload({
                        uid: `${selected.id}-${schedule.start.getTime()}`,
                        title: `HireHero · ${clientNames[selected.clientId] ?? 'Booking'}`,
                        description: `${selected.description}\n\nPayment: ${formatPHP(selected.totalSnapshot)}`,
                        location: selected.location,
                        start: schedule.start,
                        end: schedule.end,
                      });
                      downloadIcsHref(href, filename);
                    }}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-d60 px-4 py-3 font-body text-sm font-bold text-wh hover:bg-d70"
                  >
                    Download (.ics)
                  </button>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-baseline justify-between rounded-xl border border-g30/50 bg-g10/50 px-4 py-3">
              <span className="text-sm font-bold uppercase tracking-wide text-i2">
                {NEEDS_YOU.includes(selected.status) ? 'Proposed payment' : 'Agreed payment'}
              </span>
              <span className="font-brand text-2xl font-extrabold text-g60">
                {formatPHP(selected.agreedProposal?.total ?? selected.totalSnapshot)}
              </span>
            </div>

            {(selected.location || '').trim() ? (
              <p className="mt-3 flex gap-2 font-body text-sm text-i1">
                <MapPin className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
                <span>{selected.location}</span>
              </p>
            ) : null}

            <label className="mt-5 block font-body text-sm font-bold uppercase text-i2">
              Message (optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Example: Can we adjust the time?"
              className="mt-2 w-full resize-none rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base outline-none focus:border-d60"
            />

            {error ? <p className="mt-2 text-base font-medium text-neg">{error}</p> : null}

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond('confirmed')}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-pos py-3 font-body text-base font-bold text-wh disabled:opacity-50"
              >
                {busy ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />}
                Accept rate & book
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond('changes_requested')}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-a50 py-3 font-body text-base font-bold text-a50 disabled:opacity-50"
              >
                <MessageSquareWarning className="size-5" />
                Request changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond('declined')}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-neg/40 py-3 font-body text-base font-bold text-neg disabled:opacity-50"
              >
                <XCircle className="size-5" />
                Decline
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setSelected(null);
                  setMessage('');
                  setError(null);
                }}
                className="flex min-h-11 items-center justify-center py-3 font-body text-base font-semibold text-i2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
