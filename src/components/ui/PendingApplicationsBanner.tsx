/**
 * Pending Applications Banner
 * Shows pinned banner for pending job applications in chat
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, CheckCircle2, Clock, X, XCircle } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn } from '../../lib/utils';

export interface PendingApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  appliedAt: Date;
  status: string;
}

interface PendingApplicationsBannerProps {
  applications: PendingApplication[];
  onViewApplication?: (application: PendingApplication) => void;
  onDismiss?: () => void;
}

export const PendingApplicationsBanner: FC<PendingApplicationsBannerProps> = ({
  applications,
  onViewApplication,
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

  const pendingCount = applications.filter((app) => app.status === 'pending').length;
  const approvedCount = applications.filter((app) => app.status === 'approved').length;
  const rejectedCount = applications.filter((app) => app.status === 'rejected').length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 size={14} className="text-pos flex-shrink-0" />;
      case 'rejected':
        return <XCircle size={14} className="text-neg flex-shrink-0" />;
      default:
        return <Clock size={14} className="text-a50 flex-shrink-0" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending';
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
        <div className="bg-d5 border border-d10 rounded-[28px] p-4 relative shadow-sm">
          {/* Dismiss button */}
          <button
            onClick={handleDismiss}
            className="absolute top-1 right-1 min-h-11 min-w-11 rounded-full bg-wh hover:bg-bg
                       flex items-center justify-center transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            aria-label="Dismiss"
          >
            <X size={16} className="text-i2" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-d60 flex items-center justify-center">
              <Briefcase size={14} className="text-wh" />
            </div>
            <div className="flex-1">
              <p className="font-brand font-bold text-d60 text-[13px] leading-tight">
                {applications.length} Application{applications.length > 1 ? 's' : ''}
              </p>
              <p className="font-body text-i2 text-[11px]">
                {pendingCount > 0 && `${pendingCount} pending`}
                {approvedCount > 0 && ` • ${approvedCount} approved`}
                {rejectedCount > 0 && ` • ${rejectedCount} rejected`}
              </p>
            </div>
          </div>

          {/* Application list */}
          <div className="space-y-2">
            {applications.slice(0, 3).map((app) => (
              <button
                key={app.id}
                onClick={() => onViewApplication?.(app)}
                className={cn(
                  'w-full flex items-center gap-2 p-2 rounded-xl',
                  'min-h-11 bg-wh border border-line',
                  'hover:border-d60 transition-colors text-left',
                  'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
                )}
              >
                {getStatusIcon(app.status)}
                <div className="flex-1 min-w-0">
                  <p className="font-body font-bold text-i0 text-[12px] truncate">
                    {app.jobTitle}
                  </p>
                  <p className="font-body text-i3 text-xs">
                    {getStatusText(app.status)} • Applied {formatTimeAgo(app.appliedAt)}
                  </p>
                </div>
              </button>
            ))}
            {applications.length > 3 && (
              <p className="font-body text-i2 text-[11px] text-center pt-1">
                +{applications.length - 3} more pending
              </p>
            )}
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
