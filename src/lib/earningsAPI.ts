/**
 * Earnings API - Firestore operations for transactions and earnings tracking
 * Handles payment tracking, earnings summaries, and transaction management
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
} from 'firebase/firestore';
import type { EarningsSummary, Transaction } from '../types/matching';
import { db } from './firebase';
import { getJobPosting } from './jobAPI';
import { getUserProfile, updateTotalEarnings } from './userAPI';

/**
 * Get earnings summary for a freelancer
 */
export async function getEarningsSummary(freelancerId: string): Promise<EarningsSummary> {
  try {
    const transactionsRef = collection(db, 'transactions');
    const q = query(transactionsRef, where('freelancerId', '==', freelancerId));

    const querySnapshot = await getDocs(q);
    const transactions: Transaction[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      transactions.push({
        id: docSnap.id,
        ...data,
        initiatedAt:
          data.initiatedAt instanceof Timestamp
            ? data.initiatedAt.toDate()
            : new Date(data.initiatedAt),
        paidAt:
          data.paidAt instanceof Timestamp
            ? data.paidAt.toDate()
            : data.paidAt
              ? new Date(data.paidAt)
              : undefined,
        confirmedAt:
          data.confirmedAt instanceof Timestamp
            ? data.confirmedAt.toDate()
            : data.confirmedAt
              ? new Date(data.confirmedAt)
              : undefined,
      } as Transaction);
    });

    transactions.sort(
      (a, b) => new Date(b.initiatedAt).getTime() - new Date(a.initiatedAt).getTime(),
    );

    // Calculate totals
    const totalEarnings = transactions
      .filter((t) => t.status === 'confirmed')
      .reduce((sum, t) => sum + t.amount, 0);

    const pendingPayments = transactions
      .filter((t) => t.status === 'pending' || t.status === 'paid')
      .reduce((sum, t) => sum + t.amount, 0);

    const confirmedPayments = transactions
      .filter((t) => t.status === 'confirmed')
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate this month and this week
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday

    const thisMonth = transactions
      .filter((t) => t.status === 'confirmed' && new Date(t.confirmedAt!) >= startOfMonth)
      .reduce((sum, t) => sum + t.amount, 0);

    const thisWeek = transactions
      .filter((t) => t.status === 'confirmed' && new Date(t.confirmedAt!) >= startOfWeek)
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate by month (last 6 months)
    const byMonth: { month: string; earnings: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      const monthEarnings = transactions
        .filter((t) => {
          if (t.status !== 'confirmed' || !t.confirmedAt) return false;
          const date = new Date(t.confirmedAt);
          return date >= monthDate && date <= monthEnd;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      byMonth.push({ month: monthName, earnings: monthEarnings });
    }

    // Calculate by skill (requires job data - simplified for MVP)
    const bySkill: { skill: string; earnings: number; jobCount: number }[] = [];
    const skillMap = new Map<string, { earnings: number; jobCount: number }>();

    for (const transaction of transactions) {
      if (transaction.status === 'confirmed') {
        // For MVP, use job title as skill approximation
        const skill = transaction.jobTitle.split(' ')[0]; // First word as skill
        const current = skillMap.get(skill) || { earnings: 0, jobCount: 0 };
        skillMap.set(skill, {
          earnings: current.earnings + transaction.amount,
          jobCount: current.jobCount + 1,
        });
      }
    }

    skillMap.forEach((value, key) => {
      bySkill.push({ skill: key, ...value });
    });

    return {
      totalEarnings,
      pendingPayments,
      confirmedPayments,
      thisMonth,
      thisWeek,
      byMonth,
      bySkill: bySkill.sort((a, b) => b.earnings - a.earnings),
    };
  } catch (error) {
    console.error('Error fetching earnings summary:', error);
    throw error;
  }
}

/**
 * Get transactions for a user
 */
export async function getTransactions(
  userId: string,
  filters?: {
    timeFilter?: 'week' | 'month' | 'all';
    status?: Transaction['status'];
  },
): Promise<Transaction[]> {
  try {
    const transactionsRef = collection(db, 'transactions');

    // Equality-only queries (no orderBy) so we don't require a composite index.
    // Sort client-side by initiatedAt.
    const freelancerQuery = query(transactionsRef, where('freelancerId', '==', userId));
    const hirerQuery = query(transactionsRef, where('hirerId', '==', userId));

    const [freelancerSnapshot, hirerSnapshot] = await Promise.all([
      getDocs(freelancerQuery),
      getDocs(hirerQuery),
    ]);

    const byId = new Map<string, Transaction>();

    const processSnapshot = (snapshot: typeof freelancerSnapshot) => {
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        byId.set(docSnap.id, {
          id: docSnap.id,
          ...data,
          initiatedAt:
            data.initiatedAt instanceof Timestamp
              ? data.initiatedAt.toDate()
              : new Date(data.initiatedAt),
          paidAt:
            data.paidAt instanceof Timestamp
              ? data.paidAt.toDate()
              : data.paidAt
                ? new Date(data.paidAt)
                : undefined,
          confirmedAt:
            data.confirmedAt instanceof Timestamp
              ? data.confirmedAt.toDate()
              : data.confirmedAt
                ? new Date(data.confirmedAt)
                : undefined,
        } as Transaction);
      });
    };

    processSnapshot(freelancerSnapshot);
    processSnapshot(hirerSnapshot);

    let filtered = Array.from(byId.values()).sort(
      (a, b) => new Date(b.initiatedAt).getTime() - new Date(a.initiatedAt).getTime(),
    );

    if (filters?.status) {
      filtered = filtered.filter((tx) => tx.status === filters.status);
    }

    if (filters?.timeFilter) {
      const now = new Date();
      let cutoffDate: Date;

      if (filters.timeFilter === 'week') {
        cutoffDate = new Date(now);
        cutoffDate.setDate(now.getDate() - 7);
      } else if (filters.timeFilter === 'month') {
        cutoffDate = new Date(now);
        cutoffDate.setMonth(now.getMonth() - 1);
      } else {
        return filtered;
      }

      filtered = filtered.filter((tx) => new Date(tx.initiatedAt) >= cutoffDate);
    }

    return filtered;
  } catch (error) {
    console.error('Error fetching transactions:', error);
    throw error;
  }
}

