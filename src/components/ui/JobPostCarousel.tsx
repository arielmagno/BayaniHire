/**
 * Compact floating job invites over chat — does not steal layout from the thread.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, ChevronRight, X } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface JobPostCarouselProps {
  jobPosts: JobPosting[];
  appliedJobIds?: string[];
  /** Must be true before the banner can render (avoids applied-status flash) */
  eligibilityReady?: boolean;
  /** Hide Apply for jobs the viewer posted as client. */
  currentUserId?: string;
  onApply: (jobPost: JobPosting) => void;
  onViewDetails: (jobPost: JobPosting) => void;
  isPreMatch?: boolean;
}

export const JobPostCarousel: FC<JobPostCarouselProps> = ({
  jobPosts,
  appliedJobIds = [],
  eligibilityReady = false,
  currentUserId,
  onApply,
  onViewDetails,
  isPreMatch = false,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const unappliedJobs = jobPosts.filter(
    (j) => !appliedJobIds.includes(j.id) && j.hirerId !== currentUserId,
  );

  if (!eligibilityReady || isPreMatch || isDismissed || unappliedJobs.length === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="rounded-[20px] border border-line bg-wh/95 font-body shadow-toast backdrop-blur-sm"
        role="region"
        aria-label="Available jobs"
      >
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-d5 text-d60">
            <Briefcase size={14} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-brand text-[13px] font-bold leading-tight text-i0">
              Available jobs
            </p>
            <p className="truncate font-body text-[11px] text-i2">
              {unappliedJobs.length} open · tap to apply
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-i2 transition-colors hover:bg-d5 hover:text-i0 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            aria-label="Dismiss"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {unappliedJobs.map((job) => (
            <CompactJobChip
              key={job.id}
              job={job}
              onApply={onApply}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

interface CompactJobChipProps {
  job: JobPosting;
  onApply: (job: JobPosting) => void;
  onViewDetails: (job: JobPosting) => void;
}

const CompactJobChip: FC<CompactJobChipProps> = ({ job, onApply, onViewDetails }) => {
  const budgetDisplay = job.budget.max
    ? `${formatPHP(job.budget.min)}–${formatPHP(job.budget.max)}`
    : formatPHP(job.budget.min);
  const place = job.location?.city || job.location?.address || '';

  return (
    <div
      className={cn(
        'flex min-w-[min(100%,240px)] max-w-[280px] shrink-0 items-center gap-2 rounded-2xl border border-line bg-bg px-2.5 py-2',
      )}
    >
      <button
        type="button"
        onClick={() => onViewDetails(job)}
        className="min-w-0 flex-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 rounded-xl"
      >
        <p className="truncate font-brand text-[13px] font-bold leading-snug text-i0">{job.title}</p>
        <p className="mt-0.5 truncate font-body text-[11px] text-i2">
          <span className="font-bold text-g60">{budgetDisplay}</span>
          {place ? ` · ${place}` : ''}
        </p>
      </button>
      <button
        type="button"
        onClick={() => onApply(job)}
        className="inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-xl border-2 border-d60 bg-d60 px-3 font-body text-xs font-bold text-wh transition-colors hover:bg-d70 hover:border-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.97]"
      >
        Apply
        <ChevronRight size={14} aria-hidden />
      </button>
    </div>
  );
};

export default JobPostCarousel;
