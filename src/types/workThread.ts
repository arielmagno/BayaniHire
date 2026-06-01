/**
 * Work Thread Type Definitions
 * Dedicated operational threads for active work items (bookings)
 * Separate from relationship messaging conversations
 */

import type { Timestamp } from 'firebase/firestore';

export type WorkThreadStatus = 'active' | 'completed' | 'cancelled' | 'disputed';

export type WorkThreadEventType =
  | 'thread_created'
  | 'check_in_pending'
  | 'check_in_verified'
  | 'check_in_failed'
  | 'work_started'
  | 'progress_update'
  | 'issue_reported'
  | 'work_paused'
  | 'work_resumed'
  | 'work_completed'
  | 'completion_acknowledged';

export interface CheckInEvidence {
  method: 'qr' | 'pin' | 'manual_override';
  qrCode?: string;
  pin?: string;
  verifiedBy: string; // userId who performed verification
  verifiedAt: Timestamp;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  photoURL?: string;
  deviceInfo?: {
    platform: string;
    timestamp: string;
  };
}

export interface ProgressUpdate {
  id: string;
  timestamp: Timestamp;
  userId: string; // worker or client
  text?: string;
  photoURLs?: string[];
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  type: 'note' | 'photo' | 'milestone' | 'issue';
}

export interface WorkThreadEvent {
  id: string;
  workThreadId: string;
  type: WorkThreadEventType;
  timestamp: Timestamp;
  userId: string; // who triggered this event
  metadata?: {
    checkInEvidence?: CheckInEvidence;
    progressUpdate?: ProgressUpdate;
    issueDescription?: string;
    systemGenerated?: boolean;
  };
  text?: string; // human-readable event description
}

export interface WorkThread {
  id: string;
  bookingId: string;
  clientId: string;
  workerId: string;
  status: WorkThreadStatus;
  
  // Lifecycle timestamps
  createdAt: Timestamp;
  checkInStartedAt?: Timestamp;
  workStartedAt?: Timestamp;
  workCompletedAt?: Timestamp;
  
  // Check-in state
  checkInEvidence?: CheckInEvidence;
  checkInAttempts?: number;
  
  // Progress tracking
  progressUpdates: ProgressUpdate[];
  
  // Metadata
  jobTitle?: string;
  jobLocation?: string;
  
  // References to related data
  conversationId?: string; // link back to relationship chat
  
  // Audit
  updatedAt: Timestamp;
}

export interface WorkThreadMessage {
  id: string;
  workThreadId: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: Timestamp;
  read: boolean;
  readAt?: Timestamp;
  type: 'text' | 'system' | 'image' | 'location';
  metadata?: {
    imageUrl?: string;
    eventType?: WorkThreadEventType;
    location?: { lat: number; lng: number; address?: string };
  };
}

/**
 * UI presentation model for work thread events
 */
export interface WorkThreadEventUI {
  id: string;
  type: WorkThreadEventType;
  timestamp: string; // formatted
  userId: string;
  userName: string;
  userRole: 'client' | 'worker';
  text: string;
  photoURLs?: string[];
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  checkInEvidence?: CheckInEvidence;
  isSystemGenerated: boolean;
}

/**
 * Summary for displaying active work banner in relationship chat
 */
export interface ActiveWorkSummary {
  workThreadId: string;
  bookingId: string;
  status: WorkThreadStatus;
  jobTitle?: string;
  startedAt?: Date;
  lastActivity: Date;
}
