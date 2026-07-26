/**
 * Job Post Selection Modal
 * Client selects which job posts to invite worker to (max 3)
 */

import { formatDistance } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Check, DollarSign, MapPin, X } from 'lucide-react';
import { type FC, useState } from 'react';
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
        className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 350, damping: 35 }}
          className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-d60 px-6 py-4 flex items-center justify-between">
            <div className="flex-1">
              <h2 className="font-brand font-bold text-white text-[18px] leading-tight">
                Invite to Job Post
              </h2>
              <p className="font-body text-white/70 text-[12px] mt-0.5">
                Select up to 3 jobs to invite {workerName}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 border border-white/25
                         flex items-center justify-center hover:bg-white/20 transition-colors"
              aria-label="Close"
            >
              <X size={18} color="white" strokeWidth={2} />
            </button>
          </div>

          {/* Job List */}
          <div className="flex-1 overflow-y-auto p-4">
            {jobPosts.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase size={48} className="text-gray-300 mx-auto mb-3" />
                <p className="font-body text-gray-500 text-[14px]">No active job posts available</p>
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
          <div className="border-t border-gray-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-body text-gray-600 text-[13px]">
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
                'w-full font-brand font-bold text-[15px] py-3 rounded-xl transition-colors',
                selectedIds.length > 0
                  ? 'bg-d60 text-white hover:bg-d60/90'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed',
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
        'w-full text-left p-4 rounded-2xl border-2 transition-all',
        isSelected
          ? 'bg-d60/5 border-d60'
          : disabled
            ? 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'
            : 'bg-white border-gray-200 hover:border-d60/50',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div
          className={cn(
            'w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-1',
            isSelected ? 'bg-d60 border-d60' : 'bg-white border-gray-300',
          )}
        >
          {isSelected && <Check size={14} className="text-white" strokeWidth={3} />}
        </div>

        {/* Job Details */}
        <div className="flex-1 min-w-0">
          <h3 className="font-brand font-bold text-gray-900 text-[14px] leading-tight mb-1">
            {job.title}
          </h3>

          <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-2">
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

          <p className="font-body text-gray-500 text-[11px]">
            Posted {postedAgo} • {job.applicantsCount || 0} applicant
            {job.applicantsCount !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
    </button>
  );
};
