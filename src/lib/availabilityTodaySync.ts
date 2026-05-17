import type { AvailabilityCalendar, TimeSlot } from '../types/matching';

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
