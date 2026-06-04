/**
 * Work Thread API
 * Operational work threads tied to specific bookings
 * Separate from relationship messaging conversations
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
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firestore';
import type {
  ActiveWorkSummary,
  CheckInEvidence,
  ProgressUpdate,
  WorkThread,
  WorkThreadEvent,
  WorkThreadEventType,
  WorkThreadStatus,
} from '../types/workThread';
import { logger } from '../utils/logger';
import { db } from './firebase';

const WORK_THREADS_COLLECTION = COLLECTIONS.WORK_THREADS;
const WORK_THREAD_EVENTS_COLLECTION = COLLECTIONS.WORK_THREAD_EVENTS;
const WORK_THREAD_MESSAGES_COLLECTION = COLLECTIONS.WORK_THREAD_MESSAGES;

/**
 * Create a work thread when booking is confirmed
 */
export async function createWorkThread(
  bookingId: string,
  clientId: string,
  workerId: string,
  jobTitle?: string,
  jobLocation?: string,
  conversationId?: string,
): Promise<string> {
  const workThreadData: Omit<WorkThread, 'id'> = {
    bookingId,
    clientId,
    workerId,
    status: 'active',
    progressUpdates: [],
    jobTitle,
    jobLocation,
    conversationId,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };

  const workThreadRef = await addDoc(collection(db, WORK_THREADS_COLLECTION), {
    ...workThreadData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Create initial system event
  await addWorkThreadEvent(workThreadRef.id, 'thread_created', 'system', {
    systemGenerated: true,
    text: 'Work thread created',
  });

  logger.info('[WorkThread] Created', { workThreadId: workThreadRef.id, bookingId });
  return workThreadRef.id;
}

/**
 * Get work thread by booking ID
 */
export async function getWorkThreadByBookingId(bookingId: string): Promise<WorkThread | null> {
  const q = query(collection(db, WORK_THREADS_COLLECTION), where('bookingId', '==', bookingId));

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];
  return parseWorkThread(doc.id, doc.data());
}

/**
 * Get active work thread between client and worker
 */
export async function getActiveWorkThread(
  clientId: string,
  workerId: string,
): Promise<WorkThread | null> {
  const q = query(
    collection(db, WORK_THREADS_COLLECTION),
    where('clientId', '==', clientId),
    where('workerId', '==', workerId),
    where('status', '==', 'active'),
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  // Return most recent if multiple (shouldn't happen but handle gracefully)
  const sorted = snapshot.docs.sort((a, b) => {
    const aTime = a.data().createdAt?.toMillis() || 0;
    const bTime = b.data().createdAt?.toMillis() || 0;
    return bTime - aTime;
  });

  return parseWorkThread(sorted[0].id, sorted[0].data());
}

/**
 * Subscribe to work thread updates
 */
export function subscribeToWorkThread(
  workThreadId: string,
  callback: (workThread: WorkThread | null) => void,
): Unsubscribe {
  const workThreadRef = doc(db, WORK_THREADS_COLLECTION, workThreadId);

  return onSnapshot(
    workThreadRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }

      const workThread = parseWorkThread(snapshot.id, snapshot.data());
      callback(workThread);
    },
    (error) => {
      logger.error('[WorkThread] Subscription error', { workThreadId, error });
      callback(null);
    },
  );
}

/**
 * Subscribe to work thread events
 */
export function subscribeToWorkThreadEvents(
  workThreadId: string,
  callback: (events: WorkThreadEvent[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, WORK_THREAD_EVENTS_COLLECTION),
    where('workThreadId', '==', workThreadId),
    orderBy('timestamp', 'asc'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const events = snapshot.docs
        .map((doc) => parseWorkThreadEvent(doc.id, doc.data()))
        .filter((e): e is WorkThreadEvent => e !== null);

      callback(events);
    },
    (error) => {
      logger.error('[WorkThread] Events subscription error', { workThreadId, error });
      callback([]);
    },
  );
}

/**
 * Add work thread event
 */
