/**
 * Phase 2 transaction loop — direct payment confirmation, cancellation,
 * and agreed-proposal attachment on the canonical booking/work order.
 *
 * Product decisions:
 * - Payments stay party-to-party (GCash/Maya/cash/bank); we only track confirmation.
 * - Cancellation stores a clear outcome (cancelled | reopened); reassignment is
 *   manual via discovery (no auto-assign in this release).
 * - Emergency broadcast and geohash discovery remain deferred / hidden.
 */

import {
  doc,
  getDoc,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { COLLECTIONS } from '../constants/firestore';
import type {
  AgreedProposal,
  PaymentConfirmation,
  PaymentMethodPreference,
} from '../types/workOrder';
import { logger } from '../utils/logger';
import {
  fetchBooking,
  getLatestBookingBetweenUsers,
  parseBookingRecord,
  type BookingRecord,
  type BookingStatus,
} from './bookingAPI';
import { reconcilePublicBookingSnapshot } from './bookingPublicSnapshot';
import { db, storage } from './firebase';
import { compressImageFileToMaxBytes, STORAGE_IMAGE_MAX_BYTES } from './imageCompress';
import { createNotification } from './notificationAPI';
import { reportUser } from './safetyFeatures';

const CANCELABLE: BookingStatus[] = [
  'pending_worker',
  'pending',
  'confirmed',
  'check_in_pending',
  'in_progress',
  'changes_requested',
];

export function paymentStatusOf(booking: BookingRecord): PaymentConfirmation['status'] {
  return booking.paymentConfirmation?.status ?? 'none';
}

/** Public/mutual review unlocks after provider confirms payment, or cash marked paid. */
export function canLeavePublicReview(booking: BookingRecord): boolean {
  if (booking.status !== 'completed') return false;
  const pay = booking.paymentConfirmation;
  if (!pay || pay.status === 'none') {
    // Legacy completed bookings without payment tracking stay reviewable.
    return true;
  }
  if (pay.status === 'provider_confirmed') return true;
  if (pay.status === 'paid' && pay.method === 'cash') return true;
  if (pay.status === 'disputed') return false;
  return false;
}

export function needsPaymentConfirmation(booking: BookingRecord): boolean {
  if (booking.status !== 'completed') return false;
  const status = paymentStatusOf(booking);
  return status === 'none' || status === 'requested' || status === 'paid';
}

export async function attachAgreedProposalFromRateOffer(args: {
  actorId: string;
  peerId: string;
  amount: number;
  rateUnit?: AgreedProposal['rateUnit'];
  scope?: string;
}): Promise<BookingRecord | null> {
  const amount = args.amount;
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const booking = await getLatestBookingBetweenUsers(args.actorId, args.peerId);
  if (!booking?.id) return null;

  const openStatuses: BookingStatus[] = [
    'pending_worker',
    'pending',
    'confirmed',
    'check_in_pending',
    'in_progress',
    'changes_requested',
  ];
  if (!openStatuses.includes(booking.status)) return null;

  const rateUnit = args.rateUnit ?? 'negotiable';
  const proposal: AgreedProposal = {
    version: (booking.agreedProposal?.version ?? 0) + 1,
    scope: (args.scope ?? booking.scopeOfWork ?? booking.description ?? 'Agreed in chat').slice(
      0,
      2000,
    ),
    rate: amount,
    rateUnit,
    total: amount,
    acceptedAt: Timestamp.now(),
    acceptedBy: args.actorId,
  };

  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, booking.id), {
    agreedProposal: proposal,
    totalSnapshot: amount,
    hourlyRateSnapshot:
      rateUnit === 'hr' ? amount : booking.hourlyRateSnapshot > 0 ? booking.hourlyRateSnapshot : amount,
    progress: { stage: 'negotiating', updatedAt: Timestamp.now(), note: 'Rate offer accepted' },
    updatedAt: serverTimestamp(),
  });

  return fetchBooking(booking.id);
}

export async function clientRequestPayment(args: {
  bookingId: string;
  clientId: string;
  method: PaymentMethodPreference;
  note?: string;
}): Promise<BookingRecord> {
  const booking = await requireBookingParty(args.bookingId, args.clientId, 'client');
  if (booking.status !== 'completed') {
    throw new Error('Huwag mag-request ng bayad hanggang completed ang trabaho.');
  }
  const status = paymentStatusOf(booking);
  if (status === 'provider_confirmed') {
    throw new Error('Nakumpirma na ang bayad.');
  }
  if (status === 'disputed') {
    throw new Error('May dispute pa. Ayusin muna bago mag-request ulit.');
  }

  const paymentConfirmation: PaymentConfirmation = {
    ...(booking.paymentConfirmation ?? { status: 'none' }),
    status: 'requested',
    method: args.method,
    requestedAt: Timestamp.now(),
    note: args.note?.trim().slice(0, 500) || undefined,
  };

  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId), {
    paymentConfirmation,
    updatedAt: serverTimestamp(),
  });

  await notifyPeer({
    toUserId: booking.workerId,
    fromUserId: args.clientId,
    bookingId: args.bookingId,
    title: 'Bayad requested',
    body: `Hinihingi ang bayad via ${methodLabel(args.method)}. Tingnan ang booking.`,
  });

  return (await fetchBooking(args.bookingId))!;
}

