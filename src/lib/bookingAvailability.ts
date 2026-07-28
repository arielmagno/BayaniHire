import type { AvailabilityCalendar, TimeSlot, UserProfile } from '../types/matching';
import {
  defaultAvailabilityCalendar,
  localISODate,
} from './availabilityTodaySync';

export { localISODate as calendarDateKey } from './availabilityTodaySync';

type WeekKey = keyof AvailabilityCalendar['weeklySchedule'];

const WEEK_KEYS: WeekKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function weeklyScheduleHasSlots(cal: AvailabilityCalendar): boolean {
  return WEEK_KEYS.some((k) => (cal.weeklySchedule[k]?.length ?? 0) > 0);
}

/**
 * Calendar from worker profile, or onboarding-style default.
 * Legacy empty schedules (from old signup) get Mon–Fri windows so clients can book
 * unless the worker is Away / has blocked dates.
 */
export function workerEffectiveCalendar(worker: UserProfile): AvailabilityCalendar {
  if (worker.availabilityCalendar == null) {
    return defaultAvailabilityCalendar();
  }
  const base = worker.availabilityCalendar;
  const availableNow = base.availableNow !== false;
  if (!weeklyScheduleHasSlots(base)) {
    const def = defaultAvailabilityCalendar();
    return {
      ...base,
      availableNow,
      weeklySchedule: def.weeklySchedule,
    };
  }
  return {
    ...base,
    availableNow,
  };
}

/** Worker marked Away (not open for work). */
export function isWorkerAwayForBooking(cal: AvailabilityCalendar): boolean {
  return cal.availableNow === false;
}

/** True if at least one selectable day exists in the next `daysAhead` days (including today). */
export function hasBookableDateInHorizon(
  cal: AvailabilityCalendar,
  daysAhead = 60,
): boolean {
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  for (let i = 0; i < daysAhead; i += 1) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    if (isCalendarDateSelectable(cal, d)) return true;
  }
  return false;
}

export function weekdayKeyFromDate(date: Date): WeekKey {
  return WEEK_KEYS[date.getDay()] ?? 'monday';
}

/** Date is selectable if not blocked on calendar and weekday has ≥1 slot. */
export function isCalendarDateSelectable(cal: AvailabilityCalendar, date: Date): boolean {
  const key = localISODate(date);
  if (cal.blockedDates.includes(key)) {
    return false;
  }
  // Away blocks today only (toggle); future open weekdays stay bookable
  if (isWorkerAwayForBooking(cal) && key === localISODate(new Date())) {
    return false;
  }
  const w = weekdayKeyFromDate(date);
  const slots = cal.weeklySchedule[w];
  return Array.isArray(slots) && slots.length > 0;
}

/** All inclusive consecutive days starting at `start` must be selectable. */
export function areBookingSpanDaysAvailable(
  cal: AvailabilityCalendar,
  start: Date,
  bookingDays: number,
): boolean {
  const days = Math.max(1, Math.floor(bookingDays));
  const s = stripTime(start);
  for (let i = 0; i < days; i++) {
    const d = new Date(s);
    d.setDate(d.getDate() + i);
    if (!isCalendarDateSelectable(cal, d)) return false;
  }
  return true;
}

export function slotsForWeekday(cal: AvailabilityCalendar, date: Date): TimeSlot[] {
  const w = weekdayKeyFromDate(date);
  const raw = cal.weeklySchedule[w];
  return Array.isArray(raw) ? raw : [];
}

