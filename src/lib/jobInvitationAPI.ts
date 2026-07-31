/**
 * Job Invitation API
 * Post-match quick actions for sending job invitations and applications via chat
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
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { JobInvitation } from '../types/jobInvitation';
import type { JobPosting } from '../types/matching';
import { logger } from '../utils/logger';
import { db } from './firebase';
import { sendMessage } from './messagingAPI';
import { createNotification } from './notificationAPI';
import { getUserProfile } from './userAPI';
import {
  assertCanApplyToday,
  capabilitiesForProfile,
} from './applicationQuota';

const INVITATIONS_COLLECTION = 'jobInvitations';
const APPLICATIONS_COLLECTION = 'jobApplications';
const JOBS_COLLECTION = 'jobs';

/**
 * Client invites worker to job posts (up to 3)
 */
export async function inviteWorkerToJobPosts(
  clientId: string,
  workerId: string,
  jobPostIds: string[],
  conversationId: string,
): Promise<string> {
  // Validate max 3 job posts
  if (jobPostIds.length === 0 || jobPostIds.length > 3) {
    throw new Error('Can only invite to 1-3 job posts at a time');
  }

  // Verify all job posts exist and belong to client
  const jobPromises = jobPostIds.map((id) => getDoc(doc(db, JOBS_COLLECTION, id)));
  const jobSnaps = await Promise.all(jobPromises);

  for (const snap of jobSnaps) {
    if (!snap.exists()) {
      throw new Error('One or more job posts not found');
    }
    if (snap.data().hirerId !== clientId) {
      throw new Error('You can only invite workers to your own job posts');
    }
    if (snap.data().status !== 'active') {
      throw new Error('Can only invite to active job posts');
    }
  }

  // Create invitation
  const invitationData = {
    clientId,
    workerId,
    jobPostIds,
    conversationId,
    status: 'pending' as const,
    sentAt: serverTimestamp(),
    expiresAt: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)), // 7 days
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const invitationRef = await addDoc(collection(db, INVITATIONS_COLLECTION), invitationData);

  // Get profiles for notification
  const [clientProfile, workerProfile] = await Promise.all([
    getUserProfile(clientId),
    getUserProfile(workerId),
  ]);

  if (!clientProfile || !workerProfile) {
    throw new Error('Profile not found');
  }

  // Send system message to chat
  const jobTitles = jobSnaps.map((s) => s.data().title).join(', ');
  const text = `🎯 ${clientProfile.name} invited you to ${jobPostIds.length > 1 ? 'these job openings' : 'this job opening'}: ${jobTitles}`;  

  await sendMessage(conversationId, clientId, workerId, text, 'system', {
    invitationId: invitationRef.id,
    jobPostIds,
    jobInvitationEvent: 'job_invitation_sent',
  });

  // Create notification for worker
  await createNotification(
    workerId,
    'job_invitation',
    'New Job Offer!',
    `${clientProfile.name} invited you to apply for ${jobPostIds.length} job${jobPostIds.length > 1 ? 's' : ''}.`,
    {
      senderId: clientId,
      senderName: clientProfile.name,
      invitationId: invitationRef.id,
      targetScreen: 'chat',
      conversationId,
    },
  );

  logger.info('[JobInvitation] Created', {
    invitationId: invitationRef.id,
    clientId,
    workerId,
    jobPostCount: jobPostIds.length,
  });

  return invitationRef.id;
}

/**
 * Worker applies to job post from chat
 */
