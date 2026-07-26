/**
 * Application Preview Modal
 * Readonly view of worker's job application details
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
  X,
  XCircle,
} from 'lucide-react';
import { type FC, useEffect, useState } from 'react';
import { getApplicationWithJobDetails } from '../../lib/jobInvitationAPI';
import { cn, formatJobBudget } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';

interface ApplicationPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  applicationId: string;
}

export const ApplicationPreviewModal: FC<ApplicationPreviewModalProps> = ({
  isOpen,
  onClose,
  applicationId,
}) => {
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<{
    id: string;
    jobId: string;
    status: string;
    appliedAt: Date;
    negotiationMessage?: string;
  } | null>(null);
  const [job, setJob] = useState<JobPosting | null>(null);

  useEffect(() => {
    if (!isOpen || !applicationId) return;

    setLoading(true);
    getApplicationWithJobDetails(applicationId)
      .then((data) => {
        if (data) {
          setApplication(data.application);
          setJob(data.job);
        }
      })
      .catch((error) => {
        console.error('Failed to load application:', error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, applicationId]);

  if (!isOpen) return null;

  const getStatusConfig = () => {
    if (!application) return null;
    
    switch (application.status) {
      case 'approved':
        return {
          icon: CheckCircle2,
          color: 'text-pos',
          bgColor: 'bg-pos/10',
          label: 'Approved',
        };
      case 'rejected':
        return {
          icon: XCircle,
          color: 'text-neg',
          bgColor: 'bg-neg/10',
          label: 'Rejected',
        };
      case 'pending':
      default:
        return {
          icon: Clock,
          color: 'text-a50',
          bgColor: 'bg-a50/10',
          label: 'Pending Review',
        };
    }
  };

  const statusConfig = getStatusConfig();
  const StatusIcon = statusConfig?.icon;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center font-body">
        {/* Backdrop — dark scrim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-d90/80"
        />

        {/* Modal */}
        <motion.div
          data-presence="focused"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="relative w-full max-w-lg bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex-shrink-0 px-6 py-4 border-b border-line">
            <div className="flex items-center justify-between">
              <h3 className="font-brand font-bold text-lg text-i0">Application Details</h3>
              <button
                onClick={onClose}
                className="min-w-11 min-h-11 rounded-full bg-bg hover:bg-d5 transition-colors duration-150 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                aria-label="Close application details"
              >
                <X size={18} className="text-i1" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-d60/30 border-t-d60 rounded-full animate-spin" />
              </div>
            ) : !job || !application ? (
              <div className="text-center py-12">
                <p className="font-body text-i2">Application not found</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Status Badge */}
                {statusConfig && StatusIcon && (
                  <div
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-xl',
                      statusConfig.bgColor,
                    )}
                  >
                    <StatusIcon size={16} className={statusConfig.color} />
                    <span className={cn('font-body font-bold text-sm', statusConfig.color)}>
                      {statusConfig.label}
                    </span>
                  </div>
                )}

                {/* Job Title */}
                <div>
                  <h4 className="font-brand font-bold text-xl text-i0 mb-1">{job.title}</h4>
                  <p className="font-body text-sm text-i2">
                    Applied on {application.appliedAt.toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {/* Job Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <DollarSign size={16} className="text-g50" />
                    <div>
                      <p className="font-body text-xs text-i3">Pay Rate</p>
                      <p className="font-body font-bold text-sm text-i0">
                        {formatJobBudget(job.budget)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-d60" />
                    <div>
                      <p className="font-body text-xs text-i3">Duration</p>
                      <p className="font-body font-bold text-sm text-i0">
                        {job.duration || 'Ongoing'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Location */}
                {job.location && (
                  <div className="flex items-start gap-2">
                    <MapPin size={16} className="text-d60 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-body text-xs text-i3">Location</p>
                      <p className="font-body text-sm text-i0">
                        {job.location.address || job.location.city || 'Location TBD'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Job Description */}
                <div>
                  <h5 className="font-brand font-bold text-sm text-i0 mb-2">Job Description</h5>
                  <p className="font-body text-sm text-i1 leading-relaxed whitespace-pre-wrap">
                    {job.description}
                  </p>
                </div>

                {/* Requirements */}
                {job.certificationsRequired && job.certificationsRequired.length > 0 && (
                  <div>
                    <h5 className="font-brand font-bold text-sm text-i0 mb-2">Requirements</h5>
                    <ul className="space-y-1">
                      {job.certificationsRequired.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 bg-d60 rounded-full mt-2 flex-shrink-0" />
                          <span className="font-body text-sm text-i1">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Your Application Message */}
                {application.negotiationMessage && (
                  <div className="bg-d60/5 border border-d60/20 rounded-xl p-4">
                    <h5 className="font-brand font-bold text-sm text-i0 mb-2">
                      Your Application Message
                    </h5>
                    <p className="font-body text-sm text-i1 leading-relaxed whitespace-pre-wrap">
                      {application.negotiationMessage}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 px-6 py-4 border-t border-line">
            <button
              onClick={onClose}
              className="w-full min-h-11 bg-d60 hover:bg-d70 text-wh font-brand font-bold py-3 rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