function stripTime(d: Date): Date {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** "09:00" → "9:00 AM" — matches bookingAPI.applyTimeSlotToDate parsing. */
export function timeSlotLabelFromStartHm(hm: string): string {
  const [hs, ms] = hm.split(':');
  let h = parseInt(hs ?? '9', 10);
  const m = parseInt(ms ?? '0', 10);
  if (Number.isNaN(h)) h = 9;
  const ap = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${pad(m)} ${ap}`;
}

/** Human label like "9:00 AM–5:00 PM" for UI chips. */
export function formatSlotRangeLabel(slot: TimeSlot): string {
  return `${timeSlotLabelFromStartHm(slot.startTime)}–${timeSlotLabelFromStartHm(slot.endTime)}`;
}

export function startOfMonth(d: Date): Date {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(12, 0, 0, 0);
  return x;
}

export function addMonths(d: Date, delta: number): Date {
  const x = new Date(d);
  x.setMonth(x.getMonth() + delta);
  return x;
}

export function startOfCalendarGrid(viewMonthStart: Date): Date {
  const first = startOfMonth(viewMonthStart);
  const dow = first.getDay();
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - dow);
  gridStart.setHours(12, 0, 0, 0);
  return gridStart;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isBeforeToday(d: Date): boolean {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x < t;
}

/** Parse `YYYY-MM-DD` (same format as localISODate) to a local noon Date, or null if invalid. */
export function parseLocalDateKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim());
  if (!m) return null;
  const y = parseInt(m[1] ?? '0', 10);
  const mo = parseInt(m[2] ?? '1', 10) - 1;
  const d = parseInt(m[3] ?? '1', 10);
  const dt = new Date(y, mo, d, 12, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
  return dt;
}

export function sortDateKeysAsc(keys: string[]): string[] {
  return [...keys].sort((a, b) => a.localeCompare(b));
}

function slotSignature(s: TimeSlot): string {
  return `${s.startTime}|${s.endTime}`;
}

/** Time windows that exist on every selected date (same start/end). */
export function slotsCommonToAllDates(cal: AvailabilityCalendar, dates: Date[]): TimeSlot[] {
  if (dates.length === 0) return [];
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const firstDay = sorted[0];
  if (!firstDay) return [];
  const first = slotsForWeekday(cal, firstDay);
  if (first.length === 0) return [];
  const rest = sorted.slice(1);
  const out: TimeSlot[] = [];
  for (const slot of first) {
    const sig = slotSignature(slot);
    const ok = rest.every((day) =>
      slotsForWeekday(cal, day).some((s) => slotSignature(s) === sig),
    );
    if (ok) out.push(slot);
  }
  return out;
}

function hmToMinutes(hm: string): number {
  const [hs, ms] = hm.split(':');
  const h = parseInt(hs ?? '0', 10);
  const m = parseInt(ms ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function minutesToHm(mins: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(mins)));
  const h = Math.floor(clamped / 60) % 24;
  const m = clamped % 60;
  return `${pad(h)}:${pad(m)}`;
}

export type BookingPricingModeForSlots = 'full_day' | 'half_day' | 'hourly';

/**
 * Adapt overlapping availability windows to the client's pricing mode.
 * - full_day: keep long day windows (or raw slots if none are long)
 * - half_day: morning / afternoon ~4h blocks inside each window
 * - hourly: start times every hour where `hoursPerSession` still fits
 */
export function suggestSlotsForPricingMode(
  baseSlots: TimeSlot[],
  mode: BookingPricingModeForSlots,
  hoursPerSession: number,
): TimeSlot[] {
  if (baseSlots.length === 0) return [];

  if (mode === 'full_day') {
    const long = baseSlots.filter(
      (s) => hmToMinutes(s.endTime) - hmToMinutes(s.startTime) >= 6 * 60,
    );
    return long.length > 0 ? long : baseSlots;
  }

  if (mode === 'half_day') {
    const out: TimeSlot[] = [];
    const seen = new Set<string>();
    for (const s of baseSlots) {
      const start = hmToMinutes(s.startTime);
      const end = hmToMinutes(s.endTime);
      const span = end - start;
      if (span < 3 * 60) {
        const sig = slotSignature(s);
        if (!seen.has(sig)) {
          seen.add(sig);
          out.push(s);
        }
        continue;
      }
      const morningEnd = Math.min(start + 4 * 60, end);
      if (morningEnd - start >= 3 * 60) {
        const morning = {
          startTime: minutesToHm(start),
          endTime: minutesToHm(morningEnd),
        };
        const sig = slotSignature(morning);
        if (!seen.has(sig)) {
          seen.add(sig);
          out.push(morning);
        }
      }
      const aftStart = Math.max(end - 4 * 60, start);
      if (end - aftStart >= 3 * 60) {
        const afternoon = {
          startTime: minutesToHm(aftStart),
          endTime: minutesToHm(end),
        };
        const sig = slotSignature(afternoon);
        if (!seen.has(sig)) {
          seen.add(sig);
          out.push(afternoon);
        }
      }
    }
    return out.length > 0 ? out : baseSlots;
  }

  // hourly
  const need = Math.min(10, Math.max(1, hoursPerSession)) * 60;
  const out: TimeSlot[] = [];
  const seen = new Set<string>();
  for (const s of baseSlots) {
    const start = hmToMinutes(s.startTime);
    const end = hmToMinutes(s.endTime);
    for (let t = start; t + need <= end; t += 60) {
      const slot = { startTime: minutesToHm(t), endTime: minutesToHm(t + need) };
      const sig = slotSignature(slot);
      if (!seen.has(sig)) {
        seen.add(sig);
        out.push(slot);
      }
    }
  }
  return out;
}

/** True when custom start + duration fits inside at least one overlapping window. */
export function openTimeFitsWindows(
  baseSlots: TimeSlot[],
  startHm: string,
  hoursPerSession: number,
): boolean {
  const need = Math.min(10, Math.max(1, hoursPerSession)) * 60;
  const start = hmToMinutes(startHm);
  const end = start + need;
  return baseSlots.some((s) => {
    const wStart = hmToMinutes(s.startTime);
    const wEnd = hmToMinutes(s.endTime);
    return start >= wStart && end <= wEnd;
  });
}

export function slotFromOpenStart(startHm: string, hoursPerSession: number): TimeSlot {
  const need = Math.min(10, Math.max(1, hoursPerSession)) * 60;
  return {
    startTime: startHm,
    endTime: minutesToHm(hmToMinutes(startHm) + need),
  };
}