export async function clientMarkPaymentPaid(args: {
  bookingId: string;
  clientId: string;
  method: PaymentMethodPreference;
  receiptFile?: File | null;
  note?: string;
}): Promise<BookingRecord> {
  const booking = await requireBookingParty(args.bookingId, args.clientId, 'client');
  if (booking.status !== 'completed') {
    throw new Error('Mark as paid only after the work is completed.');
  }

  let receiptURL = booking.paymentConfirmation?.receiptURL;
  if (args.receiptFile) {
    receiptURL = await uploadPaymentReceipt(args.clientId, args.bookingId, args.receiptFile);
  }

  const paymentConfirmation: PaymentConfirmation = {
    ...(booking.paymentConfirmation ?? { status: 'none' }),
    status: 'paid',
    method: args.method,
    paidAt: Timestamp.now(),
    requestedAt: booking.paymentConfirmation?.requestedAt ?? Timestamp.now(),
    receiptURL,
    note: args.note?.trim().slice(0, 500) || booking.paymentConfirmation?.note,
  };

  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId), {
    paymentConfirmation,
    updatedAt: serverTimestamp(),
  });

  await notifyPeer({
    toUserId: booking.workerId,
    fromUserId: args.clientId,
    bookingId: args.bookingId,
    title: 'Bayad na-mark as paid',
    body: `Sabi ng client bayad na via ${methodLabel(args.method)}. Pakiconfirm kung natanggap mo.`,
  });

  return (await fetchBooking(args.bookingId))!;
}

export async function providerConfirmPayment(args: {
  bookingId: string;
  workerId: string;
}): Promise<BookingRecord> {
  const booking = await requireBookingParty(args.bookingId, args.workerId, 'worker');
  const status = paymentStatusOf(booking);
  if (status !== 'paid' && status !== 'requested') {
    throw new Error('Walang bayad na pwedeng i-confirm.');
  }

  const paymentConfirmation: PaymentConfirmation = {
    ...(booking.paymentConfirmation ?? { status: 'none' }),
    status: 'provider_confirmed',
    providerConfirmedAt: Timestamp.now(),
    paidAt: booking.paymentConfirmation?.paidAt ?? Timestamp.now(),
  };

  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId), {
    paymentConfirmation,
    progress: { stage: 'completed', updatedAt: Timestamp.now(), note: 'Payment confirmed' },
    updatedAt: serverTimestamp(),
  });

  await notifyPeer({
    toUserId: booking.clientId,
    fromUserId: args.workerId,
    bookingId: args.bookingId,
    title: 'Bayad confirmed',
    body: 'Kino-confirm ng worker na natanggap ang bayad. Pwede nang mag-public review.',
  });

  return (await fetchBooking(args.bookingId))!;
}

export async function disputePayment(args: {
  bookingId: string;
  actorId: string;
  note: string;
}): Promise<BookingRecord> {
  const note = args.note.trim();
  if (note.length < 5) throw new Error('Ilagay ang dahilan ng dispute (min 5 characters).');

  const snap = await getDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId));
  if (!snap.exists()) throw new Error('Booking not found.');
  const booking = parseBookingRecord(snap.id, snap.data() as Record<string, unknown>);
  if (!booking) throw new Error('Invalid booking.');
  if (booking.clientId !== args.actorId && booking.workerId !== args.actorId) {
    throw new Error('Not a party to this booking.');
  }

  const paymentConfirmation: PaymentConfirmation = {
    ...(booking.paymentConfirmation ?? { status: 'none' }),
    status: 'disputed',
    disputedAt: Timestamp.now(),
    note: note.slice(0, 500),
  };

  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId), {
    paymentConfirmation,
    updatedAt: serverTimestamp(),
  });

  const peerId = booking.clientId === args.actorId ? booking.workerId : booking.clientId;
  await notifyPeer({
    toUserId: peerId,
    fromUserId: args.actorId,
    bookingId: args.bookingId,
    title: 'Payment dispute',
    body: 'May dispute sa bayad. Usap sa chat para ayusin.',
  });

  // P0-5: route the dispute to admins via the reports collection so it's
  // reviewable (not just a peer notification). Non-fatal if it fails — the
  // dispute state + peer notice are already persisted above.
  try {
    await reportUser(
      args.actorId,
      peerId,
      'other',
      `[Payment dispute] Booking ${args.bookingId}: ${note.slice(0, 400)}`,
    );
  } catch (err) {
    logger.error('Failed to file dispute report for admin review', err);
  }

  return (await fetchBooking(args.bookingId))!;
}

