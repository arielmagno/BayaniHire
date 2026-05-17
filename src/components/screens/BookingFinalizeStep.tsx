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
import { pricingModeLabelFil } from '../../lib/bookingPricing';
import type { TimeSlot } from '../../types/matching';
import { formatPHP } from '../../lib/utils';

export interface BookingFinalizeStepProps {
  workerFirstName: string;
  bookingDateKeys: string[];
  selectedSlot: TimeSlot | null;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  estimatedTotal: number;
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
            return dt.toLocaleDateString('fil-PH', {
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
      ? `${count} araw × ${hoursPerSession} oras/araw × rate · profile`
      : `${count} napiling ${count === 1 ? 'araw' : 'araw'} (${pricingModeLabelFil(pricingMode)})`;

  return (
    <section className="space-y-5 pb-28">
      <div className="rounded-2xl border border-line bg-wh p-4 shadow-sm">
        <p className="font-body text-[10px] font-bold uppercase tracking-wide text-i2">
          Huling tingin · Hakbang 3 / 3
        </p>
        <h2 className="mt-1 font-brand text-lg font-bold text-i0">Padadalhin kay {workerFirstName}</h2>
        <p className="mt-1 font-body text-sm text-i2">
          Kumpirmahin bago ipadala ang detalye sa manggagawa. Puwede kang bumalik sa iskedyul o detalye para
          mag-quick edit.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEditSchedule}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-d60/40 bg-d5 px-4 py-2.5 font-body text-sm font-bold text-d80"
          >
            <CalendarDays className="size-4" />
            I-edit ang iskedyul
          </button>
          <button
            type="button"
            onClick={onEditDetails}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-line bg-bg px-4 py-2.5 font-body text-sm font-bold text-i0"
          >
            <PenLine className="size-4" />
            I-edit ang detalye
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-d60/40 bg-gradient-to-br from-d5/90 via-wh to-wh px-3 py-3">
        <CalendarDays className="size-10 text-d70" />
        <div className="min-w-[140px] flex-1">
          <p className="font-body text-[10px] font-bold uppercase text-i3">Mga petsa</p>
          <p className="font-brand font-bold text-i0">
            {dateLabel}
            {suffix}
          </p>
          <p className="font-body text-xs text-i2">{timeLine}</p>
          <p className="font-body text-xs font-semibold text-d80">{pricingModeLabelFil(pricingMode)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-a50/35 bg-gradient-to-r from-a10 via-wh to-g10 px-3.5 py-3 shadow-sm ring-2 ring-wh">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-body text-[10px] font-bold uppercase tracking-wide text-i2">Estimated total</p>
            <p className="font-brand text-xl font-extrabold tracking-tight text-a50">{formatPHP(estimatedTotal)}</p>
            <p className="font-body text-[11px] text-i2">{pricingSubtitle}</p>
          </div>
          <Briefcase className="size-9 shrink-0 text-a50 opacity-95" aria-hidden />
        </div>
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-2xl border-2 border-d60/45 bg-wh shadow-md">
        <div className="grid grid-cols-[7.75rem,minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[9rem,minmax(0,1fr)]">
          <span className="font-body text-[10px] font-bold uppercase tracking-wide text-i3">Lokasyon</span>
          <span className="font-body text-sm font-semibold text-i0">
            {locationPreview.trim().length ? locationPreview.trim() : '—'}
          </span>
        </div>
        <div className="grid grid-cols-[7.75rem,minmax(0,1fr)] gap-3 px-4 py-3 sm:grid-cols-[9rem,minmax(0,1fr)]">
          <span className="font-body text-[10px] font-bold uppercase tracking-wide text-i3">Deskripsyon</span>
          <span className="font-body text-sm font-semibold text-i0">
            {description.trim().length ? description.trim() : '—'}
          </span>
        </div>
        <div className="flex items-start gap-2 px-4 py-3">
          <MapPin className="mt-1 size-4 shrink-0 text-d60" />
          <p className="font-body text-xs text-i3">
            Kapag nakumpirma mo na, makikita ng manggagawa ang pangkalahatang detalyeng ito at puwede siyang tanggapin,
            tanggihan, o humiling ng binago.
          </p>
        </div>
      </div>

      {photoPreviewUrl ? (
        <div className="rounded-2xl border border-line bg-bg p-4">
          <p className="mb-2 font-body text-[11px] font-bold uppercase text-i3">Larawan ng gawain</p>
          <img src={photoPreviewUrl} alt="" className="h-40 w-full rounded-xl border border-line object-cover" />
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={submitting}
          onClick={onConfirm}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-a50 py-[15px] font-body text-base font-bold text-wh shadow-[0_10px_34px_-6px_rgba(255,95,31,0.55)] hover:bg-a60 disabled:bg-i3 disabled:opacity-55"
        >
          {submitting ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />}
          Ipadala sa manggagawa · {formatPHP(estimatedTotal)}
        </button>
        <button
          type="button"
          onClick={onEditSchedule}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-line py-3 font-body text-sm font-bold text-i1"
        >
          <ChevronLeft className="size-5 rotate-[-90deg]" />
          Balik para mag‑edit
        </button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-pos/25 bg-pos-bg px-4 py-3">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-pos" />
        <p className="font-body text-xs leading-relaxed text-pos">
          Ang panghuling kabayaran ay maaari pa ring pag-usapan kapag tinanggap na ng manggagawa ang iyong kahilingan.
        </p>
      </div>
    </section>
  );
}
