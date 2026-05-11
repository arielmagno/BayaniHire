/**
 * Constants for Firestore collections
 * Centralized to prevent typos and enable refactoring
 */

export const COLLECTIONS = {
  USERS: 'users',
  LIKES: 'likes',
  MATCHES: 'matches',
  PREFERENCES: 'preferences',
  CARD_STACKS: 'cardStacks',
  REPORTS: 'reports',
  BLOCKS: 'blocks',
  REVIEWS: 'reviews',
} as const;

export type CollectionName = keyof typeof COLLECTIONS;
