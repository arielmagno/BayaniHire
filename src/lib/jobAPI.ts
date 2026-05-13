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
} from 'firebase/firestore';
import type { JobApplication, JobPosting } from '../types/matching';
import { db } from './firebase';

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
      id: jobSnap.id,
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
        completedAt:
          data.completedAt instanceof Timestamp
            ? data.completedAt.toDate()
            : data.completedAt
              ? new Date(data.completedAt)
              : undefined,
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

    if (status === 'completed' || status === 'filled') {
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
    const applicationsRef = collection(db, 'jobApplications');

    const application: Omit<JobApplication, 'id'> = {
      jobId,
      freelancerId,
      status: 'pending',
      appliedAt: new Date(),
      message,
    };

    const docRef = await addDoc(applicationsRef, {
      ...application,
      appliedAt: serverTimestamp(),
    });

    // Increment applicants count on job
    const jobRef = doc(db, 'jobs', jobId);
    const jobSnap = await getDoc(jobRef);
    if (jobSnap.exists()) {
      const currentCount = jobSnap.data().applicantsCount || 0;
      await updateDoc(jobRef, {
        applicantsCount: currentCount + 1,
      });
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
        id: doc.id,
        ...data,
        appliedAt:
          data.appliedAt instanceof Timestamp ? data.appliedAt.toDate() : new Date(data.appliedAt),
        respondedAt:
          data.respondedAt instanceof Timestamp
            ? data.respondedAt.toDate()
            : data.respondedAt
              ? new Date(data.respondedAt)
              : undefined,
      } as JobApplication);
    });

    return applications;
  } catch (error) {
    console.error('Error fetching job applications:', error);
    throw error;
  }
}

/**
 * Mark a job as completed with hired freelancer
 */
export async function markJobAsCompleted(jobId: string, hiredFreelancerId: string): Promise<void> {
  try {
    const jobRef = doc(db, 'jobs', jobId);

    await updateDoc(jobRef, {
      status: 'completed',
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
