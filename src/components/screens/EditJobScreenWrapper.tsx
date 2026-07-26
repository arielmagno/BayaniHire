/**
 * EditJobScreenWrapper
 *
 * Wrapper component that fetches job details and handles editing
 * Uses PostJobScreen.v2 with prepopulated data for consistent UX
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getJobPosting, updateJobPosting } from '../../lib/jobAPI';
import { JobPosting } from '../../types/matching';
import { LogoBadge } from '../ui/Logo';
import { PostJobScreen } from './PostJobScreen.v2';
import type { JobFormData } from './PostJobScreen.v2';

interface EditJobScreenWrapperProps {
  jobId: string;
  onBack: () => void;
}

export const EditJobScreenWrapper: React.FC<EditJobScreenWrapperProps> = ({ jobId, onBack }) => {
  const { profile } = useAuth();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch job details
  useEffect(() => {
    const fetchJob = async () => {
      try {
        setError(null);
        const jobData = await getJobPosting(jobId);

        if (!jobData) {
          setError('Job not found');
          return;
        }

        // Verify ownership
        if (jobData.hirerId !== profile?.id) {
          setError('You do not have permission to edit this job');
          return;
        }

        setJob(jobData);
      } catch (err) {
        console.error('Error fetching job:', err);
        setError(err instanceof Error ? err.message : 'Failed to load job');
      } finally {
        setIsLoading(false);
      }
    };

    fetchJob();
  }, [jobId, profile?.id]);

  // Handle form submission
  const handleSubmit = async (formData: JobFormData) => {
    try {
      // Prepare update payload
      const updates: Parameters<typeof updateJobPosting>[1] = {
        title: formData.title,
        description: formData.description || '',
        skillsRequired: formData.skillsRequired,
        location: {
          lat: formData.location.lat,
          lng: formData.location.lng,
          address: formData.location.address,
          city: formData.location.city,
        },
        budget: {
          min: formData.budgetMin,
          max: formData.budgetMax,
          currency: 'PHP',
          type: formData.budgetType,
        },
      };

      // Add optional fields only if they have values
      if (formData.startDate) {
        updates.startDate = new Date(formData.startDate);
      }
      if (formData.duration) {
        updates.duration = formData.duration;
      }

      await updateJobPosting(jobId, updates);
      console.log('✅ Job updated successfully');

      // Navigate back to job detail
      onBack();
    } catch (err) {
      console.error('❌ Failed to update job:', err);
      throw err; // Let PostJobScreen handle the error display
    }
  };

  // Convert JobPosting to JobFormData for prepopulation
  const getInitialData = (job: JobPosting): JobFormData => {
    return {
      title: job.title,
      description: job.description,
      skillsRequired: job.skillsRequired,
      location: {
        lat: job.location.lat,
        lng: job.location.lng,
        address: job.location.address || '',
        city: job.location.city || 'Cebu City',
      },
      budgetMin: job.budget.min,
      budgetMax: job.budget.max,
      budgetType: job.budget.type,
      startDate: job.startDate ? new Date(job.startDate).toISOString().split('T')[0] : undefined,
      duration: job.duration,
    };
  };

  // Loading state
  if (isLoading) {
    return (
      <div data-presence="focused" className="absolute inset-0 bg-wh flex items-center justify-center font-body">
        <div className="text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-d60 border-t-transparent mx-auto mb-4"></div>
          <p className="text-i2 font-body">Loading job details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div data-presence="focused" className="absolute inset-0 bg-wh flex items-center justify-center p-6 font-body">
        <div className="text-center max-w-sm">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-neg-bg text-neg" aria-hidden="true">!</div>
          <h3 className="font-brand text-xl text-i0 mb-2">Failed to Load Job</h3>
          <p className="text-i2 font-body mb-4">{error || 'Job not found'}</p>
          <button
            onClick={onBack}
            className="min-h-11 px-6 py-2 bg-a50 hover:bg-a60 text-wh rounded-2xl font-body font-semibold shadow-apoy active:scale-[0.98]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <PostJobScreen
      onBack={onBack}
      onSubmit={handleSubmit}
      initialData={getInitialData(job)}
      isEditMode={true}
      skipSuccessCelebration={true}
    />
  );
};
