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
      throw new Error('Walang ganitong job.');
    }
    const jd = jobSnap.data();
    if (jd.hirerId === freelancerId) {
      throw new Error('Hindi ka maaaring mag-apply sa sarili mong post.');
    }
    if (jd.status !== 'active') {
      throw new Error('Hindi na tumatanggap ng applications ang job na ito.');
    }
    if (typeof jd.hiredFreelancerId === 'string' && jd.hiredFreelancerId.trim().length > 0) {
      throw new Error('May nai-hire na para sa post na ito — isang worker lang bawat job.');
    }

    const applicationsRef = collection(db, 'jobApplications');

    const docRef = await addDoc(applicationsRef, {
      jobId,
      freelancerId,
      employerId: jd.hirerId,
      status: 'pending',
      coverLetter: message ?? '',
      appliedAt: serverTimestamp(),
    });

    const currentCount = typeof jd.applicantsCount === 'number' ? jd.applicantsCount : 0;
    await updateDoc(jobRef, {
      applicantsCount: currentCount + 1,
    });

    // Real-time notification for the hirer: a worker applied to their job.
    try {
      const applicantProfile = await getUserProfile(freelancerId);
      const applicantName = applicantProfile?.name || 'A skilled worker';
      await createNotification(
        jd.hirerId,
        'job_application',
        'New Job Application',
        `${applicantName} applied to your job post "${jd.title}"`,
        {
          applicationId: docRef.id,
          jobId,
          senderId: freelancerId,
          senderName: applicantName,
          targetScreen: 'job-detail',
        }
      );
    } catch (err) {
      console.error('Failed to create notification for job application:', err);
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

async function sendJobApplicationSystemLine(
  hirerId: string,
  peerId: string,
  body: string,
  jobId: string,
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

  await sendMessage(conversationId, hirerId, peerId, body, 'system', { jobId });
}

/**
 * Hire exactly one worker for a job; mark others not selected and notify via in-chat system messages.
 */
export async function hireApplicantForJob(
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
  if (job.status !== 'active') {
    throw new Error('Hindi na active ang job.');
  }
  if (typeof job.hiredFreelancerId === 'string' && job.hiredFreelancerId.trim().length > 0) {
    throw new Error('May nai-hire na — isang worker lang bawat post.');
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

  // Real-time Notification Trigger for the hired worker
  try {
    await createNotification(
      hiredFreelancerId,
      'application_status',
      'Application Accepted',
      `Congratulations! You have been hired for the job: "${title}"`,
      {
        applicationId,
        jobId,
        senderId: hirerId,
        targetScreen: 'worker-job-detail',
      }
    );
  } catch (err) {
    console.error('Failed to create accepted notification:', err);
  }

  await sendJobApplicationSystemLine(
    hirerId,
    hiredFreelancerId,
    `BayaniHire: Congrats! Napili kang manggagawa para sa "${title}". Makipag-usap sa client para sa susunod na hakbang.`,
    jobId,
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
      `BayaniHire: Salamat sa application mo sa "${title}". Napili na ang ibang manggagawa para sa post na ito.`,
      jobId,
    );
  }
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
    `BayaniHire: Salamat sa application mo sa "${title}". Hindi ito napili ngayon; maaari kang mag-apply sa iba pang post.`,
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