export async function addWorkThreadEvent(
  workThreadId: string,
  eventType: WorkThreadEventType,
  userId: string,
  metadata?: {
    checkInEvidence?: CheckInEvidence;
    progressUpdate?: ProgressUpdate;
    issueDescription?: string;
    systemGenerated?: boolean;
    text?: string;
  },
): Promise<string> {
  const eventData = {
    workThreadId,
    type: eventType,
    userId,
    timestamp: serverTimestamp(),
    metadata: metadata || {},
    text: metadata?.text || generateEventText(eventType),
  };

  const eventRef = await addDoc(collection(db, WORK_THREAD_EVENTS_COLLECTION), eventData);

  // Update work thread timestamp
  await updateDoc(doc(db, WORK_THREADS_COLLECTION, workThreadId), {
    updatedAt: serverTimestamp(),
  });

  logger.info('[WorkThread] Event added', { workThreadId, eventType, eventId: eventRef.id });
  return eventRef.id;
}

/**
 * Update work thread status
 */
export async function updateWorkThreadStatus(
  workThreadId: string,
  status: WorkThreadStatus,
  userId: string,
): Promise<void> {
  await updateDoc(doc(db, WORK_THREADS_COLLECTION, workThreadId), {
    status,
    updatedAt: serverTimestamp(),
  });

  // Add status change event
  let eventType: WorkThreadEventType = 'work_completed';
  if (status === 'cancelled') eventType = 'work_completed'; // Use same for now
  if (status === 'disputed') eventType = 'issue_reported';

  await addWorkThreadEvent(workThreadId, eventType, userId, {
    systemGenerated: true,
    text: `Work thread ${status}`,
  });

  logger.info('[WorkThread] Status updated', { workThreadId, status });
}

/**
 * Record check-in evidence
 */
export async function recordCheckInEvidence(
  workThreadId: string,
  evidence: CheckInEvidence,
): Promise<void> {
  await updateDoc(doc(db, WORK_THREADS_COLLECTION, workThreadId), {
    checkInEvidence: evidence,
    checkInStartedAt: evidence.verifiedAt,
    updatedAt: serverTimestamp(),
  });

  await addWorkThreadEvent(workThreadId, 'check_in_verified', evidence.verifiedBy, {
    checkInEvidence: evidence,
    systemGenerated: false,
    text: `Check-in verified via ${evidence.method.toUpperCase()}`,
  });

  logger.info('[WorkThread] Check-in recorded', { workThreadId, method: evidence.method });
}

/**
 * Record work started
 */
