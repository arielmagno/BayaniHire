/**
 * Tier capability matrix — the single source of truth for feature gating.
 *
 * Every gated feature reads from here (via MatchContext.capabilities or
 * `capabilitiesForTier`), and the Pricing page renders its feature lists from
 * TIER_FEATURE_MATRIX, so the plans page and the actual gates never drift.
 *
 * NOTE ON EARLY ACCESS: while `FEATURE_FLAGS.DAILY_LIKE_LIMIT_ENFORCED` is off
 * (pre-1,000 users), `resolveCapabilities` unlocks everything so we don't hard
 * gate paying features during launch. Flip that flag to enforce the ladder.
 */

import { FEATURE_FLAGS, type PremiumTier } from './featureFlags';

export type { PremiumTier };

export interface TierCapabilities {
  /** Max likes per day (Infinity = unlimited). */
  dailyLikeLimit: number;
  /** Max job applications per day for workers (Infinity = unlimited). */
  dailyApplicationLimit: number;
  /**
   * Max applicant profiles a free client can unlock per job post
   * (full cover letter, rate, profile). Infinity = unlimited.
   */
  freeApplicantDetailLimit: number;
  /** Base nearby-card pool for the swipe/discover paywall (Infinity = all). */
  nearbyProfileLimit: number;
  /** View the list of users who liked you. */
  seeWhoLikedYou: boolean;
  /** Rewind / undo the last pass. */
  undoSwipe: boolean;
  /** Advanced discovery filters (rate, experience, verified-only, etc.). */
  advancedFilters: boolean;
  /** Ranked higher in others' discovery. */
  prioritySearch: boolean;
  /** Super likes granted per day. */
  superLikesPerDay: number;
  /** Super like opens a direct chat immediately — no mutual match required. */
  instantMessageOnSuperLike: boolean;
  /** Profile boosts granted per month. */
  boostsPerMonth: number;
  /** Post a "Right Now" emergency/quick job broadcast to everyone's feed. */
  emergencyBroadcast: boolean;
  /** See read receipts in chat. */
  readReceipts: boolean;
  /** Profile featured/pinned in discovery. */
  featuredProfile: boolean;
  /** Priority customer support. */
  prioritySupport: boolean;
}

export const FREE_NEARBY_BASE_LIMIT = 15;
export const FREE_DAILY_APPLICATION_LIMIT = 3;
export const FREE_APPLICANT_DETAIL_LIMIT = 3;

export const TIER_CAPABILITIES: Record<PremiumTier, TierCapabilities> = {
  free: {
    dailyLikeLimit: 10,
    dailyApplicationLimit: FREE_DAILY_APPLICATION_LIMIT,
    freeApplicantDetailLimit: FREE_APPLICANT_DETAIL_LIMIT,
    nearbyProfileLimit: FREE_NEARBY_BASE_LIMIT,
    seeWhoLikedYou: false,
    undoSwipe: false,
    advancedFilters: false,
    prioritySearch: false,
    superLikesPerDay: 1,
    instantMessageOnSuperLike: false,
    boostsPerMonth: 0,
    emergencyBroadcast: false,
    readReceipts: false,
    featuredProfile: false,
    prioritySupport: false,
  },
  pro: {
    dailyLikeLimit: Number.POSITIVE_INFINITY,
    dailyApplicationLimit: Number.POSITIVE_INFINITY,
    freeApplicantDetailLimit: Number.POSITIVE_INFINITY,
    nearbyProfileLimit: Number.POSITIVE_INFINITY,
    seeWhoLikedYou: true,
    undoSwipe: true,
    advancedFilters: true,
    prioritySearch: true,
    superLikesPerDay: 3,
    instantMessageOnSuperLike: true,
    boostsPerMonth: 1,
    emergencyBroadcast: true,
    readReceipts: false,
    featuredProfile: false,
    prioritySupport: false,
  },
  premier: {
    dailyLikeLimit: Number.POSITIVE_INFINITY,
    dailyApplicationLimit: Number.POSITIVE_INFINITY,
    freeApplicantDetailLimit: Number.POSITIVE_INFINITY,
    nearbyProfileLimit: Number.POSITIVE_INFINITY,
    seeWhoLikedYou: true,
    undoSwipe: true,
    advancedFilters: true,
    prioritySearch: true,
    superLikesPerDay: 5,
    instantMessageOnSuperLike: true,
    boostsPerMonth: 5,
    emergencyBroadcast: true,
    readReceipts: true,
    featuredProfile: true,
    prioritySupport: true,
  },
};