export async function applyToJobFromChat(
  workerId: string,
  jobPostId: string,
  conversationId: string,
  invitationId?: string,
  negotiationMessage?: string,
): Promise<string> {
  // Verify job post exists and is active
  const jobRef = doc(db, JOBS_COLLECTION, jobPostId);
  const jobSnap = await getDoc(jobRef);

  if (!jobSnap.exists()) {
    throw new Error('Job post not found');
  }

  const jobData = jobSnap.data();
  const clientId = jobData.hirerId;

  if (jobData.status !== 'active') {
    throw new Error('This job post is no longer accepting applications');
  }

  const workerProfileEarly = await getUserProfile(workerId);
  await assertCanApplyToday(workerId, capabilitiesForProfile(workerProfileEarly));

  // Check if already applied
  const existingAppQuery = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('jobId', '==', jobPostId),
    where('freelancerId', '==', workerId),
  );
  const existingApps = await getDocs(existingAppQuery);

  if (!existingApps.empty) {
    throw new Error('You have already applied to this job');
  }

  // Create application
  const applicationData = {
    jobId: jobPostId,
    freelancerId: workerId, // Changed from workerId to match Firestore rules
    workerId, // Keep for backward compatibility
    clientId,
    conversationId,
    invitationId: invitationId || null,
    status: 'pending' as const,
    negotiationMessage: negotiationMessage || null,
    appliedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const applicationRef = await addDoc(collection(db, APPLICATIONS_COLLECTION), applicationData);

  // Update job post applicant count
  await updateDoc(jobRef, {
    applicantsCount: (jobData.applicantsCount || 0) + 1,
  });

  // Update invitation status if applying from invitation
  if (invitationId) {
    await updateDoc(doc(db, INVITATIONS_COLLECTION, invitationId), {
      status: 'applied',
      respondedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Get profiles for notifications
  const [workerProfile, clientProfile] = await Promise.all([
    getUserProfile(workerId),
    getUserProfile(clientId),
  ]);

  if (!workerProfile || !clientProfile) {
    throw new Error('Profile not found');
  }

  // Send system message to chat
  const negotiationText = negotiationMessage ? `. Message: "${negotiationMessage}"` : '';
  const text = `📋 ${workerProfile.name} applied for "${jobData.title}"${negotiationText}`;  

  await sendMessage(conversationId, workerId, clientId, text, 'system', {
    applicationId: applicationRef.id,
    jobId: jobPostId,
    negotiationMessage: negotiationMessage || undefined,
    jobInvitationEvent: 'job_application_received',
  });

  // Create notification for client
  await createNotification(
    clientId,
    'job_application',
    'New Application!',
    `${workerProfile.name} applied to "${jobData.title}"`,
    {
      senderId: workerId,
      senderName: workerProfile.name,
      applicationId: applicationRef.id,
      jobId: jobPostId,
      targetScreen: 'chat',
      conversationId,
    },
  );

  logger.info('[JobApplication] Created from chat', {
    applicationId: applicationRef.id,
    workerId,
    jobPostId,
    fromInvitation: !!invitationId,
  });

  return applicationRef.id;
}

/**
 * Get job IDs that the worker has already applied to (for a specific client)
 */
export async function getAppliedJobIdsForClient(
  workerId: string,
  clientJobIds: string[],
): Promise<string[]> {
  if (clientJobIds.length === 0) return [];

  // Firestore 'in' query is limited to 30 items
  const batchSize = 30;
  const appliedJobIds: string[] = [];

  for (let i = 0; i < clientJobIds.length; i += batchSize) {
    const batch = clientJobIds.slice(i, i + batchSize);
    const applicationsQuery = query(
      collection(db, APPLICATIONS_COLLECTION),
      where('freelancerId', '==', workerId),
      where('jobId', 'in', batch),
    );

    const snapshot = await getDocs(applicationsQuery);
    snapshot.docs.forEach((doc) => {
      appliedJobIds.push(doc.data().jobId);
    });
  }

  return appliedJobIds;
}

/**
 * Get pending applications for a worker in a specific conversation
 */
export async function getPendingApplicationsForConversation(
  workerId: string,
  conversationId: string,
): Promise<Array<{ id: string; jobId: string; jobTitle: string; appliedAt: Date; status: string }>> {
  const applicationsQuery = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('freelancerId', '==', workerId),
    where('conversationId', '==', conversationId),
    where('status', 'in', ['pending', 'approved', 'accepted', 'rejected']),
  );

  const snapshot = await getDocs(applicationsQuery);

  // Fetch job details for each application
  const applications = await Promise.all(
    snapshot.docs.map(async (docSnap) => {
      const data = docSnap.data();
      const jobDoc = await getDoc(doc(db, JOBS_COLLECTION, data.jobId));
      const jobData = jobDoc.exists() ? jobDoc.data() : null;

      return {
        id: docSnap.id,
        jobId: data.jobId,
        jobTitle: jobData?.title || 'Job Post',
        appliedAt:
          data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
        status: data.status || 'pending',
      };
    }),
  );

  return applications.sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime());
}

/**
 * Get applications from a worker for the client's jobs (for client's chat view)
 * Shows all statuses: pending, approved, rejected, etc.
 */
export async function getWorkerApplicationsForClient(
  clientId: string,
  workerId: string,
  conversationId: string,
): Promise<
  Array<{
    id: string;
    jobId: string;
    jobTitle: string;
    status: string;
    appliedAt: Date;
    negotiationMessage?: string;
  }>
> {
  // First, get client's jobs
  const clientJobsQuery = query(
    collection(db, JOBS_COLLECTION),
    where('hirerId', '==', clientId),
  );
  const jobsSnapshot = await getDocs(clientJobsQuery);
  const clientJobIds = jobsSnapshot.docs.map((doc) => doc.id);

  if (clientJobIds.length === 0) {
    return [];
  }

  // Get applications from worker for client's jobs in this conversation
  const applicationsQuery = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('freelancerId', '==', workerId),
    where('conversationId', '==', conversationId),
    where('clientId', '==', clientId),
  );

  const appsSnapshot = await getDocs(applicationsQuery);

  // Fetch job details for each application
  const applications = await Promise.all(
    appsSnapshot.docs.map(async (appDoc) => {
      const data = appDoc.data();
      const jobDoc = await getDoc(doc(db, JOBS_COLLECTION, data.jobId));
      const jobData = jobDoc.exists() ? (jobDoc.data() as { title?: string }) : null;

      return {
        id: appDoc.id,
        jobId: data.jobId,
        jobTitle: jobData?.title || 'Job Post',
        status: data.status || 'pending',
        appliedAt:
          data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
        negotiationMessage: data.negotiationMessage,
      };
    }),
  );

  return applications.sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime());
}

