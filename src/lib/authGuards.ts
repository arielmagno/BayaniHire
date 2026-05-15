/**
 * Auth Guards
 * Helper functions to check authentication status and protect features
 */

import { UserProfile } from '../types/matching';

/**
 * Check if profile setup is complete
 * Returns true if user has completed minimum required fields
 */
export function isProfileComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;

  // Required for all users
  const hasBasicInfo =
    profile.name &&
    profile.location &&
    profile.location.lat &&
    profile.location.lng &&
    profile.accountType;

  if (!hasBasicInfo) return false;

  // Additional checks based on account type
  if (profile.accountType === 'freelancer') {
    return !!(
      profile.skills &&
      profile.skills.length > 0 &&
      profile.bio &&
      profile.bio.length >= 20
    );
  }

  if (profile.accountType === 'hiring-manager') {
    return !!(profile.companyInfo && profile.companyInfo.companyName);
  }

  return true;
}

/**
 * Check if user needs to complete role selection
 * Returns true if account type is not set
 */
export function needsRoleSelection(profile: UserProfile | null): boolean {
  return !profile?.accountType;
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

  // Must have completed profile
  if (!isProfileComplete(profile)) {
    return 'Please complete your profile first';
  }

  // Feature-specific checks
  if (feature === 'post-job' && profile?.accountType === 'freelancer') {
    return 'This feature is only available for hiring managers';
  }

  return null; // Access granted
}

/**
 * Calculate profile completion percentage (0-100)
 */
export function calculateProfileCompletion(profile: UserProfile | null): number {
  if (!profile) return 0;

  let score = 0;
  let maxScore = 100;

  // Photo (20 points)
  if (profile.photoURL) score += 20;

  // Basic info (20 points)
  if (profile.name && profile.bio && profile.bio.length >= 50) score += 20;

  // Location (15 points)
  if (profile.location && profile.location.address) score += 15;

  // Worker-specific fields
  if (profile.accountType === 'freelancer' || !profile.accountType) {
    // Skills (15 points)
    if (profile.skills && profile.skills.length >= 3) score += 15;

    // Hourly rate (15 points)
    if (profile.hourlyRate) score += 15;

    // Portfolio (15 points)
    if (profile.portfolioItems && profile.portfolioItems.length > 0) score += 15;
  }

  // Employer-specific fields
  if (profile.accountType === 'hiring-manager') {
    // Company info (30 points)
    if (profile.companyInfo?.companyName) score += 15;
    if (profile.companyInfo?.industry) score += 10;
    if (profile.companyInfo?.description) score += 5;
  }

  return Math.min(score, maxScore);
}
