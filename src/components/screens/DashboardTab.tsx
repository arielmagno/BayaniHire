/**
 * DashboardTab - Profile Overview
 *
 * Quick actions and summary stats (BayaniHire Brand 2026)
 */

import { motion } from 'framer-motion';
import { Briefcase, CheckCircle, MessageSquare, Plus, TrendingUp } from 'lucide-react';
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
  /** Freelancer: opens Mga Trabaho tab (bookings + applications) */
  onOpenWorkerJobs?: () => void;
  onViewAllJobs?: () => void;
  onPostJob?: () => void;
  onViewEarnings?: () => void;
  onViewMessages?: () => void;
  /** Freelancer: prioritized booking next step (incoming or in progress) */
  freelancerNextBooking?: {
    title: string;
    subtitle: string;
    kind: 'incoming' | 'wip';
    onOpen: () => void;
  } | null;
  /** Freelancer dashboard: rendered directly under Tips (e.g. profile completion checklist) */
  profileCompletion?: React.ReactNode;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  mode,
  applications = [],
  myJobs = [],
  monthlyStats = {},
  onOpenWorkerJobs,
  onViewAllJobs,
  onPostJob,
  onViewEarnings,
  onViewMessages,
  freelancerNextBooking,
  profileCompletion,
}) => {
  const isFreelancer = mode === 'freelancer';

  const unreadCount = applications.reduce((sum, app) => sum + (app.unreadMessages || 0), 0);

  return (
    <div className="space-y-6 pb-6">
      <div className="grid grid-cols-3 gap-3">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isFreelancer ? onOpenWorkerJobs : onViewAllJobs}
          className="flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-d60 to-d50 p-4 text-wh shadow-lg"
        >
          <Briefcase className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">{isFreelancer ? 'Mga Trabaho' : 'My Jobs'}</span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onViewMessages}
          className="relative flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-a50 to-a60 p-4 text-wh shadow-lg"
        >
          <MessageSquare className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">Messages</span>
          {unreadCount > 0 ? (
            <div className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-wh">
              <span className="text-[11px] font-bold text-a50">{unreadCount > 9 ? '9+' : unreadCount}</span>
            </div>
          ) : null}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isFreelancer ? onViewEarnings : onPostJob}
          className="flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-g50 to-g60 p-4 text-wh shadow-lg"
        >
          {isFreelancer ? <TrendingUp className="w-7 h-7" /> : <Plus className="w-7 h-7" />}
          <span className="font-brand text-sm font-bold">{isFreelancer ? 'Earnings' : 'Post Job'}</span>
        </motion.button>
      </div>

      {isFreelancer && freelancerNextBooking ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => freelancerNextBooking.onOpen()}
          className="flex w-full min-h-[64px] flex-col items-start justify-center gap-1 rounded-2xl border-2 border-pos/40 bg-pos-bg px-4 py-3 text-left shadow-md"
        >
          <span className="rounded-full bg-pos/15 px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-pos">
            {freelancerNextBooking.kind === 'incoming' ? 'Next: sagutin' : 'Next: status'}
          </span>
          <span className="font-brand text-base font-extrabold text-i0">{freelancerNextBooking.title}</span>
          <span className="font-body text-sm leading-snug text-i2">{freelancerNextBooking.subtitle}</span>
        </motion.button>
      ) : null}

      {isFreelancer ? (
        <>
          <div className="rounded-2xl border-2 border-line bg-wh p-5 shadow-md">
            <h3 className="mb-4 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              📊 This Month&apos;s Performance
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1 text-base text-i2">Jobs Applied</p>
                <p className="font-brand text-2xl font-extrabold text-d60">{monthlyStats.jobsApplied || 0}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-i2">Hired</p>
                <p className="font-brand text-2xl font-extrabold text-pos">{monthlyStats.hired || 0}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-i2">Success Rate</p>
                <p className="font-brand text-2xl font-extrabold text-g50">{monthlyStats.successRate || 0}%</p>
              </div>
              <div>
                <p className="mb-1 text-sm text-i2">Total Earned</p>
                <p className="font-brand text-2xl font-extrabold text-g50">{formatPHP(monthlyStats.totalEarned || 0)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-a50/25 bg-gradient-to-br from-a10 to-g10 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              💡 Tips to Get Hired Faster
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                <span className="text-sm text-i1">
                  Add 2 more portfolio photos → <strong className="text-pos">+40% hire rate</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                <span className="text-sm text-i1">
                  Complete verification → <strong className="text-d60">+60% visibility</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g50" />
                <span className="text-sm text-i1">
                  Respond within 1 hour → <strong className="text-g50">2x more jobs</strong>
                </span>
              </li>
            </ul>
          </div>

          {profileCompletion}
        </>
      ) : null}

      {!isFreelancer ? (
        <>
          <div className="rounded-2xl border-2 border-line bg-wh p-5 shadow-md">
            <h3 className="mb-4 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              📊 This Month&apos;s Hiring
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1 text-base text-i2">Total Earned</p>
                <p className="font-brand text-xl font-extrabold text-g50">{monthlyStats.jobsPosted || 0}</p>
              </div>
              <div>
                <p className="mb-1 text-sm text-i2">Successfully Hired</p>
                <p className="font-brand text-3xl font-extrabold text-pos">{monthlyStats.successfullyHired || 0}</p>
              </div>
              <div>
                <p className="mb-1 text-sm text-i2">Avg Time to Hire</p>
                <p className="font-brand text-2xl font-extrabold text-g50">{monthlyStats.avgTimeToHire || 0} days</p>
              </div>
              <div>
                <p className="mb-1 text-sm text-i2">Total Applicants</p>
                <p className="font-brand text-3xl font-extrabold text-g50">{monthlyStats.totalApplicants || 0}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-d60/25 bg-gradient-to-br from-d10 to-a10 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              💡 Tips to Find Workers Faster
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                <span className="text-sm text-i1">
                  Add job photos → <strong className="text-pos">+50% applications</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                <span className="text-sm text-i1">
                  Respond within 2 hours → <strong className="text-d60">+70% acceptance</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g50" />
                <span className="text-sm text-i1">
                  Clear budget range → <strong className="text-g50">2x quality applicants</strong>
                </span>
              </li>
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
};
