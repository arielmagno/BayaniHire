/**
 * Feature Flags for HireHero
 *
 * Strategy: Monetization-first approach (Phase 0 Revamp 2026)
 *
 * REVAMP NOTE: Payments enabled immediately to validate revenue model.
 * Free tier still exists (₱20 signup bonus + daily limits), but monetization
 * gates are active from day 1 to collect revenue data.
 */

import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from './firebase';

// Track current user count for dynamic feature flagging.
// CURRENT_USER_COUNT is the seed/fallback used at module load; updateUserCount()
// fetches the real count at runtime and getMonetizationProgress() reflects it.
export const CURRENT_USER_COUNT = 120; // fallback before the live count resolves
let liveUserCount: number | null = null;

// Feature flag thresholds: premium features activate after reaching 1,000 users
export const MONETIZATION_THRESHOLD = 1000;

// Dynamic flag helper
const isBelowThreshold = CURRENT_USER_COUNT < MONETIZATION_THRESHOLD;

/**
 * Feature Flags Configuration
 */
export const FEATURE_FLAGS = {
  /**
   * PAYMENTS_ENABLED
   * Activates premium transaction processing and contact unlocking
   */
  PAYMENTS_ENABLED: !isBelowThreshold,

  /**
   * DAILY_LIKE_LIMIT_ENFORCED
   * Limits connections for free tier to drive upgrades (only enforced after threshold)
   */
  DAILY_LIKE_LIMIT_ENFORCED: !isBelowThreshold,

  /**
   * SHOW_PRICING_PAGE
   * Pricing/upgrade options visible to users
   */
  SHOW_PRICING_PAGE: true,

  /**
   * SHOW_EARLY_ACCESS_BADGE
   * Shows early access founding member benefits for the first 1,000 users
   */
  SHOW_EARLY_ACCESS_BADGE: isBelowThreshold,

  /**
   * PREMIUM_FEATURES_FREE
   * When true, premium features are unlocked for free during early access
   */
  PREMIUM_FEATURES_FREE: isBelowThreshold,

  /**
   * UI_VERSION
   * Always v2 after the May 2026 audit
   */
  UI_VERSION: 'v2' as const,

  /**
   * ENABLE_QR_CHECKIN
   * Enable QR code check-in feature for job start/completion
   */
  ENABLE_QR_CHECKIN: true,

  /**
   * ENABLE_PASABOG_BROADCAST
   * Emergency Job (Pasabog) — radius broadcast to nearby workers.
   * Default ON. Set VITE_ENABLE_PASABOG_BROADCAST=false to hide.
   */
  ENABLE_PASABOG_BROADCAST: import.meta.env.VITE_ENABLE_PASABOG_BROADCAST !== 'false',

  /**
   * ENABLE_SALAMAT_TIP
   * Enable in-app tipping system
   */
  ENABLE_SALAMAT_TIP: true,

  /**
   * ENABLE_TRABAHO_TRACKER
   * Enable time tracking with GPS verification
   */
  ENABLE_TRABAHO_TRACKER: true,

  /**
   * UNIFIED_DUAL_ROLE_PROFILE_ENABLED
   * When true: one account may be Worker + Employer ("Both").
   * Default ON. Set VITE_UNIFIED_DUAL_ROLE_PROFILE_ENABLED=false to disable.
   */
  UNIFIED_DUAL_ROLE_PROFILE_ENABLED:
    import.meta.env.VITE_UNIFIED_DUAL_ROLE_PROFILE_ENABLED !== 'false',

  /**
   * SHOW_HOME_DEMO_SAMPLES
   * Optional cold-start sample cards on Home (clearly labeled demos, not real peers).
   * Enable with VITE_SHOW_HOME_DEMO_SAMPLES=true.
   */
  SHOW_HOME_DEMO_SAMPLES: import.meta.env.VITE_SHOW_HOME_DEMO_SAMPLES === 'true',
} as const;

/**
 * Get current user count from Firebase (async)
 * Call this on app init to update CURRENT_USER_COUNT
 */
export async function updateUserCount(): Promise<number> {
  try {
    // Aggregation query — counts server-side without reading every doc.
    const snapshot = await getCountFromServer(collection(db, 'users'));
    liveUserCount = snapshot.data().count;
    return liveUserCount;
  } catch (error) {
    console.error('Failed to fetch user count:', error);
    return liveUserCount ?? CURRENT_USER_COUNT;
  }
}

/** Best-known user count: the live value once fetched, else the seed fallback. */
export function getCurrentUserCount(): number {
  return liveUserCount ?? CURRENT_USER_COUNT;
}

/**
 * Calculate progress to monetization threshold
 */
