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
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type { JobInvitation, JobApplication } from '../types/jobInvitation';
import type { JobPosting } from '../types/matching';
import { getOrCreateConversation, sendMessage } from './messagingAPI';
import { getUserProfile } from './userAPI';
import { createNotification } from './notificationAPI';
import { logger } from '../utils/logger';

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
  const text = `🎯 ${clientProfile.name} invited you to apply for ${jobPostIds.length} job${jobPostIds.length > 1 ? 's' : ''}: ${jobTitles}`;

  await sendMessage(conversationId, clientId, workerId, text, 'system', {
    invitationId: invitationRef.id,
    jobPostIds,
    jobInvitationEvent: 'job_invitation_sent',
  });

  // Create notification for worker
  await createNotification({
    userId: workerId,
    type: 'job_invitation',
    title: 'New Job Offer!',
    body: `Congrats! ${clientProfile.name} has sent you a job offer.`,
    metadata: {
      senderId: clientId,
      senderName: clientProfile.name,
      invitationId: invitationRef.id,
      targetScreen: 'chat',
      conversationId,
    },
  });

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
  const negotiationText = negotiationMessage ? ` with a message: "${negotiationMessage}"` : '';
  const text = `📋 ${workerProfile.name} applied to your job post "${jobData.title}"${negotiationText}`;

  await sendMessage(conversationId, workerId, clientId, text, 'system', {
    applicationId: applicationRef.id,
    jobId: jobPostId,
    jobInvitationEvent: 'job_application_received',
  });

  // Create notification for client
  await createNotification({
    userId: clientId,
    type: 'job_application',
    title: 'New Application!',
    body: `${workerProfile.name} applied to "${jobData.title}"`,
    metadata: {
      senderId: workerId,
      senderName: workerProfile.name,
      applicationId: applicationRef.id,
      jobId: jobPostId,
      targetScreen: 'chat',
      conversationId,
    },
  });

  logger.info('[JobApplication] Created from chat', {
    applicationId: applicationRef.id,
    workerId,
    jobPostId,
    fromInvitation: !!invitationId,
  });

  return applicationRef.id;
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
      postedAt: data.postedAt instanceof Timestamp ? data.postedAt.toDate() : new Date(data.postedAt),
      expiresAt: data.expiresAt instanceof Timestamp ? data.expiresAt.toDate() : data.expiresAt ? new Date(data.expiresAt) : undefined,
      startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : data.startDate ? new Date(data.startDate) : undefined,
    } as JobPosting;
  });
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
