/**
 * Messaging Type Definitions
 * Real-time chat and presence system for HireHero
 */

export type BookingMessageEvent =
  | 'booking_created'
  | 'booking_confirmed'
  | 'booking_declined'
  | 'booking_changes_requested'
  | 'booking_check_in_pending'
  | 'booking_started'
  | 'booking_completed';

export type JobInvitationEvent =
  | 'job_invitation_sent'
  | 'job_application_received'
  | 'job_application_accepted'
  | 'job_application_rejected';

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: Date;
  read: boolean;
  readAt?: Date;
  type:
    | 'text'
    | 'system'
    | 'location'
    | 'rate-offer'
    | 'image'
    | 'job-invitation'
    | 'job-application';
  metadata?: {
    imageUrl?: string;
    jobId?: string;
    invitationId?: string;
    bookingId?: string;
    bookingEvent?: BookingMessageEvent;
    jobInvitationEvent?: JobInvitationEvent;
    jobPostIds?: string[]; // For job invitations (up to 3)
    applicationId?: string;
    negotiationMessage?: string; // Worker's note attached to a job application
    location?: { lat: number; lng: number; address: string };
    amount?: number;
    status?: 'pending' | 'accepted' | 'declined';
    rateUnit?: 'hour' | 'day' | 'milestone' | 'hr' | 'project' | 'negotiable' | 'fixed';
    /** Who accepted/declined a rate offer (for perspective-aware system copy). */
    rateOfferEvent?: 'accepted' | 'declined';
    actorId?: string;
    actorName?: string;
    hireEvent?: 'hired' | 'not_selected';
    jobTitle?: string;
    workerId?: string;
    hirerId?: string;
    portfolioShare?: {
      title: string;
      description?: string;
      imageUrls?: string[];
      skills?: string[];
    };
  };
}

export interface Conversation {
  id: string;
  participants: string[]; // [userId1, userId2]
  participantDetails: {
    [userId: string]: {
      name: string;
      photoURL: string;
      skills: string[];
    };
  };
  lastMessage?: {
    text: string;
    timestamp: Date;
    senderId: string;
  };
  unreadCount: {
    [userId: string]: number; // Unread count per participant
  };
  createdAt: Date;
  updatedAt: Date;
  unmatchedBy?: string[]; // User IDs who have unmatched (one-sided)
  blockedMessaging?: boolean; // True if unmatched by either party
}

export interface UserPresence {
  userId: string;
  online: boolean;
  lastSeen: Date;
  updatedAt: Date;
}

export interface TypingIndicator {
  conversationId: string;
  userId: string;
  typing: boolean;
  timestamp: Date;
}

/** UI layer for ChatInterface components */
export interface MessageUI {
  id: string;
  text: string;
  sender: 'me' | 'them' | 'system';
  timestamp: string;
  read?: boolean;
  type?:
    | 'text'
    | 'system'
    | 'rate-offer'
    | 'location'
    | 'project-brief'
    | 'photo'
    | 'job-invitation'
    | 'job-application';
  metadata?: {
    imageUrl?: string;
    amount?: number;
    status?: 'pending' | 'accepted' | 'declined';
    rateUnit?: 'hour' | 'day' | 'milestone' | 'hr' | 'project' | 'negotiable' | 'fixed';
    rateOfferEvent?: 'accepted' | 'declined';
    actorId?: string;
    actorName?: string;
    hireEvent?: 'hired' | 'not_selected';
    jobTitle?: string;
    workerId?: string;
    hirerId?: string;
    photoUrl?: string;
    jobId?: string;
    invitationId?: string;
    bookingId?: string;
    bookingEvent?: BookingMessageEvent;
    jobInvitationEvent?: JobInvitationEvent;
    jobPostIds?: string[];
    applicationId?: string;
    negotiationMessage?: string;
    location?: {
      lat: number;
      lng: number;
      address: string;
    };
    portfolioShare?: {
      title: string;
      description?: string;
      imageUrls?: string[];
      skills?: string[];
    };
  };
}

export interface ConversationWithPresence extends Conversation {
  otherUserPresence?: UserPresence;
}
