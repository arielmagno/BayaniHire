/**
 * Job API - Firestore operations for job postings
 * Handles job creation, management, applications, and completion
 */

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { JobApplication, JobPosting } from '../types/matching';
import { db } from './firebase';
import { getOrCreateConversation, sendMessage } from './messagingAPI';
import { getUserProfile } from './userAPI';
import { createNotification } from './notificationAPI';
import { trackEvent, FunnelEvent } from './analytics';
import { WORK_ORDER_VERSION } from '../types/workOrder';
import {
  assertCanApplyToday,
  capabilitiesForProfile,
} from './applicationQuota';

/**
 * Create a new job posting
 */
export async function createJobPosting(
  hirerId: string,
  jobData: Omit<
    JobPosting,
    'id' | 'hirerId' | 'postedAt' | 'status' | 'applicantsCount' | 'viewsCount'
  >,
): Promise<string> {
  try {
    const jobsRef = collection(db, 'jobs');

    // Calculate expiry date (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const newJob: Omit<JobPosting, 'id'> = {
      ...jobData,
      hirerId,
      status: 'active',
      applicantsCount: 0,
      viewsCount: 0,
      postedAt: new Date(),
      expiresAt,
    };

    const docRef = await addDoc(jobsRef, {
      ...newJob,
      postedAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresAt),
    });

    console.log('✅ Job posting created:', docRef.id);
    trackEvent(FunnelEvent.JobPosted, { jobId: docRef.id, hirerId });
    return docRef.id;
  } catch (error) {
    console.error('Error creating job posting:', error);
    throw error;
  }
}

/**
 * Get a single job posting by ID
 */
export async function getJobPosting(jobId: string): Promise<JobPosting | null> {
  try {
    const jobRef = doc(db, 'jobs', jobId);
    const jobSnap = await getDoc(jobRef);

    if (!jobSnap.exists()) {
      return null;
    }

    const data = jobSnap.data();
    return {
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
      completedAt:
        data.completedAt instanceof Timestamp
          ? data.completedAt.toDate()
          : data.completedAt
            ? new Date(data.completedAt)
            : undefined,
      id: jobSnap.id,
    } as JobPosting;
  } catch (error) {
    console.error('Error fetching job posting:', error);
    throw error;
  }
}

/**
 * Get all job postings for a hiring manager
 */
export async function getMyJobPostings(
  hirerId: string,
  statusFilter?: JobPosting['status'],
): Promise<JobPosting[]> {
  try {
    const jobsRef = collection(db, 'jobs');
    let q = query(jobsRef, where('hirerId', '==', hirerId), orderBy('postedAt', 'desc'));

    if (statusFilter) {
      q = query(
        jobsRef,
        where('hirerId', '==', hirerId),
        where('status', '==', statusFilter),
        orderBy('postedAt', 'desc'),
      );
    }

    const querySnapshot = await getDocs(q);
    const jobs: JobPosting[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      jobs.push({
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
        completedAt:
          data.completedAt instanceof Timestamp
            ? data.completedAt.toDate()
            : data.completedAt
              ? new Date(data.completedAt)
              : undefined,
        id: doc.id,
      } as JobPosting);
    });

    return jobs;
  } catch (error) {
    console.error('Error fetching job postings:', error);
    throw error;
  }
}

/**
 * Get all active job postings (for browsing)
 */
export async function getAllActiveJobs(): Promise<JobPosting[]> {
  try {
    const jobsRef = collection(db, 'jobs');
    const q = query(jobsRef, where('status', '==', 'active'), orderBy('postedAt', 'desc'));

    const querySnapshot = await getDocs(q);
    const jobs: JobPosting[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      jobs.push({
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
        id: doc.id,
      } as JobPosting);
    });

    return jobs;
  } catch (error) {
    console.error('Error fetching active jobs:', error);
    throw error;
  }
}

/**
 * Update a job posting (for editing)
 */
export async function updateJobPosting(
  jobId: string,
  updates: Partial<
    Omit<JobPosting, 'id' | 'hirerId' | 'postedAt' | 'status' | 'applicantsCount' | 'viewsCount'>
  >,
): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);

    // Convert Date objects to Firestore Timestamps
    const updateData: Record<string, any> = { ...updates };

    if (updates.startDate) {
      updateData.startDate = Timestamp.fromDate(new Date(updates.startDate));
    }
    if (updates.expiresAt) {
      updateData.expiresAt = Timestamp.fromDate(new Date(updates.expiresAt));
    }

    await updateDoc(jobRef, updateData);

    console.log('✅ Job posting updated:', jobId);
  } catch (error) {
    console.error('Error updating job posting:', error);
    throw error;
  }
}

