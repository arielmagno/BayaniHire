import React from 'react';
import { FileText, ChevronRight } from 'lucide-react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface JobApplicationCardProps {
  /** Job post ID that was applied to */
  jobPostId: string;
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
 * Shows the job post title, optional negotiation message, and view button.
 */
export const JobApplicationCard: React.FC<JobApplicationCardProps> = ({
  jobPostId,
  negotiationMessage,
  jobPost,
  onViewJobPost,
  isSender,
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full max-w-md mx-auto p-4 bg-a50/5 border border-a50/20 rounded-2xl',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-a50 flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <p className="font-brand text-sm font-bold text-i4 mb-0.5">
            {isSender ? 'You applied to job post' : 'Worker applied to your job post'}
          </p>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-a50/10 rounded text-a50 font-body text-xs font-bold">
            Application Submitted
          </div>
        </div>
      </div>

      {/* Job Post */}
      <button
        type="button"
        onClick={() => onViewJobPost?.(jobPostId)}
        className="w-full p-3 bg-white border border-line rounded-xl flex items-center justify-between hover:border-a50 transition-colors group mb-3"
      >
        <div className="flex-1 text-left">
          <p className="font-brand text-sm font-bold text-i4 mb-0.5">
            {jobPost?.title || 'Job Post'}
          </p>
          {jobPost?.budget && (
            <p className="font-body text-xs text-a50 font-bold">
              {formatPHP(jobPost.budget.min)}
              {jobPost.budget.max && jobPost.budget.max !== jobPost.budget.min
                ? ` - ${formatPHP(jobPost.budget.max)}`
                : ''}
              /{jobPost.budget.type}
            </p>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-i2 group-hover:text-a50 transition-colors" />
      </button>

      {/* Negotiation Message */}
      {negotiationMessage && (
        <div className="p-3 bg-white border border-line rounded-xl">
          <p className="font-body text-xs text-i3 mb-1 font-bold">
            {isSender ? 'Your message:' : 'Worker message:'}
          </p>
          <p className="font-body text-sm text-i4">
            {negotiationMessage}
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-a50/10">
        <p className="font-body text-xs text-i2 text-center">
          {isSender 
            ? 'The client will review your application' 
            : 'Review the application in your job post dashboard'}
        </p>
      </div>
    </div>
  );
};
