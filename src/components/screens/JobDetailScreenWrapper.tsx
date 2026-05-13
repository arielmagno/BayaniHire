/**
 * JobDetailScreenWrapper
 *
 * Wrapper component that fetches job details and applications from Firestore
 * Handles all job management actions (edit, delete, cancel, mark as filled)
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { deleteJobPosting, getJobPosting, updateJobStatus } from '../../lib/jobAPI';
import { JobApplication, JobPosting } from '../../types/matching';
import { JobDetailScreen } from './JobDetailScreen';

interface JobDetailScreenWrapperProps {
  jobId: string;
  onBack: () => void;
  onEdit: (jobId: string) => void;
  onViewApplicantProfile: (freelancerId: string) => void;
  onMessageApplicant: (freelancerId: string) => void;
}

export const JobDetailScreenWrapper: React.FC<JobDetailScreenWrapperProps> = ({
  jobId,
  onBack,
  onEdit,
  onViewApplicantProfile,
  onMessageApplicant,
}) => {
  const { profile } = useAuth();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch job details
  const fetchJobDetails = async () => {
    try {
      setError(null);
      const jobData = await getJobPosting(jobId);

      if (!jobData) {
        setError('Job not found');
        return;
      }

      // Verify ownership
      if (jobData.hirerId !== profile?.id) {
        setError('You do not have permission to view this job');
        return;
      }

      setJob(jobData);

      // TODO: Fetch applications for this job
      // For now, empty array
      setApplications([]);
    } catch (err) {
      console.error('Error fetching job details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load job details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobDetails();
  }, [jobId, profile?.id]);

  // Handle delete
  const handleDelete = async () => {
    if (
      !confirm('Are you sure you want to delete this job posting? This action cannot be undone.')
    ) {
      return;
    }

    try {
      await deleteJobPosting(jobId);
      console.log('✅ Job deleted successfully');
      onBack();
    } catch (err) {
      console.error('❌ Failed to delete job:', err);
      alert('Failed to delete job. Please try again.');
    }
  };

  // Handle mark as filled
  const handleMarkAsFilled = async () => {
    if (!confirm('Mark this job as filled? It will be moved to your past jobs.')) {
      return;
    }

    try {
      await updateJobStatus(jobId, 'filled');
      console.log('✅ Job marked as filled');
      // Refresh job data
      fetchJobDetails();
    } catch (err) {
      console.error('❌ Failed to mark job as filled:', err);
      alert('Failed to update job status. Please try again.');
    }
  };

  // Handle cancel
  const handleCancel = async () => {
    if (!confirm('Cancel this job posting? It will be moved to your past jobs.')) {
      return;
    }

    try {
      await updateJobStatus(jobId, 'cancelled');
      console.log('✅ Job cancelled');
      // Refresh job data
      fetchJobDetails();
    } catch (err) {
      console.error('❌ Failed to cancel job:', err);
      alert('Failed to cancel job. Please try again.');
    }
  };

  // Handle accept applicant
  const handleAcceptApplicant = async (applicationId: string) => {
    // TODO: Implement application acceptance
    console.log('Accept applicant:', applicationId);
    alert('Application acceptance feature coming soon!');
  };

  // Handle reject applicant
  const handleRejectApplicant = async (applicationId: string) => {
    // TODO: Implement application rejection
    console.log('Reject applicant:', applicationId);
    alert('Application rejection feature coming soon!');
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#12A898] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[#7A6E63] font-body">Loading job details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="font-brand text-xl text-[#1A1209] mb-2">Failed to Load Job</h3>
          <p className="text-[#7A6E63] font-body mb-4">{error || 'Job not found'}</p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-[#12A898] text-white rounded-full font-body font-semibold"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <JobDetailScreen
      job={job}
      applications={applications}
      onBack={onBack}
      onEdit={() => onEdit(jobId)}
      onDelete={handleDelete}
      onAcceptApplicant={handleAcceptApplicant}
      onRejectApplicant={handleRejectApplicant}
      onViewApplicantProfile={onViewApplicantProfile}
      onMessageApplicant={onMessageApplicant}
      onMarkAsFilled={handleMarkAsFilled}
      onCancel={handleCancel}
    />
  );
};
