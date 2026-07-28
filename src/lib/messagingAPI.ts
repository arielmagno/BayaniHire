/**
 * Messaging API
 * Real-time messaging system using Firestore
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { Conversation, Message, MessageUI } from '../types/messaging';
import { db, storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { createNotification } from './notificationAPI';

const CONVERSATIONS_COLLECTION = 'conversations';
const MESSAGES_COLLECTION = 'messages';

/**
 * Get or create a conversation between two users
 */
export async function getOrCreateConversation(
  userId1: string,
  userId2: string,
  user1Details: { name: string; photoURL: string; skills: string[] },
  user2Details: { name: string; photoURL: string; skills: string[] },
): Promise<string> {
  // Sort IDs to ensure consistent conversation lookup
  const participants = [userId1, userId2].sort();

  // Query for existing conversation
  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  const q = query(conversationsRef, where('participants', '==', participants));

  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    return snapshot.docs[0].id;
  }

  // Create new conversation
  const conversationData: Omit<Conversation, 'id'> = {
    participants,
    participantDetails: {
      [userId1]: user1Details,
      [userId2]: user2Details,
    },
    unreadCount: {
      [userId1]: 0,
      [userId2]: 0,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const conversationDoc = await addDoc(conversationsRef, {
    ...conversationData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return conversationDoc.id;
}

/** One-shot fetch of all conversations for picker UIs (review request, etc.). */
export async function fetchConversationsOnce(userId: string): Promise<Conversation[]> {
  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  const q = query(conversationsRef, where('participants', 'array-contains', userId));
  const snapshot = await getDocs(q);

  const conversations: Conversation[] = snapshot.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      participants: data.participants,
      participantDetails: data.participantDetails,
      lastMessage: data.lastMessage
        ? {
            text: data.lastMessage.text,
            timestamp:
              data.lastMessage.timestamp instanceof Timestamp
                ? data.lastMessage.timestamp.toDate()
                : new Date(),
            senderId: data.lastMessage.senderId,
          }
        : undefined,
      unreadCount: data.unreadCount || {},
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
    };
  });

  conversations.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  return conversations;
}

/**
 * Send a message
 */
export async function sendMessage(
  conversationId: string,
  senderId: string,
  receiverId: string,
  text: string,
  type: Message['type'] = 'text',
  metadata?: Message['metadata'],
): Promise<string> {
  const batch = writeBatch(db);

  // Add message
  const messagesRef = collection(db, MESSAGES_COLLECTION);
  const messageDoc = doc(messagesRef);

  const messageData = {
    conversationId,
    senderId,
    receiverId,
    text,
    timestamp: serverTimestamp(),
    read: false,
    type,
    ...(metadata && { metadata }),
  };

  batch.set(messageDoc, messageData);

  // Update conversation
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  const existingUnread =
    (await getDoc(conversationRef)).data()?.unreadCount?.[receiverId] || 0;
  batch.update(conversationRef, {
    lastMessage: {
      text,
      timestamp: serverTimestamp(),
      senderId,
    },
    // Receiver gains one unread; sender's unread clears (they just engaged).
    [`unreadCount.${receiverId}`]: existingUnread + 1,
    [`unreadCount.${senderId}`]: 0,
    updatedAt: serverTimestamp(),
  });

  await batch.commit();

  // Create real-time notification in Firestore for message reply
  try {
    let senderName = 'Someone';
    const senderDoc = await getDoc(doc(db, 'users', senderId));
    if (senderDoc.exists()) {
      senderName = senderDoc.data().name || 'Someone';
    }
    await createNotification(
      receiverId,
      'message',
      `New message from ${senderName}`,
      text.length > 60 ? text.substring(0, 60) + '...' : text,
      {
        conversationId,
        senderId,
        senderName,
        targetScreen: 'chat',
      }
    );
  } catch (err) {
    console.error('Error creating chat message notification:', err);
  }

  return messageDoc.id;
}

/**
 * Update rate-offer message status (accept / decline).
 * Either conversation participant may resolve a pending offer.
 */
export async function updateRateOfferStatus(
  messageId: string,
  actorId: string,
  status: 'accepted' | 'declined',
): Promise<RateOfferResponseResult> {
  const messageRef = doc(db, MESSAGES_COLLECTION, messageId);
  const snap = await getDoc(messageRef);
  if (!snap.exists()) throw new Error('Message not found.');
  const data = snap.data();
  if (data.type !== 'rate-offer') throw new Error('Not a rate-offer message.');
  if (data.senderId !== actorId && data.receiverId !== actorId) {
    throw new Error('Not a participant of this message.');
  }
  const prevMeta =
    data.metadata && typeof data.metadata === 'object'
      ? (data.metadata as Record<string, unknown>)
      : {};
  if (prevMeta.status && prevMeta.status !== 'pending') {
    throw new Error('This offer was already resolved.');
  }
  await updateDoc(messageRef, {
    metadata: {
      ...prevMeta,
      status,
      respondedBy: actorId,
      respondedAt: new Date().toISOString(),
    },
  });

  return {
    amount: typeof prevMeta.amount === 'number' ? prevMeta.amount : 0,
    rateUnit: typeof prevMeta.rateUnit === 'string' ? prevMeta.rateUnit : undefined,
    text: typeof data.text === 'string' ? data.text : '',
  };
}

