/**
 * JobApplicationCard — in-chat apply event (Kapít).
 * Hirer: Accept & hire / Decline. Applicant: waiting / outcome only — never hire actions.
 */

import { ChevronDown, ChevronRight, CheckCircle2, Clock, FileText, Loader2, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { cn, formatJobBudget } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';
import { Button } from './Button';
import { ChatStatusPill, ChatSystemCard } from './ChatSystemCard';

export type ApplicationViewerRole = 'hirer' | 'applicant';

interface JobApplicationCardProps {
  jobPostId: string;
  applicationId?: string;
  status?: string;
  negotiationMessage?: string;
  jobPost?: JobPosting;
  onViewJobPost?: (
    jobPostId: string,
    options?: { applicantId?: string; applicationId?: string },
  ) => void;
  onAccept?: (applicationId: string) => Promise<void> | void;
  onDecline?: (applicationId: string) => Promise<void> | void;
  applicantId?: string;
  /**
   * Who is looking at this card. Never infer from system message sender —
   * system msgs are always `sender: 'system'`.
   */
  viewerRole: ApplicationViewerRole;
  className?: string;
}

function normalizeStatus(status: string): 'pending' | 'approved' | 'rejected' {
  if (status === 'accepted' || status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'pending';
}

export const JobApplicationCard: React.FC<JobApplicationCardProps> = ({
  jobPostId,
  applicationId,
  status = 'pending',
  negotiationMessage,
  jobPost,
  onViewJobPost,
  onAccept,
  onDecline,
  applicantId,
  viewerRole,
  className,
}) => {
  const [acting, setActing] = useState<'accept' | 'decline' | null>(null);
  const [noteExpanded, setNoteExpanded] = useState(false);
  const normalized = normalizeStatus(status);
  const isHirer = viewerRole === 'hirer';
  const isApplicant = viewerRole === 'applicant';

  const canDecide =
    isHirer &&
    normalized === 'pending' &&
    Boolean(applicationId) &&
    Boolean(onAccept) &&
    Boolean(onDecline);

  const openJobDetail = () => onViewJobPost?.(jobPostId, { applicantId, applicationId });

  const runAccept = async () => {
    if (!applicationId || !onAccept || acting || !isHirer) return;
    setActing('accept');
    try {
      await onAccept(applicationId);
    } finally {
      setActing(null);
    }
  };

  const runDecline = async () => {
    if (!applicationId || !onDecline || acting || !isHirer) return;
    setActing('decline');
    try {
      await onDecline(applicationId);
    } finally {
      setActing(null);
    }
  };

  const statusPill =
    normalized === 'approved' ? (
      <ChatStatusPill tone="success" icon={<CheckCircle2 size={12} aria-hidden />}>
        Approved
      </ChatStatusPill>
    ) : normalized === 'rejected' ? (
      <ChatStatusPill tone="danger" icon={<XCircle size={12} aria-hidden />}>
        Not selected
      </ChatStatusPill>
    ) : (
      <ChatStatusPill tone="pending" pulse icon={<Clock size={12} aria-hidden />}>
        Pending review
      </ChatStatusPill>
    );

  const title = isApplicant
    ? 'You applied to this job'
    : 'New application on your job';

  const footer = (() => {
    if (isApplicant) {
      return (
        <p className="text-center font-body text-xs leading-relaxed text-i2">
          {normalized === 'approved' ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-pos">
              <CheckCircle2 size={14} aria-hidden />
              You were hired — check chat for next steps
            </span>
          ) : null}
          {normalized === 'rejected'
            ? 'This application was not selected. You can still apply to other posts.'
            : null}
          {normalized === 'pending'
            ? 'Waiting for the client to review your application.'
            : null}
        </p>
      );
    }

    if (canDecide) {
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              disabled={acting !== null}
              onClick={() => void runDecline()}
            >
              {acting === 'decline' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                'Decline'
              )}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              disabled={acting !== null}
              onClick={() => void runAccept()}
            >
              {acting === 'accept' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                'Accept & hire'
              )}
            </Button>
          </div>
          <button
            type="button"
            onClick={openJobDetail}
            className="flex min-h-10 w-full items-center justify-center gap-1 font-body text-xs font-bold text-d60 hover:underline focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            Review all applicants
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      );
    }

    // Hirer, already decided or missing handlers
    return (
      <Button type="button" variant="secondary" size="md" fullWidth onClick={openJobDetail}>
        {normalized === 'pending' ? 'Review on job detail' : 'Open job detail'}
        <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
      </Button>
    );
  })();

  return (
    <ChatSystemCard
      className={className}
      tone="apoy"
      icon={<FileText className="h-5 w-5" aria-hidden />}
      title={title}
      subtitle={statusPill}
      footer={footer}
    >
      <button
        type="button"
        onClick={openJobDetail}
        className="group mb-3 flex min-h-11 w-full items-center justify-between rounded-2xl border border-line bg-bg px-3 py-2.5 text-left transition-colors hover:border-d60/50 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-brand text-sm font-bold tracking-tight text-i0">
            {jobPost?.title || 'Job post'}
          </p>
          {jobPost?.budget ? (
            <p className="mt-0.5 font-brand text-xs font-extrabold text-g60">
              {formatJobBudget(jobPost.budget)}
            </p>
          ) : null}
        </div>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-i3 transition-colors group-hover:text-d60"
          aria-hidden
        />
      </button>

      {negotiationMessage ? (
        <div className="rounded-2xl border border-line bg-d5/60">
          <button
            type="button"
            onClick={() => setNoteExpanded((v) => !v)}
            aria-expanded={noteExpanded}
            className="flex w-full items-center justify-between gap-2 px-3 pt-2.5 text-left focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            <span className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
              {isApplicant ? 'Your note' : 'Applicant note'}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-i3 transition-transform',
                noteExpanded && 'rotate-180',
              )}
              aria-hidden
            />
          </button>
          <p
            className={cn(
              'px-3 pb-2.5 font-body text-sm leading-relaxed text-i1',
              !noteExpanded && 'line-clamp-1 text-i2',
            )}
          >
            {negotiationMessage}
          </p>
        </div>
      ) : null}
    </ChatSystemCard>
  );
};
