/**
 * PastJobsWrapper - Fetches real past jobs from backend
 * Wraps the PastJobsScreen component with data fetching logic
 */

import { collection, getDocs, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/firebase';
import type { AccountType, JobPosting, PastHire } from '../../types/matching';
import { useErrorToast } from '../ui';
import { PastJobsScreen } from './PastJobsScreen';

interface PastJobsWrapperProps {
  accountType: AccountType;
  onBack: () => void;
  onViewDetails: (jobId: string) => void;
  onContactClient: (clientId: string) => void;
  onRateJob?: (jobId: string) => void;
}

export const PastJobsWrapper: React.FC<PastJobsWrapperProps> = ({
  accountType,
  onBack,
  onViewDetails,
  onContactClient,
  onRateJob,
}) => {
  const { profile } = useAuth();
  const [pastJobs, setPastJobs] = useState<PastHire[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const errorToast = useErrorToast();

  const fetchPastJobs = async () => {
    if (!profile?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const jobsRef = collection(db, 'jobs');
      let q;

      if (accountType === 'freelancer') {
        // Get jobs where user was hired and job is completed
        q = query(
          jobsRef,
          where('hiredFreelancerId', '==', profile.id),
          where('status', 'in', ['completed', 'cancelled']),
          orderBy('completedAt', 'desc'),
        );
      } else {
        // Get jobs posted by hiring manager that are completed
        q = query(
          jobsRef,
          where('hirerId', '==', profile.id),
          where('status', 'in', ['completed', 'cancelled']),
          orderBy('completedAt', 'desc'),
        );
      }

      const querySnapshot = await getDocs(q);
      const jobs: PastHire[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data() as JobPosting;

        // Convert JobPosting to PastHire format
        const pastHire: PastHire = {
          id: doc.id,
          jobTitle: data.title,
          clientId: accountType === 'freelancer' ? data.hirerId : data.hiredFreelancerId || '',
          clientName: accountType === 'freelancer' ? data.hirerName : 'Freelancer',
          clientPhoto: data.hirerPhoto,
          skillCategory: data.skillsRequired[0] || 'General',
          startDate:
            data.startDate instanceof Timestamp
              ? data.startDate.toDate()
              : new Date(data.startDate || Date.now()),
          endDate:
            data.completedAt instanceof Timestamp
              ? data.completedAt.toDate()
              : new Date(data.completedAt || Date.now()),
          amountPaid: data.budget.max, // Use max budget as amount paid for now
          paymentMethod: 'gcash', // Default, should be from transaction
          ratingFromHirer: data.ratingFromHirer,
          ratingFromFreelancer: data.ratingFromFreelancer,
          reviewFromHirer: data.reviewFromHirer,
          reviewFromFreelancer: data.reviewFromFreelancer,
          status: data.status as 'completed' | 'cancelled',
        };

        jobs.push(pastHire);
      });

      setPastJobs(jobs);
    } catch (err) {
      console.error('Error fetching past jobs:', err);
      setError('Failed to load past jobs. Please try again.');
      errorToast('Failed to load past jobs', 'Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPastJobs();
  }, [profile?.id, accountType]);

  // Polling for updates (every 30 seconds)
  useEffect(() => {
    if (!profile?.id) return;

    const interval = setInterval(fetchPastJobs, 30000);
    return () => clearInterval(interval);
  }, [profile?.id, accountType]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-4" />
          <p className="text-i2 font-medium">Loading past jobs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-neg/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-bold text-i0 mb-2">Unable to load past jobs</h3>
          <p className="text-i2 mb-4">{error}</p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-d60 text-wh rounded-xl font-semibold hover:bg-d70 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (pastJobs.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-i5 rounded-full flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-8 h-8 text-i3" />
          </div>
          <h3 className="text-lg font-bold text-i0 mb-2">No past jobs yet</h3>
          <p className="text-i2 mb-4">
            {accountType === 'freelancer'
              ? 'Complete your first job to see it here.'
              : 'Post and complete jobs to see them here.'}
          </p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-d60 text-wh rounded-xl font-semibold hover:bg-d70 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <PastJobsScreen
      jobs={pastJobs}
      onBack={onBack}
      onViewDetails={onViewDetails}
      onContactClient={onContactClient}
      onRateJob={onRateJob}
    />
  );
};

export default PastJobsWrapper;
