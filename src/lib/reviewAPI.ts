/**
 * Review API - Firestore operations for reviews and testimonials
 * Uses separate 'reviews' collection for scalability (Option B from decisions)
 */

import type { QueryDocumentSnapshot } from 'firebase/firestore';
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
} from 'firebase/firestore';
import type { AccountType, Testimonial } from '../types/matching';
import { db } from './firebase';
import { getJobPosting } from './jobAPI';
import { getUserProfile } from './userAPI';

function mapReviewDocSnap(d: QueryDocumentSnapshot): Testimonial {
  const data = d.data();
  return {
    id: d.id,
    clientId: data.reviewerId,
    clientName: data.clientName,
    rating: data.rating,
    comment: data.comment,
    workType: data.workType,
    completedDate:
      data.completedDate instanceof Timestamp
        ? data.completedDate.toDate()
        : new Date(data.completedDate),
    wouldHireAgain: data.wouldHireAgain,
    photos: data.photos,
  } as Testimonial;
}

function sortTestimonialsByCompletedDesc(reviews: Testimonial[]): Testimonial[] {
  return [...reviews].sort((a, b) => b.completedDate.getTime() - a.completedDate.getTime());
}

/**
 * Submit a review after job/booking completion.
 * Prefer bookingId (Phase 1). jobId remains for legacy dual-write.
 */
export async function submitReview(
  jobId: string,
  reviewerId: string,
  revieweeId: string,
  rating: number,
  comment: string,
  workType: string,
  wouldHireAgain?: boolean,
  photos?: string[],
  bookingId?: string,
): Promise<string> {
  try {
    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    const reviewer = await getUserProfile(reviewerId);
    if (!reviewer) {
      throw new Error('Reviewer not found');
    }

    let completedDate = new Date();
    if (bookingId) {
      const bookingSnap = await getDoc(doc(db, 'bookings', bookingId));
      if (bookingSnap.exists()) {
        const b = bookingSnap.data();
        if (b.jobCompletedAt instanceof Timestamp) {
          completedDate = b.jobCompletedAt.toDate();
        }
      }
    } else if (jobId) {
      const job = await getJobPosting(jobId);
      completedDate = job?.completedAt || new Date();
    }

    const reviewsRef = collection(db, 'reviews');

    const review: Omit<Testimonial, 'id'> & {
      revieweeId: string;
      reviewerId: string;
      jobId?: string;
      bookingId?: string;
    } = {
      ...(jobId ? { jobId } : {}),
      ...(bookingId ? { bookingId } : {}),
      reviewerId,
      revieweeId,
      clientId: reviewerId,
      clientName: reviewer.name,
      rating,
      comment,
      workType,
      completedDate,
      wouldHireAgain: wouldHireAgain || false,
      photos,
    };

    if (!review.jobId && !review.bookingId) {
      throw new Error('jobId or bookingId is required');
    }

    const docRef = await addDoc(reviewsRef, {
      ...review,
      completedDate: Timestamp.fromDate(new Date(completedDate)),
      createdAt: serverTimestamp(),
    });

    if (bookingId) {
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          completionRating: rating,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Could not align booking completionRating:', err);
      }
    }

    await updateUserRating(revieweeId);

    console.log('✅ Review submitted:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error submitting review:', error);
    throw error;
  }
}

/** Preferred Phase 1 entry: review keyed by booking / work order. */
export async function submitReviewForBooking(args: {
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number;
  comment: string;
  workType: string;
  wouldHireAgain?: boolean;
  photos?: string[];
  /** Optional legacy job link for dual-write analytics */
  jobId?: string;
}): Promise<string> {
  return submitReview(
    args.jobId ?? '',
    args.reviewerId,
    args.revieweeId,
    args.rating,
    args.comment,
    args.workType,
    args.wouldHireAgain,
    args.photos,
    args.bookingId,
  );
}

/**
 * Get all reviews for a user (as reviewee)
 */
export async function getReviews(userId: string, _accountType: AccountType): Promise<Testimonial[]> {
  const reviewsRef = collection(db, 'reviews');
  try {
    const qSimple = query(reviewsRef, where('revieweeId', '==', userId));
    const snapshot = await getDocs(qSimple);
    return sortTestimonialsByCompletedDesc(snapshot.docs.map(mapReviewDocSnap));
  } catch (error) {
    console.error('Error fetching reviews:', error);
    throw error;
  }
}