export function capabilitiesForTier(tier?: PremiumTier | null): TierCapabilities {
  return TIER_CAPABILITIES[tier ?? 'free'] ?? TIER_CAPABILITIES.free;
}

/**
 * Dev/QA tier override — lets you experience the app as a specific tier while
 * early access is on. Persisted in localStorage; set via the Settings switcher.
 */
const TIER_OVERRIDE_KEY = 'hh-dev-tier-override';

export function getTierOverride(): PremiumTier | null {
  try {
    const v = localStorage.getItem(TIER_OVERRIDE_KEY);
    return v === 'free' || v === 'pro' || v === 'premier' ? v : null;
  } catch {
    return null;
  }
}

export function setTierOverride(tier: PremiumTier | null): void {
  try {
    if (tier) localStorage.setItem(TIER_OVERRIDE_KEY, tier);
    else localStorage.removeItem(TIER_OVERRIDE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Effective capabilities for a signed-in user.
 * - A dev tier override (if set) wins, so gates can be tested at any time.
 * - Otherwise, during early access everyone gets the top tier (no gating).
 * - Otherwise, the user's real tier applies.
 */
export function resolveCapabilities(tier?: PremiumTier | null): TierCapabilities {
  const override = getTierOverride();
  if (override) return capabilitiesForTier(override);
  if (!FEATURE_FLAGS.DAILY_LIKE_LIMIT_ENFORCED) return TIER_CAPABILITIES.premier;
  return capabilitiesForTier(tier);
}

/**
 * Display matrix for the Pricing page — one row per feature, marking which
 * tiers include it. Keeps the plans page in lockstep with the gates above.
 */
export interface TierFeatureRow {
  label: string;
  free: boolean | string;
  pro: boolean | string;
  premier: boolean | string;
}

export const TIER_FEATURE_MATRIX: TierFeatureRow[] = [
  { label: 'Daily likes', free: '10 / day', pro: 'Unlimited', premier: 'Unlimited' },
  { label: 'Job applications', free: '3 / day', pro: 'Unlimited', premier: 'Unlimited' },
  {
    label: 'Applicant details (per job)',
    free: '3 workers',
    pro: 'Unlimited',
    premier: 'Unlimited',
  },
  { label: 'Nearby profiles', free: '15 + daily bonus', pro: 'Everyone', premier: 'Everyone' },
  { label: 'Match notifications', free: true, pro: true, premier: true },
  { label: 'See who liked you', free: false, pro: true, premier: true },
  { label: 'Undo swipes', free: false, pro: true, premier: true },
  { label: 'Advanced filters', free: false, pro: true, premier: true },
  { label: 'Priority search', free: false, pro: true, premier: true },
  { label: 'Super likes', free: '1 / day', pro: '3 / day', premier: '5 / day' },
  { label: 'Message instantly on Super Like', free: false, pro: true, premier: true },
  { label: 'Profile boosts', free: false, pro: '1 / month', premier: '5 / month' },
  { label: 'Emergency Job broadcast (Pasabog)', free: false, pro: true, premier: true },
  { label: 'Read receipts', free: false, pro: false, premier: true },
  { label: 'Featured profile', free: false, pro: false, premier: true },
  { label: 'Priority support', free: false, pro: false, premier: true },
];
