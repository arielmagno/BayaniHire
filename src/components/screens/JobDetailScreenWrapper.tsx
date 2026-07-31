/**
 * JobDetailScreenWrapper
 *
 * Hirers: full management UI + applications.
 * Workers / other signed-in users: read-only job view + own application status (Grab-style).
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  applyToJob,
  deleteJobPosting,
  getFreelancerApplicationForJob,
  getJobApplications,
  getJobPosting,
  rejectJobApplication,
  updateJobStatus,
} from '../../lib/jobAPI';
import { useTranslation } from '../../context/TranslationContext';
import { getUserProfile } from '../../lib/userAPI';
import { JobApplication, JobPosting } from '../../types/matching';
import { ApplicantJobPostingScreen } from './ApplicantJobPostingScreen';
import { JobDetailScreenV2 } from './JobDetailScreen.v2';
import { useErrorToast, useSuccessToast } from '../ui';
import { ErrorPanel } from '../ui/ErrorPanel';
import { LogoBadge } from '../ui/Logo';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/radix-primitives';
import { AlertTriangle } from 'lucide-react';
import {
  capabilitiesForProfile,
  getApplicationQuotaStatus,
  isApplicationLimitError,
  type ApplicationQuotaStatus,
} from '../../lib/applicationQuota';
import { applicantDetailLimitFromCaps } from '../../lib/applicantUnlock';

interface JobDetailScreenWrapperProps {
  jobId: string;
  /** Scroll/highlight this freelancer's application card */
  focusApplicantId?: string;
  onBack: () => void;
  onEdit: (jobId: string) => void;
  onViewApplicantProfile: (freelancerId: string) => void;
  onMessageApplicant: (freelancerId: string) => void;
  /**
   * Accept → Book this worker. Opens BookingScreen; hire finalizes after booking is sent.
   */
  onBookApplicant: (args: {
    freelancerId: string;
    applicationId: string;
    proposedRate?: number;
    jobTitle: string;
    jobDescription?: string;
    jobLocation?: string;
  }) => void | Promise<void>;
  /** Worker / applicant: open chat with job owner */
  onMessageHirer?: (hirerId: string) => void | Promise<void>;
  /**
   * Active bottom-nav role. Clients browsing others' jobs stay read-only;
   * Apply only when viewing as a worker.
   */
  activeMode?: 'freelancer' | 'hiring-manager';
  /** Dual-role users can switch into worker mode from a client job peek. */
  onSwitchToWorker?: () => void;
  /** Free daily application quota exhausted → open Pro upgrade. */
  onRequirePremium?: () => void;
}

