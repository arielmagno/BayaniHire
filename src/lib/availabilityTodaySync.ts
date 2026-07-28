import type { AvailabilityCalendar, TimeSlot } from '../types/matching';

const WEEK_KEYS: (keyof AvailabilityCalendar['weeklySchedule'])[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function scheduleDayKey(d: Date): keyof AvailabilityCalendar['weeklySchedule'] {
  return WEEK_KEYS[d.getDay()] ?? 'monday';
}

const DEFAULT_SLOT: TimeSlot[] = [{ startTime: '09:00', endTime: '17:00' }];

/** Baseline calendar when none exists on the profile yet (matches Manage Availability defaults). */
export function defaultAvailabilityCalendar(): AvailabilityCalendar {
  return {
    blockedDates: [],
    weeklySchedule: {
      monday: [...DEFAULT_SLOT],
      tuesday: [...DEFAULT_SLOT],
      wednesday: [...DEFAULT_SLOT],
      thursday: [...DEFAULT_SLOT],
      friday: [...DEFAULT_SLOT],
      saturday: [],
      sunday: [],
    },
    availableNow: true,
    lastUpdated: new Date(),
  };
}

export function localISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISODateKey(): string {
  return localISODate(new Date());
}

export function isTodayBlocked(cal: AvailabilityCalendar): boolean {
  return cal.blockedDates.includes(todayISODateKey());
}

/** True when “open for work” today: quick flag on and today not blocked in calendar. */
export function effectiveOpenForWorkToday(cal: AvailabilityCalendar): boolean {
  return cal.availableNow && !isTodayBlocked(cal);
}

/**
 * Apply profile toggle (takes precedence): sets `availableNow` and blocks/unblocks **today** only.
 */
export function applyToggleToCalendar(
  cal: AvailabilityCalendar,
  wantOpen: boolean,
): AvailabilityCalendar {
  const key = todayISODateKey();
  const blocked = new Set(cal.blockedDates);
  if (wantOpen) {
    blocked.delete(key);
  } else {
    blocked.add(key);
  }
  const sorted = [...blocked].sort();
  return {
    ...cal,
    blockedDates: sorted,
    availableNow: wantOpen,
    lastUpdated: new Date(),
  };
}

/**
 * When the calendar grid changes, keep the quick flag aligned with **today’s** cell:
 * open day → availableNow true; blocked day → false.
 */
export function alignAvailableNowWithToday(cal: AvailabilityCalendar): AvailabilityCalendar {
  const openToday = !isTodayBlocked(cal);
  return {
    ...cal,
    availableNow: openToday,
    lastUpdated: new Date(),
  };
}

/**
 * Visitor-facing copy: next calendar day that has weekly slots and is not blocked.
 * When open today, encourages same-day intent. When none in range, neutral fallback.
 */
export function describeNextAvailableBookingDay(
  cal: AvailabilityCalendar | undefined | null,
  language: 'en' | 'tl' = 'en',
): string | null {
  if (!cal) return null;
  const locale = language === 'tl' ? 'fil-PH' : 'en-PH';

  if (effectiveOpenForWorkToday(cal)) {
    return language === 'tl'
      ? 'Available ngayon — handa tumanggap ng booking ayon sa kalendaryo.'
      : 'Available today — ready for bookings per your calendar.';
  }
  const blocked = new Set(cal.blockedDates);
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getTime() + i * 86_400_000);
    const key = scheduleDayKey(d);
    const slots = cal.weeklySchedule[key];
    const iso = localISODate(d);
    if (slots && slots.length > 0 && !blocked.has(iso)) {
      const nice = d.toLocaleDateString(locale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      if (language === 'tl') {
        if (i === 0) return `Susunod na bukas na araw: ngayon (${nice})`;
        if (i === 1) return `Susunod na bukas na araw: bukas (${nice})`;
        return `Susunod na bukas na araw: ${nice}`;
      }
      if (i === 0) return `Next open day: today (${nice})`;
      if (i === 1) return `Next open day: tomorrow (${nice})`;
      return `Next open day: ${nice}`;
    }
  }
  return null;
}
