/**
 * Auth Guards
 * Helper functions to check authentication status and protect features
 */

import { UserProfile } from '../types/matching';
import { hasRateConfigured } from './profileCompletion';

export {
  calculateProfileCompletion,
  getProfileCompletion,
  hasRateConfigured,
  type ProfileCompletionExtras,
  type ProfileCompletionItem,
  type ProfileCompletionResult,
  type ProfileCompletionRole,
} from './profileCompletion';

export function isProfileActuallyComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;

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
      hasRateConfigured(profile) &&
      !!profile.phone?.trim();
    return workerOk;
  }

  if (profile.accountType === 'freelancer') {
    return !!(
      profile.skills &&
      profile.skills.length > 0 &&
      hasProfessionalHeadline(profile) &&
      profile.bio &&
      profile.bio.length >= 20 &&
      hasRateConfigured(profile)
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

export function isProfileComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;

  if (profile.profileSetupDeferred === true) {
    return true;
  }

  return isProfileActuallyComplete(profile);
}

function hasProfessionalHeadline(profile: UserProfile): boolean {
  return Boolean(profile.tagline && profile.tagline.trim().length > 0);
}

export function needsRoleSelection(profile: UserProfile | null): boolean {
  return !profile?.accountType;
}

export function isDeferredProfile(profile: UserProfile | null): boolean {
  return profile?.profileSetupDeferred === true;
}

export function canAccessFeature(
  feature: 'message' | 'booking' | 'post-job' | 'view-profile' | 'match',
  isAuthenticated: boolean,
  profile: UserProfile | null,
): string | null {
  if (!isAuthenticated) {
    return 'Please sign up or log in to continue';
  }

  if (isDeferredProfile(profile)) {
    if (
      feature === 'message' ||
      feature === 'booking' ||
      feature === 'post-job' ||
      feature === 'view-profile'
    ) {
      return 'Kumpletuhin muna ang profile para magamit ito';
    }
  }

  if (!isProfileComplete(profile)) {
    return 'Please complete your profile first';
  }

  if (feature === 'post-job') {
    const canPost =
      profile?.accountType === 'hiring-manager' || profile?.type === 'both';
    if (!canPost) {
      return 'This feature is only available for hiring managers';
    }
  }

  return null;
}
