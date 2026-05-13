/**
 * User Presence API
 * Real-time user online/offline status tracking
 */

import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { UserPresence } from '../types/messaging';
import { db } from './firebase';

const PRESENCE_COLLECTION = 'presence';

/**
 * Set user as online
 * Call this when user opens the app or becomes active
 */
export async function setUserOnline(userId: string): Promise<void> {
  const presenceRef = doc(db, PRESENCE_COLLECTION, userId);

  await setDoc(
    presenceRef,
    {
      userId,
      online: true,
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

/**
 * Set user as offline
 * Call this when user closes the app or becomes inactive
 */
export async function setUserOffline(userId: string): Promise<void> {
  const presenceRef = doc(db, PRESENCE_COLLECTION, userId);

  await updateDoc(presenceRef, {
    online: false,
    lastSeen: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Subscribe to a user's presence status (real-time)
 */
export function subscribeToUserPresence(
  userId: string,
  callback: (presence: UserPresence | null) => void,
): Unsubscribe {
  const presenceRef = doc(db, PRESENCE_COLLECTION, userId);

  return onSnapshot(presenceRef, (snapshot) => {
    if (!snapshot.exists()) {
      callback(null);
      return;
    }

    const data = snapshot.data();
    const presence: UserPresence = {
      userId: data.userId,
      online: data.online || false,
      lastSeen: data.lastSeen instanceof Timestamp ? data.lastSeen.toDate() : new Date(),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
    };

    callback(presence);
  });
}

/**
 * Subscribe to multiple users' presence (real-time)
 */
export function subscribeToMultipleUsersPresence(
  userIds: string[],
  callback: (presenceMap: Map<string, UserPresence>) => void,
): Unsubscribe {
  if (userIds.length === 0) {
    callback(new Map());
    return () => {};
  }

  const presenceRef = collection(db, PRESENCE_COLLECTION);
  const q = query(presenceRef, where('userId', 'in', userIds.slice(0, 10))); // Firestore 'in' limit is 10

  return onSnapshot(q, (snapshot) => {
    const presenceMap = new Map<string, UserPresence>();

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      presenceMap.set(doc.id, {
        userId: data.userId,
        online: data.online || false,
        lastSeen: data.lastSeen instanceof Timestamp ? data.lastSeen.toDate() : new Date(),
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
      });
    });

    callback(presenceMap);
  });
}

/**
 * Get user presence (one-time fetch)
 */
export async function getUserPresence(userId: string): Promise<UserPresence | null> {
  const presenceRef = doc(db, PRESENCE_COLLECTION, userId);
  const snapshot = await getDocs(collection(db, PRESENCE_COLLECTION));

  const userDoc = snapshot.docs.find((d) => d.id === userId);
  if (!userDoc?.exists()) {
    return null;
  }

  const data = userDoc.data();
  return {
    userId: data.userId,
    online: data.online || false,
    lastSeen: data.lastSeen instanceof Timestamp ? data.lastSeen.toDate() : new Date(),
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
  };
}

/**
 * Initialize presence tracking for current user
 * This sets up listeners for page visibility and connection status
 */
export function initializePresenceTracking(userId: string): () => void {
  // Set user online immediately
  setUserOnline(userId);

  // Handle visibility change
  const handleVisibilityChange = () => {
    if (document.hidden) {
      setUserOffline(userId);
    } else {
      setUserOnline(userId);
    }
  };

  // Handle page unload
  const handleBeforeUnload = () => {
    setUserOffline(userId);
  };

  // Update presence every 5 minutes to keep it fresh
  const presenceInterval = setInterval(
    () => {
      if (!document.hidden) {
        setUserOnline(userId);
      }
    },
    5 * 60 * 1000,
  ); // 5 minutes

  // Add event listeners
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('beforeunload', handleBeforeUnload);

  // Cleanup function
  return () => {
    clearInterval(presenceInterval);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    setUserOffline(userId);
  };
}

/**
 * Format last seen time for display
 */
export function formatLastSeen(lastSeen: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) {
    return 'Active now';
  } else if (diffMins < 60) {
    return `Active ${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `Active ${diffHours}h ago`;
  } else if (diffDays < 7) {
    return `Active ${diffDays}d ago`;
  } else {
    return `Active ${lastSeen.toLocaleDateString()}`;
  }
}
