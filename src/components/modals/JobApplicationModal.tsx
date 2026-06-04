/**
 * Job Application Modal
 * Worker applies to job post with optional negotiation message
 * Built with Radix UI Dialog primitive
 */

import { Briefcase, Send } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/radix-primitives';

interface JobApplicationModalProps {
  isOpen: boolean;
  job: JobPosting | null;
  clientName: string;
  onConfirm: (jobId: string, negotiationMessage?: string) => void;
  onClose: () => void;
}

export const JobApplicationModal: FC<JobApplicationModalProps> = ({
  isOpen,
  job,
  clientName,
  onConfirm,
  onClose,
}) => {
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!job) return;

    setIsSubmitting(true);
    try {
      await onConfirm(job.id, message.trim() || undefined);
      setMessage('');
      onClose();
    } catch (error) {
      console.error('Failed to submit application:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!job) return null;

  const budgetDisplay =
    job.budget.max && job.budget.max !== job.budget.min
      ? `${formatPHP(job.budget.min)} - ${formatPHP(job.budget.max)}`
      : `${formatPHP(job.budget.min)}`;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent variant="sheet" className="bg-a50">
        {/* Header */}
        <DialogHeader className="bg-a50">
          <DialogTitle>Apply to Job</DialogTitle>
          <DialogDescription>Send your application to {clientName}</DialogDescription>
        </DialogHeader>

        {/* Job Summary */}
        <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-a50/10 flex items-center justify-center flex-shrink-0">
              <Briefcase size={20} className="text-a50" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-brand font-bold text-gray-900 text-[16px] leading-tight mb-1">
                {job.title}
              </h3>
              <p className="font-body text-g50 font-bold text-[14px]">{budgetDisplay}</p>
            </div>
          </div>
        </div>

        {/* Message Input */}
        <div className="p-6 bg-wh">
          <label className="block mb-2">
            <span className="font-brand font-bold text-gray-900 text-[14px]">
              Message (Optional)
            </span>
            <span className="font-body text-gray-500 text-[12px] ml-2">
              Introduce yourself or negotiate terms
            </span>
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Hi! I'm interested in this position and would like to discuss..."
            maxLength={500}
            rows={4}
            className={cn(
              'w-full px-4 py-3 rounded-xl border-2 border-gray-200',
              'font-body text-[14px] text-gray-900 placeholder:text-gray-400',
              'focus:outline-none focus:border-a50 transition-colors',
              'resize-none',
            )}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="font-body text-[11px] text-gray-400">
              {message.length}/500 characters
            </span>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="bg-wh">
          <button
            onClick={onClose}
            className="flex-1 bg-white border-2 border-gray-300 text-gray-700 font-brand font-bold text-[14px]
                       py-3 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={cn(
              'flex-1 font-brand font-bold text-[14px] py-3 rounded-xl transition-colors',
              'flex items-center justify-center gap-2',
              isSubmitting
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-a50 text-white hover:bg-a50/90',
            )}
          >
            {isSubmitting ? (
              'Submitting...'
            ) : (
              <>
                <Send size={16} />
                Submit Application
              </>
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
