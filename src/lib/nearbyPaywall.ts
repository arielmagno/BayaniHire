/**
 * Nearby-profile paywall helpers shared by Discover (grid/map) and Swipe.
 * Free users unlock the N nearest profiles only; the rest are locked.
 */

import { FREE_NEARBY_PROFILE_LIMIT } from './featureFlags';
import { calculateDistance } from './matchingAlgorithm';

export { FREE_NEARBY_PROFILE_LIMIT };

export function isNearbyPaywallActive(opts: {
  isGuest?: boolean;
  hasUser?: boolean;
  isPremiumUser: boolean;
}): boolean {
  if (opts.isGuest) return false;
  if (opts.hasUser === false) return false;
  return !opts.isPremiumUser;
}

/** Sort profile IDs nearest-first from a viewer location. */
export function sortProfileIdsByDistance(
  ids: string[],
  profiles: Record<string, { location?: { lat?: number; lng?: number } | null }>,
  viewerLat: number,
  viewerLng: number,
): string[] {
  return [...ids].sort((a, b) => {
    const pa = profiles[a]?.location;
    const pb = profiles[b]?.location;
    const da =
      pa?.lat != null && pa?.lng != null
        ? calculateDistance(viewerLat, viewerLng, pa.lat, pa.lng)
        : Number.MAX_SAFE_INTEGER;
    const db =
      pb?.lat != null && pb?.lng != null
        ? calculateDistance(viewerLat, viewerLng, pb.lat, pb.lng)
        : Number.MAX_SAFE_INTEGER;
    return da - db;
  });
}

/**
 * For free users: only the N nearest IDs are unlocked.
 * Premium / guest: all IDs pass through (guest has its own signup gate).
 */
export function applyNearbyPaywallIds(
  orderedIds: string[],
  paywallActive: boolean,
  limit: number = FREE_NEARBY_PROFILE_LIMIT,
): { unlockedIds: string[]; lockedCount: number } {
  if (!paywallActive || orderedIds.length <= limit) {
    return { unlockedIds: orderedIds, lockedCount: 0 };
  }
  return {
    unlockedIds: orderedIds.slice(0, limit),
    lockedCount: orderedIds.length - limit,
  };
}
