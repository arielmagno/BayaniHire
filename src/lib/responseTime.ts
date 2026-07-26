/**
 * Response-time metrics from chat during active matches / bookings only.
 * Median hours from inbound peer message → user's next reply (non-system).
 */

import {
  collection,
  getDocs,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firestore';
import type { Match } from '../types/matching';
import type { Message } from '../types/messaging';
import {
  ACTIVE_BOOKING_STATUSES,
  parseBookingRecord,
  type BookingRecord,
} from './bookingAPI';
import { db } from './firebase';
import { getUserMatches } from './matchingAPI';
import { fetchConversationsOnce } from './messagingAPI';
import { updateUserProfile } from './userAPI';

const MESSAGES_COLLECTION = 'messages';

/** Minimum reply samples before we publish a number (else "No data yet"). */
export const MIN_RESPONSE_SAMPLES = 3;

const HUMAN_MESSAGE_TYPES = new Set<Message['type']>([
  'text',
  'location',
  'rate-offer',
  'image',
  'job-invitation',
  'job-application',
]);

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return new Date();
}

/**
 * Collect latency samples (hours) for `userId` replies in a message timeline.
 */
export function extractReplyLatenciesHours(
  messages: Array<Pick<Message, 'senderId' | 'timestamp' | 'type'>>,
  userId: string,
): number[] {
  const sorted = [...messages].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime(),
  );
  const samples: number[] = [];
  let pendingInboundAt: number | null = null;

  for (const msg of sorted) {
    if (!HUMAN_MESSAGE_TYPES.has(msg.type)) continue;
    const ts = msg.timestamp.getTime();
    if (msg.senderId !== userId) {
      if (pendingInboundAt == null) pendingInboundAt = ts;
      continue;
    }
    if (pendingInboundAt != null) {
      const hours = (ts - pendingInboundAt) / (1000 * 60 * 60);
      if (hours >= 0 && hours < 24 * 14) {
        samples.push(hours);
      }
      pendingInboundAt = null;
    }
  }

  return samples;
}

export function medianHours(samples: number[]): number | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw =
    sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
  return Math.round(raw * 10) / 10;
}

function peerIdsFromMatches(userId: string, matches: Match[]): string[] {
  return matches
    .filter((m) => m.status === 'active')
    .map((m) => (m.user1Id === userId ? m.user2Id : m.user1Id))
    .filter(Boolean);
}

function peerIdsFromBookings(userId: string, bookings: BookingRecord[]): string[] {
  return bookings
    .filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status))
    .map((b) => (b.clientId === userId ? b.workerId : b.clientId))
    .filter(Boolean);
}

async function fetchActiveBookingsOnce(userId: string): Promise<BookingRecord[]> {
  const [asWorker, asClient] = await Promise.all([
    getDocs(query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', userId))),
    getDocs(query(collection(db, COLLECTIONS.BOOKINGS), where('clientId', '==', userId))),
  ]);

  const map = new Map<string, BookingRecord>();
  for (const d of [...asWorker.docs, ...asClient.docs]) {
    const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
    if (rec && ACTIVE_BOOKING_STATUSES.includes(rec.status)) {
      map.set(d.id, rec);
    }
  }
  return Array.from(map.values());
}

async function fetchMessagesForConversation(conversationId: string): Promise<Message[]> {
  const messagesRef = collection(db, MESSAGES_COLLECTION);
  const q = query(
    messagesRef,
    where('conversationId', '==', conversationId),
    orderBy('timestamp', 'asc'),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      conversationId: data.conversationId as string,
      senderId: data.senderId as string,
      receiverId: data.receiverId as string,
      text: (data.text as string) || '',
      timestamp: toDate(data.timestamp),
      read: Boolean(data.read),
      type: (data.type as Message['type']) || 'text',
      metadata: data.metadata as Message['metadata'],
    };
  });
}

export type ResponseTimeResult = {
  hours: number | null;
  sampleCount: number;
  conversationCount: number;
};

/**
 * Median reply time (hours) using only chats with active match or booking peers.
 */
export async function computeUserResponseTimeHours(
  userId: string,
): Promise<ResponseTimeResult> {
  if (!userId || userId === 'guest') {
    return { hours: null, sampleCount: 0, conversationCount: 0 };
  }

  const [matches, bookings, conversations] = await Promise.all([
    getUserMatches(userId),
    fetchActiveBookingsOnce(userId),
    fetchConversationsOnce(userId),
  ]);

  const peerIds = new Set([
    ...peerIdsFromMatches(userId, matches),
    ...peerIdsFromBookings(userId, bookings),
  ]);

  if (peerIds.size === 0) {
    return { hours: null, sampleCount: 0, conversationCount: 0 };
  }

  const activeConvos = conversations.filter((c) => {
    if (c.blockedMessaging) return false;
    const peer = c.participants.find((p) => p !== userId);
    return peer != null && peerIds.has(peer);
  });

  const samples: number[] = [];
  for (const convo of activeConvos.slice(0, 12)) {
    try {
      const messages = await fetchMessagesForConversation(convo.id);
      samples.push(...extractReplyLatenciesHours(messages, userId));
    } catch (err) {
      console.warn('responseTime: failed to load messages', convo.id, err);
    }
  }

  const hours = samples.length >= MIN_RESPONSE_SAMPLES ? medianHours(samples) : null;

  return {
    hours,
    sampleCount: samples.length,
    conversationCount: activeConvos.length,
  };
}

/**
 * Recompute and persist `users/{id}.responseTime` (hours).
 */
export async function refreshUserResponseTime(userId: string): Promise<ResponseTimeResult> {
  const result = await computeUserResponseTimeHours(userId);
  try {
    if (result.hours != null) {
      await updateUserProfile(userId, { responseTime: result.hours });
    }
  } catch (err) {
    console.warn('responseTime: failed to persist', err);
  }
  return result;
}

/** Human label for UI. */
export function formatResponseTimeLabel(hours: number | null | undefined): string {
  if (hours == null || Number.isNaN(hours)) return 'No data yet';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `Usually replies in ~${mins}m`;
  }
  if (hours < 24) {
    const rounded = hours < 10 ? hours.toFixed(1).replace(/\.0$/, '') : String(Math.round(hours));
    return `Usually replies in ~${rounded}h`;
  }
  const days = Math.round(hours / 24);
  return `Usually replies in ~${days}d`;
}
