/**
 * Client bookings (employer → worker). Persists to Firestore `bookings` collection.
 */
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { COLLECTIONS } from '../constants/firestore';
import type { UserProfile } from '../types/matching';
import { logger } from '../utils/logger';
import type { BookingPricingMode } from './bookingPricing';
import { computeDurationHours, estimateBookingTotal } from './bookingPricing';
import { reconcilePublicBookingSnapshot } from './bookingPublicSnapshot';
import { db, storage } from './firebase';
import { compressImageFileToMaxBytes, STORAGE_IMAGE_MAX_BYTES } from './imageCompress';
import { createWorkThread } from './workThreadAPI';

export type BookingStatus =
  | 'pending_worker'
  | 'pending'
  | 'confirmed'
  | 'check_in_pending'
  | 'in_progress'
  | 'cancelled'
  | 'completed'
  | 'declined'
  | 'changes_requested';

export interface BookingRecord {
  id?: string;
  clientId: string;
  workerId: string;
  jobTitle?: string;
  scopeOfWork?: string;
  jobId?: string;
  applicationId?: string;
  scheduledAt: Timestamp;
  durationHours: number;
  bookingDays: number;
  bookingDateKeys: string[];
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  description: string;
  location: string;
  attachmentPhotoURL?: string;
  locationLat?: number;
  locationLng?: number;
  timeSlotLabel: string;
  hourlyRateSnapshot: number;
  totalSnapshot: number;
  status: BookingStatus;
  workerMessage?: string;
  workThreadId?: string;
  checkInStartedAt?: Timestamp;
  jobStartedAt?: Timestamp;
  jobCompletedAt?: Timestamp;
  /** Employer-written when marking complete (optional on legacy rows). */
  completionFeedback?: string;
  /** 1–5 stars */
  completionRating?: number;
  wouldRehireWorker?: boolean;
  completionPhotoURLs?: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface BookingCompletionPayload {
  feedback: string;
  rating: number;
  wouldRehire: boolean;
  completionPhotoURLs?: string[];
}

export function parseBookingRecord(id: string, raw: Record<string, unknown>): BookingRecord | null {
  const clientId = raw.clientId;
  const workerId = raw.workerId;
  if (typeof clientId !== 'string' || typeof workerId !== 'string') return null;
  const scheduledAt = raw.scheduledAt;
  if (!(scheduledAt instanceof Timestamp)) return null;
  const createdAt = raw.createdAt instanceof Timestamp ? raw.createdAt : Timestamp.now();
  const updatedAt = raw.updatedAt instanceof Timestamp ? raw.updatedAt : Timestamp.now();
  const status =
    typeof raw.status === 'string' && raw.status.length > 0
      ? (raw.status as BookingStatus)
      : 'pending_worker';
  const bookingDateKeys = Array.isArray(raw.bookingDateKeys)
    ? raw.bookingDateKeys.filter((k): k is string => typeof k === 'string')
    : [];
  const pricingMode =
    raw.pricingMode === 'full_day' || raw.pricingMode === 'half_day' || raw.pricingMode === 'hourly'
      ? raw.pricingMode
      : 'full_day';
  const hoursPerSession =
    typeof raw.hoursPerSession === 'number' && Number.isFinite(raw.hoursPerSession)
      ? raw.hoursPerSession
      : 0;
  const bookingDaysRaw = raw.bookingDays;
  const bookingDays =
    typeof bookingDaysRaw === 'number' && Number.isFinite(bookingDaysRaw)
      ? Math.floor(bookingDaysRaw)
      : Math.max(1, bookingDateKeys.length);
  const durationRaw = raw.durationHours;
  const durationHours =
    typeof durationRaw === 'number' && Number.isFinite(durationRaw) ? durationRaw : 8 * bookingDays;
  return {
    id,
    clientId,
    workerId,
    jobTitle: typeof raw.jobTitle === 'string' ? raw.jobTitle : undefined,
    scopeOfWork: typeof raw.scopeOfWork === 'string' ? raw.scopeOfWork : undefined,
    jobId: typeof raw.jobId === 'string' ? raw.jobId : undefined,
    applicationId: typeof raw.applicationId === 'string' ? raw.applicationId : undefined,
    scheduledAt,
    durationHours,
    bookingDays,
    bookingDateKeys: bookingDateKeys.length > 0 ? bookingDateKeys : [],
    pricingMode,
    hoursPerSession,
    description: typeof raw.description === 'string' ? raw.description : '',
    location: typeof raw.location === 'string' ? raw.location : '',
    attachmentPhotoURL: typeof raw.attachmentPhotoURL === 'string' ? raw.attachmentPhotoURL : '',
    locationLat: typeof raw.locationLat === 'number' ? raw.locationLat : undefined,
    locationLng: typeof raw.locationLng === 'number' ? raw.locationLng : undefined,
    timeSlotLabel: typeof raw.timeSlotLabel === 'string' ? raw.timeSlotLabel : '',
    hourlyRateSnapshot:
      typeof raw.hourlyRateSnapshot === 'number' && Number.isFinite(raw.hourlyRateSnapshot)
        ? raw.hourlyRateSnapshot
        : 0,
    totalSnapshot:
      typeof raw.totalSnapshot === 'number' && Number.isFinite(raw.totalSnapshot)
        ? raw.totalSnapshot
        : 0,
    status,
    workerMessage: typeof raw.workerMessage === 'string' ? raw.workerMessage : '',
    workThreadId: typeof raw.workThreadId === 'string' ? raw.workThreadId : undefined,
    checkInStartedAt: raw.checkInStartedAt instanceof Timestamp ? raw.checkInStartedAt : undefined,
    jobStartedAt: raw.jobStartedAt instanceof Timestamp ? raw.jobStartedAt : undefined,
    jobCompletedAt: raw.jobCompletedAt instanceof Timestamp ? raw.jobCompletedAt : undefined,
    completionFeedback:
      typeof raw.completionFeedback === 'string' && raw.completionFeedback.trim().length > 0
        ? raw.completionFeedback
        : undefined,
    completionRating:
      typeof raw.completionRating === 'number' &&
      Number.isFinite(raw.completionRating) &&
      raw.completionRating >= 1 &&
      raw.completionRating <= 5
        ? Math.round(raw.completionRating)
        : undefined,
    wouldRehireWorker:
      typeof raw.wouldRehireWorker === 'boolean' ? raw.wouldRehireWorker : undefined,
    completionPhotoURLs: Array.isArray(raw.completionPhotoURLs)
      ? raw.completionPhotoURLs.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        )
      : undefined,
    createdAt,
    updatedAt,
  };
}

