/**
 * Messaging Type Definitions
 * Real-time chat and presence system for BayaniHire
 */

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: Date;
  read: boolean;
  readAt?: Date;
  type: 'text' | 'system'; // For future: 'image', 'file', etc.
  metadata?: {
    jobId?: string;
    invitationId?: string;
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

// For UI components
export interface MessageUI {
  id: string;
  text: string;
  sender: 'me' | 'them';
  timestamp: string;
  read?: boolean;
  type?: 'text' | 'system' | 'rate-offer' | 'location';
  metadata?: {
    amount?: number;
    status?: 'pending' | 'accepted' | 'declined';
    jobId?: string;
    invitationId?: string;
    location?: {
      lat: number;
      lng: number;
      address: string;
    };
  };
}

export interface ConversationWithPresence extends Conversation {
  otherUserPresence?: UserPresence;
}
