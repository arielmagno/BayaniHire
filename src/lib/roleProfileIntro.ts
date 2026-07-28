/**
 * Role-specific profile intro (headline + bio).
 * Worker and client stories stay separate; legacy `bio`/`tagline` are fallbacks only.
 */

import type { UserProfile } from '../types/matching';

export type ProfileIntroRole = 'worker' | 'client';

export function resolveWorkerTagline(profile: UserProfile): string {
  return (profile.workerTagline ?? profile.tagline ?? '').trim();
}

export function resolveWorkerBio(profile: UserProfile): string {
  return (profile.workerBio ?? profile.bio ?? '').trim();
}

export function resolveClientTagline(profile: UserProfile): string {
  // Dual accounts: do not fall back to shared legacy tagline (often the worker story).
  if (profile.type === 'both') {
    return (profile.clientTagline ?? '').trim();
  }
  return (profile.clientTagline ?? profile.tagline ?? '').trim();
}

export function resolveClientBio(profile: UserProfile): string {
  if (profile.type === 'both') {
    return (profile.clientBio ?? '').trim();
  }
  return (profile.clientBio ?? profile.bio ?? '').trim();
}

export function resolveRoleTagline(profile: UserProfile, role: ProfileIntroRole): string {
  return role === 'worker' ? resolveWorkerTagline(profile) : resolveClientTagline(profile);
}

export function resolveRoleBio(profile: UserProfile, role: ProfileIntroRole): string {
  return role === 'worker' ? resolveWorkerBio(profile) : resolveClientBio(profile);
}

export function resolveSeekingSkills(profile: UserProfile): string[] {
  if (profile.seekingSkills && profile.seekingSkills.length > 0) {
    return [...profile.seekingSkills];
  }
  // Legacy: single-role clients stored seeking skills in `skills`
  if (profile.type === 'client' || profile.accountType === 'hiring-manager') {
    if (profile.type !== 'both' && !(profile.skillsWithRates && profile.skillsWithRates.length > 0)) {
      return [...(profile.skills ?? [])];
    }
  }
  return [];
}
