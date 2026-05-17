/**
 * BookingScreen — branded booking flow (multi-day selection, pricing modes, finalize step).
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Camera,
  ChevronRight,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { localISODate } from '../../lib/availabilityTodaySync';
import { useAuth } from '../../context/AuthContext';
import {
  addMonths,
  formatSlotRangeLabel,
  parseLocalDateKey,
  slotsCommonToAllDates,
  sortDateKeysAsc,
  startOfMonth,
  timeSlotLabelFromStartHm,
  workerEffectiveCalendar,
} from '../../lib/bookingAvailability';
import { uploadBookingPhoto } from '../../lib/bookingAPI';
import type { BookingPricingMode } from '../../lib/bookingPricing';
import { estimateBookingTotal, pricingModeLabelFil } from '../../lib/bookingPricing';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { formatPHP } from '../../lib/utils';
import type { TimeSlot, UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import { BookingCalendarSection } from './BookingCalendarSection';
import { BookingFinalizeStep } from './BookingFinalizeStep';

function avatarInitials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return '?';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return `${p[0][0] ?? ''}${p[p.length - 1]?.[0] ?? ''}`.toUpperCase();
}

interface BookingScreenProps {
  worker: UserProfile;
  onBack: () => void;
  onConfirmBooking: (booking: BookingDetails) => void | Promise<void>;
}

export interface BookingDetails {
  workerId: string;
  bookingDateKeys: string[];
  date: Date;
  timeSlot: string;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  /** Client-side estimate (matches Firestore totalSnapshot for ping copy) */
  estimatedTotalClient: number;
  description: string;
  location: string;
  locationLat: number;
  locationLng: number;
  attachmentPhotoURL?: string;
}

const MAX_BOOKING_DATES = 14;

