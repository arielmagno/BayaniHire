/**
 * ApplicationsTab - Job Application Tracker
 *
 * For workers to track all job applications with status updates
 * Optimized for 40-year-old driver UX:
 * - Extra large cards with clear status
 * - One-tap calling (when hired)
 * - Read receipts and applicant ranking
 * - Unread message badges
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  MapPin,
  MessageSquare,
  Phone,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { JobApplication } from '../../types/matching';

interface ApplicationsTabProps {
  applications: JobApplication[];
  onCall?: (phone: string) => void;
  onMessage?: (employerId: string) => void;
  onViewJob?: (jobId: string) => void;
}

type FilterStatus = 'all' | 'active' | 'waiting' | 'accepted' | 'rejected';

export const ApplicationsTab: React.FC<ApplicationsTabProps> = ({
  applications,
  onCall,
  onMessage,
  onViewJob,
}) => {
  const [filter, setFilter] = useState<FilterStatus>('all');

  // Filter applications based on selected status
  const filteredApplications = useMemo(() => {
    switch (filter) {
      case 'active':
        return applications.filter(
          (app) =>
            app.status === 'pending' || app.status === 'viewed' || app.status === 'shortlisted',
        );
      case 'waiting':
        return applications.filter((app) => app.status === 'pending');
      case 'accepted':
        return applications.filter((app) => app.status === 'accepted');
      case 'rejected':
        return applications.filter((app) => app.status === 'rejected');
      default:
        return applications;
    }
  }, [applications, filter]);

  // Count for badges
  const counts = useMemo(() => {
    return {
      active: applications.filter(
        (app) =>
          app.status === 'pending' || app.status === 'viewed' || app.status === 'shortlisted',
      ).length,
      waiting: applications.filter((app) => app.status === 'pending').length,
      accepted: applications.filter((app) => app.status === 'accepted').length,
      rejected: applications.filter((app) => app.status === 'rejected').length,
    };
  }, [applications]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return {
          bg: 'bg-pos/10',
          text: 'text-pos',
          border: 'border-pos/20',
        };
      case 'viewed':
      case 'shortlisted':
        return {
          bg: 'bg-d10',
          text: 'text-d60',
          border: 'border-d60/20',
        };
      case 'pending':
        return {
          bg: 'bg-g10',
          text: 'text-g50',
          border: 'border-g50/20',
        };
      case 'rejected':
        return {
          bg: 'bg-neg/10',
          text: 'text-neg',
          border: 'border-neg/20',
        };
      default:
        return {
          bg: 'bg-i5',
          text: 'text-i2',
          border: 'border-i4',
        };
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="w-5 h-5" />;
      case 'viewed':
      case 'shortlisted':
        return <Zap className="w-5 h-5" />;
      case 'pending':
        return <Clock className="w-5 h-5" />;
      case 'rejected':
        return <X className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'HIRED ✅';
      case 'viewed':
        return 'EMPLOYER VIEWED 👁️';
      case 'shortlisted':
        return 'SHORTLISTED ⭐';
      case 'pending':
        return 'WAITING ⏳';
      case 'rejected':
        return 'PASSED ❌';
      default:
        return status.toUpperCase();
    }
  };

  const formatTimeAgo = (timestamp: any) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp.seconds * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  const calculateDistance = (location: any) => {
    // TODO: Use actual user location from context
    // For now, return mock distance
    return '2.3 km';
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Filter Pills - Elder-Friendly with Large Tap Targets */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter('all')}
          className={`px-5 py-3 rounded-xl font-bold text-base whitespace-nowrap transition-all shadow-sm ${
            filter === 'all'
              ? 'bg-gradient-to-r from-d60 to-d50 text-white'
              : 'bg-white text-i2 border-2 border-line hover:border-d60'
          }`}
        >
          🗂️ All ({applications.length})
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter('active')}
          className={`px-5 py-3 rounded-xl font-bold text-base whitespace-nowrap transition-all shadow-sm ${
            filter === 'active'
              ? 'bg-gradient-to-r from-d60 to-d50 text-white'
              : 'bg-white text-i2 border-2 border-line hover:border-d60'
          }`}
        >
          🟢 Active {counts.active > 0 && `(${counts.active})`}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter('waiting')}
          className={`px-5 py-3 rounded-xl font-bold text-base whitespace-nowrap transition-all shadow-sm ${
            filter === 'waiting'
              ? 'bg-gradient-to-r from-g50 to-g60 text-white'
              : 'bg-white text-i2 border-2 border-line hover:border-g50'
          }`}
        >
          ⏳ Waiting {counts.waiting > 0 && `(${counts.waiting})`}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter('accepted')}
          className={`px-5 py-3 rounded-xl font-bold text-base whitespace-nowrap transition-all shadow-sm ${
            filter === 'accepted'
              ? 'bg-gradient-to-r from-pos to-pos/80 text-white'
              : 'bg-white text-i2 border-2 border-line hover:border-pos'
          }`}
        >
          ✅ Hired {counts.accepted > 0 && `(${counts.accepted})`}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setFilter('rejected')}
          className={`px-5 py-3 rounded-xl font-bold text-base whitespace-nowrap transition-all shadow-sm ${
            filter === 'rejected'
              ? 'bg-gradient-to-r from-neg to-neg/80 text-white'
              : 'bg-white text-i2 border-2 border-line hover:border-neg'
          }`}
        >
          ❌ Passed {counts.rejected > 0 && `(${counts.rejected})`}
        </motion.button>
      </div>

      {/* Applications List */}
      {filteredApplications.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-12 text-center border-2 border-dashed border-line"
        >
          <Users className="w-16 h-16 text-i3 mx-auto mb-4" />
          <h3 className="text-xl font-brand font-bold text-i0 mb-2">
            {filter === 'all' ? 'Wala pang applications' : `No ${filter} applications`}
          </h3>
          <p className="text-base text-i2">
            {filter === 'all'
              ? 'Start swiping to find jobs!'
              : 'Try changing the filter to see other applications'}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {filteredApplications.map((app, index) => {
              const colors = getStatusColor(app.status);
              return (
                <motion.div
                  key={app.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white rounded-2xl p-6 shadow-lg border-2 border-line hover:border-d60/30 transition-colors"
                >
                  {/* Status Badge + Time - PROMINENT */}
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 ${colors.bg} ${colors.text} ${colors.border}`}
                    >
                      {getStatusIcon(app.status)}
                      <span className="text-base font-extrabold">{getStatusText(app.status)}</span>
                    </div>

                    {/* Unread Messages Badge */}
                    {app.unreadMessages && app.unreadMessages > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-a50 rounded-full flex items-center justify-center animate-pulse">
                          <span className="text-sm font-bold text-white">{app.unreadMessages}</span>
                        </div>
                        <span className="text-sm font-bold text-a50">new!</span>
                      </div>
                    )}
                  </div>

                  {/* Job Title - EXTRA LARGE */}
                  <h3 className="text-2xl font-brand font-extrabold text-i0 mb-3 leading-tight">
                    {app.jobTitle}
                  </h3>

                  {/* Employer Info with Avatar */}
                  <div className="flex items-center gap-3 mb-5 p-3 bg-d5 rounded-xl">
                    {app.employerPhoto ? (
                      <img
                        src={app.employerPhoto}
                        alt={app.employerName ?? 'Employer'}
                        className="w-12 h-12 rounded-full object-cover border-2 border-d60"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-d60 flex items-center justify-center border-2 border-d60">
                        <span className="text-lg font-bold text-white">
                          {(app.employerName?.trim() || '?').charAt(0)}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-base font-bold text-i0">
                        {app.employerName?.trim() || 'Employer'}
                      </p>
                      <p className="text-sm text-i2">Employer</p>
                    </div>
                    {app.employerVerified && (
                      <CheckCircle className="w-6 h-6 text-pos flex-shrink-0" />
                    )}
                  </div>

                  {/* Key Info Grid - LARGE ICONS */}
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="flex items-center gap-3 bg-d10 p-4 rounded-xl">
                      <MapPin className="w-6 h-6 text-d60 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-i2 font-semibold">Distance</p>
                        <p className="text-base font-extrabold text-i0">
                          {calculateDistance(app.location)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-g10 p-4 rounded-xl">
                      <DollarSign className="w-6 h-6 text-g50 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-i2 font-semibold">Budget</p>
                        <p className="text-base font-extrabold text-i0">
                          {formatPHP(app.budget.min)}-{formatPHP(app.budget.max)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Applicant Position + Response Time - HIGHLIGHTED */}
                  {(app.applicantPosition || app.estimatedResponseTime) && (
                    <div className="bg-gradient-to-r from-a10 to-g10 rounded-xl p-4 mb-5 border-2 border-a50/20">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        {app.applicantPosition && app.totalApplicants && (
                          <div className="flex items-center gap-2">
                            <Users className="w-6 h-6 text-a50" />
                            <span className="text-base font-extrabold text-i0">
                              You're #{app.applicantPosition} out of {app.totalApplicants}{' '}
                              applicants
                            </span>
                          </div>
                        )}
                        {app.estimatedResponseTime && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-6 h-6 text-d60" />
                            <span className="text-base font-bold text-i0">
                              ~{app.estimatedResponseTime}h response
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Time Since Applied */}
                  <div className="flex items-center gap-2 mb-5 text-i3">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-semibold">
                      Applied {formatTimeAgo(app.appliedAt)}
                    </span>
                    {app.viewedAt && (
                      <>
                        <span className="mx-1">•</span>
                        <span className="text-sm font-semibold text-d60">
                          Viewed {formatTimeAgo(app.viewedAt)}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Action Buttons - EXTRA LARGE (56px height) */}
                  {app.status !== 'rejected' && (
                    <div className="grid grid-cols-2 gap-3">
                      {/* Show Call button ONLY if accepted and phone available */}
                      {app.status === 'accepted' && app.employerPhone ? (
                        <>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onCall && onCall(app.employerPhone!)}
                            className="py-5 bg-gradient-to-r from-d60 to-d50 text-white rounded-xl font-extrabold text-lg flex items-center justify-center gap-2 shadow-lg"
                          >
                            <Phone className="w-6 h-6" />
                            Call Now
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onMessage && onMessage(app.employerId)}
                            className="py-5 bg-white border-2 border-d60 text-d60 rounded-xl font-extrabold text-lg flex items-center justify-center gap-2 relative"
                          >
                            <MessageSquare className="w-6 h-6" />
                            Message
                            {app.unreadMessages && app.unreadMessages > 0 && (
                              <span className="absolute -top-2 -right-2 w-7 h-7 bg-a50 text-white rounded-full flex items-center justify-center text-sm font-bold">
                                {app.unreadMessages}
                              </span>
                            )}
                          </motion.button>
                        </>
                      ) : (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onMessage && onMessage(app.employerId)}
                          className="col-span-2 py-5 bg-gradient-to-r from-d60 to-d50 text-white rounded-xl font-extrabold text-lg flex items-center justify-center gap-2 shadow-lg relative"
                        >
                          <MessageSquare className="w-6 h-6" />
                          Message Employer
                          {app.unreadMessages && app.unreadMessages > 0 && (
                            <span className="ml-2 px-3 py-1 bg-white text-d60 rounded-full text-base font-bold">
                              {app.unreadMessages} new
                            </span>
                          )}
                        </motion.button>
                      )}
                    </div>
                  )}

                  {/* Rejected - Show Reason */}
                  {app.status === 'rejected' && app.rejectionReason && (
                    <div className="bg-neg/10 rounded-xl p-4 border-2 border-neg/20">
                      <p className="text-sm text-neg font-semibold mb-1">Employer's feedback:</p>
                      <p className="text-sm text-i1">{app.rejectionReason}</p>
                    </div>
                  )}

                  {/* Performance Indicator for Accepted */}
                  {app.status === 'accepted' && (
                    <div className="mt-4 bg-gradient-to-r from-pos/10 to-g10 rounded-xl p-4 border-2 border-pos/20">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-5 h-5 text-pos" />
                        <span className="text-sm font-extrabold text-pos">YOU GOT THE JOB!</span>
                      </div>
                      <p className="text-sm text-i1">
                        📞 Call the employer to discuss next steps. Good luck!
                      </p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
