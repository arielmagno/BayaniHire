import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { captureException } from './monitoring';

admin.initializeApp();

// Server-authoritative payment granting (P0-4). Handler runs at request time,
// after initializeApp() above, so admin.firestore() is ready.
export { paymongoWebhook } from './paymongoWebhook';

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

/**
 * Waitlist admin endpoint (pre-launch marketing site).
 *
 * Verifies a PIN + security answer SERVER-SIDE, then reads/manages the
 * `waitlist` collection via the Admin SDK (bypasses security rules). The correct
 * secret never ships in the website bundle.
 *
 * POST JSON: { action: 'list'|'delete'|'markNotified', pin, questionId, answer, id?, notified? }
 *
 * Credentials live in Secret Manager (never in code or the client bundle). Set them once:
 *   firebase functions:secrets:set ADMIN_PIN       # e.g. 147600
 *   firebase functions:secrets:set ADMIN_ANSWER    # e.g. Banilad  (compared case-insensitively)
 * For the emulator, add ADMIN_PIN / ADMIN_ANSWER to functions/.secret.local instead.
 */
const ADMIN_QUESTION_ID = 'childhood_brgy';
const ADMIN_PIN = defineSecret('ADMIN_PIN');
const ADMIN_ANSWER = defineSecret('ADMIN_ANSWER');

export const waitlistAdmin = onRequest(
  { region: REGION, cors: true, secrets: [ADMIN_PIN, ADMIN_ANSWER] },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const pin = String(body.pin ?? '').trim();
    const questionId = String(body.questionId ?? '');
    const answer = String(body.answer ?? '').trim().toLowerCase();

    const authed =
      pin === ADMIN_PIN.value() &&
      questionId === ADMIN_QUESTION_ID &&
      answer === ADMIN_ANSWER.value().trim().toLowerCase();
    if (!authed) {
      // Small delay to slow brute-force attempts.
      await new Promise((r) => setTimeout(r, 600));
      res.status(401).json({ ok: false, error: 'Access denied. Check your PIN and security answer.' });
      return;
    }

    const db = admin.firestore();
    const action = String(body.action ?? 'list');

    try {
      if (action === 'delete' && body.id) {
        await db.collection('waitlist').doc(String(body.id)).delete();
      } else if (action === 'markNotified' && body.id) {
        await db.collection('waitlist').doc(String(body.id)).update({ notified: !!body.notified });
      } else if (
        (action === 'deleteMany' || action === 'markNotifiedMany') &&
        Array.isArray(body.ids)
      ) {
        // Batched bulk ops (chunked at 500 — Firestore's per-batch write cap).
        const ids = (body.ids as unknown[]).map(String).filter(Boolean).slice(0, 5000);
        const notified = !!body.notified;
        for (let i = 0; i < ids.length; i += 500) {
          const batch = db.batch();
          for (const id of ids.slice(i, i + 500)) {
            const ref = db.collection('waitlist').doc(id);
            if (action === 'deleteMany') batch.delete(ref);
            else batch.update(ref, { notified });
          }
          await batch.commit();
        }
      }

      const snap = await db.collection('waitlist').orderBy('createdAt', 'desc').get();
      const entries = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        const createdAt =
          ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString() : new Date().toISOString();
        return {
          id: d.id,
          name: data.name ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          city: data.city ?? '',
          role: data.role ?? '',
          skills: data.skills ?? [],
          experience: data.experience ?? '',
          serviceArea: data.serviceArea ?? '',
          hiringNeeds: data.hiringNeeds ?? [],
          status: data.status ?? 'pending',
          notified: !!data.notified,
          createdAt,
          synced: true,
        };
      });
      res.status(200).json({ ok: true, entries });
    } catch (err) {
      await captureException(err, { fn: 'waitlistAdmin' });
      res.status(500).json({ ok: false, error: 'Server error reading waitlist.' });
    }
  },
);
