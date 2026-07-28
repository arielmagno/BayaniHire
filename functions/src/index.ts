import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';

admin.initializeApp();

const REGION = 'asia-southeast1';

async function fetchDisplayName(uid: string): Promise<string> {
  const db = admin.firestore();
  const profileSnap = await db.doc(`profiles/${uid}`).get();
  const profile = profileSnap.data();
  if (profile) {
    const displayName = profile.displayName;
    const name = profile.name;
    if (typeof displayName === 'string' && displayName.trim().length > 0) return displayName.trim();
    if (typeof name === 'string' && name.trim().length > 0) return name.trim();
  }

  // Fallback: users is write-canonical during Phase 1
  const userSnap = await db.doc(`users/${uid}`).get();
  const user = userSnap.data();
  if (user) {
    const displayName = user.displayName;
    const name = user.name;
    if (typeof displayName === 'string' && displayName.trim().length > 0) return displayName.trim();
    if (typeof name === 'string' && name.trim().length > 0) return name.trim();
  }

  return 'User';
}

async function sendMulticastToUser(
  userId: string,
  title: string,
  body: string,
  data: Record<string, string>,
): Promise<void> {
  const doc = await admin.firestore().doc(`pushTokens/${userId}`).get();
  const raw = doc.data()?.tokens;
  const tokens = Array.isArray(raw) ? raw.filter((t): t is string => typeof t === 'string' && t.length > 0) : [];
  if (tokens.length === 0) {
    logger.info('No FCM tokens for user', { userId });
    return;
  }

  const res = await admin.messaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data,
    webpush: {
      fcmOptions: { link: '/' },
    },
  });

  logger.info('FCM booking push', {
    userId,
    success: res.successCount,
    failure: res.failureCount,
  });
}

export const onBookingCreatedNotify = onDocumentCreated(
  { document: 'bookings/{bookingId}', region: REGION },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const d = snap.data();
    const workerId = d.workerId as string | undefined;
    const clientId = d.clientId as string | undefined;
    const status = d.status as string | undefined;
    if (!workerId || !clientId) return;
    if (status && status !== 'pending_worker' && status !== 'pending') return;

    let hirerLabel = 'Employer';
    try {
      hirerLabel = await fetchDisplayName(clientId);
    } catch {
      /* ignore */
    }

    await sendMulticastToUser(
      workerId,
      'Bagong booking request',
      `${hirerLabel} nagpadala ng booking. Buksan ang BayaniHire.`,
      {
        bookingId: snap.id,
        event: 'booking_created',
      },
    );
  },
);

export const onBookingUpdatedNotify = onDocumentUpdated(
  { document: 'bookings/{bookingId}', region: REGION },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;
    if (before.status === after.status) return;
    const next = after.status as string;
    if (!['confirmed', 'declined', 'changes_requested'].includes(next)) return;
    const clientId = after.clientId as string | undefined;
    const workerUid = after.workerId as string | undefined;
    if (!clientId || !workerUid) return;

    let workerLabel = 'Manggagawa';
    try {
      workerLabel = await fetchDisplayName(workerUid);
    } catch {
      /* ignore */
    }

    let title = 'Update sa booking';
    let body = 'May update sa iyong booking.';
    if (next === 'confirmed') {
      title = 'Booking tinanggap';
      body = `${workerLabel} tinanggap ang booking mo.`;
    } else if (next === 'declined') {
      title = 'Booking tinanggihan';
      body = `${workerLabel} tinanggihan ang booking.`;
    } else {
      title = 'Humiling ng binago';
      body = `${workerLabel} humiling ng pagbabago sa booking.`;
    }

    await sendMulticastToUser(clientId, title, body, {
      bookingId: event.params.bookingId,
      event: `booking_${next}`,
    });
  },
);

/**
 * Phase 1 stubs — real callables land with Phase 2 transaction loop.
 * Kept here so deploy targets and IAM can be reserved without client coupling yet.
 */
export const marketplaceFoundationHealth = onDocumentCreated(
  { document: 'migrations/{migrationId}', region: REGION },
  async (event) => {
    logger.info('Marketplace migration document observed', {
      migrationId: event.params.migrationId,
      data: event.data?.data() ?? null,
    });
  },
);
