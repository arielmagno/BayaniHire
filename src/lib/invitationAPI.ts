/**
 * Invitation API - Firestore operations for job invitations
 * Handles hiring managers inviting freelancers to jobs
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { JobInvitation } from '../types/matching';
import { db } from './firebase';
import { getJobPosting } from './jobAPI';
import { createNotification } from './notificationAPI';
import { getUserProfile } from './userAPI';

/**
 * Create a job invitation (hiring manager invites freelancer)
 */
export async function createJobInvitation(
  jobId: string,
  freelancerId: string,
  message?: string,
): Promise<string> {
  try {
    // Fetch job details
    const job = await getJobPosting(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    // Fetch hirer details
    const hirer = await getUserProfile(job.hirerId);
    if (!hirer) {
      throw new Error('Hirer not found');
    }

    const invitationsRef = collection(db, 'jobInvitations');

    const invitation: Omit<JobInvitation, 'id'> = {
      jobId,
      jobTitle: job.title,
      jobDescription: job.description,
      hirerId: job.hirerId,
      hirerName: hirer.name,
      hirerPhoto: hirer.photoURL,
      freelancerId,
      skillsRequired: job.skillsRequired,
      location: job.location,
      budget: job.budget,
      duration: job.duration,
      startDate: job.startDate,
      status: 'pending',
      invitedAt: new Date(),
      message,
    };

    const docRef = await addDoc(invitationsRef, {
      ...invitation,
      invitedAt: serverTimestamp(),
      startDate: job.startDate ? Timestamp.fromDate(new Date(job.startDate)) : null,
    });

    // Update freelancer's pending invitations count
    const freelancerRef = doc(db, 'users', freelancerId);
    const freelancerSnap = await getDoc(freelancerRef);
    if (freelancerSnap.exists()) {
      const currentCount = freelancerSnap.data().pendingInvitations || 0;
      await updateDoc(freelancerRef, {
        pendingInvitations: currentCount + 1,
      });
    }

    try {
      await createNotification(
        freelancerId,
        'job_invitation',
        'New Job Invitation',
        `${hirer.name} invited you to "${job.title}"`,
        {
          invitationId: docRef.id,
          jobId,
          senderId: job.hirerId,
          senderName: hirer.name,
          targetScreen: 'job-invitations',
        },
      );
    } catch (notificationError) {
      console.error('Failed to create job invitation notification:', notificationError);
    }

    console.log('✅ Job invitation created:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating job invitation:', error);
    throw error;
  }
}

/**
 * Get all job invitations for a freelancer
 */
export async function getJobInvitations(
  freelancerId: string,
  statusFilter?: JobInvitation['status'],
): Promise<JobInvitation[]> {
  const invitationsRef = collection(db, 'jobInvitations');

  const mapDocs = (querySnapshot: Awaited<ReturnType<typeof getDocs>>): JobInvitation[] => {
    const invitations: JobInvitation[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown> & {
        invitedAt?: Timestamp | string | Date;
        respondedAt?: Timestamp | string | Date;
        startDate?: Timestamp | string | Date;
      };
      invitations.push({
        id: docSnap.id,
        ...(data as object),
        invitedAt:
          data.invitedAt instanceof Timestamp
            ? data.invitedAt.toDate()
            : data.invitedAt
              ? new Date(data.invitedAt as string | Date)
              : new Date(),
        respondedAt:
          data.respondedAt instanceof Timestamp
            ? data.respondedAt.toDate()
            : data.respondedAt
              ? new Date(data.respondedAt as string | Date)
              : undefined,
        startDate:
          data.startDate instanceof Timestamp
            ? data.startDate.toDate()
            : data.startDate
              ? new Date(data.startDate as string | Date)
              : undefined,
      } as JobInvitation);
    });
    return invitations.sort((a, b) => b.invitedAt.getTime() - a.invitedAt.getTime());
  };

  try {
    let q = query(
      invitationsRef,
      where('freelancerId', '==', freelancerId),
      orderBy('invitedAt', 'desc'),
    );

    if (statusFilter) {
      q = query(
        invitationsRef,
        where('freelancerId', '==', freelancerId),
        where('status', '==', statusFilter),
        orderBy('invitedAt', 'desc'),
      );
    }

    return mapDocs(await getDocs(q));
  } catch (error) {
    // Missing composite index: fall back to equality-only query + client sort.
    console.warn('Ordered invitations query failed; falling back without orderBy:', error);
    try {
      const fallbackConstraints = statusFilter
        ? [
            where('freelancerId', '==', freelancerId),
            where('status', '==', statusFilter),
          ]
        : [where('freelancerId', '==', freelancerId)];
      const fallbackQuery = query(invitationsRef, ...fallbackConstraints);
      return mapDocs(await getDocs(fallbackQuery));
    } catch (fallbackError) {
      console.error('Error fetching job invitations:', fallbackError);
      throw fallbackError;
    }
  }
}

