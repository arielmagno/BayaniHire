/**
 * Client free-tier gate: unlock full applicant details for N workers per job.
 * Pro/Premier (and early-access unlock via resolveCapabilities) see everyone.
 */

import type { JobApplication } from '../types/matching';
import { resolveCapabilities, type TierCapabilities } from './tierAccess';
import { FREE_APPLICANT_DETAIL_LIMIT } from './tierAccess';

export { FREE_APPLICANT_DETAIL_LIMIT };

export function applicantDetailLimitForProfile(tier?: string | null): number {
  const caps = resolveCapabilities((tier as 'free' | 'pro' | 'premier' | null) ?? null);
  return caps.freeApplicantDetailLimit;
}

export function applicantDetailLimitFromCaps(caps: TierCapabilities): number {
  return caps.freeApplicantDetailLimit;
}

/** Earliest applicants first — first N unlocks are free. */
export function sortApplicationsForUnlock(apps: JobApplication[]): JobApplication[] {
  return [...apps].sort((a, b) => {
    const am = appliedAtMs(a.appliedAt);
    const bm = appliedAtMs(b.appliedAt);
    if (am !== bm) return am - bm;
    return (a.id || '').localeCompare(b.id || '');
  });
}

export function isApplicantDetailUnlocked(
  applicationId: string,
  unlockOrderedIds: string[],
  limit: number,
): boolean {
  if (!Number.isFinite(limit) || limit === Number.POSITIVE_INFINITY) return true;
  const idx = unlockOrderedIds.indexOf(applicationId);
  return idx >= 0 && idx < limit;
}

function appliedAtMs(value: JobApplication['appliedAt']): number {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn.call(value).getTime();
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const seconds = (value as { seconds?: number }).seconds;
    if (typeof seconds === 'number') return seconds * 1000;
  }
  return 0;
}
