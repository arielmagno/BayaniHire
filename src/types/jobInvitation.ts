/**
 * Job Invitation and Application Types
 * Post-match quick actions for clients and workers
 */

import type { Timestamp } from 'firebase/firestore';

export type JobInvitationStatus = 'pending' | 'applied' | 'accepted' | 'rejected' | 'expired';

/**
 * Job Invitation from Client to Worker
 * Sent via chat after matching
 */
export interface JobInvitation {
  id: string;
  clientId: string;
  workerId: string;
  jobPostIds: string[]; // Up to 3 job posts
  conversationId: string;
  status: JobInvitationStatus;
  sentAt: Timestamp;
  expiresAt?: Timestamp; // Optional expiration (e.g., 7 days)
  viewedAt?: Timestamp;
  respondedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Worker Application to Job Post
 * Can be initiated from chat or job detail screen
 */
export interface JobApplication {
  id: string;
  jobId: string;
  workerId: string;
  clientId: string; // Job post owner
  conversationId?: string; // If applied via chat
  invitationId?: string; // If responding to invitation
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  coverLetter?: string;
  proposedRate?: number;
  negotiationMessage?: string;
  appliedAt: Timestamp;
  viewedAt?: Timestamp;
  respondedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Job Invitation Summary for UI display
 */
export interface JobInvitationSummary {
  invitationId: string;
  jobPostCount: number;
  clientName: string;
  clientPhoto: string;
  sentAt: Date;
  status: JobInvitationStatus;
}

/**
 * Application Alert for Client
 */
export interface ApplicationAlert {
  applicationId: string;
  jobPostId: string;
  jobTitle: string;
  workerName: string;
  workerPhoto: string;
  workerSkills: string[];
  appliedAt: Date;
  isFromInvitation: boolean;
}
