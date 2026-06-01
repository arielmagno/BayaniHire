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
  batch.update(conversationRef, {
    lastMessage: {
      text,
      timestamp: serverTimestamp(),
      senderId,
    },
    [`unreadCount.${receiverId}`]: (await getDoc(conversationRef)).data()?.unreadCount?.[receiverId]
      ? (await getDoc(conversationRef)).data()!.unreadCount[receiverId] + 1
      : 1,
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

/**
 * Get total unread message count for user
 */
export async function getTotalUnreadCount(userId: string): Promise<number> {
  const conversationsRef = collection(db, CONVERSATIONS_COLLECTION);
  const q = query(conversationsRef, where('participants', 'array-contains', userId));

  const snapshot = await getDocs(q);

  let totalUnread = 0;
  snapshot.docs.forEach((doc) => {
    const data = doc.data();
    totalUnread += data.unreadCount?.[userId] || 0;
  });

  return totalUnread;
}

/**
 * Subscribe to unread conversation count for badge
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
      // Count only conversations with unread messages for this user
      let unreadCount = 0;
      snapshot.forEach((doc) => {
        const data = doc.data();
        const userUnreadCount = data.unreadCount?.[userId] || 0;
        if (userUnreadCount > 0) {
          unreadCount++;
        }
      });
      callback(unreadCount);
    },
    (error) => {
      console.error('❌ Error in conversation count subscription:', error);
      callback(0);
    },
  );
}