export async function cancelBooking(args: {
  bookingId: string;
  actorId: string;
  reason: string;
  outcome?: 'cancelled' | 'reopened';
}): Promise<BookingRecord> {
  const reason = args.reason.trim();
  if (reason.length < 5) throw new Error('Ilagay ang dahilan (min 5 characters).');
  if (reason.length > 500) throw new Error('Masyadong mahaba ang dahilan.');

  const snap = await getDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId));
  if (!snap.exists()) throw new Error('Booking not found.');
  const data = snap.data() as Record<string, unknown>;
  const booking = parseBookingRecord(snap.id, data);
  if (!booking) throw new Error('Invalid booking.');
  if (booking.clientId !== args.actorId && booking.workerId !== args.actorId) {
    throw new Error('Not a party to this booking.');
  }
  if (!CANCELABLE.includes(booking.status)) {
    throw new Error('Hindi na pwedeng i-cancel ang booking na ito.');
  }

  const outcome = args.outcome ?? 'cancelled';
  await updateDoc(doc(db, COLLECTIONS.BOOKINGS, args.bookingId), {
    status: 'cancelled' as BookingStatus,
    cancellation: {
      cancelledAt: Timestamp.now(),
      cancelledBy: args.actorId,
      reason: reason.slice(0, 500),
      outcome,
    },
    progress: {
      stage: outcome === 'reopened' ? 'reassigned' : 'cancelled',
      updatedAt: Timestamp.now(),
      note: reason.slice(0, 200),
    },
    updatedAt: serverTimestamp(),
  });

  const peerId = booking.clientId === args.actorId ? booking.workerId : booking.clientId;
  await notifyPeer({
    toUserId: peerId,
    fromUserId: args.actorId,
    bookingId: args.bookingId,
    title: outcome === 'reopened' ? 'Booking cancelled — looking again' : 'Booking cancelled',
    body:
      outcome === 'reopened'
        ? `Kinansela at maghahanap ulit ng worker. Dahilan: ${reason.slice(0, 80)}`
        : `Kinansela ang booking. Dahilan: ${reason.slice(0, 80)}`,
  });

  const refreshed = await fetchBooking(args.bookingId);
  await reconcilePublicBookingSnapshot(args.bookingId, refreshed);
  return refreshed!;
}

export function methodLabel(method: PaymentMethodPreference): string {
  switch (method) {
    case 'gcash':
      return 'GCash';
    case 'maya':
      return 'Maya';
    case 'cash':
      return 'Cash';
    case 'bank':
      return 'Bank transfer';
    default:
      return 'Other';
  }
}

async function uploadPaymentReceipt(
  userId: string,
  bookingId: string,
  file: File,
): Promise<string> {
  const compressed = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
  const path = `bookingReceipts/${userId}/${bookingId}_${Date.now()}.jpg`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, compressed);
  return getDownloadURL(storageRef);
}

async function requireBookingParty(
  bookingId: string,
  userId: string,
  role: 'client' | 'worker',
): Promise<BookingRecord> {
  const snap: DocumentSnapshot = await getDoc(doc(db, COLLECTIONS.BOOKINGS, bookingId));
  if (!snap.exists()) throw new Error('Booking not found.');
  const booking = parseBookingRecord(snap.id, snap.data() as Record<string, unknown>);
  if (!booking) throw new Error('Invalid booking.');
  if (role === 'client' && booking.clientId !== userId) {
    throw new Error('Only the client can do this.');
  }
  if (role === 'worker' && booking.workerId !== userId) {
    throw new Error('Only the worker can do this.');
  }
  return booking;
}

async function notifyPeer(args: {
  toUserId: string;
  fromUserId: string;
  bookingId: string;
  title: string;
  body: string;
}): Promise<void> {
  try {
    await createNotification(args.toUserId, 'application_status', args.title, args.body, {
      bookingId: args.bookingId,
      senderId: args.fromUserId,
      targetScreen: 'worker-job-detail',
    });
  } catch (err) {
    logger.warn('[bookingTransaction] notify failed', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
