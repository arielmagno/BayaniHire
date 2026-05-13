/**
 * Feature Flags for BayaniHire
 *
 * Strategy: Build community first (0-1000 users), monetize at scale (1000+)
 *
 * Phase 1 (0-1000 users): FREE FOR ALL
 * - No daily like limits
 * - No paywall
 * - Focus on user growth & engagement
 * - Collect feedback & improve matching algorithm
 *
 * Phase 2 (1000+ users): FREEMIUM MODEL
 * - Enable daily like limits (10/day for free)
 * - Enable premium subscriptions (₱129/₱219)
 * - Proven product-market fit
 * - Revenue generation begins
 */

// Current registered user count (update this manually or via Firebase query)
export const CURRENT_USER_COUNT = 0; // TODO: Connect to Firebase users collection count

// Feature flag thresholds
export const MONETIZATION_THRESHOLD = 1000; // Enable payments after 1000 users

/**
 * Feature Flags Configuration
 */
export const FEATURE_FLAGS = {
  /**
   * PAYMENTS_ENABLED
   * Controls whether premium features and paywalls are active
   *
   * When FALSE (0-999 users):
   * - No daily like limits
   * - No upgrade prompts
   * - "Early Access" badge shown
   * - All features free
   *
   * When TRUE (1000+ users):
   * - Daily limits enforced
   * - Premium tiers available
   * - Payment processing active
   */
  PAYMENTS_ENABLED: CURRENT_USER_COUNT >= MONETIZATION_THRESHOLD,

  /**
   * DAILY_LIKE_LIMIT_ENFORCED
   * Controls whether free users have daily swipe limits
   *
   * Disabled during early access phase (0-999 users)
   */
  DAILY_LIKE_LIMIT_ENFORCED: CURRENT_USER_COUNT >= MONETIZATION_THRESHOLD,

  /**
   * SHOW_PRICING_PAGE
   * Controls whether pricing/upgrade options are visible
   *
   * Hidden during early access, shown at 1000+ users
   */
  SHOW_PRICING_PAGE: CURRENT_USER_COUNT >= MONETIZATION_THRESHOLD,

  /**
   * SHOW_EARLY_ACCESS_BADGE
   * Shows "Early Access - Free Forever*" badge for first 1000 users
   *
   * *Free forever = First 1000 users get lifetime Pro features
   */
  SHOW_EARLY_ACCESS_BADGE: CURRENT_USER_COUNT < MONETIZATION_THRESHOLD,

  /**
   * PREMIUM_FEATURES_FREE
   * Grants premium features to all users during early access
   *
   * - See who liked you
   * - Unlimited likes
   * - Priority in recommendations
   * - All filters available
   */
  PREMIUM_FEATURES_FREE: CURRENT_USER_COUNT < MONETIZATION_THRESHOLD,

  /**
   * UI_VERSION
   * Controls which UI design system to use
   *
   * 'v1' = Original design (Sora font, #16A696 colors)
   * 'v2' = Redesigned UI (Bricolage Grotesque + Figtree, new tokens)
   *
   * Stored in localStorage to persist across sessions
   */
  UI_VERSION: (typeof window !== 'undefined'
    ? localStorage.getItem('bayanihire_ui_version') || 'v1'
    : 'v1') as 'v1' | 'v2',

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
 * Allows toggling between v1 (original) and v2 (redesigned) UI
 */

export type UIVersion = 'v1' | 'v2';

/**
 * Get current UI version from localStorage
 */
export function getUIVersion(): UIVersion {
  if (typeof window === 'undefined') return 'v1';
  return (localStorage.getItem('bayanihire_ui_version') as UIVersion) || 'v1';
}

/**
 * Set UI version and persist to localStorage
 */
export function setUIVersion(version: UIVersion): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('bayanihire_ui_version', version);
  // Reload page to apply new UI
  window.location.reload();
}

/**
 * Toggle between UI versions
 */
export function toggleUIVersion(): void {
  const current = getUIVersion();
  setUIVersion(current === 'v1' ? 'v2' : 'v1');
}

/**
 * Check if v2 UI is active
 */
export function isV2UI(): boolean {
  return getUIVersion() === 'v2';
}

/**
 * Admin Override (for testing payments before 1000 users)
 * Set this to true in .env to test payment flows
 */
export const FORCE_ENABLE_PAYMENTS = import.meta.env.VITE_FORCE_ENABLE_PAYMENTS === 'true' || false;

// Apply admin override
if (FORCE_ENABLE_PAYMENTS) {
  Object.assign(FEATURE_FLAGS, {
    PAYMENTS_ENABLED: true,
    DAILY_LIKE_LIMIT_ENFORCED: true,
    SHOW_PRICING_PAGE: true,
    SHOW_EARLY_ACCESS_BADGE: false,
    PREMIUM_FEATURES_FREE: false,
  });
}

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