/**
 * Update job status
 */
export async function updateJobStatus(jobId: string, status: JobPosting['status']): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);

    const updateData: Record<string, any> = {
      status,
    };

    if (status === 'filled') {
      updateData.completedAt = serverTimestamp();
    }

    await updateDoc(jobRef, updateData);

    console.log(`✅ Job status updated to: ${status}`, jobId);
  } catch (error) {
    console.error('Error updating job status:', error);
    throw error;
  }
}

/**
 * Delete a job posting
 */
export async function deleteJobPosting(jobId: string): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);
    await deleteDoc(jobRef);

    console.log('✅ Job posting deleted:', jobId);
  } catch (error) {
    console.error('Error deleting job posting:', error);
    throw error;
  }
}

/**
 * Search jobs by filters
 */
export async function searchJobs(filters: {
  skills?: string[];
  location?: { lat: number; lng: number; radius: number };
  budgetRange?: { min: number; max: number };
}): Promise<JobPosting[]> {
  try {
    const jobsRef = collection(db, 'jobs');
    let q = query(jobsRef, where('status', '==', 'active'), orderBy('postedAt', 'desc'));

    // If skills filter provided, use array-contains-any
    if (filters.skills && filters.skills.length > 0) {
      q = query(
        jobsRef,
        where('status', '==', 'active'),
        where('skillsRequired', 'array-contains-any', filters.skills.slice(0, 10)),
        orderBy('postedAt', 'desc'),
      );
    }

    const querySnapshot = await getDocs(q);
    let jobs: JobPosting[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      jobs.push({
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
        id: doc.id,
      } as JobPosting);
    });

    // Filter by location (client-side for MVP)
    if (filters.location) {
      jobs = jobs.filter((job) => {
        const distance = calculateDistance(
          filters.location!.lat,
          filters.location!.lng,
          job.location.lat,
          job.location.lng,
        );
        return distance <= filters.location!.radius;
      });
    }

    // Filter by budget range (client-side)
    if (filters.budgetRange) {
      jobs = jobs.filter((job) => {
        return (
          job.budget.max >= filters.budgetRange!.min && job.budget.min <= filters.budgetRange!.max
        );
      });
    }

    return jobs;
  } catch (error) {
    console.error('Error searching jobs:', error);
    throw error;
  }
}

/**
 * Apply to a job (create job application)
 */
export async function applyToJob(
  jobId: string,
  freelancerId: string,
  message?: string,
): Promise<string> {
  try {
    const jobRef = doc(db, 'jobs', jobId);
    const jobSnap = await getDoc(jobRef);
    if (!jobSnap.exists()) {
      throw new Error('Job not found.');
    }
    const jd = jobSnap.data();
    if (jd.hirerId === freelancerId) {
      throw new Error('You cannot apply to your own job post.');
    }
    if (jd.status !== 'active') {
      throw new Error('This job is no longer accepting applications.');
    }
    if (typeof jd.hiredFreelancerId === 'string' && jd.hiredFreelancerId.trim().length > 0) {
      throw new Error('This job already has a hired worker. Only one worker can be hired per job.');
    }

    const applicantProfile = await getUserProfile(freelancerId);
    await assertCanApplyToday(freelancerId, capabilitiesForProfile(applicantProfile));

    const applicationsRef = collection(db, 'jobApplications');

    const docRef = await addDoc(applicationsRef, {
      jobId,
      freelancerId,
      employerId: jd.hirerId,
      // Alias used by chat application subscriptions / decide CTAs
      clientId: jd.hirerId,
      status: 'pending',
      coverLetter: message ?? '',
      appliedAt: serverTimestamp(),
    });

    const currentCount = typeof jd.applicantsCount === 'number' ? jd.applicantsCount : 0;
    await updateDoc(jobRef, {
      applicantsCount: currentCount + 1,
    });

    // Real-time notification + seeded chat thread for the hirer.
    try {
      const applicantName = applicantProfile?.name || 'A skilled worker';
      const hirerId = jd.hirerId as string;
      const hirerProfile = await getUserProfile(hirerId);

      let conversationId: string | undefined;
      if (applicantProfile && hirerProfile) {
        conversationId = await getOrCreateConversation(
          freelancerId,
          hirerId,
          {
            name: applicantProfile.name,
            photoURL: applicantProfile.photoURL || '',
            skills: applicantProfile.skills || [],
          },
          {
            name: hirerProfile.name,
            photoURL: hirerProfile.photoURL || '',
            skills: hirerProfile.skills || [],
          },
        );

        const note = typeof message === 'string' && message.trim() ? message.trim() : '';
        const systemBody = note
          ? `📋 ${applicantName} applied for "${jd.title}". Note: "${note.slice(0, 200)}${note.length > 200 ? '…' : ''}"`
          : `📋 ${applicantName} applied for "${jd.title}".`;

        await sendMessage(conversationId, freelancerId, hirerId, systemBody, 'system', {
          applicationId: docRef.id,
          jobId,
          jobInvitationEvent: 'job_application_received',
        });
      }

      await createNotification(
        hirerId,
        'job_application',
        'New Job Application',
        `${applicantName} applied to your job post "${jd.title}"`,
        {
          applicationId: docRef.id,
          jobId,
          senderId: freelancerId,
          senderName: applicantName,
          targetScreen: conversationId ? 'chat' : 'job-detail',
          ...(conversationId ? { conversationId } : {}),
        },
      );
    } catch (err) {
      console.error('Failed to create notification/chat for job application:', err);
    }

    console.log('✅ Job application created:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error applying to job:', error);
    throw error;
  }
}

