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
import { estimateBookingTotal, pricingModeLabelEng } from '../../lib/bookingPricing';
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
    if (bookingDayCount === 0) return 'Select dates for an estimate';
    if (pricingMode === 'hourly') {
      return `${n} day${n === 1 ? '' : 's'} × ${hoursPerSession} hrs/day × rate from profile`;
    }
    return `${n} selected day${n === 1 ? '' : 's'} (${pricingModeLabelEng(pricingMode)})`;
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
      <div className="relative z-0 flex-shrink-0 bg-gradient-to-br from-d80 to-d60 px-5 pb-5 pt-4">
        <div className="flex items-start gap-3 pb-2">
          <button
            type="button"
            onClick={headerBack}
            className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-wh/35 bg-wh/14 text-wh backdrop-blur-sm transition-colors hover:bg-wh/22"
            aria-label="Back"
          >
            <ArrowLeft className="size-5 stroke-[2.25]" />
          </button>
          <div className="min-w-0 pt-1">
            <div className="flex items-center gap-2 font-body text-sm font-semibold uppercase tracking-wider text-a30">
              <Sparkles className="size-4 shrink-0" />
              Step {step}/3 · Book worker
            </div>
            <h1 className="mt-0.5 font-brand text-2xl font-bold leading-tight text-wh">
              Book {workerShort}
            </h1>
            <p className="mt-1 max-w-[18rem] font-body text-base leading-snug text-white/82">
              Synced with worker's availability calendar.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col overflow-hidden bg-bg">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4">
          <div className="mb-5">
            <div className="rounded-2xl border border-line bg-wh p-5 shadow-[0_14px_40px_-22px_rgba(26,18,9,0.28)] ring-2 ring-wh">
              <div className="flex gap-4">
                <Avatar
                  src={worker.photoURL}
                  initials={avatarInitials(worker.name)}
                  accentColor={worker.accentColor ?? '#12A898'}
                  size={52}
                  className="ring-4 ring-d5"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-brand text-xl font-bold text-i0">{worker.name}</p>
                  <p className="mt-0.5 truncate font-body text-base font-semibold text-d60">
                    {worker.tagline || worker.skill || worker.skills[0]}
                  </p>
                  {worker.skills && worker.skills.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {worker.skills.slice(0, 6).map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-d60/35 bg-d5 px-3 py-1.5 font-body text-sm font-bold text-d80"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-shrink-0 flex-col items-end text-right">
                  <span className="font-body text-sm font-bold uppercase tracking-wide text-i2">Price</span>
                  {worker.dailyRate != null && worker.dailyRate > 0 ? (
                    <>
                      <span className="font-brand text-xl font-extrabold tracking-tight text-d80">
                        {formatPHP(worker.dailyRate, 'day')}
                      </span>
                      {hourlyEquiv > 0 ? (
                        <span className="font-body text-sm text-i3">{formatPHP(hourlyEquiv)}/hr</span>
                      ) : null}
                    </>
                  ) : hourlyEquiv > 0 ? (
                    <span className="font-brand text-xl font-extrabold text-d80">{formatPHP(hourlyEquiv)}/hr</span>
                  ) : (
                    <span className="font-body text-base font-semibold text-i3">Negotiable</span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-a50/25 bg-wh p-4 font-body text-sm font-semibold text-i2 sm:flex-row sm:flex-wrap sm:items-center">
                <span className="text-i3">Pricing Mode:</span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['full_day', 'Full Day'],
                      ['half_day', 'Half Day'],
                      ['hourly', 'Hourly'],
                    ] as const
                  ).map(([m, lab]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPricingMode(m)}
                      className={`rounded-full border px-4 py-2.5 text-base font-bold transition-colors min-h-[44px] ${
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
                    <span className="text-i3">Hours/day:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease hours"
                        onClick={() => setHoursPerSession((x) => Math.max(1, x - 1))}
                        className="flex w-11 h-11 min-w-[44px] min-h-[44px] items-center justify-center rounded-lg border border-line bg-bg p-0"
                      >
                        <Minus className="size-5" />
                      </button>
                      <span className="min-w-[2ch] text-center font-brand text-xl text-i0">{hoursPerSession}</span>
                      <button
                        type="button"
                        aria-label="Increase hours"
                        onClick={() => setHoursPerSession((x) => Math.min(10, x + 1))}
                        className="flex w-11 h-11 min-w-[44px] min-h-[44px] items-center justify-center rounded-lg border border-line bg-bg p-0"
                      >
                        <Plus className="size-5" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-a50/35 bg-gradient-to-r from-a10 via-wh to-g10 p-5 ring-2 ring-wh">
                <div>
                  <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">Estimated total</p>
                  <p className="font-brand text-2xl font-extrabold tracking-tight text-a50">{formatPHP(estimatedTotal)}</p>
                  <p className="font-body text-sm text-i2">{estimateCaption}</p>
                </div>
                <Briefcase className="size-11 shrink-0 text-a50 opacity-95" aria-hidden />
              </div>
            </div>
          </div>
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

                <div className="rounded-2xl border border-line bg-wh p-5">
                  <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">Number of Days</p>
                  <p className="mt-1 font-brand text-2xl font-extrabold text-i0">{bookingDayCount}</p>
                  <p className="font-body text-sm text-i3">
                    Automatically calculated based on selected dates (up to {MAX_BOOKING_DATES} consecutive or non-consecutive days).
                  </p>
                </div>

                {bookingDayCount > 0 && slotsForSelection.length === 0 ? (
                  <p className="rounded-xl border border-neg/25 bg-neg-bg px-4 py-3 font-body text-base font-medium text-neg animate-fade-in">
                    No overlapping time slots available for all selected dates. Please remove some dates or select a different combination.
                  </p>
                ) : null}

                <div className="rounded-2xl border border-line bg-wh p-5">
                  <div className="mb-3 flex items-center gap-2 font-body text-sm font-bold uppercase tracking-wide text-i2">
                    <CalendarDays className="size-4 text-d60" />
                    Select Time Slot
                  </div>
                  {bookingDayCount === 0 ? (
                    <p className="py-8 text-center font-body text-base text-i3">Please select at least one date first.</p>
                  ) : slotsForSelection.length === 0 ? (
                    <p className="rounded-xl bg-bg px-4 py-4 text-center font-body text-base text-i2">
                      No overlapping slots for all selected days.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {slotsForSelection.map((slot, idx) => {
                        const active =
                          selectedSlot?.startTime === slot.startTime &&
                          selectedSlot?.endTime === slot.endTime;
                        return (
                          <button
                            key={`${slot.startTime}-${idx}`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-xl border-2 px-4 py-3 text-center font-body text-base font-bold transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-a50/50 focus-visible:ring-offset-2 ${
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
 
                <div className="rounded-2xl border border-line bg-wh p-5">
                  <label className="mb-2 block font-body text-sm font-bold uppercase tracking-wide text-i2">
                    Job Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Example: replace faucet, paint the bedroom..."
                    className="min-h-[116px] w-full resize-none rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base text-i0 outline-none placeholder:text-i3 focus:border-d60 focus:bg-wh"
                    maxLength={2000}
                  />
                </div>
 
                <div className="rounded-2xl border border-line bg-wh p-5">
                  <div className="mb-3 flex flex-wrap justify-between items-center gap-2">
                    <span className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                      📷 Photo (optional · 1 photo)
                    </span>
                    {photoFile ? (
                      <button type="button" className="text-sm font-semibold text-neg min-h-[44px] px-3 flex items-center justify-center" onClick={() => setPhotoFile(null)}>
                        Remove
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
                      <img src={photoPreview} alt="Job Preview" className="h-40 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-2 right-2 rounded-lg bg-wh/93 px-4 py-2.5 font-body text-sm font-bold shadow min-h-[44px]"
                      >
                        Change Photo
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-d60/55 bg-d5 py-10 min-h-[120px] font-semibold text-d80 hover:bg-d10"
                    >
                      <Camera className="size-12 text-d60" />
                      <span className="mt-3 text-base">Upload a photo</span>
                    </button>
                  )}
                </div>
 
                <div className="rounded-2xl border border-line bg-wh p-5">
                  <label className="mb-2 flex items-center gap-2 font-body text-sm font-bold uppercase tracking-wide text-i2">
                    <MapPin className="size-4 text-d60" />
                    Location
                  </label>
                  <div className="relative">
                    <textarea
                      value={locationText}
                      onFocus={() => setLocationFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFocused(false), 150)}
                      onChange={(e) => setLocationText(e.target.value)}
                      rows={2}
                      placeholder="Search for a place or enter address"
                      className="w-full resize-none rounded-xl border-2 border-line bg-bg px-4 py-3 text-base outline-none focus:border-d60 focus:bg-wh"
                    />
                    {locationFocused && locationSuggestions.length > 0 ? (
                      <ul className="absolute left-0 right-0 top-full z-[30] mt-1 max-h-44 overflow-auto rounded-xl border border-line bg-wh shadow-xl">
                        {locationSuggestions.map((p) => (
                          <li key={`${p.label}-${p.lat}`}>
                            <button
                              type="button"
                              className="w-full border-b border-line px-4 py-3 text-left text-base text-i1 last:border-none hover:bg-d5 min-h-[44px]"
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
                    <p className="mt-2 flex items-center gap-2 text-sm text-i2">
                      <Loader2 className="size-4 animate-spin" /> Fetching address...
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
          className="fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-wh/95 px-5 py-4 backdrop-blur-md"
          style={{ paddingBottom: `calc(1rem + env(safe-area-inset-bottom))` }}
        >
          {step === 1 ? (
            <button
              type="button"
              disabled={!canContinueStep1}
              onClick={() => setStep(2)}
              className="flex w-full justify-center items-center rounded-2xl bg-a50 py-3.5 font-body text-base font-bold text-wh shadow-[0_10px_34px_-6px_rgba(255,95,31,0.55)] hover:bg-a60 disabled:bg-i3 disabled:opacity-55 min-h-[52px]"
            >
              Continue <ChevronRight className="ml-2 inline size-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canContinueStep2}
              onClick={() => setStep(3)}
              className="flex w-full justify-center items-center rounded-2xl bg-a50 py-3.5 font-body text-base font-bold text-wh hover:bg-a60 disabled:bg-i3 disabled:opacity-50 min-h-[52px]"
            >
              Review Final Summary · {formatPHP(estimatedTotal)}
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
    bookingDayCount === 0 ? '—' : `${bookingDayCount} date${bookingDayCount === 1 ? '' : 's'} (${selectedKeys.slice(0, 3).join(', ')}${selectedKeys.length > 3 ? '…' : ''})`;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-d60/40 bg-gradient-to-br from-d5/90 via-wh to-wh p-4">
      <CalendarDays className="size-11 text-d70" />
      <div className="min-w-[140px] flex-1">
        <p className="font-body text-sm font-bold uppercase text-i3">Schedule Summary</p>
        <p className="font-brand font-bold text-base text-i0">
          {head}
          {selectedSlot ? ` · ${formatSlotRangeLabel(selectedSlot)}` : ''}
        </p>
        <p className="font-body text-sm text-i2">
          {pricingModeLabelEng(pricingMode)}
          {pricingMode === 'hourly' ? ` · ${hoursPerSession}h/day · ` : ' · '}
          {formatPHP(estimatedTotal)}
        </p>
      </div>
    </div>
  );
}
