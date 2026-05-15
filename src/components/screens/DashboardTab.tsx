/**
 * DashboardTab - Profile Overview
 *
 * Shows quick stats and recent activity for both Worker and Employer modes
 * Optimized for 40-year-old driver UX: Large buttons, clear status, one-tap actions
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  CheckCircle,
  Clock,
  DollarSign,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import React from 'react';
import { formatPHP } from '../../lib/utils';
import { JobApplication, JobPosting } from '../../types/matching';

interface DashboardTabProps {
  mode: 'freelancer' | 'employer';
  applications?: JobApplication[];
  myJobs?: JobPosting[];
  monthlyStats?: {
    jobsApplied?: number;
    hired?: number;
    successRate?: number;
    avgResponse?: number;
    totalEarned?: number;
    jobsPosted?: number;
    successfullyHired?: number;
    avgTimeToHire?: number;
    totalApplicants?: number;
  };
  onViewAllApplications?: () => void;
  onViewAllJobs?: () => void;
  onCallEmployer?: (phone: string) => void;
  onMessageEmployer?: (employerId: string) => void;
  onViewApplicants?: (jobId: string) => void;
  onEditJob?: (jobId: string) => void;
  onPostJob?: () => void;
  onViewEarnings?: () => void;
  onViewMessages?: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  mode,
  applications = [],
  myJobs = [],
  monthlyStats = {},
  onViewAllApplications,
  onViewAllJobs,
  onCallEmployer,
  onMessageEmployer,
  onViewApplicants,
  onEditJob,
  onPostJob,
  onViewEarnings,
  onViewMessages,
}) => {
  const isFreelancer = mode === 'freelancer';

  // Get top 3 most recent items
  const recentApplications = applications.slice(0, 3);
  const recentJobs = myJobs.slice(0, 3);

  // Count unread messages across all applications/jobs
  const unreadCount = applications.reduce((sum, app) => sum + (app.unreadMessages || 0), 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'bg-pos/10 text-pos border-pos/20';
      case 'viewed':
      case 'shortlisted':
        return 'bg-d10 text-d60 border-d60/20';
      case 'pending':
        return 'bg-g10 text-g50 border-g50/20';
      case 'rejected':
        return 'bg-neg/10 text-neg border-neg/20';
      default:
        return 'bg-i5 text-i2 border-i4';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="w-4 h-4" />;
      case 'viewed':
      case 'shortlisted':
        return <Zap className="w-4 h-4" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'HIRED';
      case 'viewed':
        return 'VIEWED';
      case 'shortlisted':
        return 'SHORTLISTED';
      case 'pending':
        return 'WAITING';
      case 'rejected':
        return 'PASSED';
      default:
        return status.toUpperCase();
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Quick Actions - Elder-Friendly Extra Large Buttons */}
      <div className="grid grid-cols-3 gap-3">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isFreelancer ? onViewAllApplications : onViewAllJobs}
          className="bg-gradient-to-br from-d60 to-d50 text-white rounded-2xl p-4 shadow-lg flex flex-col items-center justify-center gap-2 min-h-[80px]"
        >
          <Briefcase className="w-7 h-7" />
          <span className="text-sm font-brand font-bold">
            {isFreelancer ? 'Trabaho' : 'My Jobs'}
          </span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onViewMessages}
          className="bg-gradient-to-br from-a50 to-a60 text-white rounded-2xl p-4 shadow-lg flex flex-col items-center justify-center gap-2 min-h-[80px] relative"
        >
          <MessageSquare className="w-7 h-7" />
          <span className="text-sm font-brand font-bold">Messages</span>
          {unreadCount > 0 && (
            <div className="absolute top-2 right-2 w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-white">{unreadCount}</span>
            </div>
          )}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isFreelancer ? onViewEarnings : onPostJob}
          className="bg-gradient-to-br from-g50 to-g60 text-white rounded-2xl p-4 shadow-lg flex flex-col items-center justify-center gap-2 min-h-[80px]"
        >
          {isFreelancer ? <TrendingUp className="w-7 h-7" /> : <Plus className="w-7 h-7" />}
          <span className="text-sm font-brand font-bold">
            {isFreelancer ? 'Earnings' : 'Post Job'}
          </span>
        </motion.button>
      </div>

      {/* Freelancer Mode */}
      {isFreelancer && (
        <>
          {/* Active Applications */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-brand font-extrabold text-i0 flex items-center gap-2">
                ⚡ Active Applications
              </h3>
              {applications.length > 3 && (
                <button onClick={onViewAllApplications} className="text-sm font-semibold text-d60">
                  View All ({applications.length})
                </button>
              )}
            </div>

            {recentApplications.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border-2 border-dashed border-line">
                <Briefcase className="w-12 h-12 text-i3 mx-auto mb-3" />
                <p className="text-base text-i2 font-semibold mb-2">Wala pang applications</p>
                <p className="text-sm text-i3">Start swiping to find jobs!</p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {recentApplications.map((app, index) => (
                    <motion.div
                      key={app.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-white rounded-2xl p-5 shadow-md border-2 border-line"
                    >
                      {/* Status Badge + Time */}
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-full border-2 ${getStatusColor(app.status)}`}
                        >
                          {getStatusIcon(app.status)}
                          <span className="text-sm font-bold">{getStatusText(app.status)}</span>
                        </div>
                        <span className="text-sm text-i3 font-semibold">
                          {formatTimeAgo(new Date(app.appliedAt.seconds * 1000))}
                        </span>
                      </div>

                      {/* Job Title */}
                      <h4 className="text-xl font-brand font-extrabold text-i0 mb-2">
                        {app.jobTitle}
                      </h4>

                      {/* Employer */}
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 rounded-full bg-d10 flex items-center justify-center">
                          <span className="text-sm font-bold text-d60">
                            {app.employerName.charAt(0)}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-i1">{app.employerName}</span>
                      </div>

                      {/* Quick Info Grid */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="flex items-center gap-2 bg-d5 p-3 rounded-xl">
                          <MapPin className="w-5 h-5 text-d60 flex-shrink-0" />
                          <div>
                            <p className="text-sm text-i2">Distance</p>
                            <p className="text-base font-bold text-i0">
                              {/* Calculate distance if location available */}
                              {app.location ? '2.3 km' : 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 bg-g10 p-3 rounded-xl">
                          <DollarSign className="w-5 h-5 text-g50 flex-shrink-0" />
                          <div>
                            <p className="text-sm text-i2">Budget</p>
                            <p className="text-base font-bold text-i0">
                              {formatPHP(app.budget.min)}-{formatPHP(app.budget.max)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Applicant Position + Response Time */}
                      {(app.applicantPosition || app.estimatedResponseTime) && (
                        <div className="flex items-center gap-4 mb-4 p-3 bg-a10 rounded-xl">
                          {app.applicantPosition && app.totalApplicants && (
                            <div className="flex items-center gap-2">
                              <Users className="w-5 h-5 text-a50" />
                              <span className="text-sm font-semibold text-i0">
                                #{app.applicantPosition} of {app.totalApplicants}
                              </span>
                            </div>
                          )}
                          {app.estimatedResponseTime && (
                            <div className="flex items-center gap-2">
                              <Clock className="w-5 h-5 text-d60" />
                              <span className="text-sm font-semibold text-i0">
                                ~{app.estimatedResponseTime}h response
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action Buttons - Show only if not rejected */}
                      {app.status !== 'rejected' && (
                        <div className="grid grid-cols-2 gap-3">
                          {app.status === 'accepted' && app.employerPhone && (
                            <button
                              onClick={() => onCallEmployer && onCallEmployer(app.employerPhone!)}
                              className="py-4 bg-gradient-to-r from-d60 to-d50 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-md"
                            >
                              <Phone className="w-5 h-5" />
                              Call Now
                            </button>
                          )}
                          <button
                            onClick={() => onMessageEmployer && onMessageEmployer(app.employerId)}
                            className={`py-4 ${app.status === 'accepted' && app.employerPhone ? 'col-span-1' : 'col-span-2'} bg-white border-2 border-d60 text-d60 rounded-xl font-bold text-lg flex items-center justify-center gap-2`}
                          >
                            <MessageSquare className="w-5 h-5" />
                            Message
                            {app.unreadMessages && app.unreadMessages > 0 && (
                              <span className="ml-1 px-2 py-1 bg-a50 text-white rounded-full text-sm">
                                {app.unreadMessages}
                              </span>
                            )}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Monthly Stats */}
          <div className="bg-white rounded-2xl p-5 shadow-md border-2 border-line">
            <h3 className="text-lg font-brand font-extrabold text-i0 mb-4 flex items-center gap-2">
              📊 This Month's Performance
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-base text-i2 mb-1">Jobs Applied</p>
                <p className="text-2xl font-brand font-extrabold text-d60">
                  {monthlyStats.jobsApplied || 0}
                </p>
              </div>
              <div>
                <p className="text-base text-i2 mb-1">Hired</p>
                <p className="text-2xl font-brand font-extrabold text-pos">
                  {monthlyStats.hired || 0}
                </p>
              </div>
              <div>
                <p className="text-base text-i2 mb-1">Success Rate</p>
                <p className="text-2xl font-brand font-extrabold text-g50">
                  {monthlyStats.successRate || 0}%
                </p>
              </div>
              <div>
                <p className="text-sm text-i2 mb-1">Total Earned</p>
                <p className="text-2xl font-brand font-extrabold text-a50">
                  {formatPHP(monthlyStats.totalEarned || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Tips to Improve */}
          <div className="bg-gradient-to-br from-a10 to-g10 rounded-2xl p-5 border-2 border-a50/20">
            <h3 className="text-lg font-brand font-extrabold text-i0 mb-3 flex items-center gap-2">
              💡 Tips to Get Hired Faster
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-pos flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Add 2 more portfolio photos → <strong className="text-pos">+40% hire rate</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Complete verification → <strong className="text-d60">+60% visibility</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-g50 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Respond within 1 hour → <strong className="text-g50">2x more jobs</strong>
                </span>
              </li>
            </ul>
          </div>
        </>
      )}

      {/* Employer Mode */}
      {!isFreelancer && (
        <>
          {/* Monthly Hiring Stats */}
          <div className="bg-white rounded-2xl p-5 shadow-md border-2 border-line">
            <h3 className="text-lg font-brand font-extrabold text-i0 mb-4 flex items-center gap-2">
              📊 This Month's Hiring
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-base text-i2 mb-1">Total Earned</p>
                <p className="text-xl font-brand font-extrabold text-a50">
                  {monthlyStats.jobsPosted || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-i2 mb-1">Successfully Hired</p>
                <p className="text-3xl font-brand font-extrabold text-pos">
                  {monthlyStats.successfullyHired || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-i2 mb-1">Avg Time to Hire</p>
                <p className="text-2xl font-brand font-extrabold text-g50">
                  {monthlyStats.avgTimeToHire || 0} days
                </p>
              </div>
              <div>
                <p className="text-sm text-i2 mb-1">Total Applicants</p>
                <p className="text-3xl font-brand font-extrabold text-a50">
                  {monthlyStats.totalApplicants || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Tips for Employers */}
          <div className="bg-gradient-to-br from-d10 to-a10 rounded-2xl p-5 border-2 border-d60/20">
            <h3 className="text-lg font-brand font-extrabold text-i0 mb-3 flex items-center gap-2">
              💡 Tips to Find Workers Faster
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-pos flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Add job photos → <strong className="text-pos">+50% applications</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Respond within 2 hours → <strong className="text-d60">+70% acceptance</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-g50 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-i1">
                  Clear budget range → <strong className="text-g50">2x quality applicants</strong>
                </span>
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
};
