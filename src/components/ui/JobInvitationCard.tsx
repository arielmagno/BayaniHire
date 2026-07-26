import { Briefcase, ChevronRight } from 'lucide-react';
import React from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

export interface JobInvitationCardData {
  /** Job posts included in the invitation (up to 3) */
  jobPostIds: string[];
  /** Current invitation status */
  status: 'pending' | 'applied' | 'accepted' | 'rejected' | 'expired';
}

interface JobInvitationCardProps {
  /** Job invitation event metadata */
  invitation: JobInvitationCardData;
  /** List of job posts (to show titles and details) */
  jobPosts?: JobPosting[];
  /** View job post details */
  onViewJobPost?: (jobPostId: string) => void;
  /** Whether current user is the client (sender) */
  isSender?: boolean;
  className?: string;
}

/**
 * JobInvitationCard
 *
 * Displays a system message card when a client invites a worker to job posts.
 * Shows up to 3 job posts with title and rate.
 */
export const JobInvitationCard: React.FC<JobInvitationCardProps> = ({
  invitation,
  jobPosts = [],
  onViewJobPost,
  isSender,
  className,
}) => {
  const { jobPostIds, status } = invitation;

  const getStatusBadge = () => {
    switch (status) {
      case 'pending':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-a50/10 rounded-full text-a50 font-body text-xs font-bold">
            <div className="w-1.5 h-1.5 bg-a50 rounded-full animate-pulse" />
            Pending
          </div>
        );
      case 'applied':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-d60/10 rounded-full text-d60 font-body text-xs font-bold">
            Applied
          </div>
        );
      case 'accepted':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-pos/10 rounded-full text-pos font-body text-xs font-bold">
            Accepted
          </div>
        );
      case 'rejected':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-i2/10 rounded-full text-i2 font-body text-xs font-bold">
            Rejected
          </div>
        );
      case 'expired':
        return (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-i1/10 rounded-full text-i1 font-body text-xs font-bold">
            Expired
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={cn(
        'w-full max-w-md mx-auto p-4 bg-d5 border border-d10 rounded-[28px] font-body',
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-d60 flex items-center justify-center flex-shrink-0">
          <Briefcase className="w-5 h-5 text-wh" />
        </div>
        <div className="flex-1">
          <p className="font-brand text-sm font-bold text-i0 mb-0.5">
            {isSender ? 'You invited to job posts' : 'You were invited to job posts'}
          </p>
          {getStatusBadge()}
        </div>
      </div>

      {/* Job Posts */}
      <div className="space-y-2">
        {jobPostIds.map((jobPostId, index) => {
          const jobPost = jobPosts.find((jp) => jp.id === jobPostId);
          return (
            <button
              key={jobPostId}
              type="button"
              onClick={() => onViewJobPost?.(jobPostId)}
              className="w-full min-h-11 p-3 bg-wh border border-line rounded-xl flex items-center justify-between hover:border-d60 transition-colors duration-150 group focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              <div className="flex-1 text-left">
                <p className="font-brand text-sm font-bold text-i0 mb-0.5">
                  {jobPost?.title || `Job Post #${index + 1}`}
                </p>
                {jobPost?.budget && (
                  <p className="font-body text-xs text-d60 font-bold">
                    {formatPHP(jobPost.budget.min)}
                    {jobPost.budget.max && jobPost.budget.max !== jobPost.budget.min
                      ? ` - ${formatPHP(jobPost.budget.max)}`
                      : ''}
                    /{jobPost.budget.type}
                  </p>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-i2 group-hover:text-d60 transition-colors" />
            </button>
          );
        })}
      </div>

      {/* Footer */}
      {status === 'pending' && !isSender && (
        <div className="mt-3 pt-3 border-t border-d60/10">
          <p className="font-body text-xs text-i2 text-center">
            Scroll down to view and apply to these job posts
          </p>
        </div>
      )}
    </div>
  );
};