export function getMonetizationProgress(): {
  current: number;
  target: number;
  percentage: number;
  remaining: number;
  paymentsEnabled: boolean;
} {
  const current = getCurrentUserCount();
  return {
    current,
    target: MONETIZATION_THRESHOLD,
    percentage: Math.min(100, (current / MONETIZATION_THRESHOLD) * 100),
    remaining: Math.max(0, MONETIZATION_THRESHOLD - current),
    paymentsEnabled: FEATURE_FLAGS.PAYMENTS_ENABLED,
  };
}

/**
 * Check if user should have premium features
 */
export function hasPremiumAccess(userTier: 'free' | 'pro' | 'premier'): boolean {
  // During early access, everyone gets premium features
  if (FEATURE_FLAGS.PREMIUM_FEATURES_FREE) {
    return true;
  }

  // After 1000 users, only paid tiers have premium access
  return userTier === 'pro' || userTier === 'premier';
}

/**
 * Nearby-profile paywall (Grindr model).
 * Free-tier users can browse the N nearest profiles; everything beyond is
 * locked behind a Pro/Premier subscription. Enforced in Swipe + Discover via
 * `src/lib/nearbyPaywall.ts`.
 */
export const FREE_NEARBY_PROFILE_LIMIT = 15;

export type PremiumTier = 'free' | 'pro' | 'premier';

/**
 * Resolve the *effective* tier, accounting for a time-limited grant
 * (`premiumUntil`, e.g. from a redeemed voucher). Once the expiry passes, the
 * user falls back to free automatically — no server sweep required.
 */
export function resolveActiveTier(profile?: {
  premiumTier?: PremiumTier | null;
  premiumUntil?: string | null;
} | null): PremiumTier {
  const tier = profile?.premiumTier ?? 'free';
  if (tier === 'free') return 'free';
  const until = profile?.premiumUntil;
  if (until) {
    const expiry = Date.parse(until);
    if (Number.isFinite(expiry) && expiry <= Date.now()) return 'free';
  }
  return tier;
}

/**
 * Get daily like limit based on tier and feature flags
 */
export function getDailyLikeLimit(userTier: 'free' | 'pro' | 'premier'): number {
  // During early access, unlimited for everyone
  if (!FEATURE_FLAGS.DAILY_LIKE_LIMIT_ENFORCED) {
    return Infinity;
  }

  // After 1000 users, enforce limits
  if (userTier === 'free') {
    return 10; // 10 likes/day for free users
  }

  return Infinity; // Unlimited for Pro/Premier
}

/**
 * Early Access User Perks
 * First 1000 users get special benefits forever
 */
export const EARLY_ACCESS_PERKS = {
  title: 'Early Access Member',
  benefits: [
    'Unlimited likes forever',
    'See who liked you',
    'Priority support',
    'All future Pro features included',
    'Special "Founding Member" badge',
    'No ads, ever',
  ],
  tagline: 'Thank you for being one of our first 1000 users!',
};

/**
 * UI Version Management
 * ✅ REVAMP 2026: V1 deleted, always returns 'v2'
 */

export type UIVersion = 'v2'; // ✅ Only V2 exists now

/**
 * Get current UI version (always v2 after revamp)
 * @deprecated V1 has been deleted. This always returns 'v2'
 */
export function getUIVersion(): UIVersion {
  return 'v2'; // ✅ Always V2
}

/**
 * Set UI version (no-op since V1 deleted)
 * @deprecated V1 has been deleted. This function does nothing.
 */
export function setUIVersion(version: UIVersion): void {
  // No-op: V1 deleted, only V2 exists
  console.warn('setUIVersion called but V1 has been deleted. Always using V2.');
}

/**
 * Toggle between UI versions
 * @deprecated V1 deleted, this does nothing now
 */
export function toggleUIVersion(): void {
  // No-op: V1 deleted, only V2 exists
  console.warn('toggleUIVersion called but V1 has been deleted. Always using V2.');
}

/**
 * Check if v2 UI is active (always true now)
 */
export function isV2UI(): boolean {
  return true; // ✅ Always V2
}

/**
 * Admin Override for testing
 * ✅ REVAMP 2026: No longer needed, payments always enabled
 * Keeping for backwards compatibility but it does nothing
 */
export const FORCE_ENABLE_PAYMENTS = false; // ✅ Payments already enabled

// ✅ REVAMP 2026: No override needed, payments enabled by default
// (Keeping this comment for code archaeology)

/**
 * Log feature flag status (useful for debugging)
 */
export function logFeatureFlagStatus(): void {
  const progress = getMonetizationProgress();

  console.log('🚩 Feature Flags Status:', {
    userCount: `${progress.current}/${progress.target} (${progress.percentage.toFixed(1)}%)`,
    remaining: `${progress.remaining} users until monetization`,
    flags: FEATURE_FLAGS,
    forceEnabled: FORCE_ENABLE_PAYMENTS,
  });
}
