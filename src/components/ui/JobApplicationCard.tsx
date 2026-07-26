import { ChevronRight, CheckCircle2, Clock, FileText, XCircle } from 'lucide-react';
import React from 'react';
import { cn, formatJobBudget } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface JobApplicationCardProps {
  /** Job post ID that was applied to */
  jobPostId: string;
  /** Application status */
  status?: string;
  /** Optional negotiation message from worker */
  negotiationMessage?: string;
  /** Job post details (to show title and rate) */
  jobPost?: JobPosting;
  /** View job post details */
  onViewJobPost?: (jobPostId: string) => void;
  /** Whether current user is the worker (sender) */
  isSender?: boolean;
  className?: string;
}

/**
 * JobApplicationCard
 *
 * Displays a system message card when a worker applies to a job post.
 * Shows the job post title, optional negotiation message, status badge, and view button.
 */
export const JobApplicationCard: React.FC<JobApplicationCardProps> = ({
  jobPostId,
  status = 'pending',
  negotiationMessage,
  jobPost,
  onViewJobPost,
  isSender,
  className,
}) => {
  const getStatusBadge = () => {
    switch (status) {
      case 'approved':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-pos/10 rounded-full text-pos font-body text-xs font-bold">
            <CheckCircle2 size={12} />
            Approved
          </div>
        );
      case 'rejected':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-neg/10 rounded-full text-neg font-body text-xs font-bold">
            <XCircle size={12} />
            Rejected
          </div>
        );
      case 'pending':
      default:
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-a50/10 rounded-full text-a50 font-body text-xs font-bold">
            <Clock size={12} />
            <div className="w-1.5 h-1.5 bg-a50 rounded-full animate-pulse" />
            Pending Review
          </div>
        );
    }
  };

  return (
    <div
      className={cn(
        'w-full max-w-md mx-auto p-4 bg-wh border border-line rounded-[28px] shadow-sm font-body',
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-a50 flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5 text-wh" />
        </div>
        <div className="flex-1">
          <p className="font-brand text-sm font-bold text-i0 mb-1">
            {isSender ? 'You applied to job post' : 'Worker applied to your job post'}
          </p>
          {getStatusBadge()}
        </div>
      </div>

      {/* Job Post */}
      <button
        type="button"
        onClick={() => onViewJobPost?.(jobPostId)}
        className="w-full min-h-11 p-3 bg-wh border border-line rounded-xl flex items-center justify-between hover:border-d60 transition-colors duration-150 group mb-3 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
      >
        <div className="flex-1 text-left">
          <p className="font-brand text-sm font-bold text-i0 mb-0.5">
            {jobPost?.title || 'Job Post'}
          </p>
          {jobPost?.budget && (
            <p className="font-body text-xs text-a50 font-bold">
              {formatJobBudget(jobPost.budget)}
            </p>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-i2 group-hover:text-a50 transition-colors" />
      </button>

      {/* Negotiation Message */}
      {negotiationMessage && (
        <div className="p-3 bg-bg border border-line rounded-xl">
          <p className="font-body text-xs text-i3 mb-1 font-bold">
            {isSender ? 'Your message:' : 'Worker message:'}
          </p>
          <p className="font-body text-sm text-i1 leading-relaxed">{negotiationMessage}</p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-a50/10">
        <p className="font-body text-xs text-i2 text-center">
          {isSender && status === 'approved' && (
            <span className="inline-flex items-center gap-1.5 text-pos">
              <CheckCircle2 size={14} />
              Congratulations! Your application was approved
            </span>
          )}
          {isSender && status === 'rejected' && 'This application was not selected'}
          {isSender && status !== 'approved' && status !== 'rejected' && 'Waiting for client response'}
          {!isSender && 'View full details on job posting page'}
        </p>
      </div>
    </div>
  );
};
