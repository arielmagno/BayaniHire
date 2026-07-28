/**
 * Daily check-in streak (Tinder/Grindr-style habit loop).
 *
 * Free users get a base pool of nearby cards (FREE_NEARBY_PROFILE_LIMIT). On top
 * of that, logging in on consecutive days grants an escalating bonus of extra
 * free cards over a repeating 5-day cycle. Miss a day and the streak resets to
 * Day 1. The bonus resets every day, so there's a concrete reason to come back.
 *
 * State is persisted per-user in localStorage (fast, offline-friendly). It is a
 * low-stakes reward, so cross-device sync is intentionally out of scope for now.
 */

/** Extra free cards granted on each day of the 5-day cycle (index 0 = Day 1). */
export const CHECK_IN_BONUS_LADDER = [3, 4, 5, 6, 8] as const;
export const CHECK_IN_CYCLE_LENGTH = CHECK_IN_BONUS_LADDER.length;

export interface CheckInState {
  /** Current day in the 1..CHECK_IN_CYCLE_LENGTH cycle. */
  day: number;
  /** Local calendar date (YYYY-MM-DD) of the most recent check-in. */
  lastDate: string;
}

export interface CheckInResult {
  state: CheckInState;
  /** Extra free cards unlocked for today. */
  bonusToday: number;
  /** True when this call registered a brand-new day (a fresh check-in). */
  isNewDay: boolean;
}

/** Bonus cards for a given cycle day (1-based). */
export function bonusForDay(day: number): number {
  if (!Number.isFinite(day) || day < 1) return 0;
  return CHECK_IN_BONUS_LADDER[(day - 1) % CHECK_IN_CYCLE_LENGTH] ?? 0;
}

/** Local (not UTC) calendar day key so "daily" matches the user's timezone. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Advance the streak for `now`. Pure — callers persist `result.state`.
 * - Same day as last check-in → unchanged (idempotent within a day).
 * - Consecutive day → advance one step, cycling Day 5 → Day 1.
 * - Missed a day (or first ever) → reset to Day 1.
 */
export function computeCheckIn(prev: CheckInState | null, now: Date = new Date()): CheckInResult {
  const today = localDateKey(now);

  if (prev && prev.lastDate === today) {
    return { state: prev, bonusToday: bonusForDay(prev.day), isNewDay: false };
  }

  const yesterday = localDateKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const continued = prev != null && prev.lastDate === yesterday;
  const day = continued ? (prev!.day % CHECK_IN_CYCLE_LENGTH) + 1 : 1;

  return { state: { day, lastDate: today }, bonusToday: bonusForDay(day), isNewDay: true };
}

const storageKey = (userId: string) => `hh-checkin-streak_${userId}`;

export function loadCheckInState(userId: string): CheckInState | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckInState>;
    if (typeof parsed.day !== 'number' || typeof parsed.lastDate !== 'string') return null;
    return { day: parsed.day, lastDate: parsed.lastDate };
  } catch {
    return null;
  }
}

export function saveCheckInState(userId: string, state: CheckInState): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** Load → advance → persist in one call. Returns today's result. */
export function registerDailyCheckIn(userId: string, now: Date = new Date()): CheckInResult {
  const result = computeCheckIn(loadCheckInState(userId), now);
  if (result.isNewDay) saveCheckInState(userId, result.state);
  return result;
}