/**
 * Get all applications for a job
 */
export async function getJobApplications(jobId: string): Promise<JobApplication[]> {
  try {
    const applicationsRef = collection(db, 'jobApplications');
    const q = query(applicationsRef, where('jobId', '==', jobId), orderBy('appliedAt', 'desc'));

    const querySnapshot = await getDocs(q);
    const applications: JobApplication[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      applications.push({
        ...data,
        appliedAt:
          data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
        respondedAt:
          data.respondedAt instanceof Timestamp
            ? data.respondedAt.toDate()
            : data.respondedAt
              ? new Date(data.respondedAt)
              : undefined,
        id: doc.id,
      } as JobApplication);
    });

    return applications;
  } catch (error) {
    console.error('Error fetching job applications:', error);
    throw error;
  }
}

/**
 * Current user's application for a job (if any). Used for worker read-only job view.
 */
export async function getFreelancerApplicationForJob(
  jobId: string,
  freelancerId: string,
): Promise<JobApplication | null> {
  try {
    const applicationsRef = collection(db, 'jobApplications');
    const q = query(
      applicationsRef,
      where('jobId', '==', jobId),
      where('freelancerId', '==', freelancerId),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    const data = d.data();
    return {
      ...data,
      appliedAt:
        data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
      respondedAt:
        data.respondedAt instanceof Timestamp
          ? data.respondedAt.toDate()
          : data.respondedAt
            ? new Date(data.respondedAt)
            : undefined,
      id: d.id,
    } as JobApplication;
  } catch (error) {
    console.error('Error fetching freelancer application:', error);
    throw error;
  }
}

const OPEN_APPLICATION_STATUSES = new Set([
  'pending',
  'viewed',
  'shortlisted',
  'accepted',
]);

async function hasOpenApplicationAsFreelancer(
  freelancerId: string,
  employerId: string,
): Promise<boolean> {
  const applicationsRef = collection(db, 'jobApplications');
  const q = query(applicationsRef, where('freelancerId', '==', freelancerId));
  const snap = await getDocs(q);
  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const employer = (data.employerId || data.clientId) as string | undefined;
    if (employer !== employerId) continue;
    if (OPEN_APPLICATION_STATUSES.has(String(data.status))) return true;
  }
  return false;
}

/**
 * True when either user has an open job application toward the other
 * (pending / viewed / shortlisted / accepted). Unlocks work chat without a swipe match.
 */
export async function hasOpenJobApplicationBetween(
  userA: string,
  userB: string,
): Promise<boolean> {
  if (!userA || !userB || userA === userB) return false;
  try {
    const [aToB, bToA] = await Promise.all([
      hasOpenApplicationAsFreelancer(userA, userB),
      hasOpenApplicationAsFreelancer(userB, userA),
    ]);
    return aToB || bToA;
  } catch (error) {
    console.error('Error checking open job application between users:', error);
    return false;
  }
}

