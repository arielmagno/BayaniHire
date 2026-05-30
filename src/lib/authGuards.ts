/**
 * Auth Guards
 * Helper functions to check authentication status and protect features
 */

import { UserProfile } from '../types/matching';

export function isProfileActuallyComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;

  // Required for all users
  const hasBasicInfo =
    profile.name &&
    profile.location &&
    profile.location.lat &&
    profile.location.lng &&
    profile.accountType;

  if (!hasBasicInfo) return false;

  if (profile.type === 'both') {
    const workerOk =
      !!profile.skills?.length &&
      hasProfessionalHeadline(profile) &&
      !!(profile.bio && profile.bio.length >= 20) &&
      hasRate(profile) &&
      !!profile.phone?.trim();
    return workerOk;
  }

  // Additional checks based on account type
  if (profile.accountType === 'freelancer') {
    return !!(
      profile.skills &&
      profile.skills.length > 0 &&
      hasProfessionalHeadline(profile) &&
      profile.bio &&
      profile.bio.length >= 20 &&
      hasRate(profile)
    );
  }

  if (profile.accountType === 'hiring-manager') {
    return !!(
      hasProfessionalHeadline(profile) &&
      profile.bio &&
      profile.bio.length >= 10 &&
      profile.phone &&
      profile.phone.trim().length > 0 &&
      profile.location?.lat &&
      profile.location?.lng
    );
  }

  return true;
}

/**
 * Check if profile setup is complete
 * Returns true if user has completed minimum required fields
 */
export function isProfileComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;

  if (profile.profileSetupDeferred === true) {
    return true;
  }

  return isProfileActuallyComplete(profile);
}

function hasRate(profile: UserProfile): boolean {
  const skillsWithRates = profile.skillsWithRates ?? [];
  const hasSkillRate = skillsWithRates.some(
    (entry) => typeof entry.rate === 'number' && entry.rate > 0,
  );
  if (hasSkillRate) return true;

  const d = profile.dailyRate;
  const h = profile.hourlyRate;
  return (typeof d === 'number' && d > 0) || (typeof h === 'number' && h > 0);
}

function hasProfessionalHeadline(profile: UserProfile): boolean {
  return Boolean(profile.tagline && profile.tagline.trim().length > 0);
}

/**
 * Check if user needs to complete role selection
 * Returns true if account type is not set
 */
export function needsRoleSelection(profile: UserProfile | null): boolean {
  return !profile?.accountType;
}

/**
 * Browse-only: signed in but skipped profile setup (see `profileSetupDeferred`).
 */
export function isDeferredProfile(profile: UserProfile | null): boolean {
  return profile?.profileSetupDeferred === true;
}

/**
 * Check if user can access protected features
 * Returns error message if access denied, null if allowed
 */
export function canAccessFeature(
  feature: 'message' | 'booking' | 'post-job' | 'view-profile' | 'match',
  isAuthenticated: boolean,
  profile: UserProfile | null,
): string | null {
  // Must be authenticated
  if (!isAuthenticated) {
    return 'Please sign up or log in to continue';
  }

  if (isDeferredProfile(profile)) {
    if (feature === 'message' || feature === 'booking' || feature === 'post-job' || feature === 'view-profile') {
      return 'Kumpletuhin muna ang profile para magamit ito';
    }
  }

  // Must have completed profile (non-deferred path)
  if (!isProfileComplete(profile)) {
    return 'Please complete your profile first';
  }

  // Feature-specific checks
  if (feature === 'post-job') {
    const canPost =
      profile?.accountType === 'hiring-manager' || profile?.type === 'both';
    if (!canPost) {
      return 'This feature is only available for hiring managers';
    }
  }

  return null; // Access granted
}

/**
 * Calculate profile completion percentage (0-100)
 */
export function calculateProfileCompletion(profile: UserProfile | null): number {
  if (!profile) return 0;

  let score = 0;
  const maxScore = 100;

  const hasLocation = Boolean(
    profile.location &&
      (profile.location.city?.trim() || (profile.location.lat && profile.location.lng)),
  );

  // Photo
  if (profile.photoURL?.trim()) score += 20;

  // Location
  if (hasLocation) score += 15;

  // Hirer / community employer (aligns with isProfileComplete + enrichment)
  if (profile.accountType === 'hiring-manager') {
    if (profile.name?.trim() && profile.bio && profile.bio.length >= 10) score += 25;
    if (profile.phone && profile.phone.trim().length > 0) score += 15;
    if (profile.preferredPaymentMethod) score += 10;
    if (profile.contactAddress && profile.contactAddress.trim().length > 0) score += 10;
    if (profile.bio && profile.bio.length >= 30) score += 5;
    return Math.min(score, maxScore);
  }

  // Worker (and legacy / unset accountType — same as freelancer onboarding)
  if (hasProfessionalHeadline(profile)) score += 10;
  if (profile.bio && profile.bio.length >= 20) score += 20;
  if (profile.skills && profile.skills.length >= 1) score += 15;
  if (
    (profile.dailyRate && profile.dailyRate > 0) ||
    (profile.hourlyRate && profile.hourlyRate > 0) ||
    (profile.skillsWithRates ?? []).some((entry) => entry.rate > 0)
  ) {
    score += 15;
  }
  if (profile.portfolioItems && profile.portfolioItems.length > 0) score += 15;

  return Math.min(score, maxScore);
}
