/**
 * Canonical work-order contract (Phase 1).
 * Stored on existing `bookings` documents — not a separate collection.
 */

import type { Timestamp } from 'firebase/firestore';

export const WORK_ORDER_VERSION = 1 as const;

export type WorkOrderSource = 'listing' | 'jobPost' | 'emergency' | 'direct';

export type AddressVisibility = 'masked' | 'shared';

export type PaymentConfirmationStatus =
  | 'none'
  | 'requested'
  | 'paid'
  | 'provider_confirmed'
  | 'disputed';

export type PaymentMethodPreference = 'gcash' | 'maya' | 'cash' | 'bank' | 'other';

export type WorkOrderProgressStage =
  | 'negotiating'
  | 'confirmed'
  | 'arrived'
  | 'in_progress'
  | 'awaiting_approval'
  | 'completed'
  | 'cancelled'
  | 'reassigned';

export interface WorkOrderPartySnapshot {
  id: string;
  name: string;
  photoURL?: string;
}

export interface AgreedProposal {
  version: number;
  scope: string;
  rate: number;
  rateUnit: 'hr' | 'day' | 'project' | 'negotiable' | 'fixed';
  pricingBasis?: string;
  travelFee?: number;
  materialsFee?: number;
  total?: number;
  dateKeys?: string[];
  expiresAt?: Timestamp | null;
  acceptedAt?: Timestamp | null;
  acceptedBy?: string;
}

export interface PaymentConfirmation {
  status: PaymentConfirmationStatus;
  method?: PaymentMethodPreference;
  requestedAt?: Timestamp | null;
  paidAt?: Timestamp | null;
  providerConfirmedAt?: Timestamp | null;
  disputedAt?: Timestamp | null;
  receiptURL?: string;
  note?: string;
}

export interface CancellationRecord {
  cancelledAt: Timestamp;
  cancelledBy: string;
  reason: string;
  outcome: 'cancelled' | 'reassigned' | 'reopened';
  replacementBookingId?: string;
}

export interface WorkOrderProgress {
  stage: WorkOrderProgressStage;
  updatedAt?: Timestamp | null;
  note?: string;
}

/**
 * Fields added onto BookingRecord for the marketplace work-order contract.
 * Existing booking fields remain source of truth for schedule/pricing/status.
 */
export interface WorkOrderFields {
  workOrderVersion?: typeof WORK_ORDER_VERSION;
  source?: WorkOrderSource;
  /** Skill offering / listing id when source === 'listing' */
  sourceListingId?: string;
  /** Kept in sync with jobId when source === 'jobPost' */
  sourceJobId?: string;
  serviceCategory?: string;
  agreedProposal?: AgreedProposal;
  clientSnapshot?: WorkOrderPartySnapshot;
  providerSnapshot?: WorkOrderPartySnapshot;
  addressVisibility?: AddressVisibility;
  paymentConfirmation?: PaymentConfirmation;
  cancellation?: CancellationRecord;
  progress?: WorkOrderProgress;
}
