/**
 * Profile completion — shared scoring + checklist for Home + Profile.
 * Extend (do not replace) earlier field gates; role-aware for dual accounts.
 *
 * Testimonials / review requests are encouraged in product UX but are NOT
 * part of the completion percentage (per product decision).
 */

import type { TranslationKey } from '../locales/translations';
import type { UserProfile } from '../types/matching';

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
  | 'payment'
  | 'address'
  | 'jobPost';

export interface ProfileCompletionItem {
  id: ProfileCompletionItemId;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  weight: number;
  done: boolean;
  /** Shortcut to open when tapping the item */
  action?: 'edit-profile' | 'portfolio' | 'offering' | 'post-job' | 'verification' | 'availability';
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

function hasHeadline(profile: UserProfile): boolean {
  return Boolean(profile.tagline?.trim());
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
  return Boolean(
    profile.name?.trim() &&
      hasHeadline(profile) &&
      profile.bio &&
      profile.bio.trim().length >= 20,
  );
}

function clientPersonalDone(profile: UserProfile): boolean {
  return Boolean(profile.name?.trim() && profile.bio && profile.bio.trim().length >= 10);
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

  return [
    {
      id: 'photo',
      labelKey: 'completion.photo',
      hintKey: 'completion.photoHint',
      weight: 15,
      done: Boolean(profile.photoURL?.trim()),
      action: 'edit-profile',
    },
    {
      id: 'location',
      labelKey: 'completion.location',
      hintKey: 'completion.locationHint',
      weight: 10,
      done: hasLocation(profile),
      action: 'edit-profile',
    },
    {
      id: 'personal',
      labelKey: 'completion.personalWorker',
      hintKey: 'completion.personalWorkerHint',
      weight: 20,
      done: workerPersonalDone(profile),
      action: 'edit-profile',
    },
    {
      id: 'phone',
      labelKey: 'completion.phone',
      hintKey: 'completion.phoneHint',
      weight: 10,
      done: Boolean(profile.phone?.trim()),
      action: 'edit-profile',
    },
    {
      id: 'skills',
      labelKey: 'completion.skills',
      hintKey: 'completion.skillsHint',
      weight: 10,
      done: (profile.skills?.length ?? 0) >= 1,
      action: 'edit-profile',
    },
    {
      id: 'rate',
      labelKey: 'completion.rate',
      hintKey: 'completion.rateHint',
      weight: 10,
      done: hasRateConfigured(profile),
      action: 'edit-profile',
    },
    {
      id: 'portfolio',
      labelKey: 'completion.portfolio',
      hintKey: 'completion.portfolioHint',
      weight: 15,
      done: (profile.portfolioItems?.length ?? 0) >= 1,
      action: 'portfolio',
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
      action: 'edit-profile',
    },
    {
      id: 'personal',
      labelKey: 'completion.personalClient',
      hintKey: 'completion.personalClientHint',
      weight: 20,
      done: clientPersonalDone(profile),
      action: 'edit-profile',
    },
    {
      id: 'phone',
      labelKey: 'completion.phone',
      hintKey: 'completion.phoneHint',
      weight: 15,
      done: Boolean(profile.phone?.trim()),
      action: 'edit-profile',
    },
    {
      id: 'location',
      labelKey: 'completion.city',
      hintKey: 'completion.cityHint',
      weight: 15,
      done: hasCity(profile),
      action: 'edit-profile',
    },
    {
      id: 'payment',
      labelKey: 'completion.payment',
      hintKey: 'completion.paymentHint',
      weight: 10,
      done: Boolean(profile.preferredPaymentMethod),
      action: 'edit-profile',
    },
    {
      id: 'address',
      labelKey: 'completion.address',
      hintKey: 'completion.addressHint',
      weight: 10,
      done: Boolean(profile.contactAddress?.trim()),
      action: 'edit-profile',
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
