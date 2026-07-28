import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';

export type NotificationType =
  | 'message'
  | 'job_application'
  | 'application_status'
  | 'skill_interest'
  | 'job_invitation'
  | 'invitation_response'
  | 'application_update'
  | 'worker_interest'
  | 'community_referral'
  | 'emergency_broadcast';

export type NotificationTargetScreen =
  | 'chat'
  | 'job-detail'
  | 'worker-job-detail'
  | 'skill-interest-inbox'
  | 'job-invitations'
  | 'sent-invitations'
  | 'community-referrals';

export interface NotificationMetadata {
  conversationId?: string;
  applicationId?: string;
  jobId?: string;
  bookingId?: string;
  senderId?: string;
  senderName?: string;
  offeringId?: string;
  invitationId?: string;
  invitationStatus?: 'pending' | 'accepted' | 'declined' | 'expired';
  referralId?: string;
  targetScreen?: NotificationTargetScreen;
}

export interface InAppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: any;
  metadata: NotificationMetadata;
}

/**
 * Subscribe to the user's notifications in real-time
 */
export function subscribeToNotifications(
  userId: string,
  callback: (notifications: InAppNotification[]) => void,
): Unsubscribe {
  const notificationsRef = collection(db, 'notifications');
  const q = query(
    notificationsRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: InAppNotification[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          userId: data.userId,
          type: data.type,
          title: data.title,
          body: data.body,
          isRead: data.isRead || false,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          metadata: data.metadata || {},
        } as InAppNotification);
      });
      callback(list);
    },
    (error) => {
      console.error('❌ Error listening to notifications:', error);
      callback([]);
    },
  );
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const ref = doc(db, 'notifications', notificationId);
  await updateDoc(ref, {
    isRead: true,
  });
}

/**
 * Mark all unread notifications as read
 */
export async function markAllNotificationsAsRead(
  userId: string,
  notifications: InAppNotification[],
): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  await Promise.all(
    unread.map((n) => updateDoc(doc(db, 'notifications', n.id), { isRead: true })),
  );
}

/**
 * Create a new notification doc in Firestore
 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  metadata: NotificationMetadata,
): Promise<string> {
  const notificationsRef = collection(db, 'notifications');
  const docRef = await addDoc(notificationsRef, {
    userId,
    type,
    title,
    body,
    isRead: false,
    createdAt: serverTimestamp(),
    metadata,
  });
  return docRef.id;
}
