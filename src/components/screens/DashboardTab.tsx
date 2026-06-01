/**
 * DashboardTab - Profile Overview
 *
 * Quick actions and summary stats (BayaniHire Brand 2026)
 */

import { motion } from 'framer-motion';
import {
  Briefcase,
  CheckCircle,
  ChevronRight,
  Heart,
  MessageSquare,
  Plus,
  TrendingUp,
} from 'lucide-react';
import React, { useRef } from 'react';
import { formatPHP } from '../../lib/utils';
import { JobApplication, JobPosting } from '../../types/matching';

interface DashboardTabProps {
  mode: 'freelancer' | 'employer';
  applications?: JobApplication[];
  myJobsSection?: React.ReactNode;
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
  onViewSentInvitations?: () => void;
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
  /** Verification nudge card — passed from parent, shown at top of dashboard */
  verificationBannerNode?: React.ReactNode;
  /** Freelancer: clients who tapped Interesado on skill offerings */
  skillInterestInbox?: {
    count: number;
    onOpen: () => void;
  };
  sentInvitationsSummary?: {
    total: number;
    pending: number;
    accepted: number;
    onOpen: () => void;
  };
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  mode,
  applications = [],
  myJobs = [],
  monthlyStats = {},
  onOpenWorkerJobs,
  onViewAllJobs,
  onViewSentInvitations,
  onPostJob,
  onViewEarnings,
  onViewMessages,
  freelancerNextBooking,
  profileCompletion,
  verificationBannerNode,
  skillInterestInbox,
  sentInvitationsSummary,
  myJobsSection,
}) => {
  const isFreelancer = mode === 'freelancer';
  const myJobsRef = useRef<HTMLDivElement>(null);

  const unreadCount = applications.reduce((sum, app) => sum + (app.unreadMessages || 0), 0);

  const hasJobs =
    (monthlyStats.jobsApplied && monthlyStats.jobsApplied > 0) ||
    (monthlyStats.hired && monthlyStats.hired > 0) ||
    (monthlyStats.totalEarned && monthlyStats.totalEarned > 0) ||
    applications.length > 0;

  const hasPosted =
    (monthlyStats.jobsPosted && monthlyStats.jobsPosted > 0) ||
    (monthlyStats.successfullyHired && monthlyStats.successfullyHired > 0) ||
    myJobs.length > 0;

  return (
    <div className="space-y-6 pb-6">
      {verificationBannerNode}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            if (isFreelancer && myJobsRef.current) {
              myJobsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else if (!isFreelancer && onViewAllJobs) {
              onViewAllJobs();
            }
          }}
          className="flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-d60 to-d50 p-4 text-wh shadow-lg"
        >
          <Briefcase className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">My Jobs</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onViewMessages}
          className="relative flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-a50 to-a60 p-4 text-wh shadow-lg"
        >
          <MessageSquare className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">Messages</span>
          {unreadCount > 0 ? (
            <div className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-wh">
              <span className="text-xs font-bold text-a50">{unreadCount > 9 ? '9+' : unreadCount}</span>
            </div>
          ) : null}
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
            {freelancerNextBooking.kind === 'incoming' ? 'Action needed' : 'In progress'}
          </span>
          <span className="font-brand text-base font-extrabold text-i0">{freelancerNextBooking.title}</span>
          <span className="font-body text-sm leading-snug text-i2">{freelancerNextBooking.subtitle}</span>
        </motion.button>
      ) : null}

      {isFreelancer && skillInterestInbox ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={skillInterestInbox.onOpen}
          className="flex w-full min-h-[72px] items-center justify-between gap-3 rounded-2xl border-2 border-a50/35 bg-gradient-to-r from-a10 to-wh px-4 py-3 text-left shadow-md"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-a50/20 text-a50">
              <Heart className="size-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="font-brand text-base font-extrabold text-i0">Clients interested in your skills and services</p>
              <p className="font-body text-sm text-i2">
                {skillInterestInbox.count > 0
                  ? `${skillInterestInbox.count} client${skillInterestInbox.count === 1 ? '' : 's'} interested`
                  : 'View inquiries'}
              </p>
            </div>
          </div>
          <ChevronRight className="size-5 shrink-0 text-a50" />
        </motion.button>
      ) : null}

      {/* Render My Jobs section just below the Clients interested button */}
      {isFreelancer && myJobsSection && (
        <div ref={myJobsRef} className="pt-2">
          {myJobsSection}
        </div>
      )}

      {isFreelancer ? (
        <>
          {hasJobs && (
            <div className="rounded-2xl border-2 border-line bg-wh p-5 shadow-md">
              <h3 className="mb-4 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
                <TrendingUp className="w-5 h-5 text-d60" />
                Monthly Performance
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Jobs Applied</p>
                  <p className="font-brand text-2xl font-extrabold text-d60">{monthlyStats.jobsApplied || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Hired</p>
                  <p className="font-brand text-2xl font-extrabold text-pos">{monthlyStats.hired || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Success Rate</p>
                  <p className="font-brand text-2xl font-extrabold text-g50">{monthlyStats.successRate || 0}%</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Total Earned</p>
                  <p className="font-brand text-2xl font-extrabold text-g50">{formatPHP(monthlyStats.totalEarned || 0)}</p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border-2 border-a50/25 bg-gradient-to-br from-a10 to-g10 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              <Briefcase className="w-5 h-5 text-a50" />
              Tips to Get Hired Faster
            </h3>
            <ul className="space-y-3">
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Add 2 portfolio photos → <strong className="text-pos">+40% hire rate</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Complete your ID verification → <strong className="text-d60">+60% visibility</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g50" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Reply within 1 hour → <strong className="text-g50">2× more bookings</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
            </ul>
          </div>

          {profileCompletion}
        </>
      ) : null}

      {!isFreelancer ? (
        <>
          {sentInvitationsSummary ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={sentInvitationsSummary.onOpen}
              className="flex w-full min-h-[72px] items-center justify-between gap-3 rounded-2xl border-2 border-a50/30 bg-gradient-to-r from-a10 to-wh px-4 py-3 text-left shadow-md"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-a50/20 text-a50">
                  <Heart className="size-6" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="font-brand text-base font-extrabold text-i0">Sent Invitations</p>
                  <p className="font-body text-sm text-i2">
                    {sentInvitationsSummary.pending > 0
                      ? `${sentInvitationsSummary.pending} waiting, ${sentInvitationsSummary.accepted} accepted`
                      : sentInvitationsSummary.total > 0
                        ? `${sentInvitationsSummary.total} invite${sentInvitationsSummary.total === 1 ? '' : 's'} sent`
                        : 'Track workers you invited to your jobs'}
                  </p>
                </div>
              </div>
              <ChevronRight className="size-5 shrink-0 text-a50" />
            </motion.button>
          ) : null}

          {hasPosted && (
            <div className="rounded-2xl border-2 border-line bg-wh p-5 shadow-md">
              <h3 className="mb-4 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
                <TrendingUp className="w-5 h-5 text-d60" />
                Monthly Hiring Activity
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Jobs Posted</p>
                  <p className="font-brand text-2xl font-extrabold text-d60">{monthlyStats.jobsPosted || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Successfully Hired</p>
                  <p className="font-brand text-2xl font-extrabold text-pos">{monthlyStats.successfullyHired || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Avg. Days to Hire</p>
                  <p className="font-brand text-2xl font-extrabold text-g50">{monthlyStats.avgTimeToHire || 0} days</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">Total Applicants</p>
                  <p className="font-brand text-2xl font-extrabold text-g50">{monthlyStats.totalApplicants || 0}</p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border-2 border-d60/25 bg-gradient-to-br from-d10 to-a10 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              <Briefcase className="w-5 h-5 text-d60" />
              Tips to Find the Best Workers
            </h3>
            <ul className="space-y-3">
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Add a photo to your job post → <strong className="text-pos">+50% more applicants</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Respond within 2 hours → <strong className="text-d60">+70% acceptance</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
              <li>
                <button type="button" onClick={undefined} className="w-full flex items-center gap-3 text-left group">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g50" />
                  <span className="font-body text-sm text-i1 flex-1">
                    Set a clear budget range → <strong className="text-g50">2× better candidates</strong>
                  </span>
                  <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 group-hover:text-i1 transition-colors" />
                </button>
              </li>
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
};
