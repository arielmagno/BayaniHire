/**
 * JobSelectionModal Component
 *
 * Modal shown when a worker likes an employer in the swipe tab
 * Displays employer's active job postings for the worker to apply
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Check, Clock, MapPin, TrendingUp, X } from 'lucide-react';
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
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Load employer's job postings
  useEffect(() => {
    if (isOpen && employerId) {
      setIsLoading(true);
      getMyJobPostings(employerId)
        .then((jobPostings) => {
          // Filter only active jobs
          const activeJobs = jobPostings.filter((job) => job.status === 'active');
          setJobs(activeJobs);
        })
        .catch((error) => {
          console.error('Error loading jobs:', error);
          setJobs([]);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isOpen, employerId]);

  const handleReviewJob = () => {
    if (selectedJobId) {
      onReviewJob(selectedJobId);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-i0/65 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            data-presence="focused"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg bg-wh rounded-[20px] shadow-toast z-50 max-h-[85vh] overflow-hidden flex flex-col font-body"
          >
            {/* Header */}
            <div className="relative bg-d60 px-6 py-8 text-center">
              <button
                onClick={onClose}
                className="absolute top-3 right-3 min-h-11 min-w-11 p-2 hover:bg-wh/20 rounded-full transition-colors flex items-center justify-center"
              >
                <X className="w-5 h-5 text-wh" />
              </button>

              {/* Employer Avatar */}
              {employerPhoto ? (
                <div className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-wh shadow-lg overflow-hidden">
                  <img
                    src={employerPhoto}
                    alt={employerName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-wh shadow-lg bg-wh flex items-center justify-center">
                  <Briefcase className="w-10 h-10 text-d60" />
                </div>
              )}

              <h2 className="font-brand text-2xl font-extrabold text-wh mb-2">Review Open Jobs</h2>
              <p className="font-body text-base text-wh/90">
                You showed interest in <span className="font-bold">{employerName}</span>. Pick a job
                to review before you apply.
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 bg-bg">
              {isLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-d60 mx-auto mb-4"></div>
                  <p className="font-body text-sm text-i2">Loading job postings...</p>
                </div>
              ) : jobs.length === 0 ? (
                <div className="text-center py-12">
                  <Briefcase className="w-16 h-16 text-i3 mx-auto mb-4" />
                  <h3 className="font-brand text-lg font-bold text-i0 mb-2">No Active Jobs</h3>
                  <p className="font-body text-sm text-i2 mb-4">
                    {employerName} does not have any active jobs open right now.
                  </p>
                  <button
                    onClick={onKeepSwiping}
                    className="min-h-11 px-6 py-3 bg-a50 text-wh rounded-2xl font-body font-bold hover:bg-a60 shadow-apoy transition-colors"
                  >
                    Keep Swiping
                  </button>
                </div>
              ) : (
                <>
                  <p className="font-body text-sm text-i2 mb-4 text-center">
                    Select a job to review ({jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}{' '}
                    open)
                  </p>

                  <div className="space-y-3">
                    {jobs.map((job, index) => (
                      <motion.button
                        key={job.id || `employer-job-${index}`}
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        whileTap={{ scale: 0.98 }}
                        className={cn(
                          'relative w-full min-h-11 p-4 rounded-[28px] border transition-all text-left',
                          selectedJobId === job.id
                            ? 'border-d60 bg-d5 shadow-sm'
                            : 'border-line bg-wh hover:border-d30 hover:shadow-sm',
                        )}
                      >
                        {/* Job Title */}
                        <h3 className="font-brand text-base font-bold text-i0 mb-1 line-clamp-1">
                          {job.title}
                        </h3>

                        {/* Job Description */}
                        {job.description && (
                          <p className="font-body text-xs text-i2 mb-3 line-clamp-2">
                            {job.description}
                          </p>
                        )}

                        {/* Job Meta */}
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          {/* Budget */}
                          <div className="flex items-center gap-1 text-g50 font-semibold">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>
                              {job.budget.min === job.budget.max
                                ? formatPHP(job.budget.min)
                                : `${formatPHP(job.budget.min)} - ${formatPHP(job.budget.max)}`}
                            </span>
                          </div>

                          {/* Location */}
                          {job.location && (
                            <div className="flex items-center gap-1 text-i2">
                              <MapPin className="w-3.5 h-3.5" />
                              <span className="line-clamp-1">{job.location.address}</span>
                            </div>
                          )}

                          {/* Posted Date */}
                          {job.postedAt && (
                            <div className="flex items-center gap-1 text-i3">
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {new Date(job.postedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Selected Indicator */}
                        {selectedJobId === job.id && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute top-3 right-3 w-6 h-6 bg-d60 rounded-full flex items-center justify-center"
                          >
                            <Check className="w-4 h-4 text-wh" strokeWidth={3} />
                          </motion.div>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Footer Actions */}
            {jobs.length > 0 && !isLoading && (
              <div className="flex gap-3 px-6 py-4 bg-wh border-t border-line">
                <button
                  onClick={onKeepSwiping}
                  className="flex-1 min-h-11 py-3 px-4 bg-wh border border-line text-d60 font-body font-bold rounded-2xl hover:bg-d5 transition-colors"
                >
                  Keep Swiping
                </button>
                <button
                  onClick={handleReviewJob}
                  disabled={!selectedJobId}
                  className={cn(
                    'flex-1 min-h-11 py-3 px-4 font-body font-bold rounded-2xl transition-all active:scale-[0.98]',
                    selectedJobId
                      ? 'bg-a50 text-wh hover:bg-a60 shadow-apoy'
                      : 'bg-i3 text-wh cursor-not-allowed opacity-50',
                  )}
                >
                  Review Job
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
