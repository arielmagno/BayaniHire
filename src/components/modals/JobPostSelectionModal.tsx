/**
 * Job Post Selection Modal
 * Client selects which job posts to invite worker to (max 3)
 */

import { formatDistance } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Check, DollarSign, MapPin, X } from 'lucide-react';
import { type FC, useState } from 'react';
import { SHEET_TRANSITION } from '../../lib/motion';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface JobPostSelectionModalProps {
  isOpen: boolean;
  jobPosts: JobPosting[];
  workerName: string;
  onConfirm: (selectedJobIds: string[]) => void;
  onClose: () => void;
}

export const JobPostSelectionModal: FC<JobPostSelectionModalProps> = ({
  isOpen,
  jobPosts,
  workerName,
  onConfirm,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelection = (jobId: string) => {
    if (selectedIds.includes(jobId)) {
      setSelectedIds(selectedIds.filter((id) => id !== jobId));
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, jobId]);
      }
    }
  };

  const handleConfirm = () => {
    if (selectedIds.length > 0) {
      onConfirm(selectedIds);
      setSelectedIds([]);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-d90/80 z-50 flex items-end sm:items-center justify-center font-body"
        onClick={onClose}
      >
        <motion.div
          data-presence="focused"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={SHEET_TRANSITION}
          className="bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-d60 px-6 py-4 flex items-center justify-between">
            <div className="flex-1">
              <h2 className="font-brand font-bold text-wh text-[18px] leading-tight">
                Invite to Job Post
              </h2>
              <p className="font-body text-wh/70 text-[12px] mt-0.5">
                Select up to 3 jobs to invite {workerName}
              </p>
            </div>
            <button
              onClick={onClose}
              className="min-h-11 min-w-11 rounded-full bg-wh/15 border border-wh/25
                         flex items-center justify-center hover:bg-wh/20 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-wh focus:ring-offset-2 focus:ring-offset-d60 active:scale-[0.98]"
              aria-label="Close"
            >
              <X size={18} className="text-wh" strokeWidth={2} />
            </button>
          </div>

          {/* Job List */}
          <div className="flex-1 overflow-y-auto p-4">
            {jobPosts.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase size={48} className="text-i3 mx-auto mb-3" />
                <p className="font-body text-i2 text-[14px]">No active job posts available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobPosts.map((job) => (
                  <JobPostItem
                    key={job.id}
                    job={job}
                    isSelected={selectedIds.includes(job.id)}
                    onToggle={() => toggleSelection(job.id)}
                    disabled={!selectedIds.includes(job.id) && selectedIds.length >= 3}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-line p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-body text-i2 text-[13px]">
                {selectedIds.length} of 3 selected
              </span>
              {selectedIds.length === 3 && (
                <span className="font-body text-a50 text-[12px] font-bold">Maximum reached</span>
              )}
            </div>
            <button
              onClick={handleConfirm}
              disabled={selectedIds.length === 0}
              className={cn(
                'w-full min-h-11 font-brand font-bold text-[15px] py-3 rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
                selectedIds.length > 0
                  ? 'bg-a50 text-wh hover:bg-a60 shadow-apoy'
                  : 'bg-bg text-i3 cursor-not-allowed shadow-none',
              )}
            >
              Send Invitation{selectedIds.length > 1 ? 's' : ''}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

interface JobPostItemProps {
  job: JobPosting;
  isSelected: boolean;
  onToggle: () => void;
  disabled: boolean;
}

const JobPostItem: FC<JobPostItemProps> = ({ job, isSelected, onToggle, disabled }) => {
  const postedAgo = formatDistance(job.postedAt, new Date(), { addSuffix: true });
  const budgetDisplay =
    job.budget.max && job.budget.max !== job.budget.min
      ? `${formatPHP(job.budget.min)} - ${formatPHP(job.budget.max)}`
      : `${formatPHP(job.budget.min)}`;

  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        'w-full min-h-11 text-left p-4 rounded-[28px] border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
        isSelected
          ? 'bg-d60/5 border-d60'
          : disabled
            ? 'bg-bg border-line opacity-50 cursor-not-allowed'
            : 'bg-wh border-line hover:border-d60/50',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div
          className={cn(
            'w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-1',
            isSelected ? 'bg-d60 border-d60' : 'bg-wh border-line',
          )}
        >
          {isSelected && <Check size={14} className="text-wh" strokeWidth={3} />}
        </div>

        {/* Job Details */}
        <div className="flex-1 min-w-0">
          <h3 className="font-brand font-bold text-i0 text-[14px] leading-tight mb-1">
            {job.title}
          </h3>

          <div className="flex items-center gap-3 text-[11px] text-i2 mb-2">
            <div className="flex items-center gap-1">
              <DollarSign size={12} className="text-g50" />
              <span className="font-body font-bold text-g50">{budgetDisplay}</span>
            </div>
            {job.location && (
              <div className="flex items-center gap-1">
                <MapPin size={12} />
                <span className="font-body truncate max-w-[120px]">
                  {job.location.address || job.location.city || 'Location TBD'}
                </span>
              </div>
            )}
          </div>

          <p className="font-body text-i2 text-[11px]">
            Posted {postedAgo} • {job.applicantsCount || 0} applicant
            {job.applicantsCount !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
    </button>
  );
};