/**
 * Get active job posts for a client (for display in worker's chat)
 */
export async function getActiveJobPostsForClient(clientId: string): Promise<JobPosting[]> {
  const jobsQuery = query(
    collection(db, JOBS_COLLECTION),
    where('hirerId', '==', clientId),
    where('status', '==', 'active'),
  );

  const snapshot = await getDocs(jobsQuery);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      postedAt:
        data.postedAt instanceof Timestamp ? data.postedAt.toDate() : new Date(data.postedAt),
      expiresAt:
        data.expiresAt instanceof Timestamp
          ? data.expiresAt.toDate()
          : data.expiresAt
            ? new Date(data.expiresAt)
            : undefined,
      startDate:
        data.startDate instanceof Timestamp
          ? data.startDate.toDate()
          : data.startDate
            ? new Date(data.startDate)
            : undefined,
    } as JobPosting;
  });
}

/**
 * Get full application details with job info (for preview modal)
 */
export async function getApplicationWithJobDetails(applicationId: string): Promise<{
  application: {
    id: string;
    jobId: string;
    status: string;
    appliedAt: Date;
    negotiationMessage?: string;
  };
  job: JobPosting | null;
} | null> {
  const appDoc = await getDoc(doc(db, APPLICATIONS_COLLECTION, applicationId));
  
  if (!appDoc.exists()) {
    return null;
  }

  const appData = appDoc.data();
  const jobDoc = await getDoc(doc(db, JOBS_COLLECTION, appData.jobId));
  
  let jobPosting: JobPosting | null = null;
  if (jobDoc.exists()) {
    const data = jobDoc.data();
    jobPosting = {
      id: jobDoc.id,
      ...data,
      postedAt:
        data.postedAt instanceof Timestamp ? data.postedAt.toDate() : new Date(data.postedAt),
      expiresAt:
        data.expiresAt instanceof Timestamp
          ? data.expiresAt.toDate()
          : data.expiresAt
            ? new Date(data.expiresAt)
            : undefined,
      startDate:
        data.startDate instanceof Timestamp
          ? data.startDate.toDate()
          : data.startDate
            ? new Date(data.startDate)
            : undefined,
    } as JobPosting;
  }

  return {
    application: {
      id: appDoc.id,
      jobId: appData.jobId,
      status: appData.status || 'pending',
      appliedAt:
        appData.appliedAt instanceof Timestamp ? appData.appliedAt.toDate() : new Date(appData.appliedAt),
      negotiationMessage: appData.negotiationMessage,
    },
    job: jobPosting,
  };
}

/**
 * Get job invitation by ID
 */