/**
 * Create a transaction (after job completion)
 */
export async function createTransaction(
  jobId: string,
  amount: number,
  paymentMethod: Transaction['paymentMethod'],
): Promise<string> {
  try {
    // Fetch job details
    const job = await getJobPosting(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    if (!job.hiredFreelancerId) {
      throw new Error('No freelancer hired for this job');
    }

    // Fetch user details
    const [hirer, freelancer] = await Promise.all([
      getUserProfile(job.hirerId),
      getUserProfile(job.hiredFreelancerId),
    ]);

    if (!hirer || !freelancer) {
      throw new Error('User not found');
    }

    const transactionsRef = collection(db, 'transactions');

    const transaction: Omit<Transaction, 'id'> = {
      jobId,
      jobTitle: job.title,
      hirerId: job.hirerId,
      hirerName: hirer.name,
      hirerPhoto: hirer.photoURL,
      freelancerId: job.hiredFreelancerId,
      freelancerName: freelancer.name,
      freelancerPhoto: freelancer.photoURL,
      amount,
      currency: 'PHP',
      paymentMethod,
      status: 'pending',
      initiatedAt: new Date(),
      isCashPayment: paymentMethod === 'cash',
    };

    const docRef = await addDoc(transactionsRef, {
      ...transaction,
      initiatedAt: serverTimestamp(),
    });

    console.log('✅ Transaction created:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating transaction:', error);
    throw error;
  }
}

/**
 * Mark transaction as paid (hirer action)
 */
export async function markTransactionAsPaid(
  transactionId: string,
  hirerNotes?: string,
): Promise<void> {
  try {
    const transactionRef = doc(db, 'transactions', transactionId);

    await updateDoc(transactionRef, {
      status: 'paid',
      paidAt: serverTimestamp(),
      hirerNotes,
    });

    console.log('✅ Transaction marked as paid:', transactionId);
  } catch (error) {
    console.error('Error marking transaction as paid:', error);
    throw error;
  }
}

/**
 * Confirm transaction receipt (freelancer action)
 */
export async function confirmTransactionReceipt(
  transactionId: string,
  freelancerNotes?: string,
): Promise<void> {
  try {
    const transactionRef = doc(db, 'transactions', transactionId);
    const transactionSnap = await getDoc(transactionRef);

    if (!transactionSnap.exists()) {
      throw new Error('Transaction not found');
    }

    const transactionData = transactionSnap.data();

    await updateDoc(transactionRef, {
      status: 'confirmed',
      confirmedAt: serverTimestamp(),
      freelancerNotes,
    });

    // Update freelancer's total earnings
    await updateTotalEarnings(transactionData.freelancerId, transactionData.amount);

    console.log('✅ Transaction confirmed:', transactionId);
  } catch (error) {
    console.error('Error confirming transaction:', error);
    throw error;
  }
}

/**
 * Dispute a transaction (either party)
 */
export async function disputeTransaction(
  transactionId: string,
  reason: string,
  disputedBy: 'hirer' | 'freelancer',
): Promise<void> {
  try {
    const transactionRef = doc(db, 'transactions', transactionId);

    await updateDoc(transactionRef, {
      status: 'disputed',
      [`${disputedBy}Notes`]: reason,
    });

    console.log('✅ Transaction disputed:', transactionId);
  } catch (error) {
    console.error('Error disputing transaction:', error);
    throw error;
  }
}

/**
 * Get transaction by ID
 */
export async function getTransaction(transactionId: string): Promise<Transaction | null> {
  try {
    const transactionRef = doc(db, 'transactions', transactionId);
    const transactionSnap = await getDoc(transactionRef);

    if (!transactionSnap.exists()) {
      return null;
    }

    const data = transactionSnap.data();
    return {
      id: transactionSnap.id,
      ...data,
      initiatedAt:
        data.initiatedAt instanceof Timestamp
          ? data.initiatedAt.toDate()
          : new Date(data.initiatedAt),
      paidAt:
        data.paidAt instanceof Timestamp
          ? data.paidAt.toDate()
          : data.paidAt
            ? new Date(data.paidAt)
            : undefined,
      confirmedAt:
        data.confirmedAt instanceof Timestamp
          ? data.confirmedAt.toDate()
          : data.confirmedAt
            ? new Date(data.confirmedAt)
            : undefined,
    } as Transaction;
  } catch (error) {
    console.error('Error fetching transaction:', error);
    throw error;
  }
}

/**
 * Manual earning / spend report tied to a completed booking.
 * Either party may create; counterparty verifies.
 */
export async function createUserReportedEarning(args: {
  booking: import('./bookingAPI').BookingRecord;
  amount: number;
  reporterUserId: string;
}): Promise<string> {
  const { booking, amount, reporterUserId } = args;
  if (!booking.id) throw new Error('BOOKING_REQUIRED');
  if (!(amount > 0)) throw new Error('INVALID_AMOUNT');
  if (booking.status !== 'completed') throw new Error('BOOKING_NOT_COMPLETED');
  if (reporterUserId !== booking.clientId && reporterUserId !== booking.workerId) {
    throw new Error('NOT_PARTY');
  }

  const existing = await getDocs(
    query(
      collection(db, 'transactions'),
      where('bookingId', '==', booking.id),
      where('source', '==', 'user_reported'),
    ),
  );
  if (!existing.empty) {
    throw new Error('ALREADY_REPORTED');
  }

  const [hirer, freelancer] = await Promise.all([
    getUserProfile(booking.clientId),
    getUserProfile(booking.workerId),
  ]);
  if (!hirer || !freelancer) throw new Error('USER_NOT_FOUND');

  const reportedBy: 'hirer' | 'freelancer' =
    reporterUserId === booking.clientId ? 'hirer' : 'freelancer';
  const desc = (booking.description || '').trim();
  const jobTitle =
    desc.length > 80 ? `${desc.slice(0, 77)}…` : desc.length > 0 ? desc : 'Completed booking';

  const docRef = await addDoc(collection(db, 'transactions'), {
    jobId: booking.id,
    jobTitle,
    hirerId: booking.clientId,
    hirerName: hirer.name,
    hirerPhoto: hirer.photoURL || null,
    freelancerId: booking.workerId,
    freelancerName: freelancer.name,
    freelancerPhoto: freelancer.photoURL || null,
    amount: Math.round(amount),
    currency: 'PHP',
    paymentMethod: 'cash',
    status: 'pending',
    initiatedAt: serverTimestamp(),
    isCashPayment: true,
    source: 'user_reported',
    bookingId: booking.id,
    reportedBy,
    reportedByUserId: reporterUserId,
    verificationStatus: 'user_reported',
  });

  return docRef.id;
}

/** Counterparty confirms the reported amount matches their agreement. */
export async function verifyUserReportedEarning(args: {
  transactionId: string;
  verifierUserId: string;
}): Promise<void> {
  const transactionRef = doc(db, 'transactions', args.transactionId);
  const snap = await getDoc(transactionRef);
  if (!snap.exists()) throw new Error('NOT_FOUND');
  const data = snap.data();

  if (data.source !== 'user_reported') throw new Error('NOT_USER_REPORTED');
  if (data.status !== 'pending') throw new Error('NOT_PENDING');
  if (data.reportedByUserId === args.verifierUserId) throw new Error('CANNOT_SELF_VERIFY');
  if (
    args.verifierUserId !== data.hirerId &&
    args.verifierUserId !== data.freelancerId
  ) {
    throw new Error('NOT_PARTY');
  }

  await updateDoc(transactionRef, {
    status: 'confirmed',
    confirmedAt: serverTimestamp(),
    verificationStatus: 'counterparty_verified',
    verifiedByUserId: args.verifierUserId,
    verifiedAt: serverTimestamp(),
  });

  await updateTotalEarnings(data.freelancerId, data.amount);
}

