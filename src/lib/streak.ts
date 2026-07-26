/**
 * Daily-login streak tracking (local, per user).
 *
 * A streak is the count of consecutive calendar days the user has opened the
 * app. Opening again the same day is a no-op; opening the next day increments;
 * missing a day resets to 1. Stored in localStorage per user id — this is a
 * lightweight engagement nudge, not a source of truth, so it intentionally
 * lives client-side.
 */

export interface StreakState {
  /** Consecutive days including today. */
  current: number;
  /** Best streak ever reached. */
  longest: number;
  /** Local calendar date of the last recorded open (YYYY-MM-DD). */
  lastActiveDate: string;
}

const EMPTY: StreakState = { current: 0, longest: 0, lastActiveDate: '' };

function storageKey(userId: string): string {
  return `hirehero_streak_${userId}`;
}

/** Local calendar date key (not UTC) so streaks follow the user's own day. */
function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function getStreak(userId: string): StreakState {
  if (!userId || userId === 'guest') return EMPTY;
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return {
      current: Number(parsed.current) || 0,
      longest: Number(parsed.longest) || 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : '',
    };
  } catch {
    return EMPTY;
  }
}

/**
 * Record that the user opened the app today and return the updated streak.
 * Idempotent within the same calendar day.
 */
export function recordDailyOpen(userId: string, now: Date = new Date()): StreakState {
  if (!userId || userId === 'guest') return EMPTY;

  const prev = getStreak(userId);
  const today = dateKey(now);
  if (prev.lastActiveDate === today) return prev;

  const yesterday = dateKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const current = prev.lastActiveDate === yesterday ? prev.current + 1 : 1;
  const next: StreakState = {
    current,
    longest: Math.max(prev.longest, current),
    lastActiveDate: today,
  };

  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch {
    /* private mode / quota — streak is best-effort */
  }
  return next;
}
