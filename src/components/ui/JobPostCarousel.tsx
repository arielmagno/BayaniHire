/**
 * Job Post Carousel (Worker POV)
 * Horizontal scrollable cards showing client's active job posts
 * Grab app style interaction
 */

import { formatDistance } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Calendar, Check, DollarSign, MapPin, X } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface JobPostCarouselProps {
  jobPosts: JobPosting[];
  appliedJobIds?: string[]; // Jobs the user has already applied to
  onApply: (jobPost: JobPosting) => void;
  onViewDetails: (jobPost: JobPosting) => void;
  isPreMatch?: boolean; // Hide during ice-breaker phase
}

export const JobPostCarousel: FC<JobPostCarouselProps> = ({
  jobPosts,
  appliedJobIds = [],
  onApply,
  onViewDetails,
  isPreMatch = false,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);

  // Don't show during pre-match ice-breaker phase or if no jobs
  const unappliedJobs = jobPosts.filter((j) => !appliedJobIds.includes(j.id));
  
  if (isPreMatch || isDismissed || jobPosts.length === 0) {
    return null;
  }
  
  // Hide immediately if all jobs are applied
  if (unappliedJobs.length === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="border-t border-gray-200 bg-white px-4 py-3 relative"
      >
        {/* Dismiss button */}
        <button
          onClick={() => setIsDismissed(true)}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200
                     flex items-center justify-center transition-colors z-10"
          aria-label="Dismiss"
        >
          <X size={14} className="text-gray-600" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-full bg-a50/10 flex items-center justify-center">
            <Briefcase size={16} className="text-a50" />
          </div>
          <div className="flex-1">
            <p className="font-brand font-bold text-gray-900 text-[14px] leading-tight">
              Available Jobs
            </p>
            <p className="font-body text-gray-500 text-[12px]">
              {jobPosts.length} open position{jobPosts.length > 1 ? 's' : ''}
              {appliedJobIds.length > 0 && ` • ${appliedJobIds.length} applied`}
            </p>
          </div>
        </div>

        {/* Horizontal Scrollable Cards */}
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide snap-x snap-mandatory">
          {jobPosts.map((job) => (
            <JobPostCard
              key={job.id}
              job={job}
              isApplied={appliedJobIds.includes(job.id)}
              onApply={onApply}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

interface JobPostCardProps {
  job: JobPosting;
  isApplied?: boolean;
  onApply: (job: JobPosting) => void;
  onViewDetails: (job: JobPosting) => void;
}

const JobPostCard: FC<JobPostCardProps> = ({ job, isApplied = false, onApply, onViewDetails }) => {
  const postedAgo = formatDistance(job.postedAt, new Date(), { addSuffix: true });
  const budgetDisplay = job.budget.max
    ? `${formatPHP(job.budget.min)} - ${formatPHP(job.budget.max)}`
    : `${formatPHP(job.budget.min)}`;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'flex-shrink-0 w-[280px] bg-gradient-to-br from-white to-gray-50',
        'border-2 border-gray-200 rounded-2xl p-4',
        'snap-center cursor-pointer',
      )}
      onClick={() => onViewDetails(job)}
    >
      {/* Job Title */}
      <h3 className="font-brand font-bold text-gray-900 text-[15px] leading-tight mb-2 line-clamp-2">
        {job.title}
      </h3>

      {/* Skills */}
      {job.skillsRequired && job.skillsRequired.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {job.skillsRequired.slice(0, 2).map((skill, index) => (
            <span
              key={index}
              className="bg-d60/10 text-d60 font-body text-xs font-bold px-2 py-1 rounded-full"
            >
              {skill}
            </span>
          ))}
          {job.skillsRequired.length > 2 && (
            <span className="bg-gray-100 text-gray-600 font-body text-xs font-bold px-2 py-1 rounded-full">
              +{job.skillsRequired.length - 2}
            </span>
          )}
        </div>
      )}

      {/* Job Details */}
      <div className="space-y-2 mb-3">
        {/* Budget */}
        <div className="flex items-center gap-2 text-[12px]">
          <DollarSign size={14} className="text-g50" />
          <span className="font-body font-bold text-g50">{budgetDisplay}</span>
        </div>

        {/* Location */}
        {job.location && (
          <div className="flex items-center gap-2 text-[12px]">
            <MapPin size={14} className="text-gray-500" />
            <span className="font-body text-gray-600 truncate">
              {job.location.address || job.location.city || 'Location TBD'}
            </span>
          </div>
        )}

        {/* Posted Date */}
        <div className="flex items-center gap-2 text-[12px]">
          <Calendar size={14} className="text-gray-500" />
          <span className="font-body text-gray-500">Posted {postedAgo}</span>
        </div>
      </div>

      {/* Apply Button */}
      {isApplied ? (
        <div
          className={cn(
            'w-full bg-pos/10 text-pos font-brand font-bold text-[13px]',
            'py-2 rounded-xl',
            'flex items-center justify-center gap-2',
          )}
        >
          <Check size={14} />
          Applied
        </div>
      ) : (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onApply(job);
          }}
          className={cn(
            'w-full bg-a50 text-white font-brand font-bold text-[13px]',
            'py-2 rounded-xl hover:bg-a50/90 transition-colors',
            'flex items-center justify-center gap-2',
          )}
        >
          <Briefcase size={14} />
          Apply Now
        </button>
      )}
    </motion.div>
  );
};
