/**
 * Firestore API for worker skill / service offerings (hirer interest tracking).
 */

import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { SkillOffering } from '../types/matching';
import { db } from './firebase';
import { createNotification } from './notificationAPI';

export type SkillOfferingDraft = {
  title: string;
  description: string;
  skills: string[];
  rateType: SkillOffering['rateType'];
  rateMin?: number;
  rateMax?: number;
  serviceArea?: string;
  isNegotiable?: boolean;
};

const MAX_SKILLS_PER_OFFERING = 20;
const MAX_SKILL_LABEL_LEN = 100;

function sanitizeOfferingSkills(skills: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of skills) {
    const t = raw.trim();
    if (t.length === 0 || t.length > MAX_SKILL_LABEL_LEN) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= MAX_SKILLS_PER_OFFERING) break;
  }
  return out;
}

function roundRate(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n);
}

function mapOfferingDoc(id: string, data: Record<string, unknown>): SkillOffering {
  const postedAt = data.postedAt;
  return {
    id,
    workerId: String(data.workerId ?? ''),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    skills: Array.isArray(data.skills) ? (data.skills as string[]) : [],
    rateType: (data.rateType as SkillOffering['rateType']) || 'negotiable',
    rateMin: typeof data.rateMin === 'number' ? data.rateMin : undefined,
    rateMax: typeof data.rateMax === 'number' ? data.rateMax : undefined,
    serviceArea: typeof data.serviceArea === 'string' ? data.serviceArea : undefined,
    status: (data.status as SkillOffering['status']) || 'active',
    postedAt:
      postedAt instanceof Timestamp
        ? postedAt.toDate()
        : postedAt
          ? new Date(postedAt as string | number)
          : new Date(),
    isNegotiable: typeof data.isNegotiable === 'boolean' ? data.isNegotiable : undefined,
  };
}

export async function createSkillOffering(
  workerId: string,
  draft: SkillOfferingDraft,
): Promise<string> {
  const skills = sanitizeOfferingSkills(draft.skills);
  if (skills.length === 0) {
    throw new Error('Maglagay ng hindi bababa sa isang skill.');
  }
  const payload: Record<string, unknown> = {
    workerId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    skills,
    rateType: draft.rateType,
    status: 'active',
    postedAt: serverTimestamp(),
  };
  if (draft.serviceArea?.trim()) payload.serviceArea = draft.serviceArea.trim();
  if (typeof draft.rateMin === 'number' && draft.rateMin >= 0) payload.rateMin = roundRate(draft.rateMin);
  if (typeof draft.rateMax === 'number' && draft.rateMax >= 0) payload.rateMax = roundRate(draft.rateMax);
  if (typeof draft.isNegotiable === 'boolean') payload.isNegotiable = draft.isNegotiable;

  const ref = await addDoc(collection(db, 'skillOfferings'), payload);
  return ref.id;
}

export async function updateSkillOffering(
  offeringId: string,
  workerId: string,
  draft: SkillOfferingDraft,
): Promise<void> {
  const skills = sanitizeOfferingSkills(draft.skills);
  if (skills.length === 0) {
    throw new Error('Maglagay ng hindi bababa sa isang skill.');
  }
  const ref = doc(db, 'skillOfferings', offeringId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error('Hindi mahanap ang alok.');
  }
  if (String(snap.data().workerId) !== workerId) {
    throw new Error('Walang pahintulot na i-edit ang alok na ito.');
  }
  const payload: Record<string, unknown> = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    skills,
    rateType: draft.rateType,
  };
  if (draft.serviceArea?.trim()) {
    payload.serviceArea = draft.serviceArea.trim();
  } else {
    payload.serviceArea = null;
  }
  if (draft.rateType === 'negotiable') {
    payload.rateMin = null;
    payload.rateMax = null;
    payload.isNegotiable = true;
  } else {
    if (typeof draft.rateMin === 'number' && draft.rateMin >= 0) {
      payload.rateMin = roundRate(draft.rateMin);
    } else {
      payload.rateMin = null;
    }
    if (typeof draft.rateMax === 'number' && draft.rateMax >= 0) {
      payload.rateMax = roundRate(draft.rateMax);
    } else {
      payload.rateMax = null;
    }
    payload.isNegotiable = typeof draft.isNegotiable === 'boolean' ? draft.isNegotiable : null;
  }
  await updateDoc(ref, payload);
}