export type RateOfferResponseResult = {
  amount: number;
  rateUnit?: string;
  text: string;
};

/**
 * Subscribe to messages in a conversation (real-time)
 */
export function subscribeToMessages(
  conversationId: string,
  callback: (messages: Message[]) => void,
): Unsubscribe {
  const messagesRef = collection(db, MESSAGES_COLLECTION);
  const q = query(
    messagesRef,
    where('conversationId', '==', conversationId),
    orderBy('timestamp', 'asc'),
  );

  return onSnapshot(q, (snapshot) => {
    const messages: Message[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        conversationId: data.conversationId,
        senderId: data.senderId,
        receiverId: data.receiverId,
        text: data.text,
        timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(),
        read: data.read || false,
        readAt: data.readAt instanceof Timestamp ? data.readAt.toDate() : undefined,
        type: data.type || 'text',
        metadata: data.metadata,
      };
    });

    callback(messages);
  });
}

/**
 * Subscribe to user's conversations (real-time)
 */
export function subscribeToConversations(
  userId: string,
  callback: (conversations: Conversation[]) => void,
): Unsubscribe {
  console.log('🔔 Setting up conversation subscription for user:', userId);
  console.log('🔍 Auth state:', { userId, timestamp: new Date().toISOString() });

  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  // Temporarily remove orderBy to avoid index/permissions issues
  const q = query(conversationsRef, where('participants', 'array-contains', userId));

  console.log('📡 Executing Firestore query with array-contains filter');

  return onSnapshot(
    q,
    (snapshot) => {
      console.log('📬 Conversation snapshot received:', {
        size: snapshot.size,
        empty: snapshot.empty,
        docs: snapshot.docs.length,
        timestamp: new Date().toISOString(),
      });

      const conversations: Conversation[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          participants: data.participants,
          participantDetails: data.participantDetails,
          lastMessage: data.lastMessage
            ? {
                text: data.lastMessage.text,
                timestamp:
                  data.lastMessage.timestamp instanceof Timestamp
                    ? data.lastMessage.timestamp.toDate()
                    : new Date(),
                senderId: data.lastMessage.senderId,
              }
            : undefined,
          unreadCount: data.unreadCount || {},
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
        };
      });

      // Sort by updatedAt on client side (since we removed orderBy from query)
      conversations.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

      console.log('✅ Parsed conversations:', conversations.length);
      callback(conversations);
    },
    (error) => {
      console.error('❌ Error in conversation subscription:', {
        error,
        errorCode: error.code,
        errorMessage: error.message,
        userId,
        timestamp: new Date().toISOString(),
      });
      console.error('💡 If you see permissions error, ensure:');
      console.error('   1. Firebase emulators are running (firebase emulators:start)');
      console.error('   2. You are logged in with a valid account');
      console.error('   3. Firestore rules allow list queries for authenticated users');
      // Still call callback with empty array on error
      callback([]);
    },
  );
}

/**
 * Mark messages as read
 */
export async function markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
  const batch = writeBatch(db);

  // Get unread messages
  const messagesRef = collection(db, MESSAGES_COLLECTION);
  const q = query(
    messagesRef,
    where('conversationId', '==', conversationId),
    where('receiverId', '==', userId),
    where('read', '==', false),
  );

  const snapshot = await getDocs(q);

  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, {
      read: true,
      readAt: serverTimestamp(),
    });
  });

  // Update conversation unread count
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  batch.update(conversationRef, {
    [`unreadCount.${userId}`]: 0,
  });

  // Also update corresponding message notifications to isRead = true
  const notificationsRef = collection(db, 'notifications');
  const notificationsQ = query(
    notificationsRef,
    where('userId', '==', userId),
    where('type', '==', 'message'),
    where('metadata.conversationId', '==', conversationId),
    where('isRead', '==', false),
  );

  try {
    const notifSnapshot = await getDocs(notificationsQ);
    notifSnapshot.docs.forEach((doc) => {
      batch.update(doc.ref, { isRead: true });
    });
  } catch (err) {
    console.error('Error querying notifications in markMessagesAsRead:', err);
  }

  await batch.commit();
}

/**
 * Convert Message to MessageUI for display
 */
export function messageToUI(message: Message, currentUserId: string): MessageUI {
  if (message.type === 'system') {
    return {
      id: message.id,
      text: message.text,
      sender: 'system',
      timestamp: message.timestamp.toISOString(),
      read: message.read,
      type: 'system',
      metadata: message.metadata,
    };
  }

  const uiType: MessageUI['type'] =
    message.type === 'location'
      ? 'location'
      : message.type === 'rate-offer'
        ? 'rate-offer'
        : message.type === 'image'
          ? 'photo'
          : 'text';

  return {
    id: message.id,
    text: message.text,
    sender: message.senderId === currentUserId ? 'me' : 'them',
    timestamp: message.timestamp.toISOString(),
    read: message.read,
    type: uiType,
    metadata: message.metadata,
  };
}

