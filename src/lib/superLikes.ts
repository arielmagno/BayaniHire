/**
 * Per-day Super Like usage counter (local, timezone-aware).
 *
 * Super Likes are a daily-limited action whose allowance comes from the tier
 * matrix (`TierCapabilities.superLikesPerDay`). We track usage per calendar day
 * in localStorage — low-stakes and offline-friendly, mirroring the check-in
 * streak. Not authoritative (a determined user could reset it), which is fine
 * for a soft daily quota.
 */

import { localDateKey } from './checkInStreak';

const storageKey = (userId: string, date: string) => `hh-superlikes_${userId}_${date}`;

export function getSuperLikesUsedToday(userId: string, now: Date = new Date()): number {
  try {
    const raw = localStorage.getItem(storageKey(userId, localDateKey(now)));
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Increment and persist today's count; returns the new total. */
export function recordSuperLikeUsed(userId: string, now: Date = new Date()): number {
  const next = getSuperLikesUsedToday(userId, now) + 1;
  try {
    localStorage.setItem(storageKey(userId, localDateKey(now)), String(next));
  } catch {
    /* ignore */
  }
  return next;
}
