/**
 * Feature Flags for BayaniHire
 *
 * Strategy: Monetization-first approach (Phase 0 Revamp 2026)
 *
 * REVAMP NOTE: Payments enabled immediately to validate revenue model.
 * Free tier still exists (₱20 signup bonus + daily limits), but monetization
 * gates are active from day 1 to collect revenue data.
 */

// ✅ REVAMP 2026: Enable payments immediately (not waiting for 1000 users)
export const CURRENT_USER_COUNT = 0; // Tracked for analytics only

// Feature flag thresholds (no longer blocking payments)
export const MONETIZATION_THRESHOLD = 0; // ✅ Changed from 1000 to 0

/**
 * Feature Flags Configuration
 */
export const FEATURE_FLAGS = {
  /**
   * PAYMENTS_ENABLED
   * ✅ REVAMP 2026: Enabled immediately to unlock revenue
   *
   * Active features:
   * - ₱15 contact unlock fee
   * - ₱49 SOS broadcast fee
   * - ₱49-₱349 promoted listings
   * - ₱99 Verified Pro badge
   * - 5% escrow transaction fee
   */
  PAYMENTS_ENABLED: true, // ✅ Always enabled now

  /**
   * DAILY_LIKE_LIMIT_ENFORCED
   * Daily connection limits to drive premium upgrades
   *
   * Free tier: 5 connections/day
   * Paid tier: Unlimited (₱49/week or ₱149/month)
   */
  DAILY_LIKE_LIMIT_ENFORCED: true, // ✅ Always enforced

  /**
   * SHOW_PRICING_PAGE
   * Pricing/upgrade options visible to all users
   */
  SHOW_PRICING_PAGE: true, // ✅ Always visible

  /**
   * SHOW_EARLY_ACCESS_BADGE
   * ✅ REVAMP: Disabled (no longer in "early access")
   */
  SHOW_EARLY_ACCESS_BADGE: false, // ✅ No longer early access

  /**
   * PREMIUM_FEATURES_FREE
   * ✅ REVAMP: Disabled (freemium model active)
   */
  PREMIUM_FEATURES_FREE: false, // ✅ Freemium model active

  /**
   * UI_VERSION
   * ✅ REVAMP 2026: V1 deleted, always use V2
   *
   * V2 = Modern Design (Bricolage Grotesque + Figtree, Dagat/Apoy colors)
   */
  UI_VERSION: 'v2' as const, // ✅ V1 deleted, always V2

  /**
   * ENABLE_QR_CHECKIN
   * Enable QR code check-in feature for job start/completion
   */
  ENABLE_QR_CHECKIN: true,

  /**
   * ENABLE_PASABOG_BROADCAST
   * Enable GPS radius job broadcast feature
   */
  ENABLE_PASABOG_BROADCAST: true,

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
   * When true: one account may be Worker + Employer ("Both") — unified profile / role switch.
   * When false (default): new users must pick Worker or Hiring only; dual role requires a separate account each.
   *
   * Toggle via `VITE_UNIFIED_DUAL_ROLE_PROFILE_ENABLED=true` in `.env.local`.
   */
  UNIFIED_DUAL_ROLE_PROFILE_ENABLED: import.meta.env.VITE_UNIFIED_DUAL_ROLE_PROFILE_ENABLED === 'false',
} as const;

/**
 * Get current user count from Firebase (async)
 * Call this on app init to update CURRENT_USER_COUNT
 */
export async function updateUserCount(): Promise<number> {
  try {
    // TODO: Implement Firebase query
    // const snapshot = await db.collection('users').count().get();
    // return snapshot.data().count;
    return CURRENT_USER_COUNT;
  } catch (error) {
    console.error('Failed to fetch user count:', error);
    return CURRENT_USER_COUNT;
  }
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
  return {
    current: CURRENT_USER_COUNT,
    target: MONETIZATION_THRESHOLD,
    percentage: Math.min(100, (CURRENT_USER_COUNT / MONETIZATION_THRESHOLD) * 100),
    remaining: Math.max(0, MONETIZATION_THRESHOLD - CURRENT_USER_COUNT),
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
  title: '🎉 Early Access Member',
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
