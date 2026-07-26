/**
 * DashboardTab - Profile Overview
 *
 * Quick actions and summary stats (HireHero Brand 2026)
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
import { useTranslation } from '../../context/TranslationContext';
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
  const { t } = useTranslation();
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
    <div data-presence="operational" className="space-y-6 pb-6 font-body text-i0">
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
          className="flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-d60 p-4 text-wh shadow-lg"
        >
          <Briefcase className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">{t('dash.myJobs')}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onViewMessages}
          className="relative flex min-h-[80px] flex-col items-center justify-center gap-2 rounded-2xl bg-a50 p-4 text-wh shadow-lg"
        >
          <MessageSquare className="w-7 h-7" />
          <span className="font-brand text-sm font-bold">{t('dash.messages')}</span>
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
          className="flex w-full min-h-[64px] flex-col items-start justify-center gap-1 rounded-2xl border-2 border-pos bg-pos-bg px-4 py-3 text-left shadow-md"
        >
          <span className="rounded-full bg-pos px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-wh">
            {freelancerNextBooking.kind === 'incoming'
              ? t('dash.actionNeeded')
              : t('dash.inProgress')}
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
          className="flex w-full min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-a20 bg-a10 px-4 py-3 text-left shadow-sm"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-a50 text-wh">
              <Heart className="size-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="font-brand text-base font-extrabold text-i0">{t('dash.clientsInterested')}</p>
              <p className="font-body text-sm text-i2">
                {skillInterestInbox.count > 0
                  ? t('dash.clientsInterestedCount', { count: skillInterestInbox.count })
                  : t('dash.viewInquiries')}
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
                {t('dash.monthlyPerformance')}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.jobsApplied')}</p>
                  <p className="font-brand text-2xl font-extrabold text-d60">{monthlyStats.jobsApplied || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.hired')}</p>
                  <p className="font-brand text-2xl font-extrabold text-pos">{monthlyStats.hired || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.successRate')}</p>
                  <p className="font-brand text-2xl font-extrabold text-g60">{monthlyStats.successRate || 0}%</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.totalEarned')}</p>
                  <p className="font-brand text-2xl font-extrabold text-g60">{formatPHP(monthlyStats.totalEarned || 0)}</p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-a20 bg-a10 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              <Briefcase className="w-5 h-5 text-a50" />
              {t('dash.tipsHired')}
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipPortfolio')} → <strong className="text-pos">{t('dash.tipPortfolioGain')}</strong>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipVerify')} → <strong className="text-d60">{t('dash.tipVerifyGain')}</strong>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g60" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipReply')} → <strong className="text-g60">{t('dash.tipReplyGain')}</strong>
                </span>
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
              className="flex w-full min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-a20 bg-a10 px-4 py-3 text-left shadow-sm"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-a50 text-wh">
                  <Heart className="size-6" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="font-brand text-base font-extrabold text-i0">{t('inv.title')}</p>
                  <p className="font-body text-sm text-i2">
                    {sentInvitationsSummary.pending > 0
                      ? t('dash.invWaiting', {
                          pending: sentInvitationsSummary.pending,
                          accepted: sentInvitationsSummary.accepted,
                        })
                      : sentInvitationsSummary.total > 0
                        ? t('dash.invSent', { count: sentInvitationsSummary.total })
                        : t('dash.invTrack')}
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
                {t('dash.monthlyHiring')}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.jobsPosted')}</p>
                  <p className="font-brand text-2xl font-extrabold text-d60">{monthlyStats.jobsPosted || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.successfullyHired')}</p>
                  <p className="font-brand text-2xl font-extrabold text-pos">{monthlyStats.successfullyHired || 0}</p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.avgDaysToHire')}</p>
                  <p className="font-brand text-2xl font-extrabold text-g60">
                    {monthlyStats.avgTimeToHire || 0} {t('dash.days')}
                  </p>
                </div>
                <div>
                  <p className="mb-1 font-body text-sm text-i2">{t('dash.totalApplicants')}</p>
                  <p className="font-brand text-2xl font-extrabold text-g60">{monthlyStats.totalApplicants || 0}</p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-d20 bg-d5 p-5">
            <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-extrabold text-i0">
              <Briefcase className="w-5 h-5 text-d60" />
              {t('dash.tipsWorkers')}
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-pos" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipJobPhoto')} → <strong className="text-pos">{t('dash.tipJobPhotoGain')}</strong>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipRespond')} → <strong className="text-d60">{t('dash.tipRespondGain')}</strong>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g60" />
                <span className="font-body text-sm text-i1 flex-1">
                  {t('dash.tipBudget')} → <strong className="text-g60">{t('dash.tipBudgetGain')}</strong>
                </span>
              </li>
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
};