/**
 * Set user typing status in real-time
 */
export async function setTypingStatus(
  conversationId: string,
  userId: string,
  isTyping: boolean,
): Promise<void> {
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(conversationRef, {
    [`typing.${userId}`]: isTyping,
  });
}

/**
 * Subscribe to a specific conversation document (for typing status)
 */
export function subscribeToConversation(
  conversationId: string,
  callback: (conversation: Conversation & { typing?: Record<string, boolean> }) => void,
): Unsubscribe {
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  return onSnapshot(conversationRef, (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.data();
    callback({
      id: snapshot.id,
      participants: data.participants,
      participantDetails: data.participantDetails,
      lastMessage: data.lastMessage
        ? {
            text: data.lastMessage.text,
            timestamp:
              data.lastMessage.timestamp instanceof Timestamp
                ? data.lastMessage.timestamp.toDate()
                : new Date(),
            senderId: data.lastMessage.senderId,
          }
        : undefined,
      unreadCount: data.unreadCount || {},
      typing: data.typing || {},
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
    });
  });
}

/**
 * Upload an image attachment to Firebase Storage
 */
export async function uploadChatImage(
  conversationId: string,
  file: File,
): Promise<string> {
  const filePath = `conversations/${conversationId}/${Date.now()}_${file.name}`;
  const fileRef = ref(storage, filePath);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}

/**
 * Get conversation by ID
 */
export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  const snapshot = await getDoc(conversationRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();
  return {
    id: snapshot.id,
    participants: data.participants,
    participantDetails: data.participantDetails,
    lastMessage: data.lastMessage
      ? {
          text: data.lastMessage.text,
          timestamp:
            data.lastMessage.timestamp instanceof Timestamp
              ? data.lastMessage.timestamp.toDate()
              : new Date(),
          senderId: data.lastMessage.senderId,
        }
      : undefined,
    unreadCount: data.unreadCount || {},
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
  };
}

/**
 * Delete a conversation (soft delete - mark as deleted for user)
 */
export async function deleteConversation(conversationId: string, userId: string): Promise<void> {
  const conversationRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(conversationRef, {
    [`deletedBy.${userId}`]: serverTimestamp(),
  });
}

/** Locally soft-deleted chats should not drive badges or "unread" UI. */
function getLocallyDeletedConversationIds(): Set<string> {
  try {
    const raw = localStorage.getItem('deletedConversations');
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => typeof id === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

/**
 * Effective unread for a user — ignores stale counters (e.g. last message is yours).
 */
export function getEffectiveUnreadCount(
  conversation: {
    unreadCount?: Record<string, number>;
    lastMessage?: { senderId?: string } | null;
  },
  userId: string,
): number {
  const raw = conversation.unreadCount?.[userId] || 0;
  if (raw <= 0) return 0;
  const lastSender = conversation.lastMessage?.senderId;
  // You sent the last message → nothing left unread for you.
  if (lastSender && lastSender === userId) return 0;
  return raw;
}

/**
 * Get total unread message count for user
 */
export async function getTotalUnreadCount(userId: string): Promise<number> {
  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  const q = query(conversationsRef, where('participants', 'array-contains', userId));

  const snapshot = await getDocs(q);
  const deleted = getLocallyDeletedConversationIds();

  let totalUnread = 0;
  snapshot.docs.forEach((docSnap) => {
    if (deleted.has(docSnap.id)) return;
    totalUnread += getEffectiveUnreadCount(docSnap.data(), userId);
  });

  return totalUnread;
}

/**
 * Subscribe to unread conversation count for badge / home shortcut.
 * Counts conversations with real unread for this user (not stale counters).
 */
export function subscribeToConversationCount(
  userId: string,
  callback: (count: number) => void,
): Unsubscribe {
  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  const q = query(conversationsRef, where('participants', 'array-contains', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const deleted = getLocallyDeletedConversationIds();
      let unreadConversations = 0;

      snapshot.forEach((docSnap) => {
        if (deleted.has(docSnap.id)) return;
        const data = docSnap.data();
        const raw = data.unreadCount?.[userId] || 0;
        const effective = getEffectiveUnreadCount(data, userId);

        // Heal stale Firestore counters so badges stay honest.
        if (raw > 0 && effective === 0) {
          void updateDoc(docSnap.ref, { [`unreadCount.${userId}`]: 0 }).catch(() => {
            /* non-blocking */
          });
        }

        if (effective > 0) unreadConversations += 1;
      });

      callback(unreadConversations);
    },
    (error) => {
      console.error('❌ Error in conversation count subscription:', error);
      callback(0);
    },
  );
}
