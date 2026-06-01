/**
 * Public listing of worker bookings — safe for employers browsing a profile.
 * Synced when both parties progress a booking; does not expose clientId or private notes.
 */

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firestore';
import type { BookingRecord, BookingStatus } from './bookingAPI';
import { db } from './firebase';
import { logger } from '../utils/logger';

const HEADLINE_MAX = 160;

/** Only these booking rows appear on worker public profiles. */
const PUBLIC_SNAPSHOT_STATUSES: readonly BookingStatus[] = [
  'confirmed',
  'check_in_pending',
  'in_progress',
  'completed',
];

export interface BookingPublicSnapshot {
  bookingId: string;
  workerId: string;
  headline: string;
  pricingMode: BookingRecord['pricingMode'];
  bookingDateKeys: string[];
  bookingDays: number;
  timeSlotLabel: string;
  totalSnapshot: number;
  bookingStatus: BookingStatus;
  updatedAt: Timestamp;
  jobCompletedAt?: Timestamp;
  completionRating?: number;
}

function headlineFromBooking(b: BookingRecord): string {
  const t = (b.description || '').trim().replace(/\s+/g, ' ');
  if (t.length <= HEADLINE_MAX) return t.length > 0 ? t : 'Booking';
  return `${t.slice(0, HEADLINE_MAX - 1)}…`;
}

function parseSnapshotDoc(id: string, raw: Record<string, unknown>): BookingPublicSnapshot | null {
  if (typeof raw.workerId !== 'string' || raw.workerId.length === 0) return null;
  const headlineStr = typeof raw.headline === 'string' && raw.headline.length > 0 ? raw.headline : 'Booking';
  const pricingModeRaw = raw.pricingMode;
  const pricingMode: BookingRecord['pricingMode'] =
    pricingModeRaw === 'full_day' || pricingModeRaw === 'half_day' || pricingModeRaw === 'hourly'
      ? pricingModeRaw
      : 'full_day';
  const dateKeys = Array.isArray(raw.bookingDateKeys)
    ? raw.bookingDateKeys.filter((k): k is string => typeof k === 'string')
    : [];
  const bd =
    typeof raw.bookingDays === 'number' && Number.isFinite(raw.bookingDays) ? Math.floor(raw.bookingDays) : 1;
  const tsl = typeof raw.timeSlotLabel === 'string' ? raw.timeSlotLabel : '';
  const ts =
    typeof raw.totalSnapshot === 'number' && Number.isFinite(raw.totalSnapshot) ? raw.totalSnapshot : 0;
  const stRaw = typeof raw.bookingStatus === 'string' ? raw.bookingStatus : '';
  const bookingStatus = stRaw.length > 0 ? (stRaw as BookingStatus) : 'confirmed';
  const ua = raw.updatedAt instanceof Timestamp ? raw.updatedAt : Timestamp.now();

  let completionRating: number | undefined;
  if (typeof raw.completionRating === 'number' && Number.isFinite(raw.completionRating)) {
    const r = Math.round(raw.completionRating);
    if (r >= 1 && r <= 5) completionRating = r;
  }

  const jca =
    raw.jobCompletedAt instanceof Timestamp ? (raw.jobCompletedAt as Timestamp) : undefined;

  return {
    bookingId: id,
    workerId: raw.workerId,
    headline: headlineStr,
    pricingMode,
    bookingDateKeys: dateKeys,
    bookingDays: bd,
    timeSlotLabel: tsl,
    totalSnapshot: ts,
    bookingStatus,
    updatedAt: ua,
    jobCompletedAt: jca,
    completionRating,
  };
}

async function writeSnapshot(bookingId: string, b: BookingRecord): Promise<void> {
  if (!PUBLIC_SNAPSHOT_STATUSES.includes(b.status) || !b.id) return;

  await setDoc(
    doc(db, COLLECTIONS.BOOKING_PUBLIC_SNAPSHOTS, bookingId),
    {
      bookingId,
      workerId: b.workerId,
      headline: headlineFromBooking(b),
      pricingMode: b.pricingMode,
      bookingDateKeys: b.bookingDateKeys ?? [],
      bookingDays: b.bookingDays,
      timeSlotLabel: (b.timeSlotLabel || '').trim().slice(0, 120),
      totalSnapshot: Number.isFinite(b.totalSnapshot) ? b.totalSnapshot : 0,
      bookingStatus: b.status,
      jobCompletedAt: b.jobCompletedAt ?? null,
      completionRating:
        typeof b.completionRating === 'number' && b.completionRating >= 1 && b.completionRating <= 5
          ? Math.round(b.completionRating)
          : null,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

async function removeSnapshot(bookingId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.BOOKING_PUBLIC_SNAPSHOTS, bookingId));
}

/** Persist or remove snapshot from latest booking doc (caller fetches booking). Avoids importing bookingAPI. */
export async function reconcilePublicBookingSnapshot(
  bookingId: string,
  b: BookingRecord | null,
): Promise<void> {
  try {
    if (!b?.id || !PUBLIC_SNAPSHOT_STATUSES.includes(b.status)) {
      try {
        await removeSnapshot(bookingId);
      } catch {
        /* already gone */
      }
      return;
    }
    await writeSnapshot(bookingId, b);
  } catch (e) {
    logger.warn('reconcilePublicBookingSnapshot', e);
  }
}

/** Real-time public work history on a freelancer profile */
export function subscribeWorkerPublicBookingSnapshots(
  workerId: string,
  onRows: (rows: BookingPublicSnapshot[]) => void,
): Unsubscribe {
  const qRef = query(
    collection(db, COLLECTIONS.BOOKING_PUBLIC_SNAPSHOTS),
    where('workerId', '==', workerId),
    orderBy('updatedAt', 'desc'),
  );
  return onSnapshot(
    qRef,
    (snap) => {
      const rows: BookingPublicSnapshot[] = [];
      snap.forEach((d) => {
        const r = parseSnapshotDoc(d.id, d.data() as Record<string, unknown>);
        if (
          r &&
          PUBLIC_SNAPSHOT_STATUSES.includes(r.bookingStatus as BookingStatus)
        )
          rows.push(r);
      });
      rows.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      onRows(rows);
    },
    (err) => {
      logger.error('subscribeWorkerPublicBookingSnapshots', err);
      onRows([]);
    },
  );
}