/**
 * Get reviews given by a user (as reviewer)
 */
export async function getReviewsGiven(userId: string): Promise<Testimonial[]> {
  const reviewsRef = collection(db, 'reviews');
  try {
    const qSimple = query(reviewsRef, where('reviewerId', '==', userId));
    const snapshot = await getDocs(qSimple);
    return sortTestimonialsByCompletedDesc(snapshot.docs.map(mapReviewDocSnap));
  } catch (error) {
    console.error('Error fetching reviews given:', error);
    throw error;
  }
}

/**
 * Update user's overall rating based on all reviews
 */
export async function updateUserRating(userId: string): Promise<void> {
  try {
    const reviewsRef = collection(db, 'reviews');
    const q = query(reviewsRef, where('revieweeId', '==', userId));

    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      // No reviews yet
      return;
    }

    let totalRating = 0;
    let count = 0;

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      totalRating += data.rating;
      count++;
    });

    const averageRating = totalRating / count;
    const roundedRating = Math.round(averageRating * 10) / 10; // Round to 1 decimal place

    // Update user profile
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      rating: roundedRating,
      reviewCount: count,
    });

    try {
      const { syncPublicProfileMirror } = await import('./publicProfileMirror');
      const profile = await getUserProfile(userId);
      if (profile) {
        await syncPublicProfileMirror(userId, {
          ...profile,
          rating: roundedRating,
          reviewCount: count,
        });
      }
    } catch {
      /* mirror is best-effort */
    }

    console.log(`✅ User rating updated: ${roundedRating} (${count} reviews)`, userId);
  } catch (error) {
    console.error('Error updating user rating:', error);
    throw error;
  }
}

/**
 * Get overall rating for a user
 */
export async function getOverallRating(userId: string): Promise<number> {
  try {
    const user = await getUserProfile(userId);
    return user?.rating || 0;
  } catch (error) {
    console.error('Error fetching overall rating:', error);
    return 0;
  }
}

/**
 * Check if user can review a job (must be completed, not already reviewed)
 */
export async function canReviewJob(
  jobId: string,
  reviewerId: string,
): Promise<{ canReview: boolean; reason?: string }> {
  try {
    // Check if job exists and is completed
    const job = await getJobPosting(jobId);
    if (!job) {
      return { canReview: false, reason: 'Job not found' };
    }

    // Jobs are reviewable once work concluded: 'filled' in the current model,
    // plus legacy records that stored 'completed' directly.
    const concludedStatuses: string[] = ['filled', 'completed'];
    if (!concludedStatuses.includes(job.status)) {
      return { canReview: false, reason: 'Job not completed yet' };
    }

    // Check if already reviewed
    const reviewsRef = collection(db, 'reviews');
    const q = query(reviewsRef, where('jobId', '==', jobId), where('reviewerId', '==', reviewerId));

    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return { canReview: false, reason: 'Already reviewed' };
    }

    return { canReview: true };
  } catch (error) {
    console.error('Error checking review eligibility:', error);
    return { canReview: false, reason: 'Error checking eligibility' };
  }
}

/**
 * Get review statistics for a user
 */
export async function getReviewStats(userId: string): Promise<{
  totalReviews: number;
  averageRating: number;
  ratingDistribution: { [key: number]: number };
  wouldHireAgainPercentage: number;
}> {
  try {
    const reviewsRef = collection(db, 'reviews');
    const q = query(reviewsRef, where('revieweeId', '==', userId));

    const querySnapshot = await getDocs(q);

    const stats = {
      totalReviews: 0,
      averageRating: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      wouldHireAgainPercentage: 0,
    };

    if (querySnapshot.empty) {
      return stats;
    }

    let totalRating = 0;
    let wouldHireAgainCount = 0;

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      totalRating += data.rating;
      stats.ratingDistribution[data.rating as 1 | 2 | 3 | 4 | 5]++;
      if (data.wouldHireAgain) {
        wouldHireAgainCount++;
      }
    });

    stats.totalReviews = querySnapshot.size;
    stats.averageRating = Math.round((totalRating / stats.totalReviews) * 10) / 10;
    stats.wouldHireAgainPercentage = Math.round((wouldHireAgainCount / stats.totalReviews) * 100);

    return stats;
  } catch (error) {
    console.error('Error fetching review stats:', error);
    return {
      totalReviews: 0,
      averageRating: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      wouldHireAgainPercentage: 0,
    };
  }
}
