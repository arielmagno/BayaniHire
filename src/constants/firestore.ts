/**
 * Constants for Firestore collections
 * Centralized to prevent typos and enable refactoring
 */

export const COLLECTIONS = {
  /** Read-only reference data (e.g. skill taxonomy list for profile & filters). */
  APP_METADATA: 'appMetadata',
  USERS: 'users',
  LIKES: 'likes',
  MATCHES: 'matches',
  PREFERENCES: 'preferences',
  CARD_STACKS: 'cardStacks',
  REPORTS: 'reports',
  BLOCKS: 'blocks',
  REVIEWS: 'reviews',
  BOOKINGS: 'bookings',
  /** Employer-safe rows for freelancer profile “work history” (no clientId / address) */
  BOOKING_PUBLIC_SNAPSHOTS: 'bookingPublicSnapshots',
  /** FCM device tokens per user (managed by client + read by Cloud Functions) */
  PUSH_TOKENS: 'pushTokens',
} as const;

export type CollectionName = keyof typeof COLLECTIONS;
