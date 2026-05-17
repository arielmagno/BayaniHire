import { effectiveOpenForWorkToday } from './availabilityTodaySync';
import { calculateDistance } from './matchingAlgorithm';
import type { SwipeFilters, UserProfile } from '../types/matching';

/** Verified for discovery = ID tier 2+ (matches map pills + badges elsewhere). */
export function isProfileVerifiedForDiscovery(profile: UserProfile): boolean {
  const t = profile.verificationTier;
  return t != null && t >= 2;
}

export function isProfileAvailableNow(profile: UserProfile): boolean {
  if (profile.availabilityCalendar) {
    return effectiveOpenForWorkToday(profile.availabilityCalendar);
  }
  return Boolean(profile.isAvailable ?? profile.availability?.availableNow);
}

/**
 * Applies Swipe / home discovery toggles to a candidate profile.
 * When viewer has no coords, distance is not enforced (same as legacy stack behavior).
 */
export function profileMatchesSwipeFilters(
  profile: UserProfile,
  filters: SwipeFilters,
  viewer: UserProfile | null,
): boolean {
  const accountTarget = filters.accountType ?? 'all';
  if (accountTarget !== 'all') {
    const at = profile.accountType || profile.type || 'freelancer';
    if (at !== accountTarget) return false;
  }

  if (filters.verifiedOnly && !isProfileVerifiedForDiscovery(profile)) return false;

  if (filters.availableNow && !isProfileAvailableNow(profile)) return false;

  if (filters.minRating != null) {
    if (profile.rating == null || profile.rating < filters.minRating) return false;
  }

  if (filters.prioritySkills && filters.prioritySkills.length > 0) {
    const sk = profile.skills ?? [];
    const has = filters.prioritySkills.some((s) => sk.includes(s));
    if (!has) return false;
  }

  if (filters.yearsOfExperience) {
    const { min, max } = filters.yearsOfExperience;
    if (min !== undefined || max !== undefined) {
      const yoe = profile.yearsOfExperience;
      if (yoe === undefined) return false;
      if (min !== undefined && yoe < min) return false;
      if (max !== undefined && yoe > max) return false;
    }
  }

  if (
    viewer?.location?.lat != null &&
    viewer.location.lng != null &&
    profile.location?.lat != null &&
    profile.location.lng != null
  ) {
    const d = calculateDistance(
      viewer.location.lat,
      viewer.location.lng,
      profile.location.lat,
      profile.location.lng,
    );
    if (d > filters.maxDistance) return false;
  }

  return true;
}
