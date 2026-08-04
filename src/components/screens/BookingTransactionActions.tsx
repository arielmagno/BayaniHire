/**
 * In-chat / booking detail: direct payment confirmation + cancel actions (Phase 2).
 */

import { Banknote, CheckCircle2, Loader2, Receipt, XCircle } from 'lucide-react';
import React, { useRef, useState } from 'react';
import type { BookingRecord } from '../../lib/bookingAPI';
import {
  cancelBooking,
  clientMarkPaymentPaid,
  clientRequestPayment,
  disputePayment,
  methodLabel,
  needsPaymentConfirmation,
  paymentStatusOf,
  providerConfirmPayment,
} from '../../lib/bookingTransactionAPI';
import type { PaymentMethodPreference } from '../../types/workOrder';
import { formatPHP } from '../../lib/utils';

const METHODS: PaymentMethodPreference[] = ['gcash', 'maya', 'cash', 'bank'];

interface BookingTransactionActionsProps {
  booking: BookingRecord;
  currentUserId: string;
  onChanged?: () => void;
  /** Optional: after cancel with reopen, parent may navigate to discovery */
  onReopenSearch?: () => void;
  /** Hide duplicate rate chip when parent already shows pay */
  hideProposalSummary?: boolean;
}

export const BookingTransactionActions: React.FC<BookingTransactionActionsProps> = ({
  booking,
  currentUserId,
  onChanged,
  onReopenSearch,
  hideProposalSummary = false,
}) => {
  const viewerIsClient = booking.clientId === currentUserId;
  const viewerIsWorker = booking.workerId === currentUserId;
  const [method, setMethod] = useState<PaymentMethodPreference>(
    booking.paymentConfirmation?.method ?? 'gcash',
  );
  const [note, setNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const payStatus = paymentStatusOf(booking);
  const canCancel =
    viewerIsClient || viewerIsWorker
      ? ['pending_worker', 'pending', 'confirmed', 'check_in_pending', 'in_progress', 'changes_requested'].includes(
          booking.status,
        )
      : false;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  if (!viewerIsClient && !viewerIsWorker) return null;

  return (
    <div className="space-y-3">
      {!hideProposalSummary && booking.agreedProposal ? (
        <div className="rounded-xl border border-g30 bg-g10/40 px-3 py-2.5 font-body text-sm text-i0">
          <p className="font-brand text-xs font-bold uppercase tracking-wide text-g60">
            Agreed rate
          </p>
          <p className="mt-1 font-brand text-xl font-extrabold text-g50">
            {formatPHP(booking.agreedProposal.total ?? booking.agreedProposal.rate)}
            <span className="ml-1 font-body text-xs font-semibold text-i2">
              / {booking.agreedProposal.rateUnit}
            </span>
          </p>
        </div>
      ) : null}

      {booking.status === 'completed' && needsPaymentConfirmation(booking) ? (
        <div className="rounded-[20px] border-2 border-a40/40 bg-wh px-3 py-3">
          <div className="mb-2 flex items-center gap-2">
            <Banknote className="size-4 text-a50" aria-hidden />
            <p className="font-brand text-sm font-bold text-i0">Direct payment</p>
          </div>
          <p className="mb-3 font-body text-xs leading-relaxed text-i2">
            Magbayad outside HireHero (GCash / Maya / cash / bank). I-confirm lang dito para clear
            ang record.
          </p>
          <p className="mb-2 font-body text-xs font-bold uppercase text-i2">
            Status: {payStatus.replace('_', ' ')}
            {booking.paymentConfirmation?.method
              ? ` · ${methodLabel(booking.paymentConfirmation.method)}`
              : ''}
          </p>

          {viewerIsClient && (payStatus === 'none' || payStatus === 'requested') ? (
            <>
              <div className="mb-2 grid grid-cols-2 gap-2">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`min-h-11 rounded-xl border-2 px-2 py-2 font-body text-xs font-bold ${
                      method === m ? 'border-a50 bg-a50/15 text-a60' : 'border-line bg-bg text-i1'
                    }`}
                  >
                    {methodLabel(m)}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (reference no.)"
                className="mb-2 w-full rounded-xl border border-line bg-wh px-3 py-2.5 font-body text-sm text-i0 outline-none focus:ring-2 focus:ring-d60"
              />
              <input ref={fileRef} type="file" accept="image/*" className="hidden" />
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      clientRequestPayment({
                        bookingId: booking.id!,
                        clientId: currentUserId,
                        method,
                        note,
                      }),
                    )
                  }
                  className="min-h-11 w-full rounded-2xl border-2 border-d60 bg-d5 px-4 py-2.5 font-body text-sm font-bold text-d60 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="mx-auto size-4 animate-spin" /> : 'Request payment'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const file = fileRef.current?.files?.[0] ?? null;
                    void run(() =>
                      clientMarkPaymentPaid({
                        bookingId: booking.id!,
                        clientId: currentUserId,
                        method,
                        receiptFile: file,
                        note,
                      }),
                    );
                  }}
                  className="min-h-11 w-full rounded-2xl bg-a50 px-4 py-2.5 font-body text-sm font-bold text-wh disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="mx-auto size-4 animate-spin" />
                  ) : (
                    <span className="inline-flex items-center justify-center gap-2">
                      <Receipt className="size-4" /> Mark as paid
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 py-2 font-body text-xs font-semibold text-i1"
                >
                  Attach receipt photo (optional)
                </button>
              </div>
            </>
          ) : null}

          {viewerIsWorker && (payStatus === 'paid' || payStatus === 'requested') ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    providerConfirmPayment({
                      bookingId: booking.id!,
                      workerId: currentUserId,
                    }),
                  )
                }
                className="min-h-11 w-full rounded-2xl bg-pos px-4 py-2.5 font-body text-sm font-bold text-wh disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="mx-auto size-4 animate-spin" />
                ) : (
                  <span className="inline-flex items-center justify-center gap-2">
                    <CheckCircle2 className="size-4" /> Confirm natanggap ang bayad
                  </span>
                )}
              </button>
              {!showDispute ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowDispute(true)}
                  className="min-h-11 w-full rounded-xl border border-neg/40 bg-neg/10 px-3 py-2 font-body text-xs font-bold text-neg disabled:opacity-50"
                >
                  Dispute
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="font-brand text-sm font-bold text-i0">Anong problema sa bayad?</p>
                  <textarea
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    rows={3}
                    autoFocus
                    placeholder="Ikwento ang problema (required)…"
                    className="w-full rounded-xl border border-line bg-wh px-3 py-2 font-body text-sm text-i0 outline-none focus:ring-2 focus:ring-d60"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || !disputeReason.trim()}
                      onClick={() =>
                        void run(async () => {
                          await disputePayment({
                            bookingId: booking.id!,
                            actorId: currentUserId,
                            note: disputeReason.trim(),
                          });
                          setShowDispute(false);
                          setDisputeReason('');
                        })
                      }
                      className="min-h-11 flex-1 rounded-2xl bg-neg px-4 py-2.5 font-body text-sm font-bold text-wh disabled:opacity-50"
                    >
                      Isumite ang dispute
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setShowDispute(false);
                        setDisputeReason('');
                      }}
                      className="min-h-11 rounded-2xl border border-line bg-wh px-4 py-2.5 font-body text-sm font-bold text-i2 disabled:opacity-50"
                    >
                      Kanselahin
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {payStatus === 'provider_confirmed' ? (
            <p className="font-body text-sm font-semibold text-pos">
              Payment confirmed — pwede nang mag-public review.
            </p>
          ) : null}
        </div>
      ) : null}

      {payStatus === 'provider_confirmed' && booking.status === 'completed' ? (
        <p className="rounded-xl border border-pos/30 bg-pos/10 px-3 py-2 font-body text-xs font-semibold text-pos">
          Bayad confirmed ({methodLabel(booking.paymentConfirmation?.method ?? 'other')}).
        </p>
      ) : null}

      {canCancel ? (
        <div className="rounded-[20px] border border-line bg-bg px-3 py-3">
          {!showCancel ? (
            <button
              type="button"
              onClick={() => setShowCancel(true)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-neg/30 bg-wh px-3 py-2 font-body text-sm font-bold text-neg"
            >
              <XCircle className="size-4" /> Cancel booking
            </button>
          ) : (
            <div className="space-y-2">
              <p className="font-brand text-sm font-bold text-i0">Cancel booking</p>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                placeholder="Dahilan (required)…"
                className="w-full rounded-xl border border-line bg-wh px-3 py-2 font-body text-sm text-i0 outline-none focus:ring-2 focus:ring-d60"
              />
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await cancelBooking({
                        bookingId: booking.id!,
                        actorId: currentUserId,
                        reason: cancelReason,
                        outcome: 'cancelled',
                      });
                      setShowCancel(false);
                    })
                  }
                  className="min-h-11 rounded-2xl bg-neg px-4 py-2.5 font-body text-sm font-bold text-wh disabled:opacity-50"
                >
                  Confirm cancel
                </button>
                {viewerIsClient ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await cancelBooking({
                          bookingId: booking.id!,
                          actorId: currentUserId,
                          reason: cancelReason,
                          outcome: 'reopened',
                        });
                        setShowCancel(false);
                        onReopenSearch?.();
                      })
                    }
                    className="min-h-11 rounded-2xl border-2 border-d60 bg-d5 px-4 py-2.5 font-body text-sm font-bold text-d60 disabled:opacity-50"
                  >
                    Cancel & find another worker
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setShowCancel(false)}
                  className="min-h-11 rounded-xl px-3 py-2 font-body text-xs font-semibold text-i2"
                >
                  Never mind
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {booking.cancellation ? (
        <p className="rounded-xl border border-line bg-i0/5 px-3 py-2 font-body text-xs text-i2">
          Cancelled ({booking.cancellation.outcome}): {booking.cancellation.reason}
        </p>
      ) : null}

      {error ? <p className="font-body text-sm font-medium text-neg">{error}</p> : null}
    </div>
  );
};