/** Deletes offering doc and its interests subcollection (batched, chunks of 450). */
export async function deleteSkillOffering(offeringId: string, workerId: string): Promise<void> {
  const ref = doc(db, 'skillOfferings', offeringId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return;
  }
  if (String(snap.data().workerId) !== workerId) {
    throw new Error('Walang pahintulot na tanggalin ang alok na ito.');
  }
  const interestsCol = collection(db, 'skillOfferings', offeringId, 'interests');
  const interestsSnap = await getDocs(interestsCol);
  const docs = interestsSnap.docs;
  for (let i = 0; i < docs.length; i += 450) {
    const batch = writeBatch(db);
    docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(ref);
}

export async function getSkillOfferingsForWorker(workerId: string): Promise<SkillOffering[]> {
  const all = await getSkillOfferingDocsForWorker(workerId);
  return all.filter((row) => row.status === 'active');
}

/** All offerings for this worker (any status) — for inbox / analytics. */
async function getSkillOfferingDocsForWorker(workerId: string): Promise<SkillOffering[]> {
  /** Equality-only query avoids a composite index; sort in memory (postedAt). */
  const q = query(collection(db, 'skillOfferings'), where('workerId', '==', workerId));
  const snap = await getDocs(q);
  const out: SkillOffering[] = [];
  snap.forEach((d) => {
    out.push(mapOfferingDoc(d.id, d.data()));
  });
  out.sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  return out;
}

export type SkillOfferingInterestInboxItem = {
  offeringId: string;
  offeringTitle: string;
  hirerId: string;
  hirerName: string;
  createdAt: Date;
};

/** Hirers who tapped Interesado on any of this worker's skill offerings (newest first). */
export async function getSkillOfferingInterestInboxForWorker(
  workerId: string,
): Promise<SkillOfferingInterestInboxItem[]> {
  const offerings = await getSkillOfferingDocsForWorker(workerId);
  const batches = await Promise.all(
    offerings.map(async (o) => {
      const interestsCol = collection(db, 'skillOfferings', o.id, 'interests');
      const snap = await getDocs(interestsCol);
      const rows: SkillOfferingInterestInboxItem[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const createdRaw = data.createdAt;
        const createdAt = createdRaw instanceof Timestamp ? createdRaw.toDate() : new Date();
        rows.push({
          offeringId: o.id,
          offeringTitle: o.title,
          hirerId: d.id,
          hirerName: String(data.hirerName ?? 'Client'),
          createdAt,
        });
      });
      return rows;
    }),
  );
  const merged = batches.flat();
  merged.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return merged;
}

export async function countSkillOfferingInterestsForWorker(workerId: string): Promise<number> {
  const offerings = await getSkillOfferingDocsForWorker(workerId);
  if (offerings.length === 0) return 0;
  const counts = await Promise.all(offerings.map((o) => getSkillOfferingInterestCount(o.id)));
  return counts.reduce((a, b) => a + b, 0);
}

export async function getSkillOfferingInterestCount(offeringId: string): Promise<number> {
  const snap = await getCountFromServer(collection(db, 'skillOfferings', offeringId, 'interests'));
  return snap.data().count;
}

export async function hirerHasSkillOfferingInterest(
  offeringId: string,
  hirerId: string,
): Promise<boolean> {
  const interestRef = doc(db, 'skillOfferings', offeringId, 'interests', hirerId);
  const snap = await getDoc(interestRef);
  return snap.exists();
}

export async function recordSkillOfferingInterest(
  offeringId: string,
  hirerId: string,
  hirerName: string,
): Promise<void> {
  const interestRef = doc(db, 'skillOfferings', offeringId, 'interests', hirerId);
  const existingInterest = await getDoc(interestRef);
  await setDoc(interestRef, {
    hirerId,
    hirerName: hirerName.trim() || 'Client',
    createdAt: serverTimestamp(),
  });

  // Only create a bell notification the first time the hirer expresses interest.
  if (existingInterest.exists()) {
    return;
  }

  try {
    const offering = await getSkillOffering(offeringId);
    if (!offering) return;

    await createNotification(
      offering.workerId,
      'skill_interest',
      'New Client Interest',
      `${hirerName.trim() || 'A client'} is interested in your service offering "${offering.title}"`,
      {
        offeringId,
        senderId: hirerId,
        senderName: hirerName.trim() || 'Client',
        targetScreen: 'skill-interest-inbox',
      },
    );
  } catch (error) {
    console.error('Failed to create skill interest notification:', error);
  }
}

export async function getAllActiveSkillOfferings(): Promise<SkillOffering[]> {
  try {
    const q = query(
      collection(db, 'skillOfferings'),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    const offerings: SkillOffering[] = [];
    snap.forEach((d) => {
      offerings.push(mapOfferingDoc(d.id, d.data()));
    });
    return offerings;
  } catch (error) {
    console.error('Error fetching active skill offerings:', error);
    throw error;
  }
}

export async function getClientInterestedOfferingIds(clientId: string): Promise<string[]> {
  try {
    const q = query(
      collectionGroup(db, 'interests'),
      where('hirerId', '==', clientId)
    );
    const snap = await getDocs(q);
    const offeringIds: string[] = [];
    snap.forEach((d) => {
      const offeringDocRef = d.ref.parent.parent;
      if (offeringDocRef) {
        offeringIds.push(offeringDocRef.id);
      }
    });
    return offeringIds;
  } catch (error) {
    console.error('Error fetching client interested offering IDs:', error);
    return [];
  }
}

export async function getSkillOffering(offeringId: string): Promise<SkillOffering | null> {
  try {
    const ref = doc(db, 'skillOfferings', offeringId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return mapOfferingDoc(snap.id, snap.data());
  } catch (error) {
    console.error('Error fetching skill offering:', error);
    return null;
  }
}