export async function getJobInvitation(invitationId: string): Promise<JobInvitation | null> {
  const invitationSnap = await getDoc(doc(db, INVITATIONS_COLLECTION, invitationId));

  if (!invitationSnap.exists()) {
    return null;
  }

  const data = invitationSnap.data();
  return {
    id: invitationSnap.id,
    ...data,
    sentAt: data.sentAt instanceof Timestamp ? data.sentAt : Timestamp.now(),
    expiresAt: data.expiresAt instanceof Timestamp ? data.expiresAt : undefined,
    viewedAt: data.viewedAt instanceof Timestamp ? data.viewedAt : undefined,
    respondedAt: data.respondedAt instanceof Timestamp ? data.respondedAt : undefined,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : Timestamp.now(),
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : Timestamp.now(),
  } as JobInvitation;
}

/**
 * Mark invitation as viewed by worker
 */
export async function markInvitationAsViewed(invitationId: string): Promise<void> {
  await updateDoc(doc(db, INVITATIONS_COLLECTION, invitationId), {
    viewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export type ConversationApplication = {
  id: string;
  jobId: string;
  jobTitle: string;
  status: string;
  appliedAt: Date;
  negotiationMessage?: string;
  freelancerId: string;
};

/** Normalize hire statuses so UI treats accepted === approved. */
export function normalizeApplicationStatus(status: string): string {
  if (status === 'accepted') return 'approved';
  return status || 'pending';
}

/**
 * Live applications between a client and a worker (for chat cards + profile CTA).
 * Matches docs that store either `clientId` or `employerId` for the hirer.
 */
export function subscribeToWorkerClientApplications(
  clientId: string,
  workerId: string,
  callback: (apps: ConversationApplication[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('freelancerId', '==', workerId),
  );

  return onSnapshot(
    q,
    async (snapshot) => {
      const relevant = snapshot.docs.filter((appDoc) => {
        const data = appDoc.data();
        const employer = (data.clientId || data.employerId) as string | undefined;
        return employer === clientId;
      });

      const apps = await Promise.all(
        relevant.map(async (appDoc) => {
          const data = appDoc.data();
          const jobDoc = await getDoc(doc(db, JOBS_COLLECTION, data.jobId));
          const jobData = jobDoc.exists() ? (jobDoc.data() as { title?: string }) : null;
          return {
            id: appDoc.id,
            jobId: data.jobId as string,
            jobTitle: jobData?.title || 'Job Post',
            status: normalizeApplicationStatus((data.status as string) || 'pending'),
            appliedAt:
              data.appliedAt instanceof Timestamp
                ? data.appliedAt.toDate()
                : new Date(data.appliedAt),
            negotiationMessage: data.negotiationMessage as string | undefined,
            freelancerId: (data.freelancerId as string) || workerId,
          };
        }),
      );
      callback(apps.sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime()));
    },
    (error) => {
      console.error('subscribeToWorkerClientApplications failed:', error);
      callback([]);
    },
  );
}

/**
 * Count pending applications across all of a client's jobs (home triage).
 */
export function subscribeToPendingApplicationCount(
  clientId: string,
  callback: (count: number) => void,
): Unsubscribe {
  const q = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('clientId', '==', clientId),
    where('status', '==', 'pending'),
  );

  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.size),
    (error) => {
      console.error('subscribeToPendingApplicationCount failed:', error);
      callback(0);
    },
  );
}

/**
 * Latest pending application from a worker to this client (profile hire CTA).
 */
export async function getLatestPendingApplicationFromWorker(
  clientId: string,
  workerId: string,
): Promise<ConversationApplication | null> {
  const q = query(
    collection(db, APPLICATIONS_COLLECTION),
    where('freelancerId', '==', workerId),
    where('clientId', '==', clientId),
    where('status', '==', 'pending'),
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;

  const enriched = await Promise.all(
    snapshot.docs.map(async (appDoc) => {
      const data = appDoc.data();
      const jobDoc = await getDoc(doc(db, JOBS_COLLECTION, data.jobId));
      const jobData = jobDoc.exists() ? (jobDoc.data() as { title?: string }) : null;
      return {
        id: appDoc.id,
        jobId: data.jobId as string,
        jobTitle: jobData?.title || 'Job Post',
        status: 'pending',
        appliedAt:
          data.appliedAt instanceof Timestamp
            ? data.appliedAt.toDate()
            : new Date(data.appliedAt),
        negotiationMessage: data.negotiationMessage as string | undefined,
        freelancerId: (data.freelancerId as string) || workerId,
      } satisfies ConversationApplication;
    }),
  );

  return enriched.sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime())[0] ?? null;
}