export function BookingScreen(props: BookingScreenProps) {
  const { worker, onBack, onConfirmBooking } = props;
  const { user } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDateKeys, setSelectedDateKeys] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [pricingMode, setPricingMode] = useState<BookingPricingMode>('full_day');
  const [hoursPerSession, setHoursPerSession] = useState(4);
  const [description, setDescription] = useState('');
  const [locationText, setLocationText] = useState('');
  const [locationLat, setLocationLat] = useState(worker.location.lat);
  const [locationLng, setLocationLng] = useState(worker.location.lng);
  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locationFocused, setLocationFocused] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitBusy, setSubmitBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cal = useMemo(() => workerEffectiveCalendar(worker), [worker.availabilityCalendar, worker]);

  const deferredPlaceQuery = useDeferredValue(locationText.trim());

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return;
    }
    const u = URL.createObjectURL(photoFile);
    setPhotoPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [photoFile]);

  useEffect(() => {
    const q = deferredPlaceQuery;
    if (!locationFocused || q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    let cancelled = false;
    const tid = window.setTimeout(async () => {
      try {
        const rows = await searchPhilippinePlaces(q);
        if (!cancelled) setLocationSuggestions(rows);
      } catch {
        if (!cancelled) setLocationSuggestions([]);
      }
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(tid);
    };
  }, [deferredPlaceQuery, locationFocused]);

  const hourlyEquiv = useMemo(() => {
    if (worker.hourlyRate != null && worker.hourlyRate > 0) return worker.hourlyRate;
    if (worker.dailyRate != null && worker.dailyRate > 0) return Math.round(worker.dailyRate / 8);
    return 0;
  }, [worker.dailyRate, worker.hourlyRate]);

  const selectedDatesSorted = useMemo(() => {
    const ds: Date[] = [];
    for (const k of selectedDateKeys) {
      const d = parseLocalDateKey(k);
      if (d) ds.push(d);
    }
    return ds.sort((a, b) => a.getTime() - b.getTime());
  }, [selectedDateKeys]);

  const bookingDayCount = selectedDateKeys.length;

  const slotsForSelection =
    bookingDayCount === 0 ? [] : slotsCommonToAllDates(cal, selectedDatesSorted);
  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedDateKeys]);

  useEffect(() => {
    if (!selectedSlot || slotsForSelection.length === 0) return;
    const still = slotsForSelection.some(
      (s) => s.startTime === selectedSlot.startTime && s.endTime === selectedSlot.endTime,
    );
    if (!still) setSelectedSlot(null);
  }, [selectedSlot, slotsForSelection]);

  useEffect(() => {
    if (pricingMode !== 'hourly') return;
    setHoursPerSession((h) => Math.min(10, Math.max(1, h)));
  }, [pricingMode]);

  const hrsForEstimate = pricingMode === 'hourly' ? hoursPerSession : 0;

  const estimatedTotal = useMemo(() => {
    if (bookingDayCount === 0) return 0;
    return estimateBookingTotal(worker, pricingMode, bookingDayCount, hrsForEstimate);
  }, [bookingDayCount, worker, pricingMode, hrsForEstimate]);

  const sortedKeysMemo = useMemo(() => sortDateKeysAsc(selectedDateKeys), [selectedDateKeys]);

  const earliestBookingDate =
    sortedKeysMemo[0] != null ? parseLocalDateKey(sortedKeysMemo[0]) : null;

  function toggleCalendarDate(d: Date) {
    const key = localISODate(d);
    setSelectedDateKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        if (next.size >= MAX_BOOKING_DATES) return prev;
        next.add(key);
      }
      return sortDateKeysAsc([...next]);
    });
  }

  const estimateCaption = useMemo(() => {
    const n = Math.max(1, bookingDayCount);
    if (bookingDayCount === 0) return 'Pumili ng petsa para sa estimate';
    if (pricingMode === 'hourly') {
      return `${n} araw × ${hoursPerSession} oras/araw × rate mula profile`;
    }
    return `${n} napiling ${n === 1 ? 'araw' : 'araw'} (${pricingModeLabelFil(pricingMode)})`;
  }, [bookingDayCount, hoursPerSession, pricingMode]);

  const canContinueStep1 = Boolean(bookingDayCount > 0 && selectedSlot != null && slotsForSelection.length > 0);

  const canContinueStep2 = description.trim().length > 0 && locationText.trim().length > 0;

  async function handleMapMove(lat: number, lng: number) {
    setLocationLat(lat);
    setLocationLng(lng);
    setGeoBusy(true);
    try {
      const label = await reverseGeocodePhilippines(lat, lng);
      if (label) setLocationText(label);
    } finally {
      setGeoBusy(false);
    }
  }

  function handlePickSuggestion(p: PlaceSuggestion) {
    setLocationText(p.label);
    setLocationLat(p.lat);
    setLocationLng(p.lng);
    setLocationSuggestions([]);
    setLocationFocused(false);
  }

  function headerBack() {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else onBack();
  }

  async function handleSubmitToWorker() {
    if (
      !earliestBookingDate ||
      !selectedSlot ||
      !sortedKeysMemo.length ||
      !user?.uid
    )
      return;
    setSubmitBusy(true);
    try {
      let attachmentPhotoURL: string | undefined;
      if (photoFile) {
        attachmentPhotoURL = await uploadBookingPhoto(user.uid, photoFile);
      }
      const slotLabel = timeSlotLabelFromStartHm(selectedSlot.startTime);
      await onConfirmBooking({
        workerId: worker.id,
        bookingDateKeys: sortedKeysMemo,
        date: earliestBookingDate,
        timeSlot: slotLabel,
        pricingMode,
        hoursPerSession: pricingMode === 'hourly' ? hoursPerSession : 0,
        estimatedTotalClient: estimatedTotal,
        description: description.trim(),
        location: locationText.trim(),
        locationLat,
        locationLng,
        ...(attachmentPhotoURL ? { attachmentPhotoURL } : {}),
      });
    } finally {
      setSubmitBusy(false);
    }
  }

  const workerShort = worker.name.split(' ')[0] ?? worker.name;

  return (
    <div className="absolute inset-0 z-50 flex flex-col overflow-hidden bg-bg animate-slide-in-right">
      <div className="relative z-0 flex-shrink-0 bg-gradient-to-br from-d80 to-d60 px-4 pb-5 pt-3">
        <div className="flex items-start gap-3 pb-2">
          <button
            type="button"
            onClick={headerBack}
            className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-wh/35 bg-wh/14 text-wh backdrop-blur-sm transition-colors hover:bg-wh/22"
            aria-label="Balik"
          >
            <ArrowLeft className="size-5 stroke-[2.25]" />
          </button>
          <div className="min-w-0 pt-1">
            <div className="flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-wider text-a30">
              <Sparkles className="size-3.5 shrink-0" />
              Hakbang {step}/3 · Book worker
            </div>
            <h1 className="mt-0.5 font-brand text-xl font-bold leading-tight text-wh">
              I-book si {workerShort}
            </h1>
            <p className="mt-1 max-w-[18rem] font-body text-[13px] leading-snug text-white/82">
              Naka-sync sa availability calendar ng manggagawa.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col overflow-hidden bg-bg">
        <div className="flex-shrink-0 px-4 pt-3">
          <div className="rounded-2xl border border-line bg-wh p-4 shadow-[0_14px_40px_-22px_rgba(26,18,9,0.28)] ring-2 ring-wh">
            <div className="flex gap-4">
              <Avatar
                src={worker.photoURL}
                initials={avatarInitials(worker.name)}
                accentColor={worker.accentColor ?? '#12A898'}
                size={52}
                className="ring-4 ring-d5"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-brand text-lg font-bold text-i0">{worker.name}</p>
                <p className="mt-0.5 truncate font-body text-sm font-semibold text-d60">
                  {worker.tagline || worker.skill || worker.skills[0]}
                </p>
                {worker.skills && worker.skills.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {worker.skills.slice(0, 6).map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-d60/35 bg-d5 px-2.5 py-0.5 font-body text-[11px] font-bold text-d80"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-shrink-0 flex-col items-end text-right">
                <span className="font-body text-[10px] font-bold uppercase tracking-wide text-i2">Presyo</span>
                {worker.dailyRate != null && worker.dailyRate > 0 ? (
                  <>
                    <span className="font-brand text-lg font-extrabold tracking-tight text-d80">
                      {formatPHP(worker.dailyRate, 'day')}
                    </span>
                    {hourlyEquiv > 0 ? (
                      <span className="font-body text-[11px] text-i3">{formatPHP(hourlyEquiv)}/oras</span>
                    ) : null}
                  </>
                ) : hourlyEquiv > 0 ? (
                  <span className="font-brand text-lg font-extrabold text-d80">{formatPHP(hourlyEquiv)}/oras</span>
                ) : (
                  <span className="font-body text-sm font-semibold text-i3">Pang‑usapan</span>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-a50/25 bg-wh px-3 py-2.5 font-body text-[11px] font-semibold text-i2 sm:flex-row sm:flex-wrap sm:items-center">
              <span className="text-i3">Pamamaraan:</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['full_day', 'Buong araw'],
                    ['half_day', 'Half day'],
                    ['hourly', 'Kada oras'],
                  ] as const
                ).map(([m, lab]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPricingMode(m)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                      pricingMode === m
                        ? 'border-a50 bg-a50 text-wh'
                        : 'border-line bg-bg text-i1 hover:border-d60/40'
                    }`}
                  >
                    {lab}
                  </button>
                ))}
              </div>
              {pricingMode === 'hourly' ? (
                <div className="flex flex-1 items-center justify-end gap-2 sm:justify-start">
                  <span className="text-i3">Oras/araw:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Bawasan ang oras"
                      onClick={() => setHoursPerSession((x) => Math.max(1, x - 1))}
                      className="flex size-8 items-center justify-center rounded-lg border border-line bg-bg"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-[2ch] text-center font-brand text-lg text-i0">{hoursPerSession}</span>
                    <button
                      type="button"
                      aria-label="Dagdagan ang oras"
                      onClick={() => setHoursPerSession((x) => Math.min(10, x + 1))}
                      className="flex size-8 items-center justify-center rounded-lg border border-line bg-bg"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-a50/35 bg-gradient-to-r from-a10 via-wh to-g10 px-3.5 py-3 ring-2 ring-wh">
              <div>
                <p className="font-body text-[10px] font-bold uppercase tracking-wide text-i2">Estimated total</p>
                <p className="font-brand text-xl font-extrabold tracking-tight text-a50">{formatPHP(estimatedTotal)}</p>
                <p className="font-body text-[11px] text-i2">{estimateCaption}</p>
              </div>
              <Briefcase className="size-9 shrink-0 text-a50 opacity-95" aria-hidden />
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4">
          <AnimatePresence mode="wait">
            {step === 3 ? (
              <motion.section
                key="s3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <BookingFinalizeStep
                  workerFirstName={workerShort}
                  bookingDateKeys={sortedKeysMemo}
                  selectedSlot={selectedSlot}
                  pricingMode={pricingMode}
                  hoursPerSession={hoursPerSession}
                  estimatedTotal={estimatedTotal}
                  description={description}
                  locationPreview={locationText}
                  photoPreviewUrl={photoPreview}
                  submitting={submitBusy}
                  onEditSchedule={() => setStep(1)}
                  onEditDetails={() => setStep(2)}
                  onConfirm={() => void handleSubmitToWorker()}
                />
              </motion.section>
            ) : step === 1 ? (
              <motion.section
                key="s1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5 pb-10"
              >
                <BookingCalendarSection
                  viewMonth={viewMonth}
                  onPrevMonth={() => setViewMonth((m) => addMonths(m, -1))}
                  onNextMonth={() => setViewMonth((m) => addMonths(m, 1))}
                  cal={cal}
                  selectedKeys={selectedDateKeys}
                  onToggleDate={toggleCalendarDate}
                />

                <div className="rounded-2xl border border-line bg-wh p-4">
                  <p className="font-body text-xs font-bold uppercase tracking-wide text-i2">Magkakaibang araw</p>
                  <p className="mt-1 font-brand text-2xl font-extrabold text-i0">{bookingDayCount}</p>
                  <p className="font-body text-xs text-i3">
                    Awtomatiko batay sa mga piniling petsa (hanggang {MAX_BOOKING_DATES} na magkahiwalay o
                    sunod‑sunod).
                  </p>
                </div>

                {bookingDayCount > 0 && slotsForSelection.length === 0 ? (
                  <p className="rounded-xl border border-neg/25 bg-neg-bg px-3 py-2 font-body text-sm font-medium text-neg">
                    Walang parehong takdang pasok-oras para sa lahat ng piniling petsa. Tanggal ang ilan o pilian ang
                    ibang kombinasyon.
                  </p>
                ) : null}

                <div className="rounded-2xl border border-line bg-wh p-4">
                  <div className="mb-3 flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wide text-i2">
                    <CalendarDays className="size-3.5 text-d60" />
                    Takdang pasok ng oras
                  </div>
                  {bookingDayCount === 0 ? (
                    <p className="py-8 text-center font-body text-sm text-i3">Pumili muna ng kahit isang petsa.</p>
                  ) : slotsForSelection.length === 0 ? (
                    <p className="rounded-xl bg-bg px-3 py-4 text-center font-body text-sm text-i2">
                      Walang overlapping slot para sa lahat ng piniling araw.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {slotsForSelection.map((slot, idx) => {
                        const active =
                          selectedSlot?.startTime === slot.startTime &&
                          selectedSlot?.endTime === slot.endTime;
                        return (
                          <button
                            key={`${slot.startTime}-${idx}`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-xl border-2 px-3 py-3 text-center font-body text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-a50/50 focus-visible:ring-offset-2 ${
                              active
                                ? 'border-a50 bg-a50 text-wh shadow-[0_6px_22px_-4px_rgba(255,95,31,0.65)]'
                                : 'border-line bg-wh text-i0 hover:border-a50/55 hover:bg-a10'
                            }`}
                          >
                            {formatSlotRangeLabel(slot)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="s2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5 pb-12"
              >
                <BookingPreviewBanner
                  selectedKeys={sortedKeysMemo}
                  selectedSlot={selectedSlot}
                  bookingDayCount={bookingDayCount}
                  pricingMode={pricingMode}
                  hoursPerSession={hoursPerSession}
                  estimatedTotal={estimatedTotal}
                />

                <div className="rounded-2xl border border-line bg-wh p-4">
                  <label className="mb-2 block font-body text-xs font-bold uppercase tracking-wide text-i2">
                    Deskripsyon ng trabaho
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Halimbawa: palitan ng fixture, pintura sa kwarto…"
                    className="min-h-[116px] w-full resize-none rounded-xl border-2 border-line bg-bg px-3 py-3 font-body text-sm text-i0 outline-none placeholder:text-i3 focus:border-d60 focus:bg-wh"
                    maxLength={2000}
                  />
                </div>

                <div className="rounded-2xl border border-line bg-wh p-4">
                  <div className="mb-3 flex flex-wrap justify-between gap-2">
                    <span className="font-body text-xs font-bold uppercase tracking-wide text-i2">
                      📷 Larawan (optional · 1 larawan)
                    </span>
                    {photoFile ? (
                      <button type="button" className="text-xs font-semibold text-neg" onClick={() => setPhotoFile(null)}>
                        Tanggalin
                      </button>
                    ) : null}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setPhotoFile(f);
                    }}
                  />
                  {photoPreview ? (
                    <div className="relative overflow-hidden rounded-xl border border-line">
                      <img src={photoPreview} alt="Preview trabaho" className="h-40 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-2 right-2 rounded-lg bg-wh/93 px-3 py-1.5 font-body text-xs font-bold shadow"
                      >
                        Palitan
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center rounded-xl border-2 border-dashed border-d60/55 bg-d5 py-10 font-semibold text-d80 hover:bg-d10"
                    >
                      <Camera className="size-10 text-d60" />
                      <span className="mt-3">Mag‑upload ng litrato</span>
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-line bg-wh p-4">
                  <label className="mb-2 flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wide text-i2">
                    <MapPin className="size-3.5 text-d60" />
                    Lokasyon (hanap OSM tulad ng profile editor)
                  </label>
                  <div className="relative">
                    <textarea
                      value={locationText}
                      onFocus={() => setLocationFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFocused(false), 150)}
                      onChange={(e) => setLocationText(e.target.value)}
                      rows={2}
                      placeholder="Hanap lugar o lagay ng address"
                      className="w-full resize-none rounded-xl border-2 border-line bg-bg px-3 py-2.5 font-body text-sm outline-none focus:border-d60 focus:bg-wh"
                    />
                    {locationFocused && locationSuggestions.length > 0 ? (
                      <ul className="absolute left-0 right-0 top-full z-[30] mt-1 max-h-44 overflow-auto rounded-xl border border-line bg-wh shadow-xl">
                        {locationSuggestions.map((p) => (
                          <li key={`${p.label}-${p.lat}`}>
                            <button
                              type="button"
                              className="w-full border-b border-line px-3 py-3 text-left text-sm text-i1 last:border-none hover:bg-d5"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handlePickSuggestion(p)}
                            >
                              {p.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  {geoBusy ? (
                    <p className="mt-2 flex items-center gap-2 text-xs text-i2">
                      <Loader2 className="size-4 animate-spin" /> Kumukuha ng address…
                    </p>
                  ) : null}
                </div>

                <div className="overflow-hidden rounded-2xl ring-2 ring-line">
                  <LocationMapPreview
                    lat={locationLat}
                    lng={locationLng}
                    onPositionChange={(la, ln) => void handleMapMove(la, ln)}
                    height={200}
                    className="border-none"
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {step === 3 ? null : (
        <footer
          className="fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-wh/95 px-4 py-4 backdrop-blur-md"
          style={{ paddingBottom: `calc(1rem + env(safe-area-inset-bottom))` }}
        >
          {step === 1 ? (
            <button
              type="button"
              disabled={!canContinueStep1}
              onClick={() => setStep(2)}
              className="flex w-full justify-center rounded-2xl bg-a50 py-[15px] font-body text-base font-bold text-wh shadow-[0_10px_34px_-6px_rgba(255,95,31,0.55)] hover:bg-a60 disabled:bg-i3 disabled:opacity-50"
            >
              Magpatuloy <ChevronRight className="ml-2 inline size-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canContinueStep2}
              onClick={() => setStep(3)}
              className="flex w-full justify-center rounded-2xl bg-a50 py-[15px] font-body text-base font-bold text-wh hover:bg-a60 disabled:bg-i3 disabled:opacity-50"
            >
              Tignan ang huling tingin · {formatPHP(estimatedTotal)}
              <ChevronRight className="ml-2 inline size-5" />
            </button>
          )}
        </footer>
      )}
    </div>
  );
}

function BookingPreviewBanner(props: {
  selectedKeys: string[];
  selectedSlot: TimeSlot | null;
  bookingDayCount: number;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  estimatedTotal: number;
}) {
  const { selectedKeys, selectedSlot, bookingDayCount, pricingMode, hoursPerSession, estimatedTotal } = props;

  const head =
    bookingDayCount === 0 ? '—' : `${bookingDayCount} petsa (${selectedKeys.slice(0, 3).join(', ')}${selectedKeys.length > 3 ? '…' : ''})`;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-d60/40 bg-gradient-to-br from-d5/90 via-wh to-wh px-3 py-3">
      <CalendarDays className="size-10 text-d70" />
      <div className="min-w-[140px] flex-1">
        <p className="font-body text-[10px] font-bold uppercase text-i3">Buod ng iskedyul</p>
        <p className="font-brand font-bold text-i0">
          {head}
          {selectedSlot ? ` · ${formatSlotRangeLabel(selectedSlot)}` : ''}
        </p>
        <p className="font-body text-xs text-i2">
          {pricingModeLabelFil(pricingMode)}
          {pricingMode === 'hourly' ? ` · ${hoursPerSession}h/araw · ` : ' · '}
          {formatPHP(estimatedTotal)}
        </p>
      </div>
    </div>
  );
}
