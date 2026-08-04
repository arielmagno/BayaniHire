/**
 * Firestore API for the user's OUTBOUND saved collection ("Interests").
 *
 * Two kinds of things a person can save for later:
 *   • jobs   — a worker saves a job post they're interested in
 *   • workers — a client saves a worker they'd like to hire (favorite)
 *
 * Both live under `users/{uid}/savedItems/{type_refId}`. We store a small
 * display snapshot alongside the reference id so the Saved screen and Home
 * previews render instantly without an extra fetch; tapping through always
 * navigates to the live detail (which is the source of truth).
 *
 * This is distinct from INBOUND interest (SeeWhoLikedYou / SkillInterestInbox),
 * which tracks who liked/expressed interest in *you*.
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
} from 'firebase/firestore';
import { db } from './firebase';
import type { JobPosting, UserProfile } from '../types/matching';
import { resolvePrimaryWorkerSkill } from './profileSkills';

export type SavedItemType = 'job' | 'worker';

export interface SavedJobSnapshot {
  title: string;
  budgetMin?: number;
  budgetMax?: number;
  budgetType?: JobPosting['budget']['type'];
  city?: string;
  address?: string;
  skill?: string;
  hirerName?: string;
}

export interface SavedWorkerSnapshot {
  name: string;
  skill?: string;
  photoURL?: string;
  rating?: number;
  dailyRate?: number;
  hourlyRate?: number;
  city?: string;
}

export interface SavedItem {
  /** Firestore doc id — `${type}_${refId}`. */
  id: string;
  type: SavedItemType;
  /** jobId or workerId this save points to. */
  refId: string;
  /** Client-side ms timestamp (mirrors the server value once it resolves). */
  savedAt: number;
  snapshot: SavedJobSnapshot | SavedWorkerSnapshot;
}

/** Deterministic doc id so a save is idempotent and unsave is a direct delete. */
export function savedItemDocId(type: SavedItemType, refId: string): string {
  return `${type}_${refId}`;
}

/** Drop undefined values — Firestore rejects them in a document payload. */
function pruneUndefined<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as T;
}

export function buildJobSnapshot(job: JobPosting): SavedJobSnapshot {
  return pruneUndefined({
    title: job.title,
    budgetMin: job.budget?.min,
    budgetMax: job.budget?.max,
    budgetType: job.budget?.type,
    city: job.location?.city,
    address: job.location?.address,
    skill: job.skillsRequired?.[0],
    hirerName: job.hirerName,
  });
}

export function buildWorkerSnapshot(worker: UserProfile): SavedWorkerSnapshot {
  return pruneUndefined({
    name: worker.name,
    skill: resolvePrimaryWorkerSkill(worker) ?? undefined,
    photoURL: worker.photoURL,
    rating: worker.rating,
    dailyRate: worker.dailyRate,
    hourlyRate: worker.hourlyRate,
    city: worker.location?.city,
  });
}

async function writeSavedItem(
  uid: string,
  type: SavedItemType,
  refId: string,
  snapshot: SavedJobSnapshot | SavedWorkerSnapshot,
): Promise<void> {
  const ref = doc(db, 'users', uid, 'savedItems', savedItemDocId(type, refId));
  await setDoc(ref, {
    type,
    refId,
    snapshot,
    savedAt: serverTimestamp(),
  });
}

export function saveJob(uid: string, job: JobPosting): Promise<void> {
  return writeSavedItem(uid, 'job', job.id, buildJobSnapshot(job));
}

export function saveWorker(uid: string, worker: UserProfile): Promise<void> {
  return writeSavedItem(uid, 'worker', worker.id, buildWorkerSnapshot(worker));
}

export function unsaveItem(
  uid: string,
  type: SavedItemType,
  refId: string,
): Promise<void> {
  return deleteDoc(
    doc(db, 'users', uid, 'savedItems', savedItemDocId(type, refId)),
  );
}

/**
 * Live subscription to a user's saved collection, newest first.
 * Returns an unsubscribe function.
 */
export function subscribeSavedItems(
  uid: string,
  onChange: (items: SavedItem[]) => void,
): () => void {
  const q = query(
    collection(db, 'users', uid, 'savedItems'),
    orderBy('savedAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: SavedItem[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data.type !== 'job' && data.type !== 'worker') return;
        items.push({
          id: d.id,
          type: data.type,
          refId: data.refId,
          savedAt: data.savedAt?.toMillis?.() ?? Date.now(),
          snapshot: data.snapshot ?? {},
        });
      });
      onChange(items);
    },
    (err) => {
      console.error('subscribeSavedItems failed:', err);
      onChange([]);
    },
  );
}
