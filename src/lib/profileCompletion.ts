/**
 * Profile completion — shared scoring + checklist for Home + Profile.
 * Extend (do not replace) earlier field gates; role-aware for dual accounts.
 *
 * Testimonials / review requests are encouraged in product UX but are NOT
 * part of the completion percentage (per product decision).
 */

import type { TranslationKey } from '../locales/translations';
import type { UserProfile } from '../types/matching';
import {
  resolveClientBio,
  resolveClientTagline,
  resolveWorkerBio,
  resolveWorkerTagline,
} from './roleProfileIntro';

export type ProfileCompletionRole = 'freelancer' | 'hiring-manager';

export type ProfileCompletionExtras = {
  /** Worker has ≥1 published skill offering */
  hasServiceOffering?: boolean;
  /** Client has ≥1 job post (or totalJobsPosted > 0) */
  hasJobPost?: boolean;
};

export type ProfileCompletionItemId =
  | 'photo'
  | 'location'
  | 'personal'
  | 'phone'
  | 'skills'
  | 'rate'
  | 'portfolio'
  | 'offering'
  | 'certifications'
  | 'payment'
  | 'address'
  | 'jobPost';

/** Deep-link targets for checklist taps (Home + Profile). */
export type ProfileCompletionAction =
  | 'edit-profile'
  | 'edit-intro'
  | 'edit-photo'
  | 'edit-location'
  | 'edit-skills'
  | 'edit-phone'
  | 'edit-payment'
  | 'edit-address'
  | 'portfolio'
  | 'certifications'
  | 'offering'
  | 'post-job'
  | 'verification'
  | 'availability';

export interface ProfileCompletionItem {
  id: ProfileCompletionItemId;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  weight: number;
  done: boolean;
  /** Shortcut to open when tapping the item */
  action?: ProfileCompletionAction;
}

export interface ProfileCompletionResult {
  percent: number;
  isComplete: boolean;
  role: ProfileCompletionRole;
  items: ProfileCompletionItem[];
  missing: ProfileCompletionItem[];
}

function hasLocation(profile: UserProfile): boolean {
  return Boolean(
    profile.location &&
      (profile.location.city?.trim() || (profile.location.lat && profile.location.lng)),
  );
}

function hasCity(profile: UserProfile): boolean {
  return Boolean(profile.location?.city?.trim());
}

function hasHeadline(profile: UserProfile, role: ProfileCompletionRole): boolean {
  if (role === 'hiring-manager') {
    return Boolean(resolveClientTagline(profile));
  }
  return Boolean(resolveWorkerTagline(profile));
}

/** Rate counts if negotiable unit is set OR any positive numeric rate. */
export function hasRateConfigured(profile: UserProfile): boolean {
  const rows = profile.skillsWithRates ?? [];
  if (
    rows.some(
      (entry) =>
        entry.rateUnit === 'negotiable' ||
        (typeof entry.rate === 'number' && entry.rate > 0),
    )
  ) {
    return true;
  }
  const d = profile.dailyRate;
  const h = profile.hourlyRate;
  return (typeof d === 'number' && d > 0) || (typeof h === 'number' && h > 0);
}

function workerPersonalDone(profile: UserProfile): boolean {
  const bio = resolveWorkerBio(profile);
  return Boolean(
    profile.name?.trim() &&
      hasHeadline(profile, 'freelancer') &&
      bio.length >= 20,
  );
}

function clientPersonalDone(profile: UserProfile): boolean {
  const bio = resolveClientBio(profile);
  return Boolean(
    profile.name?.trim() &&
      (resolveClientTagline(profile) || bio.length >= 10),
  );
}

function resolveRole(
  profile: UserProfile,
  preferred?: ProfileCompletionRole,
): ProfileCompletionRole {
  if (preferred) return preferred;
  if (profile.accountType === 'hiring-manager') return 'hiring-manager';
  return 'freelancer';
}

