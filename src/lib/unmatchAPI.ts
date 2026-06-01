/**
 * Unmatch API
 * Handles one-sided unmatching with safety checks for active bookings
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type { BookingRecord } from './bookingAPI';
import { logger } from '../utils/logger';

const CONVERSATIONS_COLLECTION = 'conversations';
const BOOKINGS_COLLECTION = 'bookings';
const MATCHES_COLLECTION = 'matches';

/**
 * Check if user can unmatch (no active bookings)
 */
export async function canUnmatch(userId: string, otherUserId: string): Promise<{
  canUnmatch: boolean;
  reason?: string;
  activeBookingCount?: number;
}> {
  // Check for active bookings where either user is client and other is worker
  const bookingsQuery1 = query(
    collection(db, BOOKINGS_COLLECTION),
    where('clientId', '==', userId),
    where('workerId', '==', otherUserId),
    where('status', 'in', ['confirmed', 'check_in_pending', 'in_progress']),
  );

  const bookingsQuery2 = query(
    collection(db, BOOKINGS_COLLECTION),
    where('clientId', '==', otherUserId),
    where('workerId', '==', userId),
    where('status', 'in', ['confirmed', 'check_in_pending', 'in_progress']),
  );

  const [bookings1, bookings2] = await Promise.all([
    getDocs(bookingsQuery1),
    getDocs(bookingsQuery2),
  ]);

  const activeBookingCount = bookings1.size + bookings2.size;

  if (activeBookingCount > 0) {
    return {
      canUnmatch: false,
      reason: 'Cannot unmatch while there are active bookings. Please complete or cancel existing bookings first.',
      activeBookingCount,
    };
  }

  return {
    canUnmatch: true,
  };
}

/**
 * Unmatch user (one-sided)
 * - Keeps messages for legal/safety but blocks new messages
 * - User who unmatches won't see the conversation
 * - Other user still sees conversation but cannot send new messages
 */
export async function unmatchUser(
  userId: string,
  otherUserId: string,
  conversationId: string,
): Promise<void> {
  // Safety check
  const checkResult = await canUnmatch(userId, otherUserId);
  if (!checkResult.canUnmatch) {
    throw new Error(checkResult.reason || 'Cannot unmatch at this time');
  }

  // Get conversation
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  const convSnap = await getDoc(convRef);

  if (!convSnap.exists()) {
    throw new Error('Conversation not found');
  }

  const convData = convSnap.data();
  const currentUnmatchedBy = convData.unmatchedBy || [];

  // Add userId to unmatchedBy array if not already there
  if (!currentUnmatchedBy.includes(userId)) {
    await updateDoc(convRef, {
      unmatchedBy: [...currentUnmatchedBy, userId],
      blockedMessaging: true, // Block new messages
      updatedAt: serverTimestamp(),
    });
  }

  // Update match status if exists
  const participants = [userId, otherUserId].sort();
  const matchQuery = query(
    collection(db, MATCHES_COLLECTION),
    where('participants', '==', participants),
  );
  const matchSnap = await getDocs(matchQuery);

  if (!matchSnap.empty) {
    const matchDoc = matchSnap.docs[0];
    const matchData = matchDoc.data();
    const matchUnmatchedBy = matchData.unmatchedBy || [];

    if (!matchUnmatchedBy.includes(userId)) {
      await updateDoc(matchDoc.ref, {
        unmatchedBy: [...matchUnmatchedBy, userId],
        updatedAt: serverTimestamp(),
      });
    }
  }

  logger.info('[Unmatch] User unmatched', {
    userId,
    otherUserId,
    conversationId,
  });
}

/**
 * Check if conversation is unmatched
 */
export async function isConversationUnmatched(
  conversationId: string,
  currentUserId: string,
): Promise<{
  isUnmatched: boolean;
  unmatchedByMe: boolean;
  unmatchedByThem: boolean;
  canRematch: boolean;
}> {
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  const convSnap = await getDoc(convRef);

  if (!convSnap.exists()) {
    return {
      isUnmatched: false,
      unmatchedByMe: false,
      unmatchedByThem: false,
      canRematch: false,
    };
  }

  const convData = convSnap.data();
  const unmatchedBy = convData.unmatchedBy || [];
  const unmatchedByMe = unmatchedBy.includes(currentUserId);
  const unmatchedByThem = unmatchedBy.length > 0 && !unmatchedByMe;

  return {
    isUnmatched: unmatchedBy.length > 0,
    unmatchedByMe,
    unmatchedByThem,
    canRematch: unmatchedBy.length > 0,
  };
}

/**
 * Rematch with previously unmatched user
 * Shows warning and displays old messages but greyed out
 */
export async function rematchUser(
  userId: string,
  otherUserId: string,
  conversationId: string,
): Promise<void> {
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  const convSnap = await getDoc(convRef);

  if (!convSnap.exists()) {
    throw new Error('Conversation not found');
  }

  const convData = convSnap.data();
  const unmatchedBy = convData.unmatchedBy || [];

  // Remove userId from unmatchedBy array
  const newUnmatchedBy = unmatchedBy.filter((id: string) => id !== userId);

  await updateDoc(convRef, {
    unmatchedBy: newUnmatchedBy,
    blockedMessaging: newUnmatchedBy.length > 0, // Only block if other user still has unmatch active
    updatedAt: serverTimestamp(),
  });

  // Update match if exists
  const participants = [userId, otherUserId].sort();
  const matchQuery = query(
    collection(db, MATCHES_COLLECTION),
    where('participants', '==', participants),
  );
  const matchSnap = await getDocs(matchQuery);

  if (!matchSnap.empty) {
    const matchDoc = matchSnap.docs[0];
    const matchData = matchDoc.data();
    const matchUnmatchedBy = matchData.unmatchedBy || [];
    const newMatchUnmatchedBy = matchUnmatchedBy.filter((id: string) => id !== userId);

    await updateDoc(matchDoc.ref, {
      unmatchedBy: newMatchUnmatchedBy,
      updatedAt: serverTimestamp(),
    });
  }

  logger.info('[Rematch] User rematched', {
    userId,
    otherUserId,
    conversationId,
  });
}