/** Employer/client can initiate a booking toward a freelancer/worker. */
export function canUserActAsClientForBooking(profile: UserProfile | null): boolean {
  if (!profile || profile.profileSetupDeferred === true) return false;
  return (
    profile.accountType === 'hiring-manager' || profile.type === 'client' || profile.type === 'both'
  );
}

export function isBookableWorkerProfile(worker: UserProfile): boolean {
  if (worker.profileSetupDeferred === true) return false;
  return worker.accountType === 'freelancer' || worker.type === 'worker' || worker.type === 'both';
}

export function assertBookingPartiesAllowed(client: UserProfile, worker: UserProfile): void {
  if (!canUserActAsClientForBooking(client)) {
    throw new Error('Only clients can book a worker. Complete your profile first if needed.');
  }
  if (!isBookableWorkerProfile(worker)) {
    throw new Error('This user is not available for booking.');
  }
  if (client.id === worker.id) {
    throw new Error('You cannot book yourself.');
  }
}

/** Parse strings like "2:00 PM" into hours on the given calendar day (local). */
export function applyTimeSlotToDate(date: Date, timeSlot: string): Date {
  const d = new Date(date.getTime());
  const trimmed = timeSlot.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    d.setHours(9, 0, 0, 0);
    return d;
  }
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const ap = match[3].toUpperCase();
  if (ap === 'PM' && h !== 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  d.setHours(h, m, 0, 0);
  return d;
}