/**
 * Respond to a job invitation (accept or decline)
 */
export async function respondToInvitation(
  invitationId: string,
  action: 'accepted' | 'declined',
): Promise<void> {
  try {
    const invitationRef = doc(db, 'jobInvitations', invitationId);
    const invitationSnap = await getDoc(invitationRef);

    if (!invitationSnap.exists()) {
      throw new Error('Invitation not found');
    }

    const invitationData = invitationSnap.data();

    // Update invitation status
    await updateDoc(invitationRef, {
      status: action,
      respondedAt: serverTimestamp(),
    });

    // Decrement freelancer's pending invitations count
    const freelancerRef = doc(db, 'users', invitationData.freelancerId);
    const freelancerSnap = await getDoc(freelancerRef);
    if (freelancerSnap.exists()) {
      const currentCount = freelancerSnap.data().pendingInvitations || 0;
      await updateDoc(freelancerRef, {
        pendingInvitations: Math.max(0, currentCount - 1),
      });
    }

    try {
      const freelancer = await getUserProfile(invitationData.freelancerId);
      await createNotification(
        invitationData.hirerId,
        'invitation_response',
        action === 'accepted' ? 'Invitation Accepted' : 'Invitation Declined',
        `${
          freelancer?.name || 'A worker'
        } ${action === 'accepted' ? 'accepted' : 'declined'} your invitation for "${invitationData.jobTitle}"`,
        {
          invitationId,
          invitationStatus: action,
          jobId: invitationData.jobId,
          senderId: invitationData.freelancerId,
          senderName: freelancer?.name || 'Worker',
          targetScreen: 'sent-invitations',
        },
      );
    } catch (notificationError) {
      console.error('Failed to create invitation response notification:', notificationError);
    }

    console.log(`✅ Invitation ${action}:`, invitationId);
  } catch (error) {
    console.error('Error responding to invitation:', error);
    throw error;
  }
}

/**
 * Get pending invitations count for a freelancer
 */
export async function getPendingInvitationsCount(freelancerId: string): Promise<number> {
  try {
    const invitationsRef = collection(db, 'jobInvitations');
    const q = query(
      invitationsRef,
      where('freelancerId', '==', freelancerId),
      where('status', '==', 'pending'),
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('Error fetching pending invitations count:', error);
    return 0;
  }
}

/**
 * Get invitations sent by a hiring manager
 */
export async function getSentInvitations(hirerId: string): Promise<JobInvitation[]> {
  try {
    const invitationsRef = collection(db, 'jobInvitations');
    const q = query(invitationsRef, where('hirerId', '==', hirerId), orderBy('invitedAt', 'desc'));

    const querySnapshot = await getDocs(q);
    const invitations: JobInvitation[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      invitations.push({
        id: doc.id,
        ...data,
        invitedAt:
          data.invitedAt instanceof Timestamp ? data.invitedAt.toDate() : new Date(data.invitedAt),
        respondedAt:
          data.respondedAt instanceof Timestamp
            ? data.respondedAt.toDate()
            : data.respondedAt
              ? new Date(data.respondedAt)
              : undefined,
        startDate:
          data.startDate instanceof Timestamp
            ? data.startDate.toDate()
            : data.startDate
              ? new Date(data.startDate)
              : undefined,
      } as JobInvitation);
    });

    return invitations;
  } catch (error) {
    console.error('Error fetching sent invitations:', error);
    throw error;
  }
}
