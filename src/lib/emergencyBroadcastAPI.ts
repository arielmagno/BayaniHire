/**
 * Emergency Job (Pasabog) — create a short-lived job and notify nearby workers.
 * Radius fan-out is client-side distance filter for now (geohash can replace later).
 */

import {
  addDoc,
  collection,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type { JobPosting } from '../types/matching';
import { db } from './firebase';
import { createNotification } from './notificationAPI';
import { getNearbyUsers } from './userAPI';

const EMERGENCY_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_NOTIFY = 40;

export type EmergencyUrgency = 'normal' | 'urgent' | 'emergency';

export interface EmergencyBroadcastInput {
  hirerId: string;
  hirerName: string;
  hirerPhoto?: string;
  hirerCompany?: string;
  title: string;
  description: string;
  skillsRequired: string[];
  location: JobPosting['location'];
  budget: JobPosting['budget'];
  radiusKm: number;
  urgency: EmergencyUrgency;
}

export interface EmergencyBroadcastResult {
  jobId: string;
  notifiedCount: number;
}

function isWorkerProfile(user: {
  accountType?: string;
  type?: string;
  id: string;
}): boolean {
  const role = user.accountType || user.type || '';
  return role === 'freelancer' || role === 'both' || role === 'worker';
}

/**
 * Persist an emergency job and notify nearby workers within radiusKm.
 */
export async function createEmergencyBroadcast(
  input: EmergencyBroadcastInput,
): Promise<EmergencyBroadcastResult> {
  const radiusKm = Math.min(10, Math.max(1, input.radiusKm));
  const expiresAt = new Date(Date.now() + EMERGENCY_TTL_MS);

  const jobsRef = collection(db, 'jobs');
  const docRef = await addDoc(jobsRef, {
    hirerId: input.hirerId,
    hirerName: input.hirerName,
    ...(input.hirerPhoto ? { hirerPhoto: input.hirerPhoto } : {}),
    ...(input.hirerCompany ? { hirerCompany: input.hirerCompany } : {}),
    title: input.title,
    description: input.description,
    skillsRequired: input.skillsRequired,
    location: input.location,
    budget: input.budget,
    status: 'active',
    applicantsCount: 0,
    viewsCount: 0,
    postedAt: serverTimestamp(),
    expiresAt: Timestamp.fromDate(expiresAt),
    isEmergency: true,
    broadcastRadiusKm: radiusKm,
    urgency: input.urgency,
  });

  const jobId = docRef.id;
  let notifiedCount = 0;

  try {
    const nearby = await getNearbyUsers(
      input.location.lat,
      input.location.lng,
      radiusKm,
    );

    const recipients = nearby
      .filter((u) => u.id !== input.hirerId && isWorkerProfile(u))
      .slice(0, MAX_NOTIFY);

    const skillSet = new Set(
      input.skillsRequired.map((s) => s.trim().toLowerCase()).filter(Boolean),
    );

    const ranked = [...recipients].sort((a, b) => {
      const aMatch = (a.skills ?? []).some((s) => skillSet.has(s.toLowerCase())) ? 1 : 0;
      const bMatch = (b.skills ?? []).some((s) => skillSet.has(s.toLowerCase())) ? 1 : 0;
      return bMatch - aMatch;
    });

    const title = 'Emergency Job nearby';
    const body =
      input.skillsRequired.length > 0
        ? `${input.title} · ${input.skillsRequired.slice(0, 2).join(', ')} · within ${radiusKm} km`
        : `${input.title} · within ${radiusKm} km`;

    await Promise.all(
      ranked.map(async (worker) => {
        try {
          await createNotification(worker.id, 'emergency_broadcast', title, body, {
            jobId,
            senderId: input.hirerId,
            senderName: input.hirerName,
            targetScreen: 'job-detail',
          });
          notifiedCount += 1;
        } catch (err) {
          console.warn('Emergency notify failed for', worker.id, err);
        }
      }),
    );
  } catch (err) {
    // Job is live even if fan-out fails — client can still share the listing.
    console.error('Emergency broadcast fan-out failed:', err);
  }

  return { jobId, notifiedCount };
}
