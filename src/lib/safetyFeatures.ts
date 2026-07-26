import { db } from './firebase';
import { collection, addDoc, query, where, getDocs, doc, setDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { Report, BlockedUser, Review, ReputationMetrics } from '../types/safety';

/**
 * Report a user for safety concerns
 */
export async function reportUser(
  reporterId: string,
  reportedUserId: string,
  reason: Report['reason'],
  description: string
): Promise<string> {
  try {
    const reportData = {
      reporterId,
      reportedUserId,
      reason,
      description,
      timestamp: Timestamp.now(),
      status: 'pending',
    };

    const docRef = await addDoc(collection(db, 'reports'), reportData);
    console.log('User reported successfully:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error reporting user:', error);
    throw error;
  }
}

/**
 * Block a user from appearing in your card stack
 */
export async function blockUser(
  blockerId: string,
  blockedUserId: string,
  reason?: string
): Promise<void> {
  try {
    const blockData = {
      blockerId,
      blockedUserId,
      timestamp: Timestamp.now(),
      reason,
    };

    // Use composite key to prevent duplicates
    const blockId = `${blockerId}_${blockedUserId}`;
    await setDoc(doc(db, 'blocks', blockId), blockData);
    
    console.log('User blocked successfully');
  } catch (error) {
    console.error('Error blocking user:', error);
    throw error;
  }
}

/**
 * Unblock a previously blocked user
 */
export async function unblockUser(
  blockerId: string,
  blockedUserId: string
): Promise<void> {
  try {
    const blockId = `${blockerId}_${blockedUserId}`;
    await deleteDoc(doc(db, 'blocks', blockId));
    
    console.log('User unblocked successfully');
  } catch (error) {
    console.error('Error unblocking user:', error);
    throw error;
  }
}

/**
 * Get list of blocked user IDs for a user
 */
export async function getBlockedUsers(userId: string): Promise<string[]> {
  try {
    const q = query(
      collection(db, 'blocks'),
      where('blockerId', '==', userId)
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data().blockedUserId);
  } catch (error) {
    console.error('Error getting blocked users:', error);
    return [];
  }
}

/**
 * Check if a user is blocked
 */
export async function isUserBlocked(
  blockerId: string,
  blockedUserId: string
): Promise<boolean> {
  try {
    const blockedUsers = await getBlockedUsers(blockerId);
    return blockedUsers.includes(blockedUserId);
  } catch (error) {
    console.error('Error checking if user is blocked:', error);
    return false;
  }
}

/**
 * Submit a post-job review
 */
export async function submitReview(
  reviewerId: string,
  reviewedUserId: string,
  data: {
    jobId?: string;
    rating: number;
    wouldHireAgain: boolean;
    completedOnTime: boolean;
    communication: number;
    quality: number;
    comment?: string;
  }
): Promise<string> {
  try {
    const reviewData = {
      reviewerId,
      reviewedUserId,
      ...data,
      timestamp: Timestamp.now(),
    };

    const docRef = await addDoc(collection(db, 'reviews'), reviewData);
    
    // Trigger reputation metrics update
    await updateReputationMetrics(reviewedUserId);
    
    console.log('Review submitted successfully:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error submitting review:', error);
    throw error;
  }
}

/**
 * Calculate and update reputation metrics for a user
 */
export async function updateReputationMetrics(userId: string): Promise<void> {
  try {
    // Get all reviews for this user
    const q = query(
      collection(db, 'reviews'),
      where('reviewedUserId', '==', userId)
    );
    
    const snapshot = await getDocs(q);
    const reviews = snapshot.docs.map(doc => doc.data() as Review);
    
    if (reviews.length === 0) {
      return;
    }
    
    // Calculate metrics
    const totalJobs = reviews.length;
    const completedJobs = reviews.filter(r => r.completedOnTime).length;
    const completionRate = (completedJobs / totalJobs) * 100;
    
    const averageRating = reviews.reduce((sum, r) => sum + r.rating, 0) / totalJobs;
    const wouldHireAgainRate = (reviews.filter(r => r.wouldHireAgain).length / totalJobs) * 100;
    const onTimeRate = (completedJobs / totalJobs) * 100;
    
    const communicationScore = reviews.reduce((sum, r) => sum + r.communication, 0) / totalJobs;
    const qualityScore = reviews.reduce((sum, r) => sum + r.quality, 0) / totalJobs;
    
    const metrics: Omit<ReputationMetrics, 'userId' | 'averageResponseTime'> = {
      totalJobs,
      completedJobs,
      completionRate,
      averageRating,
      wouldHireAgainRate,
      onTimeRate,
      communicationScore,
      qualityScore,
      lastUpdated: new Date(),
    };
    
    // Note: averageResponseTime from active match/booking chat replies
    let averageResponseTime = 2;
    try {
      const { computeUserResponseTimeHours } = await import('./responseTime');
      const rt = await computeUserResponseTimeHours(userId);
      if (rt.hours != null) averageResponseTime = rt.hours;
    } catch {
      /* keep fallback */
    }

    await setDoc(doc(db, 'reputationMetrics', userId), {
      userId,
      ...metrics,
      averageResponseTime,
    });
    
    console.log('Reputation metrics updated for user:', userId);
  } catch (error) {
    console.error('Error updating reputation metrics:', error);
    throw error;
  }
}

/**
 * Get reputation metrics for a user
 */
export async function getReputationMetrics(userId: string): Promise<ReputationMetrics | null> {
  try {
    const docRef = doc(db, 'reputationMetrics', userId);
    const docSnap = await getDocs(query(collection(db, 'reputationMetrics'), where('userId', '==', userId)));
    
    if (docSnap.empty) {
      return null;
    }
    
    return docSnap.docs[0].data() as ReputationMetrics;
  } catch (error) {
    console.error('Error getting reputation metrics:', error);
    return null;
  }
}

/**
 * Safe meetup guidelines
 */
export const SAFE_MEETUP_GUIDELINES = [
  'Meet in a public place for the first meeting',
  'Share your location with a trusted friend or family member',
  'Verify the worker\'s credentials and reviews',
  'Discuss payment terms upfront and in writing',
  'Trust your instincts - if something feels wrong, cancel the meeting',
  'Keep communication within the HireHero app',
  'Report any suspicious behavior immediately',
];
