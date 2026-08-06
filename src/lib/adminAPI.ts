/**
 * Admin review API (P0-5 / P0-6).
 *
 * Backs the in-app admin queue: pending ID verifications and open reports
 * (incl. payment disputes filed by disputePayment). All actions are permitted
 * by firestore.rules only for members of the `admins/{uid}` collection
 * (isAdmin()); non-admins are rejected by rules regardless of the UI gate.
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit as fbLimit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';

/** True if the uid is an admin (member of the `admins` collection). */
export async function isAdminUser(uid: string | null | undefined): Promise<boolean> {
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface PendingVerification {
  uid: string;
  name: string;
  photoURL?: string;
  idImageURL?: string;
  submittedAt?: Date;
}

function toDate(value: unknown): Date | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  const maybe = value as { toDate?: () => Date };
  if (typeof maybe.toDate === 'function') return maybe.toDate();
  return undefined;
}

/** Users who submitted an ID and are awaiting review (identityVerificationStatus). */
export async function getPendingVerifications(max = 50): Promise<PendingVerification[]> {
  const q = query(
    collection(db, 'users'),
    where('identityVerificationStatus', '==', 'pending_review'),
    fbLimit(max),
  );
  const snap = await getDocs(q);
  const rows: PendingVerification[] = [];
  snap.forEach((d) => {
    const data = d.data();
    rows.push({
      uid: d.id,
      name: typeof data.name === 'string' ? data.name : 'Unknown',
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
      idImageURL:
        typeof data.identityVerificationIdURL === 'string'
          ? data.identityVerificationIdURL
          : undefined,
      submittedAt: toDate(data.identityVerificationSubmittedAt),
    });
  });
  // Newest submissions first (client-side; avoids a composite index).
  return rows.sort(
    (a, b) => (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0),
  );
}

/** Approve an ID: server-authoritative tier grant (admin path). */
export async function approveVerification(uid: string, tier: 2 | 3 | 4 = 2): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    identityVerificationStatus: 'approved',
    verificationTier: tier,
    identityVerificationRejectionReason: '',
    lastActive: serverTimestamp(),
  });
}

/** Reject an ID with a reason the user will see. */
export async function rejectVerification(uid: string, reason: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    identityVerificationStatus: 'rejected',
    identityVerificationRejectionReason: reason.slice(0, 300),
    lastActive: serverTimestamp(),
  });
}

export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface AdminReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  description: string;
  status: ReportStatus;
  timestamp?: Date;
}

/** Open reports (payment disputes + safety reports) awaiting admin review. */
export async function getPendingReports(max = 50): Promise<AdminReport[]> {
  const q = query(
    collection(db, 'reports'),
    where('status', '==', 'pending'),
    fbLimit(max),
  );
  const snap = await getDocs(q);
  const rows: AdminReport[] = [];
  snap.forEach((d) => {
    const data = d.data();
    rows.push({
      id: d.id,
      reporterId: typeof data.reporterId === 'string' ? data.reporterId : '',
      reportedUserId: typeof data.reportedUserId === 'string' ? data.reportedUserId : '',
      reason: typeof data.reason === 'string' ? data.reason : 'other',
      description: typeof data.description === 'string' ? data.description : '',
      status: (data.status as ReportStatus) ?? 'pending',
      timestamp: toDate(data.timestamp),
    });
  });
  // Newest first (client-side; avoids a composite index on status + timestamp).
  return rows.sort((a, b) => (b.timestamp?.getTime() ?? 0) - (a.timestamp?.getTime() ?? 0));
}

/** Move a report out of the queue (reviewed / resolved / dismissed). */
export async function setReportStatus(
  reportId: string,
  status: Exclude<ReportStatus, 'pending'>,
): Promise<void> {
  await updateDoc(doc(db, 'reports', reportId), {
    status,
    reviewedAt: serverTimestamp(),
  });
}
