/**
 * Client Job Applications Banner
 * Shows worker's job applications in client's chat view
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, CheckCircle2, Clock, ExternalLink, X, XCircle } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn } from '../../lib/utils';

export interface WorkerApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  status: string;
  appliedAt: Date;
  negotiationMessage?: string;
}

interface ClientJobApplicationsBannerProps {
  applications: WorkerApplication[];
  workerName: string;
  onViewJob?: (jobId: string) => void;
  onDismiss?: () => void;
}

export const ClientJobApplicationsBanner: FC<ClientJobApplicationsBannerProps> = ({
  applications,
  workerName,
  onViewJob,
  onDismiss,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);

  if (isDismissed || applications.length === 0) {
    return null;
  }

  const handleDismiss = () => {
    setIsDismissed(true);
    onDismiss?.();
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'approved':
        return {
          icon: CheckCircle2,
          color: 'text-pos',
          bgColor: 'bg-pos/10',
          borderColor: 'border-pos/30',
          label: 'Approved',
        };
      case 'rejected':
        return {
          icon: XCircle,
          color: 'text-neg',
          bgColor: 'bg-neg/10',
          borderColor: 'border-neg/30',
          label: 'Rejected',
        };
      case 'pending':
      default:
        return {
          icon: Clock,
          color: 'text-a50',
          bgColor: 'bg-a50/10',
          borderColor: 'border-a50/30',
          label: 'Pending Review',
        };
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="mx-4 mb-4"
      >
        <div className="bg-d60/10 border border-d60/30 rounded-2xl p-4 relative">
          {/* Dismiss button */}
          <button
            onClick={handleDismiss}
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/80 hover:bg-white
                       flex items-center justify-center transition-colors"
            aria-label="Dismiss"
          >
            <X size={12} className="text-gray-600" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-d60 flex items-center justify-center">
              <Briefcase size={14} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-brand font-bold text-d60 text-[13px] leading-tight">
                {applications.length} Application{applications.length > 1 ? 's' : ''} from{' '}
                {workerName}
              </p>
              <p className="font-body text-i2 text-[11px]">
                Tap to view details and manage applications
              </p>
            </div>
          </div>

          {/* Application list */}
          <div className="space-y-2">
            {applications.slice(0, 3).map((app) => {
              const statusConfig = getStatusConfig(app.status);
              const StatusIcon = statusConfig.icon;

              return (
                <button
                  key={app.id}
                  onClick={() => onViewJob?.(app.jobId)}
                  className={cn(
                    'w-full flex items-center gap-2 p-2 rounded-xl',
                    'bg-white border border-line',
                    'hover:border-d60 transition-colors text-left',
                    'group',
                  )}
                >
                  <div
                    className={cn(
                      'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
                      statusConfig.bgColor,
                    )}
                  >
                    <StatusIcon size={14} className={statusConfig.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body font-bold text-i0 text-[12px] truncate">
                      {app.jobTitle}
                    </p>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'font-body text-xs font-bold',
                          statusConfig.color,
                        )}
                      >
                        {statusConfig.label}
                      </span>
                      <span className="font-body text-i3 text-xs">
                        • Applied {formatTimeAgo(app.appliedAt)}
                      </span>
                    </div>
                  </div>
                  <ExternalLink
                    size={14}
                    className="text-i3 group-hover:text-d60 transition-colors flex-shrink-0"
                  />
                </button>
              );
            })}
            {applications.length > 3 && (
              <p className="font-body text-i2 text-xs text-center pt-1">
                +{applications.length - 3} more application{applications.length - 3 > 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Helper note */}
          <div className="mt-3 pt-3 border-t border-line">
            <p className="font-body text-i2 text-xs leading-relaxed">
              💡 <span className="font-bold">Tip:</span> Visit the job posting page to review applications in detail and make your hiring decision.
            </p>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