function workerItems(
  profile: UserProfile,
  extras: ProfileCompletionExtras,
): ProfileCompletionItem[] {
  const hasOffering =
    extras.hasServiceOffering === true ||
    (profile.skillsWithRates?.length ?? 0) > 0;
  const hasCertImage = (profile.certifications ?? []).some((c) =>
    Boolean(c.imageUrl?.trim()),
  );

  return [
    {
      id: 'photo',
      labelKey: 'completion.photo',
      hintKey: 'completion.photoHint',
      weight: 15,
      done: Boolean(profile.photoURL?.trim()),
      action: 'edit-photo',
    },
    {
      id: 'location',
      labelKey: 'completion.location',
      hintKey: 'completion.locationHint',
      weight: 10,
      done: hasLocation(profile),
      action: 'edit-location',
    },
    {
      id: 'personal',
      labelKey: 'completion.personalWorker',
      hintKey: 'completion.personalWorkerHint',
      weight: 15,
      done: workerPersonalDone(profile),
      action: 'edit-intro',
    },
    {
      id: 'phone',
      labelKey: 'completion.phone',
      hintKey: 'completion.phoneHint',
      weight: 10,
      done: Boolean(profile.phone?.trim()),
      action: 'edit-phone',
    },
    {
      id: 'skills',
      labelKey: 'completion.skills',
      hintKey: 'completion.skillsHint',
      weight: 10,
      done: (profile.skills?.length ?? 0) >= 1 || (profile.skillsWithRates?.length ?? 0) >= 1,
      action: 'edit-skills',
    },
    {
      id: 'rate',
      labelKey: 'completion.rate',
      hintKey: 'completion.rateHint',
      weight: 10,
      done: hasRateConfigured(profile),
      action: 'edit-skills',
    },
    {
      id: 'portfolio',
      labelKey: 'completion.portfolio',
      hintKey: 'completion.portfolioHint',
      weight: 10,
      done: (profile.portfolioItems?.length ?? 0) >= 1,
      action: 'portfolio',
    },
    {
      id: 'certifications',
      labelKey: 'completion.certs',
      hintKey: 'completion.certsHint',
      weight: 10,
      done: hasCertImage,
      action: 'certifications',
    },
    {
      id: 'offering',
      labelKey: 'completion.offering',
      hintKey: 'completion.offeringHint',
      weight: 10,
      done: hasOffering,
      action: 'offering',
    },
  ];
}

function clientItems(
  profile: UserProfile,
  extras: ProfileCompletionExtras,
): ProfileCompletionItem[] {
  const hasJob =
    extras.hasJobPost === true ||
    (typeof profile.totalJobsPosted === 'number' && profile.totalJobsPosted > 0) ||
    (typeof profile.activeJobsCount === 'number' && profile.activeJobsCount > 0);

  return [
    {
      id: 'photo',
      labelKey: 'completion.photo',
      hintKey: 'completion.photoHint',
      weight: 15,
      done: Boolean(profile.photoURL?.trim()),
      action: 'edit-photo',
    },
    {
      id: 'personal',
      labelKey: 'completion.personalClient',
      hintKey: 'completion.personalClientHint',
      weight: 20,
      done: clientPersonalDone(profile),
      action: 'edit-intro',
    },
    {
      id: 'phone',
      labelKey: 'completion.phone',
      hintKey: 'completion.phoneHint',
      weight: 15,
      done: Boolean(profile.phone?.trim()),
      action: 'edit-phone',
    },
    {
      id: 'location',
      labelKey: 'completion.city',
      hintKey: 'completion.cityHint',
      weight: 15,
      done: hasCity(profile),
      action: 'edit-location',
    },
    {
      id: 'payment',
      labelKey: 'completion.payment',
      hintKey: 'completion.paymentHint',
      weight: 10,
      done: Boolean(profile.preferredPaymentMethod),
      action: 'edit-payment',
    },
    {
      id: 'address',
      labelKey: 'completion.address',
      hintKey: 'completion.addressHint',
      weight: 10,
      done: Boolean(profile.contactAddress?.trim()),
      action: 'edit-address',
    },
    {
      id: 'jobPost',
      labelKey: 'completion.jobPost',
      hintKey: 'completion.jobPostHint',
      weight: 15,
      done: hasJob,
      action: 'post-job',
    },
  ];
}

/**
 * Role-aware profile completion (0–100) with checklist items.
 */
export function getProfileCompletion(
  profile: UserProfile | null,
  preferredRole?: ProfileCompletionRole,
  extras: ProfileCompletionExtras = {},
): ProfileCompletionResult {
  if (!profile) {
    return {
      percent: 0,
      isComplete: false,
      role: preferredRole ?? 'freelancer',
      items: [],
      missing: [],
    };
  }

  const role = resolveRole(profile, preferredRole);
  const items =
    role === 'hiring-manager' ? clientItems(profile, extras) : workerItems(profile, extras);
  const earned = items.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0);
  const percent = Math.min(100, Math.round(earned));
  const missing = items.filter((item) => !item.done);

  return {
    percent,
    isComplete: percent >= 100,
    role,
    items,
    missing,
  };
}

/** Back-compat wrapper used across the app. */
export function calculateProfileCompletion(
  profile: UserProfile | null,
  preferredRole?: ProfileCompletionRole,
  extras?: ProfileCompletionExtras,
): number {
  return getProfileCompletion(profile, preferredRole, extras).percent;
}