async function sendJobApplicationSystemLine(
  hirerId: string,
  peerId: string,
  body: string,
  jobId: string,
  bookingId?: string,
  extraMeta?: {
    hireEvent?: 'hired' | 'not_selected';
    jobTitle?: string;
    workerId?: string;
    hirerId?: string;
  },
): Promise<void> {
  const [hirer, peer] = await Promise.all([getUserProfile(hirerId), getUserProfile(peerId)]);
  if (!hirer || !peer) return;

  const hirerDetails = {
    name: hirer.name,
    photoURL: hirer.photoURL || '',
    skills: hirer.skills || [],
  };
  const peerDetails = {
    name: peer.name,
    photoURL: peer.photoURL || '',
    skills: peer.skills || [],
  };

  const conversationId = await getOrCreateConversation(
    hirerId,
    peerId,
    hirerDetails,
    peerDetails,
  );

  await sendMessage(conversationId, hirerId, peerId, body, 'system', {
    jobId,
    bookingId,
    ...extraMeta,
    actorName: hirer.name,
  });
}

/**
 * Hire exactly one worker for a job; mark others not selected and notify via in-chat system messages.
 * Pass `existingBookingId` when the client already completed Book this worker — links that booking
 * instead of auto-creating a confirmed one.
 */
export async function hireApplicantForJob(
  jobId: string,
  hirerId: string,
  applicationId: string,
  options?: { existingBookingId?: string },
): Promise<string> {
  const jobRef = doc(db, 'jobs', jobId);
  const jobSnap = await getDoc(jobRef);
  if (!jobSnap.exists()) {
    throw new Error('Job not found');
  }
  const job = jobSnap.data();
  if (job.hirerId !== hirerId) {
    throw new Error('Not your job');
  }
  if (job.status !== 'active') {
    throw new Error('This job is no longer active.');
  }
  if (typeof job.hiredFreelancerId === 'string' && job.hiredFreelancerId.trim().length > 0) {
    throw new Error('A worker has already been hired for this job post.');
  }

  const hiredAppRef = doc(db, 'jobApplications', applicationId);
  const hiredAppSnap = await getDoc(hiredAppRef);
  if (!hiredAppSnap.exists()) {
    throw new Error('Application not found');
  }
  const hiredApp = hiredAppSnap.data();
  if (hiredApp.jobId !== jobId) {
    throw new Error('Application does not belong to this job');
  }
  const hiredFreelancerId = hiredApp.freelancerId as string;

  const appsQ = query(collection(db, 'jobApplications'), where('jobId', '==', jobId));
  const appsSnap = await getDocs(appsQ);

  const batch = writeBatch(db);
  batch.update(jobRef, {
    status: 'filled',
    hiredFreelancerId,
    completedAt: serverTimestamp(),
  });

  const rejectApplicants: Array<{ freelancerId: string; applicationId: string }> = [];
  appsSnap.forEach((d) => {
    const data = d.data();
    const fid = data.freelancerId as string;
    if (d.id === applicationId) {
      batch.update(d.ref, {
        status: 'accepted',
        respondedAt: serverTimestamp(),
      });
      return;
    }
    if (data.status === 'pending') {
      batch.update(d.ref, {
        status: 'rejected',
        respondedAt: serverTimestamp(),
      });
      if (fid !== hiredFreelancerId) {
        rejectApplicants.push({ freelancerId: fid, applicationId: d.id });
      }
    }
  });

  await batch.commit();

  const title = (job.title as string) || 'Trabaho';
  const jobDescription = (job.description as string) || '';
  const existingBookingId = options?.existingBookingId?.trim();

  let bookingId = existingBookingId || '';

  if (existingBookingId) {
    // Client already sent a Book this worker request — attach job context only.
    try {
      await updateDoc(doc(db, 'bookings', existingBookingId), {
        jobId,
        applicationId,
        sourceJobId: jobId,
        source: 'jobPost',
        jobTitle: title,
        scopeOfWork: jobDescription.trim() || title,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to link booking to hired application:', error);
    }

    try {
      const hirer = await getUserProfile(hirerId);
      const worker = await getUserProfile(hiredFreelancerId);
      if (hirer && worker) {
        await getOrCreateConversation(
          hirerId,
          hiredFreelancerId,
          {
            name: hirer.name || 'Client',
            photoURL: hirer.photoURL || '',
            skills: hirer.skills ?? [],
          },
          {
            name: worker.name || 'Worker',
            photoURL: worker.photoURL || '',
            skills: worker.skills ?? [],
          },
        );
      }
    } catch (error) {
      console.error('Failed to ensure conversation after hire-from-booking:', error);
    }
  } else {
    // Legacy / fallback: create a confirmed booking from the job posting
    const jobBudget = job.budget as { min: number; max: number; type: 'hourly' | 'fixed' | 'daily' };
    const jobLocation = job.location as {
      lat: number;
      lng: number;
      address?: string;
      city?: string;
    };
    const jobStartDate = job.startDate instanceof Timestamp ? job.startDate.toDate() : new Date();

    const pricingMode = jobBudget.type === 'hourly' ? 'hourly' : 'full_day';
    const estimatedRate = jobBudget.type === 'hourly' ? jobBudget.min : Math.round(jobBudget.min / 8);
    const duration = job.duration as string | undefined;

    let bookingDays = 1;
    if (duration) {
      const daysMatch = duration.match(/(\d+)\s*day/i);
      const weeksMatch = duration.match(/(\d+)\s*week/i);
      if (daysMatch) bookingDays = parseInt(daysMatch[1], 10);
      else if (weeksMatch) bookingDays = parseInt(weeksMatch[1], 10) * 7;
    }

    const dateKeys: string[] = [];
    for (let i = 0; i < Math.min(bookingDays, 14); i++) {
      const d = new Date(jobStartDate);
      d.setDate(d.getDate() + i);
      dateKeys.push(d.toISOString().split('T')[0]);
    }

    const bookingRef = await addDoc(collection(db, 'bookings'), {
      clientId: hirerId,
      workerId: hiredFreelancerId,
      jobTitle: title,
      scopeOfWork: jobDescription.trim() || title,
      scheduledAt: Timestamp.fromDate(jobStartDate),
      durationHours: pricingMode === 'hourly' ? 8 : bookingDays * 8,
      bookingDays,
      bookingDateKeys: dateKeys,
      pricingMode,
      hoursPerSession: pricingMode === 'hourly' ? 8 : 0,
      description: `${title}\n\n${jobDescription}`,
      location: jobLocation.address || jobLocation.city || 'See job details',
      attachmentPhotoURL: '',
      locationLat: jobLocation.lat,
      locationLng: jobLocation.lng,
      timeSlotLabel: 'Morning (8:00 AM - 12:00 PM)',
      hourlyRateSnapshot: estimatedRate,
      totalSnapshot: jobBudget.min,
      workerMessage: '',
      status: 'confirmed',
      jobId,
      applicationId,
      workOrderVersion: WORK_ORDER_VERSION,
      source: 'jobPost',
      sourceJobId: jobId,
      addressVisibility: 'shared',
      progress: { stage: 'confirmed' },
      paymentConfirmation: { status: 'none' },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    bookingId = bookingRef.id;

    try {
      const hirer = await getUserProfile(hirerId);
      const worker = await getUserProfile(hiredFreelancerId);

      if (hirer && worker) {
        await getOrCreateConversation(
          hirerId,
          hiredFreelancerId,
          {
            name: hirer.name || 'Client',
            photoURL: hirer.photoURL || '',
            skills: hirer.skills ?? [],
          },
          {
            name: worker.name || 'Worker',
            photoURL: worker.photoURL || '',
            skills: worker.skills ?? [],
          },
        );

        await updateDoc(doc(db, 'bookings', bookingId), {
          clientSnapshot: {
            id: hirerId,
            name: hirer.name || 'Client',
            photoURL: hirer.photoURL || '',
          },
          providerSnapshot: {
            id: hiredFreelancerId,
            name: worker.name || 'Worker',
            photoURL: worker.photoURL || '',
          },
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Failed to attach work-order snapshots for hired applicant booking:', error);
    }
  }

  // Real-time Notification Trigger for the hired worker
  try {
    await createNotification(
      hiredFreelancerId,
      'application_status',
      'Application Accepted',
      existingBookingId
        ? `You're selected for "${title}". Review and reply to the booking request.`
        : `Congratulations! You have been hired for the job: "${title}"`,
      {
        applicationId,
        jobId,
        bookingId,
        senderId: hirerId,
        targetScreen: 'worker-job-detail',
      },
    );
  } catch (err) {
    console.error('Failed to create accepted notification:', err);
  }

  await sendJobApplicationSystemLine(
    hirerId,
    hiredFreelancerId,
    existingBookingId
      ? `HireHero: Selected for "${title}". Booking request sent — reply to confirm.`
      : `HireHero: Hired for "${title}".`,
    jobId,
    bookingId,
    {
      hireEvent: 'hired',
      jobTitle: title,
      workerId: hiredFreelancerId,
      hirerId,
    },
  );

  for (const app of rejectApplicants) {
    // Real-time Notification Trigger for rejected workers
    try {
      await createNotification(
        app.freelancerId,
        'application_status',
        'Application Update',
        `Thank you for applying. Another worker was selected for: "${title}"`,
        {
          applicationId: app.applicationId,
          jobId,
          senderId: hirerId,
          targetScreen: 'worker-job-detail',
        }
      );
    } catch (err) {
      console.error('Failed to create rejected notification:', err);
    }

    await sendJobApplicationSystemLine(
      hirerId,
      app.freelancerId,
      `HireHero: Thank you for applying to "${title}". Another worker has been selected for this job post.`,
      jobId,
    );
  }

  return bookingId;
}

/**
 * Reject a single pending applicant; notifies via in-chat system message.
 */
export async function rejectJobApplication(
  jobId: string,
  hirerId: string,
  applicationId: string,
): Promise<void> {
  const jobRef = doc(db, 'jobs', jobId);
  const jobSnap = await getDoc(jobRef);
  if (!jobSnap.exists()) {
    throw new Error('Job not found');
  }
  const job = jobSnap.data();
  if (job.hirerId !== hirerId) {
    throw new Error('Not your job');
  }
  if (typeof job.hiredFreelancerId === 'string' && job.hiredFreelancerId.trim().length > 0) {
    throw new Error('Tapos na ang hiring para sa job na ito.');
  }

  const appRef = doc(db, 'jobApplications', applicationId);
  const appSnap = await getDoc(appRef);
  if (!appSnap.exists()) {
    throw new Error('Application not found');
  }
  const app = appSnap.data();
  if (app.jobId !== jobId) {
    throw new Error('Application does not belong to this job');
  }
  if (app.status !== 'pending') {
    return;
  }

  await updateDoc(appRef, {
    status: 'rejected',
    respondedAt: serverTimestamp(),
  });

  const title = (job.title as string) || 'Trabaho';

  // Real-time Notification Trigger for rejected worker
  try {
    await createNotification(
      app.freelancerId as string,
      'application_status',
      'Application Update',
      `Your application for "${title}" was not selected.`,
      {
        applicationId,
        jobId,
        senderId: hirerId,
        targetScreen: 'worker-job-detail',
      }
    );
  } catch (err) {
    console.error('Failed to create single rejected notification:', err);
  }

  await sendJobApplicationSystemLine(
    hirerId,
    app.freelancerId as string,
    `HireHero: Salamat sa application mo sa "${title}". Hindi ito napili ngayon; maaari kang mag-apply sa iba pang post.`,
    jobId,
  );
}
export async function markJobAsCompleted(jobId: string, hiredFreelancerId: string): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);

    await updateDoc(jobRef, {
      status: 'filled',
      hiredFreelancerId,
      completedAt: serverTimestamp(),
    });

    console.log('✅ Job marked as completed:', jobId);
  } catch (error) {
    console.error('Error marking job as completed:', error);
    throw error;
  }
}

/**
 * Increment job views count
 */
export async function incrementJobViews(jobId: string): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);
    const jobSnap = await getDoc(jobRef);

    if (jobSnap.exists()) {
      const currentViews = jobSnap.data().viewsCount || 0;
      await updateDoc(jobRef, {
        viewsCount: currentViews + 1,
      });
    }
  } catch (error) {
    console.error('Error incrementing job views:', error);
    // Don't throw - non-critical operation
  }
}

// Helper function: Calculate distance between two points (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

export async function getWorkerAppliedJobIds(workerId: string): Promise<string[]> {
  try {
    const q = query(
      collection(db, 'jobApplications'),
      where('freelancerId', '==', workerId)
    );
    const snap = await getDocs(q);
    const jobIds: string[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data.jobId) {
        jobIds.push(data.jobId);
      }
    });
    return jobIds;
  } catch (error) {
    console.error('Error fetching worker applied job IDs:', error);
    return [];
  }
}

export async function getJobApplication(applicationId: string): Promise<JobApplication | null> {
  try {
    const appRef = doc(db, 'jobApplications', applicationId);
    const appSnap = await getDoc(appRef);
    if (!appSnap.exists()) {
      return null;
    }
    const data = appSnap.data();
    return {
      ...data,
      appliedAt:
        data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
      respondedAt:
        data.respondedAt instanceof Timestamp
          ? data.respondedAt.toDate()
          : data.respondedAt
            ? new Date(data.respondedAt)
            : undefined,
      id: appSnap.id,
    } as JobApplication;
  } catch (error) {
    console.error('Error fetching job application:', error);
    throw error;
  }
}
