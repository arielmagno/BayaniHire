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
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { localISODate } from '../../lib/availabilityTodaySync';
import { useAuth } from '../../context/AuthContext';
import {
  addMonths,
  formatSlotRangeLabel,
  hasBookableDateInHorizon,
  isWorkerAwayForBooking,
  openTimeFitsWindows,
  parseLocalDateKey,
  slotFromOpenStart,
  slotsCommonToAllDates,
  sortDateKeysAsc,
  startOfMonth,
  suggestSlotsForPricingMode,
  timeSlotLabelFromStartHm,
  workerEffectiveCalendar,
} from '../../lib/bookingAvailability';
import { uploadBookingPhoto } from '../../lib/bookingAPI';
import type { BookingPricingMode } from '../../lib/bookingPricing';
import { estimateBookingTotal, pricingModeLabelEng } from '../../lib/bookingPricing';
import { formatSkillOfferingRate } from '../../lib/skillOfferingFormat';
import { getSkillOfferingsForWorker } from '../../lib/skillOfferingAPI';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { cn, formatPHP } from '../../lib/utils';
import type { SkillOffering, TimeSlot, UserProfile } from '../../types/matching';
import { useTranslation } from '../../context/TranslationContext';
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
  /** Prefill proposed total from an accepted chat rate offer */
  initialAgreedTotal?: number;
  initialAgreedRateUnit?: BookingDetails['proposedRateUnit'];
}

export interface BookingDetails {
  workerId: string;
  bookingDateKeys: string[];
  date: Date;
  timeSlot: string;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  /** Client-side estimate / proposed total */
  estimatedTotalClient: number;
  description: string;
  location: string;
  locationLat: number;
  locationLng: number;
  attachmentPhotoURL?: string;
  sourceListingId?: string;
  jobTitle?: string;
  serviceCategory?: string;
  proposedRate?: number;
  proposedRateUnit?: 'hr' | 'day' | 'project' | 'negotiable' | 'fixed';
}

const MAX_BOOKING_DATES = 14;

