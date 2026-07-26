import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Clock, MapPin, Send, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getMyJobPostings } from '../../lib/jobAPI';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface InviteWorkerToJobModalProps {
  isOpen: boolean;
  hirerId: string;
  workerName: string;
  workerPhoto?: string;
  onClose: () => void;
  onInvite: (jobId: string, message?: string) => void | Promise<void>;
  onPostJob: () => void;
  onKeepBrowsing: () => void;
}

export const InviteWorkerToJobModal: React.FC<InviteWorkerToJobModalProps> = ({
  isOpen,
  hirerId,
  workerName,
  workerPhoto,
  onClose,
  onInvite,
  onPostJob,
  onKeepBrowsing,
}) => {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !hirerId) return;

    let cancelled = false;
    setIsLoading(true);
    setSelectedJobId(null);

    void getMyJobPostings(hirerId)
      .then((jobPostings) => {
        if (cancelled) return;
        const activeJobs = jobPostings.filter((job) => job.status === 'active');
        setJobs(activeJobs);
      })
      .catch((error) => {
        console.error('Error loading hirer jobs:', error);
        if (!cancelled) setJobs([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hirerId, isOpen]);

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId) ?? null,
    [jobs, selectedJobId],
  );

  const handleInvite = async () => {
    if (!selectedJobId || isSubmitting) return;
    try {
      setIsSubmitting(true);
      await onInvite(selectedJobId, message.trim() || undefined);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-i0/65"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 32 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 32 }}
          transition={{ type: 'spring', damping: 24, stiffness: 260 }}
          data-presence="focused"
          className="fixed inset-x-4 top-1/2 z-[51] max-h-[88vh] -translate-y-1/2 overflow-hidden rounded-[20px] bg-wh shadow-toast md:left-1/2 md:w-full md:max-w-xl md:-translate-x-1/2 font-body"
        >
          <div className="relative bg-d60 px-6 py-7 text-wh">
            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 min-h-11 min-w-11 rounded-full p-2 transition-colors hover:bg-wh/15 flex items-center justify-center"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-4">
              {workerPhoto ? (
                <img
                  src={workerPhoto}
                  alt={workerName}
                  className="h-16 w-16 rounded-full border-4 border-wh/30 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-wh/30 bg-wh/10">
                  <Briefcase className="h-8 w-8" />
                </div>
              )}

              <div>
                <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-wh/80">
                  Primary hiring action
                </p>
                <h2 className="font-brand text-2xl font-extrabold">Invite {workerName} to a job</h2>
                <p className="mt-1 font-body text-sm text-wh/85">
                  Choose one of your active job posts, then send a direct invitation.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 overflow-y-auto bg-bg px-6 py-6">
            {isLoading ? (
              <div className="py-14 text-center">
                <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-b-2 border-d60" />
                <p className="font-body text-sm font-semibold text-i2">Loading your active jobs...</p>
              </div>
            ) : jobs.length === 0 ? (
              <div className="rounded-[28px] border border-line bg-wh p-8 text-center shadow-sm">
                <Briefcase className="mx-auto mb-4 h-12 w-12 text-i3" />
                <h3 className="font-brand text-xl font-bold text-i0">No active jobs to invite from</h3>
                <p className="mt-2 font-body text-sm leading-relaxed text-i2">
                  Post a job first so you can invite {workerName} into a structured hiring flow.
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={onPostJob}
                    className="flex-1 min-h-11 rounded-2xl bg-a50 px-4 py-3 font-body text-sm font-bold text-wh shadow-apoy transition-colors hover:bg-a60"
                  >
                    Post a Job
                  </button>
                  <button
                    type="button"
                    onClick={onKeepBrowsing}
                    className="flex-1 min-h-11 rounded-2xl border border-line bg-wh px-4 py-3 font-body text-sm font-bold text-i1 transition-colors hover:bg-bg"
                  >
                    Keep Browsing
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <motion.button
                      key={job.id}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedJobId(job.id)}
                      className={cn(
                        'w-full min-h-11 rounded-[28px] border bg-wh p-4 text-left transition-all',
                        selectedJobId === job.id
                          ? 'border-d60 shadow-sm'
                          : 'border-line hover:border-d30 hover:shadow-sm',
                      )}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="font-brand text-lg font-extrabold text-i0">{job.title}</h3>
                          {job.description && (
                            <p className="mt-1 line-clamp-2 font-body text-sm text-i2">
                              {job.description}
                            </p>
                          )}
                        </div>
                        {selectedJobId === job.id && (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-d60 text-wh">
                            <Send className="h-4 w-4" />
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-i2">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-d60" />
                          <span>
                            {formatPHP(job.budget.min)}
                            {job.budget.max !== job.budget.min ? ` - ${formatPHP(job.budget.max)}` : ''}
                          </span>
                        </div>
                        {(job.location.address || job.location.city) && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-d60" />
                            <span>{job.location.city || job.location.address}</span>
                          </div>
                        )}
                        {job.duration && (
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-d60" />
                            <span>{job.duration}</span>
                          </div>
                        )}
                      </div>
                    </motion.button>
                  ))}
                </div>

                <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
                  <label htmlFor="invite-worker-message" className="mb-2 block font-body text-sm font-bold text-i1">
                    Add a short note (optional)
                  </label>
                  <textarea
                    id="invite-worker-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      selectedJob
                        ? `Hi ${workerName}, I’d like to invite you to ${selectedJob.title}.`
                        : `Hi ${workerName}, I’d like to invite you to one of my jobs.`
                    }
                    rows={3}
                    className="w-full rounded-2xl border border-line bg-bg px-4 py-3 font-body text-sm text-i1 outline-none transition-colors placeholder:text-i3 focus:border-d30"
                  />
                </div>
              </>
            )}
          </div>

          {jobs.length > 0 && !isLoading && (
            <div className="flex gap-3 border-t border-line bg-wh px-6 py-4">
              <button
                type="button"
                onClick={onKeepBrowsing}
                className="flex-1 min-h-11 rounded-2xl border border-line bg-wh px-4 py-3 font-body text-sm font-bold text-i1 transition-colors hover:bg-bg"
              >
                Maybe Later
              </button>
              <button
                type="button"
                onClick={() => void handleInvite()}
                disabled={!selectedJobId || isSubmitting}
                className={cn(
                  'flex-1 min-h-11 rounded-2xl px-4 py-3 font-body text-sm font-bold text-wh transition-colors',
                  selectedJobId && !isSubmitting
                    ? 'bg-a50 hover:bg-a60 shadow-apoy'
                    : 'cursor-not-allowed bg-i3/70',
                )}
              >
                {isSubmitting ? 'Sending invite...' : 'Send Job Invite'}
              </button>
            </div>
          )}
        </motion.div>
      </>
    </AnimatePresence>
  );
};

export default InviteWorkerToJobModal;