export async function uploadBookingPhoto(userId: string, file: File): Promise<string> {
  const blob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
  const storageRef = ref(storage, `booking-photos/${userId}/${Date.now()}.jpg`);
  await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  return getDownloadURL(storageRef);
}

const BOOKING_DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export async function createBooking(args: {
  client: UserProfile;
  worker: UserProfile;
  bookingDateKeys: string[];
  date: Date;
  timeSlot: string;
  pricingMode: BookingPricingMode;
  hoursPerSession: number;
  description: string;
  location: string;
  attachmentPhotoURL?: string;
  locationLat?: number;
  locationLng?: number;
}): Promise<string> {
  assertBookingPartiesAllowed(args.client, args.worker);

  const uniqKeys = [...new Set(args.bookingDateKeys.map((k) => k.trim()))].sort();
  if (uniqKeys.length < 1 || uniqKeys.length > 14) {
    throw new Error('Select between 1 and 14 dates.');
  }
  for (const k of uniqKeys) {
    if (!BOOKING_DATE_KEY.test(k)) {
      throw new Error('One or more dates use an invalid format.');
    }
  }

  const bookingDaysRounded = uniqKeys.length;
  const hrs =
    args.pricingMode === 'hourly'
      ? Math.min(24, Math.max(0.5, args.hoursPerSession))
      : args.hoursPerSession;
  const durationHours = computeDurationHours(args.pricingMode, bookingDaysRounded, hrs);

  const rate =
    args.worker.hourlyRate ??
    (args.worker.dailyRate != null && args.worker.dailyRate > 0
      ? Math.round(args.worker.dailyRate / 8)
      : 0);
  const total = estimateBookingTotal(args.worker, args.pricingMode, bookingDaysRounded, hrs);

  const scheduledAt = applyTimeSlotToDate(args.date, args.timeSlot);

  const col = collection(db, COLLECTIONS.BOOKINGS);
  const attachment = args.attachmentPhotoURL?.trim() ?? '';
  const lat =
    args.locationLat != null && Number.isFinite(args.locationLat)
      ? args.locationLat
      : args.worker.location.lat;
  const lng =
    args.locationLng != null && Number.isFinite(args.locationLng)
      ? args.locationLng
      : args.worker.location.lng;

  const docRef = await addDoc(col, {
    clientId: args.client.id,
    workerId: args.worker.id,
    scheduledAt: Timestamp.fromDate(scheduledAt),
    durationHours,
    bookingDays: bookingDaysRounded,
    bookingDateKeys: uniqKeys,
    pricingMode: args.pricingMode,
    hoursPerSession: args.pricingMode === 'hourly' ? hrs : 0,
    description: args.description.trim(),
    location: args.location.trim(),
    attachmentPhotoURL: attachment,
    locationLat: lat,
    locationLng: lng,
    timeSlotLabel: args.timeSlot,
    hourlyRateSnapshot: rate,
    totalSnapshot: total,
    status: 'pending_worker' as BookingStatus,
    workerMessage: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  logger.info('Booking created', {
    bookingId: docRef.id,
    clientId: args.client.id,
    workerId: args.worker.id,
  });
  return docRef.id;
}

export function isIncomingBookingStatus(s: BookingStatus): boolean {
  return s === 'pending_worker' || s === 'pending';
}

export function subscribeWorkerIncomingBookings(
  workerId: string,
  onRows: (rows: BookingRecord[]) => void,
): Unsubscribe {
  const qRef = query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', workerId));
  return onSnapshot(
    qRef,
    (snap) => {
      const rows: BookingRecord[] = [];
      snap.forEach((d) => {
        const raw = d.data() as Record<string, unknown>;
        const rec = parseBookingRecord(d.id, raw);
        if (rec && isIncomingBookingStatus(rec.status)) rows.push(rec);
      });
      rows.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onRows(rows);
    },
    (err) => {
      logger.error('subscribeWorkerIncomingBookings', err);
      onRows([]);
    },
  );
}

export async function fetchBooking(bookingId: string): Promise<BookingRecord | null> {
  const ref = doc(db, COLLECTIONS.BOOKINGS, bookingId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return parseBookingRecord(snap.id, snap.data() as Record<string, unknown>);
}

/** One-shot load of completed bookings for earnings (worker query + client filter; no extra index). */
export async function fetchWorkerCompletedBookingsForEarnings(
  workerId: string,
): Promise<BookingRecord[]> {
  const qRef = query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', workerId));
  const snap = await getDocs(qRef);
  const rows: BookingRecord[] = [];
  snap.forEach((d) => {
    const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
    if (rec?.status === 'completed') rows.push(rec);
  });
  rows.sort((a, b) => {
    const tb = (b.jobCompletedAt ?? b.updatedAt)?.toMillis?.() ?? 0;
    const ta = (a.jobCompletedAt ?? a.updatedAt)?.toMillis?.() ?? 0;
    return tb - ta;
  });
  return rows;
}

/** Completed bookings where the user was the client (for manual spend / verify). */
export async function fetchClientCompletedBookingsForEarnings(
  clientId: string,
): Promise<BookingRecord[]> {
  const qRef = query(collection(db, COLLECTIONS.BOOKINGS), where('clientId', '==', clientId));
  const snap = await getDocs(qRef);
  const rows: BookingRecord[] = [];
  snap.forEach((d) => {
    const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
    if (rec?.status === 'completed') rows.push(rec);
  });
  rows.sort((a, b) => {
    const tb = (b.jobCompletedAt ?? b.updatedAt)?.toMillis?.() ?? 0;
    const ta = (a.jobCompletedAt ?? a.updatedAt)?.toMillis?.() ?? 0;
    return tb - ta;
  });
  return rows;
}

/**
 * Completed bookings for a worker (Firestore `bookings`). Client-side filter avoids extra indexes.
 */
export function subscribeWorkerCompletedBookings(
  workerId: string,
  onRows: (rows: BookingRecord[]) => void,
): Unsubscribe {
  const qRef = query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', workerId));
  return onSnapshot(
    qRef,
    (snap) => {
      const rows: BookingRecord[] = [];
      snap.forEach((d) => {
        const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
        if (rec?.status === 'completed') rows.push(rec);
      });
      rows.sort((a, b) => {
        const tb = (b.jobCompletedAt ?? b.updatedAt)?.toMillis?.() ?? 0;
        const ta = (a.jobCompletedAt ?? a.updatedAt)?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onRows(rows);
    },
    (err) => {
      logger.error('subscribeWorkerCompletedBookings', err);
      onRows([]);
    },
  );
}

/** All bookings for a worker (realtime). Client UI groups by status. */
export function subscribeWorkerAllBookings(
  workerId: string,
  onRows: (rows: BookingRecord[]) => void,
): Unsubscribe {
  const qRef = query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', workerId));
  return onSnapshot(
    qRef,
    (snap) => {
      const rows: BookingRecord[] = [];
      snap.forEach((d) => {
        const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
        if (rec) rows.push(rec);
      });
      rows.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      onRows(rows);
    },
    (err) => {
      logger.error('subscribeWorkerAllBookings', err);
      onRows([]);
    },
  );
}

/** Booking statuses that represent live/active work worth surfacing on the home dashboard. */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  'pending_worker',
  'pending',
  'confirmed',
  'check_in_pending',
  'in_progress',
  'changes_requested',
];

/**
 * Subscribe to all of a user's active bookings across BOTH roles (as worker and
 * as client). Runs two Firestore listeners and merges the results, de-duplicated
 * by booking id and sorted most-recently-updated first.
 */
export function subscribeUserActiveBookings(
  userId: string,
  onRows: (rows: BookingRecord[]) => void,
): Unsubscribe {
  const asWorker = new Map<string, BookingRecord>();
  const asClient = new Map<string, BookingRecord>();

  const emit = () => {
    const merged = new Map<string, BookingRecord>();
    for (const rec of asWorker.values()) if (rec.id) merged.set(rec.id, rec);
    for (const rec of asClient.values()) if (rec.id) merged.set(rec.id, rec);
    const rows = Array.from(merged.values())
      .filter((rec) => ACTIVE_BOOKING_STATUSES.includes(rec.status))
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
    onRows(rows);
  };

  const collect = (target: Map<string, BookingRecord>, label: string) =>
    (snap: import('firebase/firestore').QuerySnapshot) => {
      target.clear();
      snap.forEach((d) => {
        const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
        if (rec) target.set(d.id, rec);
      });
      emit();
      void label;
    };

  const unsubWorker = onSnapshot(
    query(collection(db, COLLECTIONS.BOOKINGS), where('workerId', '==', userId)),
    collect(asWorker, 'worker'),
    (err) => {
      logger.error('subscribeUserActiveBookings(worker)', err);
      asWorker.clear();
      emit();
    },
  );
  const unsubClient = onSnapshot(
    query(collection(db, COLLECTIONS.BOOKINGS), where('clientId', '==', userId)),
    collect(asClient, 'client'),
    (err) => {
      logger.error('subscribeUserActiveBookings(client)', err);
      asClient.clear();
      emit();
    },
  );

  return () => {
    unsubWorker();
    unsubClient();
  };
}

export function subscribeBookingById(
  bookingId: string,
  onBooking: (b: BookingRecord | null) => void,
): Unsubscribe {
  const ref = doc(db, COLLECTIONS.BOOKINGS, bookingId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onBooking(null);
        return;
      }
      const rec = parseBookingRecord(snap.id, snap.data() as Record<string, unknown>);
      onBooking(rec);
    },
    (err) => {
      logger.error('subscribeBookingById', err);
      onBooking(null);
    },
  );
}

export async function getLatestBookingBetweenUsers(
  userAId: string,
  userBId: string,
): Promise<BookingRecord | null> {
  const [asClient, asWorker] = await Promise.all([
    getDocs(
      query(
        collection(db, COLLECTIONS.BOOKINGS),
        where('clientId', '==', userAId),
        where('workerId', '==', userBId),
      ),
    ),
    getDocs(
      query(
        collection(db, COLLECTIONS.BOOKINGS),
        where('clientId', '==', userBId),
        where('workerId', '==', userAId),
      ),
    ),
  ]);

  const rows: BookingRecord[] = [];
  for (const snap of [asClient, asWorker]) {
    snap.forEach((d) => {
      const rec = parseBookingRecord(d.id, d.data() as Record<string, unknown>);
      if (rec) rows.push(rec);
    });
  }

  rows.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  return rows[0] ?? null;
}

export async function workerRespondToBooking(args: {
  bookingId: string;
  workerId: string;
  decision: 'confirmed' | 'declined' | 'changes_requested';
  workerMessage?: string;
}): Promise<void> {
  const ref = doc(db, COLLECTIONS.BOOKINGS, args.bookingId);
  const snap: DocumentSnapshot = await getDoc(ref);
  if (!snap.exists()) throw new Error('Booking not found.');
  const data = snap.data() as Record<string, unknown>;
  if (data.workerId !== args.workerId) throw new Error('This booking does not belong to you.');
  const st = data.status;
  if (st !== 'pending_worker' && st !== 'pending') {
    throw new Error('This booking has already been responded to.');
  }
  const nextStatus: BookingStatus =
    args.decision === 'confirmed'
      ? 'confirmed'
      : args.decision === 'declined'
        ? 'declined'
        : 'changes_requested';
  const msg = (args.workerMessage ?? '').trim().slice(0, 500);
  await updateDoc(ref, {
    status: nextStatus,
    workerMessage: msg,
    updatedAt: serverTimestamp(),
  });

  // Create work thread when booking is confirmed
  if (nextStatus === 'confirmed') {
    try {
      const workThreadId = await createWorkThread(
        args.bookingId,
        data.clientId as string,
        args.workerId,
        data.description as string | undefined,
        data.location as string | undefined,
      );

      // Update booking with work thread reference
      await updateDoc(ref, {
        workThreadId,
      });

      logger.info('[Booking] Work thread created on confirmation', {
        bookingId: args.bookingId,
        workThreadId,
      });
    } catch (error) {
      logger.error('[Booking] Failed to create work thread', {
        bookingId: args.bookingId,
        error,
      });
      // Don't fail the booking confirmation if work thread creation fails
    }
  }

  const refreshed = await fetchBooking(args.bookingId);
  await reconcilePublicBookingSnapshot(args.bookingId, refreshed);
}

/** Employer only: after worker confirmed — mark job started (worker read-only thereafter). */
export async function clientStartBookingJob(bookingId: string, clientId: string): Promise<void> {
  const ref = doc(db, COLLECTIONS.BOOKINGS, bookingId);
  const snap: DocumentSnapshot = await getDoc(ref);
  if (!snap.exists()) throw new Error('Booking not found.');
  const data = snap.data() as Record<string, unknown>;
  if (data.clientId !== clientId)
    throw new Error('Only the client for this booking can start the work.');
  if (data.status !== 'check_in_pending') {
    throw new Error('Work can only move into progress after verified check-in has started.');
  }
  await updateDoc(ref, {
    status: 'in_progress' as BookingStatus,
    jobStartedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const refreshed = await fetchBooking(bookingId);
  await reconcilePublicBookingSnapshot(bookingId, refreshed);
}

/** Employer only: initiate verified-start flow before work can move into progress. */
export async function clientBeginBookingCheckIn(
  bookingId: string,
  clientId: string,
): Promise<BookingRecord | null> {
  const ref = doc(db, COLLECTIONS.BOOKINGS, bookingId);
  const snap: DocumentSnapshot = await getDoc(ref);
  if (!snap.exists()) throw new Error('Booking not found.');
  const data = snap.data() as Record<string, unknown>;
  if (data.clientId !== clientId) {
    throw new Error('Only the client for this booking can begin verified start.');
  }
  if (data.status === 'check_in_pending') {
    return fetchBooking(bookingId);
  }
  if (data.status !== 'confirmed') {
    throw new Error('Verified start is only available for confirmed bookings.');
  }
  await updateDoc(ref, {
    status: 'check_in_pending' as BookingStatus,
    checkInStartedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const refreshed = await fetchBooking(bookingId);
  await reconcilePublicBookingSnapshot(bookingId, refreshed);
  return refreshed;
}

/** Employer only: finish job + feedback (required). Chat ping handled by caller. */
export async function clientCompleteBookingJob(
  bookingId: string,
  clientId: string,
  completion: BookingCompletionPayload,
): Promise<void> {
  const fb = completion.feedback.trim();
  if (fb.length < 10) throw new Error('Feedback must be at least 10 characters.');
  if (fb.length > 2000) throw new Error('Feedback is too long.');
  const rating = Math.round(completion.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error('Choose a rating from 1 to 5 stars.');
  }

  const urls = (completion.completionPhotoURLs ?? [])
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 4);

  const ref = doc(db, COLLECTIONS.BOOKINGS, bookingId);
  const snap: DocumentSnapshot = await getDoc(ref);
  if (!snap.exists()) throw new Error('Booking not found.');
  const data = snap.data() as Record<string, unknown>;
  if (data.clientId !== clientId)
    throw new Error('Only the client for this booking can complete the work.');
  if (data.status !== 'in_progress') {
    throw new Error('Work must be in progress before it can be completed.');
  }
  await updateDoc(ref, {
    status: 'completed' as BookingStatus,
    jobCompletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    completionFeedback: fb,
    completionRating: rating,
    wouldRehireWorker: completion.wouldRehire,
    completionPhotoURLs: urls,
  });
  const refreshed = await fetchBooking(bookingId);
  await reconcilePublicBookingSnapshot(bookingId, refreshed);
}
