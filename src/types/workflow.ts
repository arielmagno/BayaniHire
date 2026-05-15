/**
 * Workflow System Types
 * Appointment Scheduling → QR Check-In → Trabaho Tracker → Payment Verification
 */

// ===========================
// APPOINTMENT SYSTEM
// ===========================

export type AppointmentStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';

export interface Appointment {
  id: string;
  matchId: string; // Reference to the match
  hiringManagerId: string;
  workerId: string;

  // Scheduling details
  proposedDate: string; // ISO date string
  proposedTime: string; // '09:00'
  duration: number; // hours

  // Location
  location: {
    address: string;
    lat: number;
    lng: number;
  };

  // Work details
  jobTitle: string;
  jobDescription: string;
  agreedRate: number;

  // Status & workflow
  status: AppointmentStatus;
  proposedBy: 'hiring-manager' | 'worker';

  // Counter-offer support
  counterOfferDate?: string;
  counterOfferTime?: string;
  counterOfferReason?: string;

  // Timestamps
  createdAt: Date;
  respondedAt?: Date;
  confirmedAt?: Date;

  // Notes
  hiringManagerNotes?: string;
  workerNotes?: string;
}

// ===========================
// QR CHECK-IN SYSTEM
// ===========================

export type CheckInStatus =
  | 'pending'
  | 'manager-checked-in'
  | 'worker-checked-in'
  | 'both-checked-in'
  | 'expired';

export interface QRCheckIn {
  id: string;
  appointmentId: string;

  // QR Code data
  qrCode: string; // Generated hash
  qrExpiresAt: Date;

  // PIN backup (6-digit)
  backupPIN: string;

  // Check-in records
  managerCheckInAt?: Date;
  managerLocation?: {
    lat: number;
    lng: number;
  };

  workerCheckInAt?: Date;
  workerLocation?: {
    lat: number;
    lng: number;
  };

  // GPS proximity validation
  proximityVerified: boolean;
  proximityDistance?: number; // meters

  status: CheckInStatus;

  // Start work automatically when both check in
  workStartedAt?: Date;
}

// ===========================
// TRABAHO TRACKER SYSTEM
// ===========================

export type TrabahoStatus = 'in-progress' | 'paused' | 'completed' | 'cancelled';

export interface WorkPhoto {
  id: string;
  url: string;
  uploadedAt: Date;
  caption?: string;
  uploadedBy: 'worker' | 'manager';
}

export interface TrabahoTracker {
  id: string;
  appointmentId: string;
  checkInId: string;

  // Time tracking
  startTime: Date;
  endTime?: Date;
  pausedDurations: PauseDuration[];
  totalWorkHours: number;

  // Photo documentation (max 3)
  photos: WorkPhoto[];
  maxPhotos: 3;

  // Progress notes
  progressNotes: ProgressNote[];

  // Status
  status: TrabahoStatus;

  // Completion
  completedAt?: Date;
  completedBy?: 'worker' | 'manager';
}

export interface PauseDuration {
  pausedAt: Date;
  resumedAt?: Date;
  reason?: string;
}

export interface ProgressNote {
  id: string;
  text: string;
  addedBy: 'worker' | 'manager';
  timestamp: Date;
}

// ===========================
// PAYMENT VERIFICATION SYSTEM
// ===========================

export type PaymentStatus =
  | 'pending-worker-completion'
  | 'pending-manager-confirmation'
  | 'pending-worker-verification'
  | 'verified'
  | 'disputed'
  | 'escalated'
  | 'auto-escalated'; // After 24 hours no response

export type PaymentMethod =
  | 'cash'
  | 'gcash'
  | 'paymaya'
  | 'bank-transfer'
  | 'online-payment'
  | 'other';

export interface PaymentVerification {
  id: string;
  appointmentId: string;
  trabajoTrackerId: string;

  // Amount
  finalAmount: number;
  agreedRate: number;
  actualHoursWorked: number;

  // Manager confirmation
  managerConfirmedPayment: boolean;
  managerConfirmedAt?: Date;
  paymentMethod?: PaymentMethod;
  paymentProofURL?: string; // Optional proof upload
  managerNotes?: string;

  // Worker verification
  workerVerifiedPayment: boolean;
  workerVerifiedAt?: Date;
  workerNotes?: string;
  workerDisputed?: boolean;
  disputeReason?: string;

  // Status & escalation
  status: PaymentStatus;
  escalatedAt?: Date;
  escalationReason?: string;

  // Auto-escalation (24 hours)
  escalationDeadline: Date;
  autoEscalated: boolean;

  // Admin review (for disputes)
  adminReviewedAt?: Date;
  adminReviewedBy?: string;
  adminDecision?: 'worker-correct' | 'manager-correct' | 'resolved';
  adminNotes?: string;

  // Timestamps
  createdAt: Date;
  completedAt?: Date;

  // Flags for user suspension
  flaggedForReview: boolean;
  suspensionTriggered: boolean;
}

// ===========================
// COMBINED WORKFLOW STATE
// ===========================

export interface WorkflowState {
  appointment?: Appointment;
  checkIn?: QRCheckIn;
  tracker?: TrabahoTracker;
  payment?: PaymentVerification;

  currentPhase: 'scheduling' | 'check-in' | 'working' | 'payment' | 'completed';
}

// ===========================
// AVAILABILITY SETTINGS
// ===========================

export interface WorkerAvailability {
  userId: string;

  // Weekly schedule
  weeklySchedule: {
    monday: TimeSlot[];
    tuesday: TimeSlot[];
    wednesday: TimeSlot[];
    thursday: TimeSlot[];
    friday: TimeSlot[];
    saturday: TimeSlot[];
    sunday: TimeSlot[];
  };

  // Blocked dates (vacation, etc.)
  blockedDates: string[]; // ISO date strings

  // Quick settings
  availableNow: boolean;
  autoAcceptAppointments: boolean; // Future feature

  lastUpdated: Date;
}

export interface TimeSlot {
  startTime: string; // '08:00'
  endTime: string; // '17:00'
}

// ===========================
// NOTIFICATION TYPES
// ===========================

export type WorkflowNotificationType =
  | 'appointment-requested'
  | 'appointment-accepted'
  | 'appointment-declined'
  | 'appointment-counter-offer'
  | 'check-in-reminder'
  | 'work-started'
  | 'photo-uploaded'
  | 'work-completed'
  | 'payment-requested'
  | 'payment-verified'
  | 'payment-disputed'
  | 'auto-escalated'
  | 'admin-review';

export interface WorkflowNotification {
  id: string;
  type: WorkflowNotificationType;
  userId: string;
  appointmentId?: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  actionRequired: boolean;
  actionURL?: string;
}
