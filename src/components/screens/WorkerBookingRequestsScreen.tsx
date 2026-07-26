/**
 * Worker inbox: bookings awaiting approve / decline / request changes.
 */

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { BookingRecord } from '../../lib/bookingAPI';
import { subscribeWorkerIncomingBookings } from '../../lib/bookingAPI';
import {
  bookingScheduleWindow,
  bookingToGoogleCalendarUrl,
  bookingToIcsDownload,
  downloadIcsHref,
} from '../../lib/bookingCalendarIcs';
import { completeWorkerBookingResponse } from '../../lib/bookingChatNotifications';
import { formatPHP } from '../../lib/utils';
import { getUserProfile } from '../../lib/userAPI';
import { LogoBadge } from '../ui/Logo';

interface WorkerBookingRequestsScreenProps {
  onBack: () => void;
}

export function WorkerBookingRequestsScreen({ onBack }: WorkerBookingRequestsScreenProps) {
  const { user } = useAuth();
  const [rows, setRows] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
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
    const unsub = subscribeWorkerIncomingBookings(user.uid, (list) => {
      setRows(list);
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!selected?.clientId) return;
    const id = selected.clientId;
    if (clientNames[id]) return;
    let cancelled = false;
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
    return () => {
      cancelled = true;
    };
  }, [selected?.clientId, clientNames]);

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

  return (
    <div data-presence="operational" className="absolute inset-0 z-50 flex flex-col overflow-hidden bg-bg font-body text-i0">
      <header className="flex shrink-0 items-center gap-3 border-b border-line bg-wh px-5 py-4">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 items-center justify-center rounded-xl border border-line text-i0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <LogoBadge size={28} />
        <div>
          <h1 className="font-brand text-2xl font-bold text-i0">Incoming Bookings</h1>
          <p className="font-body text-base text-i2">View and respond to pending booking requests.</p>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-8 animate-spin text-d60" />
          </div>
        ) : rows.length === 0 ? (
          <p className="rounded-[28px] border border-line bg-wh p-6 text-center font-body text-base text-i2">
            No pending booking requests at the moment.
          </p>
        ) : (
          <ul className="space-y-4">
            {rows.map((b) => {
              const name = clientNames[b.clientId] ?? 'Employer';
              const firstKey = b.bookingDateKeys[0];
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(b);
                      setMessage(b.workerMessage ?? '');
                      setError(null);
                    }}
                    className="w-full rounded-2xl border border-line bg-wh p-5 text-left shadow-sm transition-colors hover:border-d60/55 min-h-[44px]"
                  >
                    <p className="font-brand text-xl font-bold text-i0">{name}</p>
                    <p className="mt-1 line-clamp-2 font-body text-base text-i2">{b.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 font-body text-sm text-i3">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-d5 px-3 py-1.5 font-semibold text-d80">
                        <CalendarDays className="size-4" />
                        {b.bookingDateKeys.length} date(s) · {firstKey ?? '—'}
                      </span>
                      <span className="font-semibold text-a50">{formatPHP(b.totalSnapshot)}</span>
                    </div>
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
          <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-modal bg-wh p-5 shadow-toast">
            <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
              Booking Request
            </p>
            <h2 className="mt-1 font-brand text-2xl font-bold text-i0">
              {clientNames[selected.clientId] ?? 'Employer'}
            </h2>

            {selected.description ? (
              <p className="mt-4 whitespace-pre-wrap rounded-2xl border-2 border-d30/45 bg-d5/40 p-5 font-body text-base font-medium leading-relaxed text-i0">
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

            <div className="mt-4 rounded-2xl border-2 border-d60/45 bg-d5/40 px-4 py-3">
              <p className="font-brand text-sm font-bold uppercase tracking-wide text-d70">
                Schedule & Time
              </p>
              <p className="mt-1 font-brand text-xl font-extrabold leading-tight text-i0">
                {selected.bookingDateKeys.length > 0
                  ? selected.bookingDateKeys.join(' · ')
                  : `${selected.bookingDays} day(s)`}
              </p>
              <p className="mt-1 font-body text-lg font-semibold text-d70">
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
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-d60 bg-wh px-4 py-3 font-body text-base font-bold text-d70 hover:bg-d5 min-h-[44px]"
                  >
                    <CalendarDays className="size-4 shrink-0" />
                    Open in Google Calendar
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
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-d60 px-4 py-3 font-body text-base font-bold text-wh hover:bg-d70 min-h-[44px]"
                  >
                    Download (.ics)
                  </button>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-baseline justify-between rounded-xl border border-g30/50 bg-g10/50 px-4 py-3">
              <span className="text-sm font-bold uppercase tracking-wide text-i2">Agreed Payment</span>
              <span className="font-brand text-2xl font-extrabold text-a50">{formatPHP(selected.totalSnapshot)}</span>
            </div>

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
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-pos py-3 font-body text-base font-bold text-wh disabled:opacity-50 min-h-[44px]"
              >
                {busy ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />}
                Accept
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond('changes_requested')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-a50 py-3 font-body text-base font-bold text-a50 disabled:opacity-50 min-h-[44px]"
              >
                <MessageSquareWarning className="size-5" />
                Request Changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond('declined')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-neg/40 py-3 font-body text-base font-bold text-neg disabled:opacity-50 min-h-[44px]"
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
                className="py-3 font-body text-base font-semibold text-i2 min-h-[44px] flex items-center justify-center"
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
