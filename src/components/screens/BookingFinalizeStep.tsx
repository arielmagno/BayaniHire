/**
 * Third step — review employer booking before sending to worker.
 */

import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  MapPin,
  PenLine,
} from 'lucide-react';
import React from 'react';
import { formatSlotRangeLabel } from '../../lib/bookingAvailability';
import type { BookingPricingMode } from '../../lib/bookingPricing';
import { pricingModeLabelEng } from '../../lib/bookingPricing';
import type { TimeSlot } from '../../types/matching';
import { formatPHP } from '../../lib/utils';

export interface BookingFinalizeStepProps {
  workerFirstName: string;
  bookingDateKeys: string[];
  selectedSlot: TimeSlot | null;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  estimatedTotal: number;
  jobTitle?: string;
  description: string;
  locationPreview: string;
  photoPreviewUrl: string | null;
  submitting: boolean;
  onEditSchedule: () => void;
  onEditDetails: () => void;
  onConfirm: () => void;
}

export function BookingFinalizeStep(props: BookingFinalizeStepProps) {
  const {
    workerFirstName,
    bookingDateKeys,
    selectedSlot,
    pricingMode,
    hoursPerSession,
    estimatedTotal,
    jobTitle,
    description,
    locationPreview,
    photoPreviewUrl,
    submitting,
    onEditSchedule,
    onEditDetails,
    onConfirm,
  } = props;

  const count = bookingDateKeys.length;
  const dateLabel =
    count === 0
      ? '—'
      : bookingDateKeys
          .slice(0, 4)
          .map((k) => {
            const [y, m, d] = k.split('-').map((x) => parseInt(x, 10));
            if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return k;
            const dt = new Date(y, m - 1, d);
            return dt.toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
          })
          .join(' · ');
  const suffix = count > 4 ? ` +${count - 4}` : '';

  const timeLine = selectedSlot != null ? formatSlotRangeLabel(selectedSlot) : '—';

  const pricingSubtitle =
    pricingMode === 'hourly'
      ? `${count} day${count === 1 ? '' : 's'} × ${hoursPerSession} hrs/day × rate from profile`
      : `${count} selected day${count === 1 ? '' : 's'} (${pricingModeLabelEng(pricingMode)})`;

  return (
    <section className="space-y-5 pb-28 font-body">
      <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
        <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
          Final Review · Step 3 / 3
        </p>
        <h2 className="mt-1 font-brand text-xl font-bold text-i0">Send request to {workerFirstName}</h2>
        <p className="mt-1 font-body text-base text-i2">
          Confirm details before sending your request. You can go back to edit the schedule or details.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEditSchedule}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-d60/40 bg-d5 px-4 py-3 font-body text-base font-bold text-d80 min-h-[44px]"
          >
            <CalendarDays className="size-5" />
            Edit Schedule
          </button>
          <button
            type="button"
            onClick={onEditDetails}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base font-bold text-i0 min-h-[44px]"
          >
            <PenLine className="size-5" />
            Edit Details
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-[28px] border border-d60/40 bg-d5 p-4">
        <CalendarDays className="size-11 text-d70" />
        <div className="min-w-[140px] flex-1">
          <p className="font-body text-sm font-bold uppercase text-i3">Dates</p>
          <p className="font-brand font-bold text-base text-i0">
            {dateLabel}
            {suffix}
          </p>
          <p className="font-body text-sm text-i2">{timeLine}</p>
          <p className="font-body text-sm font-semibold text-d80">{pricingModeLabelEng(pricingMode)}</p>
        </div>
      </div>

      <div className="rounded-[28px] border border-g30 bg-g10 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
              Proposed payment
            </p>
            {jobTitle ? (
              <p className="mt-0.5 font-body text-sm font-semibold text-d80">{jobTitle}</p>
            ) : null}
            <p className="font-brand text-2xl font-extrabold tracking-tight text-g60">{formatPHP(estimatedTotal)}</p>
            <p className="font-body text-sm text-i2">{pricingSubtitle}</p>
            <p className="mt-2 font-body text-sm text-i2">
              Worker can accept this rate, decline, or ask for changes.
            </p>
          </div>
          <Briefcase className="size-11 shrink-0 text-g50" aria-hidden />
        </div>
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm">
        <div className="grid grid-cols-[7.75rem,minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[9rem,minmax(0,1fr)]">
          <span className="font-body text-sm font-bold uppercase tracking-wide text-i3">Location</span>
          <span className="font-body text-base font-semibold text-i0">
            {locationPreview.trim().length ? locationPreview.trim() : '—'}
          </span>
        </div>
        <div className="grid grid-cols-[7.75rem,minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[9rem,minmax(0,1fr)]">
          <span className="font-body text-sm font-bold uppercase tracking-wide text-i3">Description</span>
          <span className="font-body text-base font-semibold text-i0">
            {description.trim().length ? description.trim() : '—'}
          </span>
        </div>
        <div className="flex items-start gap-2 px-4 py-3">
          <MapPin className="mt-1 size-4 shrink-0 text-d60" />
          <p className="font-body text-sm text-i3">
            Once submitted, the worker can accept, decline, or request changes to the booking request.
          </p>
        </div>
      </div>

      {photoPreviewUrl ? (
        <div className="rounded-[28px] border border-line bg-bg p-5">
          <p className="mb-2 font-body text-sm font-bold uppercase text-i3">Job Photo</p>
          <img src={photoPreviewUrl} alt="" className="h-40 w-full rounded-xl border border-line object-cover" />
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={submitting}
          onClick={onConfirm}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-a50 py-3.5 font-body text-base font-bold text-wh shadow-apoy hover:bg-a60 disabled:bg-i3 disabled:opacity-55"
        >
          {submitting ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />}
          Send request to worker · {formatPHP(estimatedTotal)}
        </button>
        <button
          type="button"
          onClick={onEditSchedule}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-line py-3 font-body text-base font-bold text-i1 min-h-[44px]"
        >
          <ChevronLeft className="size-5 rotate-[-90deg]" />
          Go back to edit
        </button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-pos/25 bg-pos-bg px-4 py-3">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-pos" />
        <p className="font-body text-sm leading-relaxed text-pos">
          The final payment can still be discussed once the worker accepts your request.
        </p>
      </div>
    </section>
  );
}