export async function recordWorkStarted(workThreadId: string, userId: string): Promise<void> {
  await updateDoc(doc(db, WORK_THREADS_COLLECTION, workThreadId), {
    workStartedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await addWorkThreadEvent(workThreadId, 'work_started', userId, {
    systemGenerated: true,
    text: 'Work started',
  });

  logger.info('[WorkThread] Work started', { workThreadId });
}

/**
 * Add progress update
 */
export async function addProgressUpdate(
  workThreadId: string,
  update: Omit<ProgressUpdate, 'id' | 'timestamp'>,
): Promise<string> {
  const progressUpdate: ProgressUpdate = {
    ...update,
    id: doc(collection(db, '_temp')).id, // Generate ID
    timestamp: Timestamp.now(),
  };

  const workThreadRef = doc(db, WORK_THREADS_COLLECTION, workThreadId);
  const workThreadSnap = await getDoc(workThreadRef);

  if (!workThreadSnap.exists()) {
    throw new Error('Work thread not found');
  }

  const currentUpdates = workThreadSnap.data().progressUpdates || [];

  await updateDoc(workThreadRef, {
    progressUpdates: [...currentUpdates, progressUpdate],
    updatedAt: serverTimestamp(),
  });

  await addWorkThreadEvent(workThreadId, 'progress_update', update.userId, {
    progressUpdate,
    systemGenerated: false,
    text: update.text || 'Progress update',
  });

  logger.info('[WorkThread] Progress update added', { workThreadId, updateId: progressUpdate.id });
  return progressUpdate.id;
}

/**
 * Record work completion
 */
export async function recordWorkCompleted(workThreadId: string, userId: string): Promise<void> {
  await updateDoc(doc(db, WORK_THREADS_COLLECTION, workThreadId), {
    status: 'completed',
    workCompletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await addWorkThreadEvent(workThreadId, 'work_completed', userId, {
    systemGenerated: true,
    text: 'Work completed',
  });

  logger.info('[WorkThread] Work completed', { workThreadId });
}

/**
 * Get active work summary for banner display
 */
export async function getActiveWorkSummary(
  clientId: string,
  workerId: string,
): Promise<ActiveWorkSummary | null> {
  const workThread = await getActiveWorkThread(clientId, workerId);

  if (!workThread) {
    return null;
  }

  return {
    workThreadId: workThread.id,
    bookingId: workThread.bookingId,
    status: workThread.status,
    jobTitle: workThread.jobTitle,
    startedAt: workThread.workStartedAt?.toDate(),
    lastActivity: workThread.updatedAt.toDate(),
  };
}

/**
 * Subscribe to active work summary for banner display.
 * Keeps relationship chat in sync as soon as a booking/work thread is created.
 */
export function subscribeToActiveWorkSummary(
  clientId: string,
  workerId: string,
  callback: (summary: ActiveWorkSummary | null) => void,
): Unsubscribe {
  const q = query(
    collection(db, WORK_THREADS_COLLECTION),
    where('clientId', '==', clientId),
    where('workerId', '==', workerId),
    where('status', '==', 'active'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback(null);
        return;
      }

      const sorted = snapshot.docs
        .map((doc) => parseWorkThread(doc.id, doc.data()))
        .filter((thread): thread is WorkThread => thread !== null)
        .sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() ?? 0;
          const bTime = b.createdAt?.toMillis?.() ?? 0;
          return bTime - aTime;
        });

      const workThread = sorted[0] ?? null;
      if (!workThread) {
        callback(null);
        return;
      }

      callback({
        workThreadId: workThread.id,
        bookingId: workThread.bookingId,
        status: workThread.status,
        jobTitle: workThread.jobTitle,
        startedAt: workThread.workStartedAt?.toDate(),
        lastActivity: workThread.updatedAt.toDate(),
      });
    },
    (error) => {
      logger.error('[WorkThread] Active summary subscription error', {
        clientId,
        workerId,
        error,
      });
      callback(null);
    },
  );
}

// Helper functions

function parseWorkThread(id: string, data: any): WorkThread | null {
  if (!data.bookingId || !data.clientId || !data.workerId) {
    return null;
  }

  return {
    id,
    bookingId: data.bookingId,
    clientId: data.clientId,
    workerId: data.workerId,
    status: data.status || 'active',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : Timestamp.now(),
    checkInStartedAt:
      data.checkInStartedAt instanceof Timestamp ? data.checkInStartedAt : undefined,
    workStartedAt: data.workStartedAt instanceof Timestamp ? data.workStartedAt : undefined,
    workCompletedAt: data.workCompletedAt instanceof Timestamp ? data.workCompletedAt : undefined,
    checkInEvidence: data.checkInEvidence,
    checkInAttempts: data.checkInAttempts || 0,
    progressUpdates: Array.isArray(data.progressUpdates) ? data.progressUpdates : [],
    jobTitle: data.jobTitle,
    jobLocation: data.jobLocation,
    conversationId: data.conversationId,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : Timestamp.now(),
  };
}

function parseWorkThreadEvent(id: string, data: any): WorkThreadEvent | null {
  if (!data.workThreadId || !data.type || !data.userId) {
    return null;
  }

  return {
    id,
    workThreadId: data.workThreadId,
    type: data.type,
    timestamp: data.timestamp instanceof Timestamp ? data.timestamp : Timestamp.now(),
    userId: data.userId,
    metadata: data.metadata,
    text: data.text,
  };
}

function generateEventText(eventType: WorkThreadEventType): string {
  const eventTexts: Record<WorkThreadEventType, string> = {
    thread_created: 'Work thread created',
    check_in_pending: 'Check-in pending',
    check_in_verified: 'Check-in verified',
    check_in_failed: 'Check-in failed',
    work_started: 'Work started',
    progress_update: 'Progress update',
    issue_reported: 'Issue reported',
    work_paused: 'Work paused',
    work_resumed: 'Work resumed',
    work_completed: 'Work completed',
    completion_acknowledged: 'Completion acknowledged',
  };

  return eventTexts[eventType] || 'Event recorded';
}
