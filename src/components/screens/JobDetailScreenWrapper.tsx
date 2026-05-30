/**
 * JobDetailScreenWrapper
 *
 * Hirers: full management UI + applications.
 * Workers / other signed-in users: read-only job view + own application status (Grab-style).
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteJobPosting,
  getFreelancerApplicationForJob,
  getJobApplications,
  getJobPosting,
  hireApplicantForJob,
  rejectJobApplication,
  updateJobStatus,
} from '../../lib/jobAPI';
import { getUserProfile } from '../../lib/userAPI';
import { JobApplication, JobPosting } from '../../types/matching';
import { ApplicantJobPostingScreen } from './ApplicantJobPostingScreen';
import { JobDetailScreen } from './JobDetailScreen';

interface JobDetailScreenWrapperProps {
  jobId: string;
  onBack: () => void;
  onEdit: (jobId: string) => void;
  onViewApplicantProfile: (freelancerId: string) => void;
  onMessageApplicant: (freelancerId: string) => void;
  /** Worker / applicant: open chat with job owner */
  onMessageHirer?: (hirerId: string) => void | Promise<void>;
}

export const JobDetailScreenWrapper: React.FC<JobDetailScreenWrapperProps> = ({
  jobId,
  onBack,
  onEdit,
  onViewApplicantProfile,
  onMessageApplicant,
  onMessageHirer,
}) => {
  const { profile } = useAuth();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [hirerView, setHirerView] = useState(true);
  const [myApplication, setMyApplication] = useState<JobApplication | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobDetails = async () => {
    try {
      setError(null);
      const jobData = await getJobPosting(jobId);

      if (!jobData) {
        setError('Job not found');
        return;
      }

      const isHirer = profile?.id != null && jobData.hirerId === profile.id;
      setHirerView(isHirer);
      setJob(jobData);

      if (isHirer) {
        const rawApps = await getJobApplications(jobId);
        const enriched = await Promise.all(
          rawApps.map(async (a) => {
            const p = await getUserProfile(a.freelancerId);
            return {
              ...a,
              jobTitle: jobData.title,
              employerId: jobData.hirerId,
              employerName: jobData.hirerName,
              freelancerName: p?.name ?? 'Worker',
              freelancerPhoto: p?.photoURL,
              location: jobData.location,
              budget: jobData.budget,
              isRead: a.isRead ?? true,
            } as JobApplication;
          }),
        );
        setApplications(enriched);
        setMyApplication(null);
      } else {
        setApplications([]);
        if (profile?.id) {
          const mine = await getFreelancerApplicationForJob(jobId, profile.id);
          if (mine) {
            setMyApplication({
              ...mine,
              jobTitle: jobData.title,
              employerId: jobData.hirerId,
              employerName: jobData.hirerName,
              location: jobData.location,
              budget: jobData.budget,
            } as JobApplication);
          } else {
            setMyApplication(null);
          }
        } else {
          setMyApplication(null);
        }
      }
    } catch (err) {
      console.error('Error fetching job details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load job details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    void fetchJobDetails();
  }, [jobId, profile?.id]);

  const handleDelete = async () => {
    if (
      !confirm('Are you sure you want to delete this job posting? This action cannot be undone.')
    ) {
      return;
    }

    try {
      await deleteJobPosting(jobId);
      onBack();
    } catch (err) {
      console.error('❌ Failed to delete job:', err);
      alert('Failed to delete job. Please try again.');
    }
  };

  const handleMarkAsFilled = async () => {
    if (!confirm('Mark this job as filled? It will be moved to your past jobs.')) {
      return;
    }

    try {
      await updateJobStatus(jobId, 'filled');
      await fetchJobDetails();
    } catch (err) {
      console.error('❌ Failed to mark job as filled:', err);
      alert('Failed to update job status. Please try again.');
    }
  };

  const handleCancel = async () => {
    if (!confirm('Cancel this job posting? It will be moved to your past jobs.')) {
      return;
    }

    try {
      await updateJobStatus(jobId, 'cancelled');
      await fetchJobDetails();
    } catch (err) {
      console.error('❌ Failed to cancel job:', err);
      alert('Failed to cancel job. Please try again.');
    }
  };

  const handleAcceptApplicant = async (applicationId: string) => {
    if (!profile?.id) return;
    const ok = window.confirm(
      'Only one applicant can be hired for this post. All other pending applicants will be automatically marked as not selected, and a system chat message will be sent to them. Continue?',
    );
    if (!ok) return;
    try {
      await hireApplicantForJob(jobId, profile.id, applicationId);
      await fetchJobDetails();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Failed to hire applicant. Please try again.');
    }
  };

  const handleRejectApplicant = async (applicationId: string) => {
    if (!profile?.id) return;
    try {
      await rejectJobApplication(jobId, profile.id, applicationId);
      await fetchJobDetails();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Failed to reject applicant. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-bg">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-d60 border-t-transparent"></div>
          <p className="font-body text-i2">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-bg p-6">
        <div className="max-w-sm text-center">
          <div className="mb-4 text-4xl text-neg">⚠️</div>
          <h3 className="mb-2 font-brand text-xl text-i0">Unable to load job posting</h3>
          <p className="mb-4 font-body text-i2">{error || 'Job posting not found.'}</p>
          <button
            type="button"
            onClick={onBack}
            className="rounded-full bg-d60 px-6 py-2 font-body font-semibold text-wh"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!hirerView) {
    return (
      <ApplicantJobPostingScreen
        job={job}
        myApplication={myApplication}
        onBack={onBack}
        onCallEmployer={(phone) => {
          window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
        }}
      />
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