export function BookingScreen(props: BookingScreenProps) {
  const { worker, onBack, onConfirmBooking, initialAgreedTotal, initialAgreedRateUnit } = props;
  const { user } = useAuth();
  const { t } = useTranslation();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDateKeys, setSelectedDateKeys] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [pricingMode, setPricingMode] = useState<BookingPricingMode>(() =>
    initialAgreedRateUnit === 'hr' ? 'hourly' : 'full_day',
  );
  const [hoursPerSession, setHoursPerSession] = useState(4);
  /** Hourly: let client set a custom start inside availability windows */
  const [useOpenTime, setUseOpenTime] = useState(false);
  const [openStartHm, setOpenStartHm] = useState('09:00');
  const [offerings, setOfferings] = useState<SkillOffering[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(true);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string | null>(null);
  const [proposedTotal, setProposedTotal] = useState<number | null>(() =>
    typeof initialAgreedTotal === 'number' && initialAgreedTotal > 0
      ? Math.round(initialAgreedTotal)
      : null,
  );
  /** Keep chat-agreed total until the client edits the proposed total field */
  const [agreedTotalLocked, setAgreedTotalLocked] = useState(
    () => typeof initialAgreedTotal === 'number' && initialAgreedTotal > 0,
  );
  const agreedTotalRef = useRef(
    typeof initialAgreedTotal === 'number' && initialAgreedTotal > 0
      ? Math.round(initialAgreedTotal)
      : null,
  );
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
  const workerIsAway = useMemo(() => isWorkerAwayForBooking(cal), [cal]);
  const hasBookableDays = useMemo(() => hasBookableDateInHorizon(cal, 60), [cal]);
  const bookingFullyBlocked = !hasBookableDays;

  useEffect(() => {
    let cancelled = false;
    setOfferingsLoading(true);
    void getSkillOfferingsForWorker(worker.id)
      .then((rows) => {
        if (cancelled) return;
        setOfferings(rows);
        if (rows.length === 1 && rows[0]) {
          setSelectedOfferingId(rows[0].id);
        }
      })
      .catch(() => {
        if (!cancelled) setOfferings([]);
      })
      .finally(() => {
        if (!cancelled) setOfferingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [worker.id]);

  const selectedOffering = useMemo(
    () => offerings.find((o) => o.id === selectedOfferingId) ?? null,
    [offerings, selectedOfferingId],
  );

  useEffect(() => {
    if (!selectedOffering) return;
    if (selectedOffering.rateType === 'hourly') setPricingMode('hourly');
    else if (selectedOffering.rateType === 'daily') setPricingMode('full_day');
    else setPricingMode('full_day');
    if (!description.trim() && selectedOffering.description) {
      setDescription(selectedOffering.description.slice(0, 2000));
    }
  }, [selectedOffering?.id]);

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

  const baseSlotsForSelection =
    bookingDayCount === 0 ? [] : slotsCommonToAllDates(cal, selectedDatesSorted);

  const slotsForSelection = useMemo(
    () => suggestSlotsForPricingMode(baseSlotsForSelection, pricingMode, hoursPerSession),
    [baseSlotsForSelection, pricingMode, hoursPerSession],
  );

  useEffect(() => {
    setSelectedSlot(null);
    setUseOpenTime(false);
  }, [selectedDateKeys]);

  useEffect(() => {
    setSelectedSlot(null);
    if (pricingMode !== 'hourly') setUseOpenTime(false);
  }, [pricingMode, hoursPerSession]);

  useEffect(() => {
    if (!(useOpenTime && pricingMode === 'hourly')) return;
    if (openTimeFitsWindows(baseSlotsForSelection, openStartHm, hoursPerSession)) {
      setSelectedSlot(slotFromOpenStart(openStartHm, hoursPerSession));
    } else {
      setSelectedSlot(null);
    }
  }, [useOpenTime, openStartHm, hoursPerSession, pricingMode, baseSlotsForSelection]);

  useEffect(() => {
    if (useOpenTime) return;
    if (!selectedSlot || slotsForSelection.length === 0) return;
    const still = slotsForSelection.some(
      (s) => s.startTime === selectedSlot.startTime && s.endTime === selectedSlot.endTime,
    );
    if (!still) setSelectedSlot(null);
  }, [useOpenTime, selectedSlot, slotsForSelection]);

  useEffect(() => {
    if (pricingMode !== 'hourly') return;
    setHoursPerSession((h) => Math.min(10, Math.max(1, h)));
  }, [pricingMode]);

  const hrsForEstimate = pricingMode === 'hourly' ? hoursPerSession : 0;

  const estimatedTotal = useMemo(() => {
    if (bookingDayCount === 0) return 0;
    if (selectedOffering) {
      const unit = selectedOffering.rateMin ?? selectedOffering.rateMax ?? 0;
      if (selectedOffering.rateType === 'hourly') {
        return Math.round(unit * hoursPerSession * bookingDayCount);
      }
      if (selectedOffering.rateType === 'fixed') {
        return Math.round(unit);
      }
      // daily / negotiable baseline
      if (pricingMode === 'half_day') return Math.round((unit / 2) * bookingDayCount);
      return Math.round(unit * bookingDayCount);
    }
    return estimateBookingTotal(worker, pricingMode, bookingDayCount, hrsForEstimate);
  }, [
    bookingDayCount,
    worker,
    pricingMode,
    hrsForEstimate,
    selectedOffering,
    hoursPerSession,
  ]);

  useEffect(() => {
    if (bookingDayCount === 0) {
      if (!agreedTotalLocked) {
        setProposedTotal(null);
        return;
      }
      if (agreedTotalRef.current != null) {
        setProposedTotal(agreedTotalRef.current);
      }
      return;
    }
    if (agreedTotalLocked && agreedTotalRef.current != null) {
      const unit = agreedTotalRef.current;
      if (initialAgreedRateUnit === 'hr') {
        setProposedTotal(Math.round(unit * hoursPerSession * bookingDayCount));
      } else if (initialAgreedRateUnit === 'day') {
        setProposedTotal(Math.round(unit * bookingDayCount));
      } else {
        // Flat / project / negotiable job total agreed in chat
        setProposedTotal(unit);
      }
      return;
    }
    setProposedTotal(estimatedTotal);
  }, [
    estimatedTotal,
    bookingDayCount,
    selectedOfferingId,
    pricingMode,
    hoursPerSession,
    agreedTotalLocked,
    initialAgreedRateUnit,
  ]);

  const displayTotal = proposedTotal != null && proposedTotal >= 0 ? proposedTotal : estimatedTotal;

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

  const canContinueStep1 = Boolean(
    !bookingFullyBlocked &&
      bookingDayCount > 0 &&
      selectedSlot != null &&
      baseSlotsForSelection.length > 0 &&
      (offerings.length === 0 || selectedOfferingId) &&
      (useOpenTime
        ? openTimeFitsWindows(baseSlotsForSelection, openStartHm, hoursPerSession)
        : slotsForSelection.length > 0),
  );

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
      const total = displayTotal;
      const rateUnit: BookingDetails['proposedRateUnit'] =
        initialAgreedRateUnit ??
        (selectedOffering
          ? selectedOffering.rateType === 'hourly'
            ? 'hr'
            : selectedOffering.rateType === 'daily'
              ? 'day'
              : selectedOffering.rateType === 'fixed'
                ? 'fixed'
                : 'negotiable'
          : pricingMode === 'hourly'
            ? 'hr'
            : 'day');
      const rate =
        agreedTotalLocked && agreedTotalRef.current != null
          ? agreedTotalRef.current
          : pricingMode === 'hourly' && hoursPerSession > 0
            ? Math.round(total / (hoursPerSession * Math.max(1, bookingDayCount)))
            : Math.round(total / Math.max(1, bookingDayCount));

      await onConfirmBooking({
        workerId: worker.id,
        bookingDateKeys: sortedKeysMemo,
        date: earliestBookingDate,
        timeSlot: slotLabel,
        pricingMode,
        hoursPerSession: pricingMode === 'hourly' ? hoursPerSession : 0,
        estimatedTotalClient: total,
        description: description.trim(),
        location: locationText.trim(),
        locationLat,
        locationLng,
        ...(attachmentPhotoURL ? { attachmentPhotoURL } : {}),
        ...(selectedOffering
          ? {
              sourceListingId: selectedOffering.id,
              jobTitle: selectedOffering.title,
              serviceCategory: selectedOffering.skills[0],
            }
          : {}),
        proposedRate: rate,
        proposedRateUnit: rateUnit,
      });
    } finally {
      setSubmitBusy(false);
    }
  }

  const stepHint =
    step === 1 ? 'Dates & time' : step === 2 ? 'Job details' : 'Review & send';

  const workerShort = worker.name.split(' ')[0] ?? worker.name;

  const timeSectionTitle =
    pricingMode === 'hourly'
      ? `Start time · ${hoursPerSession}h session`
      : pricingMode === 'half_day'
        ? 'Half-day window'
        : 'Day window';

  return (
    <div data-presence="focused" className="absolute inset-0 z-50 flex flex-col overflow-hidden bg-bg font-body animate-slide-in-right">
      <header
        className="shrink-0 border-b border-line bg-wh px-4 pb-3"
        style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={headerBack}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-bg text-i0 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            aria-label="Back"
          >
            <ArrowLeft className="size-5 stroke-[2.25]" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-brand text-xl font-extrabold tracking-tight text-i0">
              Book {workerShort}
            </h1>
            <p className="font-body text-xs font-semibold text-i2">
              Step {step} of 3 · {stepHint}
            </p>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-d5" aria-hidden>
          <div
            className="h-full rounded-full bg-d60 transition-[width] duration-200"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </header>

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col overflow-hidden bg-bg">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4">
          <div className="mb-5">
            <div className="rounded-[28px] border border-line bg-wh p-5 premium-shadow">
              <div className="flex gap-4">
                <Avatar
                  src={worker.photoURL}
                  initials={avatarInitials(worker.name)}
                  accentColor={worker.accentColor ?? 'var(--color-d60)'}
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

              <div className="mt-4 rounded-2xl border border-line bg-bg p-3.5">
                <p className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                  Service to book
                </p>
                {offeringsLoading ? (
                  <p className="font-body text-sm text-i2">Loading services…</p>
                ) : offerings.length === 0 ? (
                  <p className="font-body text-sm text-i2">
                    No published service offerings — booking uses their profile rate.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {offerings.map((o) => {
                      const active = selectedOfferingId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSelectedOfferingId(o.id)}
                          className={cn(
                            'flex w-full min-h-11 flex-col items-start rounded-2xl border-2 px-3.5 py-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                            active
                              ? 'border-d60 bg-d5'
                              : 'border-line bg-wh hover:border-d60/40',
                          )}
                        >
                          <span className="font-brand text-sm font-bold text-i0">{o.title}</span>
                          <span className="mt-0.5 font-body text-xs font-semibold text-g60">
                            {formatSkillOfferingRate(o)}
                          </span>
                          {o.skills[0] ? (
                            <span className="mt-1 font-body text-[11px] text-i3">{o.skills[0]}</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-2xl border border-line bg-bg p-3.5">
                <p className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                  Pricing mode
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['full_day', 'Full day'],
                      ['half_day', 'Half day'],
                      ['hourly', 'Hourly'],
                    ] as const
                  ).map(([m, lab]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPricingMode(m)}
                      className={cn(
                        'min-h-11 rounded-full border px-4 py-2 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                        pricingMode === m
                          ? 'border-d60 bg-d60 text-wh'
                          : 'border-line bg-wh text-i1 hover:border-d60/40',
                      )}
                    >
                      {lab}
                    </button>
                  ))}
                </div>
                {pricingMode === 'hourly' ? (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-wh px-3 py-2">
                    <span className="font-body text-sm font-semibold text-i2">Hours / day</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease hours"
                        onClick={() => setHoursPerSession((x) => Math.max(1, x - 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-bg"
                      >
                        <Minus className="size-5" />
                      </button>
                      <span className="min-w-[2ch] text-center font-brand text-xl text-i0">
                        {hoursPerSession}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase hours"
                        onClick={() => setHoursPerSession((x) => Math.min(10, x + 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-bg"
                      >
                        <Plus className="size-5" />
                      </button>
                    </div>
                  </div>
                ) : null}
                <p className="mt-2 font-body text-xs leading-snug text-i3">
                  {pricingMode === 'hourly'
                    ? 'Time slots below become start times for your hour count — or set a custom start.'
                    : pricingMode === 'half_day'
                      ? 'Time slots show morning / afternoon windows from the worker’s calendar.'
                      : 'Time slots show full-day windows from the worker’s calendar.'}
                </p>
              </div>

              <div className="mt-4 space-y-3 rounded-xl border border-g30 bg-g10 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                      Proposed total
                    </p>
                    <p className="font-body text-xs text-i2">
                      {agreedTotalLocked && agreedTotalRef.current != null
                        ? initialAgreedRateUnit === 'hr'
                          ? `Using agreed ${formatPHP(agreedTotalRef.current)}/hr from chat. Total updates with days and hours.`
                          : initialAgreedRateUnit === 'day'
                            ? `Using agreed ${formatPHP(agreedTotalRef.current)}/day from chat. Total updates with selected days.`
                            : `Using the total you agreed in chat (${formatPHP(agreedTotalRef.current)}). Edit only if the scope changed.`
                        : 'Worker can accept or request changes when they review your booking.'}
                    </p>
                  </div>
                  <Briefcase className="size-8 shrink-0 text-g50" aria-hidden />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-brand text-lg font-bold text-g60">₱</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    enterKeyHint="done"
                    min={0}
                    step={50}
                    value={displayTotal || ''}
                    onChange={(e) => {
                      const n = parseFloat(e.target.value);
                      setAgreedTotalLocked(false);
                      setProposedTotal(Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
                    }}
                    className="min-h-12 w-full rounded-xl border-2 border-g30 bg-wh px-4 font-brand text-2xl font-extrabold text-g60 outline-none focus:border-g50"
                    aria-label="Proposed total in pesos"
                  />
                </div>
                <p className="font-body text-xs text-i3">{estimateCaption}</p>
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
                  estimatedTotal={displayTotal}
                  jobTitle={selectedOffering?.title}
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
                {bookingFullyBlocked ? (
                  <div
                    role="alert"
                    className="rounded-[20px] border border-neg/30 bg-neg-bg px-4 py-4"
                  >
                    <p className="font-brand text-base font-extrabold text-neg">
                      {t('booking.unableTitle')}
                    </p>
                    <p className="mt-1.5 font-body text-sm leading-relaxed text-i1">
                      {workerIsAway
                        ? t('booking.unableAway')
                        : t('booking.unableBlocked')}
                    </p>
                    <p className="mt-2 font-body text-xs text-i2">{t('booking.unableHint')}</p>
                  </div>
                ) : workerIsAway ? (
                  <div
                    role="status"
                    className="rounded-[20px] border border-a30/50 bg-a10/60 px-4 py-3.5"
                  >
                    <p className="font-body text-sm font-semibold leading-snug text-i0">
                      {t('booking.awayTodayTitle')}
                    </p>
                    <p className="mt-1 font-body text-xs leading-relaxed text-i2">
                      {t('booking.awayTodayBody')}
                    </p>
                  </div>
                ) : null}

                <BookingCalendarSection
                  viewMonth={viewMonth}
                  onPrevMonth={() => setViewMonth((m) => addMonths(m, -1))}
                  onNextMonth={() => setViewMonth((m) => addMonths(m, 1))}
                  cal={cal}
                  selectedKeys={selectedDateKeys}
                  onToggleDate={toggleCalendarDate}
                />

                <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                  <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">Number of Days</p>
                  <p className="mt-1 font-brand text-2xl font-extrabold text-i0">{bookingDayCount}</p>
                  <p className="font-body text-sm text-i3">
                    Automatically calculated based on selected dates (up to {MAX_BOOKING_DATES} consecutive or non-consecutive days).
                  </p>
                </div>

                {bookingDayCount > 0 && baseSlotsForSelection.length === 0 ? (
                  <p className="rounded-xl border border-neg/25 bg-neg-bg px-4 py-3 font-body text-base font-medium text-neg animate-fade-in">
                    No overlapping availability for all selected dates. Remove some dates or pick another combination.
                  </p>
                ) : null}

                <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                  <div className="mb-1 flex items-center gap-2 font-body text-sm font-bold uppercase tracking-wide text-i2">
                    <Clock className="size-4 text-d60" />
                    {timeSectionTitle}
                  </div>
                  <p className="mb-3 font-body text-xs text-i3">
                    Updates when you change pricing mode
                    {pricingMode === 'hourly' ? ' or hours/day' : ''}.
                  </p>

                  {pricingMode === 'hourly' && bookingDayCount > 0 && baseSlotsForSelection.length > 0 ? (
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setUseOpenTime(false);
                          setSelectedSlot(null);
                        }}
                        className={cn(
                          'min-h-11 rounded-xl border-2 px-3 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                          !useOpenTime
                            ? 'border-d60 bg-d60 text-wh'
                            : 'border-line bg-bg text-i1',
                        )}
                      >
                        Suggested starts
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUseOpenTime(true);
                          setSelectedSlot(null);
                        }}
                        className={cn(
                          'min-h-11 rounded-xl border-2 px-3 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                          useOpenTime
                            ? 'border-d60 bg-d60 text-wh'
                            : 'border-line bg-bg text-i1',
                        )}
                      >
                        Custom start
                      </button>
                    </div>
                  ) : null}

                  {useOpenTime && pricingMode === 'hourly' ? (
                    <div className="space-y-3">
                      <label className="block font-body text-sm font-semibold text-i1">
                        Start time
                        <input
                          type="time"
                          value={openStartHm}
                          onChange={(e) => setOpenStartHm(e.target.value)}
                          className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-line bg-bg px-4 font-brand text-lg font-bold text-i0 outline-none focus:border-d60"
                        />
                      </label>
                      {openTimeFitsWindows(baseSlotsForSelection, openStartHm, hoursPerSession) &&
                      selectedSlot ? (
                        <p className="rounded-xl border border-pos/30 bg-pos/5 px-3 py-2.5 font-body text-sm text-pos">
                          Session: {formatSlotRangeLabel(selectedSlot)}
                        </p>
                      ) : (
                        <p className="rounded-xl border border-neg/25 bg-neg-bg px-3 py-2.5 font-body text-sm text-neg">
                          That start + {hoursPerSession}h doesn’t fit the worker’s windows on these
                          dates. Pick another time.
                        </p>
                      )}
                    </div>
                  ) : bookingDayCount === 0 ? (
                    <p className="py-8 text-center font-body text-base text-i3">
                      Select at least one date first.
                    </p>
                  ) : slotsForSelection.length === 0 ? (
                    <p className="rounded-xl bg-bg px-4 py-4 text-center font-body text-base text-i2">
                      No {pricingMode === 'hourly' ? 'start times' : 'windows'} fit this pricing mode
                      for the selected dates.
                      {pricingMode === 'hourly'
                        ? ' Try fewer hours or Custom start.'
                        : ' Try another pricing mode.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {slotsForSelection.map((slot, idx) => {
                        const active =
                          !useOpenTime &&
                          selectedSlot?.startTime === slot.startTime &&
                          selectedSlot?.endTime === slot.endTime;
                        return (
                          <button
                            key={`${slot.startTime}-${slot.endTime}-${idx}`}
                            type="button"
                            onClick={() => {
                              setUseOpenTime(false);
                              setSelectedSlot(slot);
                            }}
                            className={cn(
                              'min-h-11 rounded-xl border-2 px-4 py-3 text-center font-body text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2',
                              active
                                ? 'border-d60 bg-d60 text-wh shadow-button'
                                : 'border-line bg-wh text-i0 hover:border-d60/55 hover:bg-d5',
                            )}
                          >
                            {pricingMode === 'hourly'
                              ? timeSlotLabelFromStartHm(slot.startTime)
                              : formatSlotRangeLabel(slot)}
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
                  estimatedTotal={displayTotal}
                  jobTitle={selectedOffering?.title}
                />
 
                <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                  <label className="mb-2 block font-body text-sm font-bold uppercase tracking-wide text-i2">
                    Job Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    autoCapitalize="sentences"
                    autoCorrect="on"
                    placeholder="Example: replace faucet, paint the bedroom..."
                    className="min-h-[116px] w-full resize-none rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base text-i0 outline-none placeholder:text-i3 focus:border-d60 focus:bg-wh"
                    maxLength={2000}
                  />
                </div>
 
                <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                  <div className="mb-3 flex flex-wrap justify-between items-center gap-2">
                    <span className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                      Photo (optional · 1 photo)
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
                        className="absolute bottom-2 right-2 min-h-[44px] rounded-xl bg-wh px-4 py-2.5 font-body text-sm font-bold shadow"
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
 
                <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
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
                      autoCapitalize="words"
                      autoCorrect="off"
                      enterKeyHint="search"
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

                <div className="overflow-hidden rounded-[28px] ring-2 ring-line">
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
          className="fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-wh px-5 py-4"
          style={{ paddingBottom: `calc(1rem + env(safe-area-inset-bottom))` }}
        >
          {step === 1 ? (
            <button
              type="button"
              disabled={!canContinueStep1}
              onClick={() => setStep(2)}
              className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-a50 py-3.5 font-body text-base font-bold text-wh shadow-apoy hover:bg-a60 disabled:bg-i3 disabled:opacity-55"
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
              Review Final Summary · {formatPHP(displayTotal)}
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
  jobTitle?: string;
}) {
  const {
    selectedKeys,
    selectedSlot,
    bookingDayCount,
    pricingMode,
    hoursPerSession,
    estimatedTotal,
    jobTitle,
  } = props;

  const head =
    bookingDayCount === 0
      ? '—'
      : `${bookingDayCount} date${bookingDayCount === 1 ? '' : 's'} (${selectedKeys.slice(0, 3).join(', ')}${selectedKeys.length > 3 ? '…' : ''})`;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-d60/40 bg-d5 p-4">
      <CalendarDays className="size-11 text-d70" />
      <div className="min-w-[140px] flex-1">
        <p className="font-body text-sm font-bold uppercase text-i3">Schedule Summary</p>
        {jobTitle ? (
          <p className="font-brand text-sm font-bold text-d70">{jobTitle}</p>
        ) : null}
        <p className="font-brand font-bold text-base text-i0">
          {head}
          {selectedSlot ? ` · ${formatSlotRangeLabel(selectedSlot)}` : ''}
        </p>
        <p className="font-body text-sm text-i2">
          {pricingModeLabelEng(pricingMode)}
          {pricingMode === 'hourly' ? ` · ${hoursPerSession}h/day · ` : ' · '}
          {formatPHP(estimatedTotal)} proposed
        </p>
      </div>
    </div>
  );
}
