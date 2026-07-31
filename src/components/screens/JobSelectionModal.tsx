/**
 * JobSelectionModal Component
 *
 * Modal shown when a worker likes an employer in the swipe tab.
 * Displays the employer's active job postings for the worker to review/apply.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, ChevronRight, Clock, MapPin, TrendingUp, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getMyJobPostings } from '../../lib/jobAPI';
import { cn, formatPHP } from '../../lib/utils';
import { JobPosting } from '../../types/matching';

interface JobSelectionModalProps {
  isOpen: boolean;
  employerId: string;
  employerName: string;
  employerPhoto?: string;
  onClose: () => void;
  onReviewJob: (jobId: string) => void;
  onKeepSwiping: () => void;
}

export const JobSelectionModal: React.FC<JobSelectionModalProps> = ({
  isOpen,
  employerId,
  employerName,
  employerPhoto,
  onClose,
  onReviewJob,
  onKeepSwiping,
}) => {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !employerId) return;

    let cancelled = false;
    setIsLoading(true);
    setJobs([]);

    getMyJobPostings(employerId)
      .then((jobPostings) => {
        if (cancelled) return;
        const activeJobs = jobPostings.filter((job) => job.status === 'active' && Boolean(job.id));
        setJobs(activeJobs);
      })
      .catch((error) => {
        console.error('Error loading jobs:', error);
        if (!cancelled) setJobs([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, employerId]);

  const handleOpenJob = (jobId: string) => {
    if (!jobId) return;
    onReviewJob(jobId);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Above BottomNav (z-50) so CTAs are never buried */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-i0/65"
            aria-hidden
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-open-jobs-title"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            data-presence="focused"
            className="fixed inset-x-0 bottom-0 z-[110] mx-auto flex max-h-[min(88dvh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-wh font-body shadow-toast sm:inset-x-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[20px]"
          >
            <div className="relative shrink-0 bg-d60 px-6 pb-6 pt-8 text-center">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="absolute right-3 top-3 flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 transition-colors hover:bg-wh/20"
              >
                <X className="h-5 w-5 text-wh" />
              </button>

              {employerPhoto ? (
                <div className="mx-auto mb-4 h-20 w-20 overflow-hidden rounded-full border-4 border-wh shadow-lg">
                  <img
                    src={employerPhoto}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-4 border-wh bg-wh shadow-lg">
                  <Briefcase className="h-10 w-10 text-d60" />
                </div>
              )}

              <h2
                id="review-open-jobs-title"
                className="mb-2 font-brand text-2xl font-extrabold text-wh"
              >
                Review Open Jobs
              </h2>
              <p className="font-body text-base text-wh/90">
                You showed interest in <span className="font-bold">{employerName}</span>. Tap a job
                to review before you apply.
              </p>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-bg px-6 py-6">
              {isLoading ? (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-d60" />
                  <p className="font-body text-sm text-i2">Loading job postings...</p>
                </div>
              ) : jobs.length === 0 ? (
                <div className="py-12 text-center">
                  <Briefcase className="mx-auto mb-4 h-16 w-16 text-i3" />
                  <h3 className="mb-2 font-brand text-lg font-bold text-i0">No Active Jobs</h3>
                  <p className="mb-4 font-body text-sm text-i2">
                    {employerName} does not have any active jobs open right now.
                  </p>
                  <button
                    type="button"
                    onClick={onKeepSwiping}
                    className="min-h-11 rounded-2xl bg-a50 px-6 py-3 font-body font-bold text-wh shadow-apoy transition-colors hover:bg-a60"
                  >
                    Keep Swiping
                  </button>
                </div>
              ) : (
                <>
                  <p className="mb-4 text-center font-body text-sm text-i2">
                    Select a job to review ({jobs.length}{' '}
                    {jobs.length === 1 ? 'job' : 'jobs'} open)
                  </p>

                  <div className="space-y-3">
                    {jobs.map((job, index) => (
                      <motion.button
                        key={job.id || `employer-job-${index}`}
                        type="button"
                        onClick={() => handleOpenJob(job.id)}
                        whileTap={{ scale: 0.98 }}
                        className={cn(
                          'relative w-full min-h-11 rounded-[28px] border border-line bg-wh p-4 pr-12 text-left transition-all',
                          'hover:border-d30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                        )}
                      >
                        <h3 className="mb-1 line-clamp-1 font-brand text-base font-bold text-i0">
                          {job.title}
                        </h3>

                        {job.description && (
                          <p className="mb-3 line-clamp-2 font-body text-xs text-i2">
                            {job.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <div className="flex items-center gap-1 font-semibold text-g50">
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>
                              {job.budget.min === job.budget.max
                                ? formatPHP(job.budget.min)
                                : `${formatPHP(job.budget.min)} - ${formatPHP(job.budget.max)}`}
                            </span>
                          </div>

                          {job.location && (
                            <div className="flex items-center gap-1 text-i2">
                              <MapPin className="h-3.5 w-3.5" />
                              <span className="line-clamp-1">{job.location.address}</span>
                            </div>
                          )}

                          {job.postedAt && (
                            <div className="flex items-center gap-1 text-i3">
                              <Clock className="h-3.5 w-3.5" />
                              <span>
                                {new Date(job.postedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          )}
                        </div>

                        <span className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-d5 text-d60">
                          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {jobs.length > 0 && !isLoading && (
              <div className="shrink-0 border-t border-line bg-wh px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={onKeepSwiping}
                  className="min-h-11 w-full rounded-2xl border border-line bg-wh px-4 py-3 font-body font-bold text-d60 transition-colors hover:bg-d5"
                >
                  Keep Swiping
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
