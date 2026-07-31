/**
 * Worker daily job-application quota (Free: 3/day, Pro/Premier: unlimited).
 * Uses the same early-access unlock path as other tier caps via resolveCapabilities.
 */

import {
  collection,
  getDocs,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import type { UserProfile } from '../types/matching';
import { db } from './firebase';
import { resolveActiveTier } from './featureFlags';
import {
  FREE_DAILY_APPLICATION_LIMIT,
  resolveCapabilities,
  type PremiumTier,
  type TierCapabilities,
} from './tierAccess';

export { FREE_DAILY_APPLICATION_LIMIT };

export class ApplicationLimitReachedError extends Error {
  readonly code = 'APPLICATION_LIMIT_REACHED' as const;
  readonly used: number;
  readonly limit: number;

  constructor(used: number, limit: number) {
    super(
      limit === 1
        ? `You've used your ${limit} free application today. Upgrade to Pro for unlimited applications, or try again tomorrow.`
        : `You've used all ${limit} free applications today. Upgrade to Pro for unlimited applications, or try again tomorrow.`,
    );
    this.name = 'ApplicationLimitReachedError';
    this.used = used;
    this.limit = limit;
  }
}

export function isApplicationLimitError(err: unknown): err is ApplicationLimitReachedError {
  return (
    err instanceof ApplicationLimitReachedError ||
    (typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === 'APPLICATION_LIMIT_REACHED')
  );
}

export interface ApplicationQuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
}

function startOfLocalDayMs(): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
}

function timestampToMs(value: unknown): number {
  if (!value) return 0;
  if (value instanceof Timestamp) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(value);
  }
  return 0;
}

/** Count applications submitted by this worker since local midnight. */
export async function getDailyApplicationCount(userId: string): Promise<number> {
  const todayStartMs = startOfLocalDayMs();
  const applicationsRef = collection(db, 'jobApplications');
  const q = query(applicationsRef, where('freelancerId', '==', userId));

  try {
    const snapshot = await getDocs(q);
    let count = 0;
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const ms = timestampToMs(data.appliedAt ?? data.createdAt);
      if (ms >= todayStartMs) count += 1;
    });
    return count;
  } catch (error) {
    console.error('Error getting daily application count:', error);
    return 0;
  }
}

export async function getApplicationQuotaStatus(
  userId: string,
  caps: TierCapabilities,
): Promise<ApplicationQuotaStatus> {
  const limit = caps.dailyApplicationLimit;
  if (!Number.isFinite(limit)) {
    return {
      used: 0,
      limit: Number.POSITIVE_INFINITY,
      remaining: Number.POSITIVE_INFINITY,
      unlimited: true,
    };
  }
  const used = await getDailyApplicationCount(userId);
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    unlimited: false,
  };
}

/** Resolve caps from a profile (honors tier override + early access). */
export function capabilitiesForProfile(
  profile?: Pick<UserProfile, 'premiumTier' | 'premiumUntil'> | null,
): TierCapabilities {
  return resolveCapabilities(resolveActiveTier(profile));
}

/**
 * Throws ApplicationLimitReachedError when the free daily cap is exhausted.
 * No-op for unlimited tiers.
 */
export async function assertCanApplyToday(
  userId: string,
  caps: TierCapabilities,
): Promise<ApplicationQuotaStatus> {
  const status = await getApplicationQuotaStatus(userId, caps);
  if (!status.unlimited && status.remaining <= 0) {
    throw new ApplicationLimitReachedError(status.used, status.limit);
  }
  return status;
}

/** Convenience when only tier is known. */
export async function assertCanApplyForTier(
  userId: string,
  tier?: PremiumTier | null,
): Promise<ApplicationQuotaStatus> {
  return assertCanApplyToday(userId, resolveCapabilities(tier));
}
