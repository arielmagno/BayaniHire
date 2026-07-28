/**
 * Profile Boost helpers.
 *
 * A Boost temporarily ranks a user first in other people's discovery (deck +
 * grid). The monthly allowance comes from the tier matrix
 * (`TierCapabilities.boostsPerMonth`); usage is tracked per calendar month in
 * localStorage. Boost duration is fixed below.
 */

import { resolveActiveTier } from './featureFlags';
import { capabilitiesForTier } from './tierAccess';

/** How long a single Boost keeps you at the top of discovery. */
export const BOOST_DURATION_MS = 30 * 60 * 1000; // 30 minutes

function monthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const storageKey = (userId: string, month: string) => `hh-boosts_${userId}_${month}`;

export function getBoostsUsedThisMonth(userId: string, now: Date = new Date()): number {
  try {
    const raw = localStorage.getItem(storageKey(userId, monthKey(now)));
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Increment and persist this month's boost count; returns the new total. */
export function recordBoostUsed(userId: string, now: Date = new Date()): number {
  const next = getBoostsUsedThisMonth(userId, now) + 1;
  try {
    localStorage.setItem(storageKey(userId, monthKey(now)), String(next));
  } catch {
    /* ignore */
  }
  return next;
}

/** True while a profile's Boost is still active. */
export function isBoostActive(
  profile?: { boostedUntil?: string | null } | null,
  now: number = Date.now(),
): boolean {
  const until = profile?.boostedUntil;
  if (!until) return false;
  const ts = Date.parse(until);
  return Number.isFinite(ts) && ts > now;
}

/** True when a profile should get "featured" placement (Premier perk). */
export function isFeaturedProfile(
  profile?: { premiumTier?: 'free' | 'pro' | 'premier' | null; premiumUntil?: string | null } | null,
): boolean {
  return capabilitiesForTier(resolveActiveTier(profile)).featuredProfile;
}

/**
 * Stable discovery ranking: active Boosts first, then Featured (Premier), then
 * the original order (which callers pre-sort by distance/relevance).
 */
export function rankDiscoveryIds(
  ids: string[],
  profiles: Record<string, { boostedUntil?: string | null; premiumTier?: 'free' | 'pro' | 'premier' | null; premiumUntil?: string | null } | undefined>,
): string[] {
  const now = Date.now();
  const weight = (id: string): number => {
    const p = profiles[id];
    if (isBoostActive(p, now)) return 2;
    if (isFeaturedProfile(p)) return 1;
    return 0;
  };
  // Stable sort by descending weight (preserves incoming order within a tier).
  return ids
    .map((id, index) => ({ id, index, w: weight(id) }))
    .sort((a, b) => b.w - a.w || a.index - b.index)
    .map((x) => x.id);
}
