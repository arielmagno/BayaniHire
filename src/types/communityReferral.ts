/**
 * Community referral model (Phase 1 schema stubs).
 * Contact data lives only in a protected private sub-record until claim/consent.
 */

import type { Timestamp } from 'firebase/firestore';

export type CommunityReferralConsentState =
  | 'pending_invite'
  | 'invited'
  | 'claimed'
  | 'declined'
  | 'expired';

export interface CommunityReferral {
  id?: string;
  recommenderId: string;
  /** Intended requester / recipient of the recommendation (may be the recommender). */
  recipientUserId?: string;
  requestContext?: string;
  providerDisplayName: string;
  category: string;
  /** Barangay / city approximate area — never exact private address. */
  serviceArea: string;
  relationshipContext: string;
  photoURLs?: string[];
  consentState: CommunityReferralConsentState;
  claimTokenHash?: string;
  claimedProviderUserId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  invitedAt?: Timestamp | null;
  claimedAt?: Timestamp | null;
  declinedAt?: Timestamp | null;
}

/** Private contact — only accessible to recommender + claimed provider + admin. */
export interface CommunityReferralPrivateContact {
  referralId: string;
  /** Required to notify the worker to sign up and claim. */
  email: string;
  phoneNumber?: string;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