export const JobDetailScreenWrapper: React.FC<JobDetailScreenWrapperProps> = ({
  jobId,
  focusApplicantId,
  onBack,
  onEdit,
  onViewApplicantProfile,
  onMessageApplicant,
  onBookApplicant,
  onMessageHirer,
  activeMode = 'freelancer',
  onSwitchToWorker,
  onRequirePremium,
}) => {
  const { profile } = useAuth();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [hirerView, setHirerView] = useState(true);
  const [myApplication, setMyApplication] = useState<JobApplication | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showHireConfirm, setShowHireConfirm] = useState<string | null>(null);
  const [isHiringApplicant, setIsHiringApplicant] = useState(false);
  const [applicationQuota, setApplicationQuota] = useState<ApplicationQuotaStatus | null>(null);

  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const { t } = useTranslation();

  const refreshApplicationQuota = async () => {
    if (!profile?.id || activeMode === 'hiring-manager') {
      setApplicationQuota(null);
      return;
    }
    try {
      const status = await getApplicationQuotaStatus(
        profile.id,
        capabilitiesForProfile(profile),
      );
      setApplicationQuota(status);
    } catch {
      setApplicationQuota(null);
    }
  };

  const handleApply = async (note: string) => {
    if (!profile?.id) return;
    if (activeMode === 'hiring-manager') {
      errorToast(t('applicant.applyFailTitle'), t('applicant.clientCannotApply'));
      return;
    }
    try {
      await applyToJob(jobId, profile.id, note);
      await fetchJobDetails();
      await refreshApplicationQuota();
      successToast(t('applicant.appliedTitle'), t('applicant.appliedDesc'));
    } catch (err) {
      console.error('Failed to apply to job:', err);
      if (isApplicationLimitError(err)) {
        errorToast(t('applicant.limitTitle'), err.message);
        onRequirePremium?.();
        return;
      }
      errorToast(
        t('applicant.applyFailTitle'),
        err instanceof Error ? err.message : t('toast.tryAgain'),
      );
    }
  };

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
    void refreshApplicationQuota();
  }, [jobId, profile?.id, activeMode]);

  const handleDelete = async () => {
    try {
      await deleteJobPosting(jobId);
      successToast('Job Deleted', 'Your job posting has been removed');
      onBack();
    } catch (err) {
      console.error('❌ Failed to delete job:', err);
      errorToast('Delete Failed', 'Unable to delete job posting. Please try again.');
    }
  };

  const handleMarkAsFilled = async () => {
    try {
      await updateJobStatus(jobId, 'filled');
      await fetchJobDetails();
      successToast('Position Filled', 'Job moved to past postings');
    } catch (err) {
      console.error('❌ Failed to mark job as filled:', err);
      errorToast('Update Failed', 'Unable to update job status. Please try again.');
    }
  };

  const handleCancel = async () => {
    try {
      await updateJobStatus(jobId, 'cancelled');
      await fetchJobDetails();
      successToast('Job Cancelled', 'Posting moved to past jobs');
    } catch (err) {
      console.error('❌ Failed to cancel job:', err);
      errorToast('Cancel Failed', 'Unable to cancel job. Please try again.');
    }
  };

  const handleAcceptApplicant = async (applicationId: string) => {
    if (!profile?.id) return;
    setShowHireConfirm(applicationId);
  };

  const confirmHireApplicant = async () => {
    if (!profile?.id || !showHireConfirm || !job) return;
    const selectedApplication = applications.find((app) => app.id === showHireConfirm) ?? null;
    if (!selectedApplication) {
      setShowHireConfirm(null);
      return;
    }
    try {
      setIsHiringApplicant(true);
      const loc =
        job.location.address?.trim() ||
        job.location.city?.trim() ||
        undefined;
      await onBookApplicant({
        freelancerId: selectedApplication.freelancerId,
        applicationId: selectedApplication.id,
        proposedRate: selectedApplication.proposedRate,
        jobTitle: job.title,
        jobDescription: job.description,
        jobLocation: loc,
      });
      setShowHireConfirm(null);
    } catch (err) {
      console.error(err);
      errorToast(
        'Could not open booking',
        err instanceof Error ? err.message : 'Unable to start booking. Please try again.',
      );
    } finally {
      setIsHiringApplicant(false);
    }
  };

  const handleRejectApplicant = async (applicationId: string) => {
    if (!profile?.id) return;
    try {
      await rejectJobApplication(jobId, profile.id, applicationId);
      await fetchJobDetails();
      successToast('Application Rejected', 'Applicant has been notified of your decision');
    } catch (err) {
      console.error(err);
      errorToast(
        'Reject Failed',
        err instanceof Error ? err.message : 'Unable to reject application. Please try again.',
      );
    }
  };

  if (isLoading) {
    return (
      <div data-presence="focused" className="absolute inset-0 flex items-center justify-center bg-bg font-body">
        <div className="text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-d60 border-t-transparent"></div>
          <p className="font-body text-i2">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div data-presence="focused" className="absolute inset-0 flex items-center justify-center bg-bg p-6 font-body">
        <ErrorPanel
          showBrand
          title="Unable to load job posting"
          description={error || 'Job posting not found.'}
          onBack={onBack}
          backLabel="Back"
        />
      </div>
    );
  }

  if (!hirerView) {
    const isClientMode = activeMode === 'hiring-manager';
    return (
      <ApplicantJobPostingScreen
        job={job}
        myApplication={isClientMode ? null : myApplication}
        onBack={onBack}
        viewerMode={isClientMode ? 'client' : 'worker'}
        onApply={isClientMode ? undefined : handleApply}
        onSwitchToWorker={isClientMode ? onSwitchToWorker : undefined}
        applicationQuota={isClientMode ? null : applicationQuota}
        onRequirePremium={onRequirePremium}
        onCallEmployer={(phone) => {
          window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
        }}
      />
    );
  }

  return (
    <>
      <JobDetailScreenV2
        job={job}
        applications={applications}
        focusApplicantId={focusApplicantId}
        applicantDetailLimit={applicantDetailLimitFromCaps(capabilitiesForProfile(profile))}
        onBack={onBack}
        onEdit={() => onEdit(jobId)}
        onDelete={handleDelete}
        onAcceptApplicant={handleAcceptApplicant}
        onRejectApplicant={handleRejectApplicant}
        onViewApplicantProfile={onViewApplicantProfile}
        onMessageApplicant={onMessageApplicant}
        onMarkAsFilled={handleMarkAsFilled}
        onCancel={handleCancel}
        onRequirePremium={onRequirePremium}
      />

      {/* Hire Confirmation Modal */}
      <Dialog open={!!showHireConfirm} onOpenChange={(open) => !open && setShowHireConfirm(null)}>
        <DialogContent showClose={true}>
          <DialogHeader className="px-6 py-5 flex items-center gap-3 bg-a50/10">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-a50/20">
              <AlertTriangle size={20} className="text-a50" />
            </div>
            <div>
              <DialogTitle className="font-brand font-bold text-lg text-i0">
                Accept & book this worker?
              </DialogTitle>
            </div>
          </DialogHeader>

          <div className="px-6 py-4">
            <p className="font-body text-sm text-i1 leading-relaxed mb-4">
              Accepting opens <span className="font-bold">Book this worker</span> so you can set
              dates and rate. The hire finalizes when you send the booking request.
            </p>
            <div className="bg-a50/5 border border-a50/20 rounded-xl p-4">
              <p className="font-body text-sm text-i1 leading-relaxed">
                <AlertTriangle className="mr-1 inline-block h-4 w-4 align-text-bottom text-a50" aria-hidden />
                After you send the booking, other pending applicants will be{' '}
                <span className="font-bold text-neg">automatically declined</span> and notified.
              </p>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-line flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={isHiringApplicant}
              onClick={() => setShowHireConfirm(null)}
              className="flex-1 min-h-11 bg-bg hover:bg-line disabled:cursor-not-allowed disabled:opacity-60 text-i0 font-brand font-bold py-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isHiringApplicant}
              onClick={confirmHireApplicant}
              className="flex-1 min-h-11 bg-a50 hover:bg-a50/90 disabled:cursor-not-allowed disabled:opacity-75 text-wh font-brand font-bold py-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              {isHiringApplicant ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-wh/70 border-t-transparent" />
                  Opening booking...
                </span>
              ) : (
                'Accept & book'
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
