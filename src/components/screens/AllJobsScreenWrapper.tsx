/**
 * AllJobsScreenWrapper
 *
 * Wrapper component that fetches user's job postings from Firestore
 * - Fetches active and past job postings
 * - Polls every 30 seconds for updates
 */

import { AlertTriangle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getMyJobPostings } from '../../lib/jobAPI';
import { JobPosting } from '../../types/matching';
import { AllJobsScreen } from './AllJobsScreen';

interface AllJobsScreenWrapperProps {
  onBack: () => void;
  onPostJob: () => void;
  onViewJob: (jobId: string) => void;
}

export const AllJobsScreenWrapper: React.FC<AllJobsScreenWrapperProps> = ({
  onBack,
  onPostJob,
  onViewJob,
}) => {
  const { profile } = useAuth();
  const [activeJobs, setActiveJobs] = useState<JobPosting[]>([]);
  const [pastJobs, setPastJobs] = useState<JobPosting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch job postings
  const fetchJobs = async () => {
    if (!profile?.id) return;

    try {
      setError(null);
      const jobs = await getMyJobPostings(profile.id);

      // Split into active and past jobs
      const active = jobs.filter((job) => job.status === 'active');
      const past = jobs.filter(
        (job) => job.status === 'filled' || job.status === 'expired' || job.status === 'cancelled',
      );

      setActiveJobs(active);
      setPastJobs(past);
    } catch (err) {
      console.error('Error fetching job postings:', err);
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchJobs();
  }, [profile?.id]);

  // Poll every 30 seconds
  useEffect(() => {
    if (!profile?.id) return;

    const interval = setInterval(() => {
      fetchJobs();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [profile?.id]);

  // Loading state
  if (isLoading) {
    return (
      <div data-presence="operational" className="absolute inset-0 bg-bg flex items-center justify-center font-body">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-d60 border-t-transparent mx-auto mb-4"></div>
          <p className="text-i2 font-body">Loading your jobs...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div data-presence="operational" className="absolute inset-0 bg-bg flex items-center justify-center p-6 font-body">
        <div className="text-center max-w-sm">
          <div className="mb-4 flex justify-center text-neg" aria-hidden>
            <AlertTriangle className="h-10 w-10" />
          </div>
          <h3 className="font-brand text-xl text-i0 mb-2">Failed to Load Jobs</h3>
          <p className="text-i2 font-body mb-4">{error}</p>
          <button
            onClick={fetchJobs}
            className="min-h-11 px-6 py-2.5 bg-d60 text-wh rounded-full font-body font-semibold focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <AllJobsScreen
      activeJobs={activeJobs}
      pastJobs={pastJobs}
      onBack={onBack}
      onPostJob={onPostJob}
      onViewJob={onViewJob}
    />
  );
};
