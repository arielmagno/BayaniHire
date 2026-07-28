/**
 * JobInvitationCard — client invites worker to job posts (Kapít).
 */

import { Briefcase, ChevronRight } from 'lucide-react';
import React from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';
import { ChatStatusPill, ChatSystemCard } from './ChatSystemCard';

export interface JobInvitationCardData {
  jobPostIds: string[];
  status: 'pending' | 'applied' | 'accepted' | 'rejected' | 'expired';
}

interface JobInvitationCardProps {
  invitation: JobInvitationCardData;
  jobPosts?: JobPosting[];
  onViewJobPost?: (jobPostId: string) => void;
  /** True when the current user sent the invitation (hirer). */
  viewerIsSender?: boolean;
  className?: string;
}

export const JobInvitationCard: React.FC<JobInvitationCardProps> = ({
  invitation,
  jobPosts = [],
  onViewJobPost,
  viewerIsSender = false,
  className,
}) => {
  const { jobPostIds, status } = invitation;

  const statusPill = (() => {
    switch (status) {
      case 'pending':
        return (
          <ChatStatusPill tone="pending" pulse>
            Pending
          </ChatStatusPill>
        );
      case 'applied':
        return <ChatStatusPill tone="info">Applied</ChatStatusPill>;
      case 'accepted':
        return <ChatStatusPill tone="success">Accepted</ChatStatusPill>;
      case 'rejected':
        return <ChatStatusPill tone="muted">Declined</ChatStatusPill>;
      case 'expired':
        return <ChatStatusPill tone="muted">Expired</ChatStatusPill>;
      default:
        return null;
    }
  })();

  return (
    <ChatSystemCard
      className={className}
      tone="dagat"
      icon={<Briefcase className="h-5 w-5" aria-hidden />}
      title={viewerIsSender ? 'You invited them to jobs' : 'You were invited to jobs'}
      subtitle={statusPill}
      footer={
        status === 'pending' && !viewerIsSender ? (
          <p className="text-center font-body text-xs text-i2">
            Open a job below to review details and apply.
          </p>
        ) : null
      }
    >
      <div className="space-y-2">
        {jobPostIds.map((jobPostId, index) => {
          const jobPost = jobPosts.find((jp) => jp.id === jobPostId);
          return (
            <button
              key={jobPostId}
              type="button"
              onClick={() => onViewJobPost?.(jobPostId)}
              className="group flex min-h-11 w-full items-center justify-between rounded-2xl border border-line bg-bg px-3 py-2.5 text-left transition-colors hover:border-d60/50 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-brand text-sm font-bold tracking-tight text-i0">
                  {jobPost?.title || `Job post ${index + 1}`}
                </p>
                {jobPost?.budget ? (
                  <p className="mt-0.5 font-brand text-xs font-extrabold text-g60">
                    {formatPHP(jobPost.budget.min)}
                    {jobPost.budget.max && jobPost.budget.max !== jobPost.budget.min
                      ? ` – ${formatPHP(jobPost.budget.max)}`
                      : ''}
                    <span className="ml-1 font-body font-semibold text-i3">
                      / {jobPost.budget.type}
                    </span>
                  </p>
                ) : null}
              </div>
              <ChevronRight
                className={cn(
                  'h-4 w-4 shrink-0 text-i3 transition-colors group-hover:text-d60',
                )}
                aria-hidden
              />
            </button>
          );
        })}
      </div>
    </ChatSystemCard>
  );
};
