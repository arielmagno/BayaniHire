/**
 * JobDetailScreen V2 — hirer job management (Kapít focused)
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Calendar,
  CheckCircle,
  Clock,
  Edit2,
  Eye,
  Lock,
  MapPin,
  MessageSquare,
  MoreVertical,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  isApplicantDetailUnlocked,
  sortApplicationsForUnlock,
} from '../../lib/applicantUnlock';
import { fadeUp, SPRING_SNAPPY, tapScale } from '../../lib/motion';
import { cn, formatPHP } from '../../lib/utils';
import { JobApplication, JobPosting } from '../../types/matching';
import { Badge, BrandScreenHeader, Button, EmptyPanel } from '../ui';

interface JobDetailScreenProps {
  job: JobPosting;
  applications: JobApplication[];
  focusApplicantId?: string;
  /** Free clients: unlock first N applicants' full details. Infinity = all. */
  applicantDetailLimit?: number;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAcceptApplicant: (applicationId: string) => void;
  onRejectApplicant: (applicationId: string) => void;
  onViewApplicantProfile: (freelancerId: string) => void;
  onMessageApplicant: (freelancerId: string) => void;
  onMarkAsFilled: () => void;
  onCancel: () => void;
  onRequirePremium?: () => void;
}

function formatJobLocation(job: JobPosting): string {
  const city = job.location.city?.trim();
  if (city) return city;
  const address = job.location.address?.trim();
  if (!address) return '';
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).join(', ');
  return address.length > 48 ? `${address.slice(0, 46)}…` : address;
}

export const JobDetailScreenV2: React.FC<JobDetailScreenProps> = ({
  job,
  applications,
  focusApplicantId,
  applicantDetailLimit = Number.POSITIVE_INFINITY,
  onBack,
  onEdit,
  onDelete,
  onAcceptApplicant,
  onRejectApplicant,
  onViewApplicantProfile,
  onMessageApplicant,
  onMarkAsFilled,
  onCancel,
  onRequirePremium,
}) => {
  const { t, language } = useTranslation();
  const [showActions, setShowActions] = useState(false);
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'pending' | 'viewed' | 'shortlisted' | 'accepted' | 'rejected'
  >('all');
  const focusedRowRef = useRef<HTMLDivElement | null>(null);

  const unlockOrderedIds = useMemo(
    () => sortApplicationsForUnlock(applications).map((a) => a.id),
    [applications],
  );

  useEffect(() => {
    if (!focusApplicantId) return;
    setFilterStatus('all');
    const timer = window.setTimeout(() => {
      focusedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [focusApplicantId, applications]);

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === 'all') return true;
    return app.status === filterStatus;
  });

  const pendingCount = applications.filter((app) => app.status === 'pending').length;
  const viewedCount = applications.filter((app) => app.status === 'viewed').length;
  const shortlistedCount = applications.filter((app) => app.status === 'shortlisted').length;
  const acceptedCount = applications.filter((app) => app.status === 'accepted').length;
  const declinedCount = applications.filter((app) => app.status === 'rejected').length;

  const statusLabel = (status: JobPosting['status']) => {
    switch (status) {
      case 'active':
        return t('jobs.statusActive');
      case 'filled':
        return t('jobs.statusFilled');
      case 'expired':
        return t('jobs.statusExpired');
      case 'cancelled':
        return t('jobs.statusCancelled');
      default:
        return status;
    }
  };

  const appStatusBadge = (status: JobApplication['status']) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" size="sm">
            {t('jobDetail.filterApplied')}
          </Badge>
        );
      case 'viewed':
        return (
          <Badge variant="secondary" size="sm">
            {t('jobDetail.filterViewed')}
          </Badge>
        );
      case 'shortlisted':
        return (
          <Badge variant="secondary" size="sm">
            {t('jobDetail.filterShortlisted')}
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="success" size="sm">
            {t('jobDetail.filterAccepted')}
          </Badge>
        );
      case 'rejected':
        return <Badge size="sm">{t('jobDetail.filterDeclined')}</Badge>;
      case 'withdrawn':
        return <Badge size="sm">Withdrawn</Badge>;
      default:
        return null;
    }
  };

  const budgetTypeLabel = (type: JobPosting['budget']['type']) => {
    switch (type) {
      case 'hourly':
        return t('jobs.budgetHourly');
      case 'daily':
        return t('jobs.budgetDaily');
      case 'fixed':
        return t('jobs.budgetFixed');
      case 'negotiable':
        return t('jobs.budgetNegotiable');
      default:
        return type;
    }
  };

  const formatDate = (date: Date) => {
    const locale = language === 'tl' ? 'fil-PH' : 'en-PH';
    return new Date(date).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const locationLabel = formatJobLocation(job) || t('jobDetail.locationTbd');

  const filterEmptyLabel =
    filterStatus === 'pending'
      ? t('jobDetail.filterApplied').toLowerCase()
      : filterStatus === 'viewed'
        ? t('jobDetail.filterViewed').toLowerCase()
        : filterStatus === 'shortlisted'
          ? t('jobDetail.filterShortlisted').toLowerCase()
          : filterStatus === 'accepted'
            ? t('jobDetail.filterAccepted').toLowerCase()
            : filterStatus === 'rejected'
              ? t('jobDetail.filterDeclined').toLowerCase()
              : '';

  return (
    <div data-presence="focused" className="flex min-h-screen flex-col bg-bg pb-28 font-body">
      <BrandScreenHeader
        onBack={onBack}
        subtitle={`${t('jobDetail.eyebrow')} · ${statusLabel(job.status)}`}
        right={
          job.status === 'active' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onEdit}
                aria-label={t('jobDetail.edit')}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-d60 transition-colors hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowActions((v) => !v)}
                aria-label={t('jobDetail.more')}
                aria-expanded={showActions}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          ) : undefined
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="space-y-4">
          {/* Title block */}
          <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge
                variant={job.status === 'active' ? 'success' : 'secondary'}
                size="sm"
              >
                {statusLabel(job.status)}
              </Badge>
            </div>
            <h1 className="font-brand text-[26px] font-extrabold leading-tight tracking-tight text-i0">
              {job.title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 font-body text-sm text-i2">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {t('jobDetail.posted', { date: formatDate(job.postedAt) })}
            </p>

            {/* KPI strip */}
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
              {[
                {
                  label: t('jobDetail.views'),
                  value: job.viewsCount || 0,
                  icon: Eye,
                },
                {
                  label: t('jobDetail.applied'),
                  value: applications.length,
                  icon: Users,
                },
                {
                  label: t('jobDetail.accepted'),
                  value: acceptedCount,
                  icon: CheckCircle,
                },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <stat.icon className="mx-auto mb-1 h-4 w-4 text-d60" aria-hidden />
                  <p className="font-brand text-xl font-extrabold tabular-nums text-i0">
                    {stat.value}
                  </p>
                  <p className="font-body text-[11px] font-semibold text-i3">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <AnimatePresence>
            {showActions && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={SPRING_SNAPPY}
                className="overflow-hidden rounded-[20px] border border-line bg-wh p-2 shadow-sm"
              >
                <button
                  type="button"
                  onClick={onMarkAsFilled}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-d5"
                >
                  <CheckCircle className="h-5 w-5 text-pos" aria-hidden />
                  <span className="font-body text-sm font-semibold text-i0">
                    {t('jobDetail.markFilled')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-d5"
                >
                  <X className="h-5 w-5 text-i2" aria-hidden />
                  <span className="font-body text-sm font-semibold text-i0">
                    {t('jobDetail.cancelJob')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-neg-bg"
                >
                  <Trash2 className="h-5 w-5 text-neg" aria-hidden />
                  <span className="font-body text-sm font-semibold text-neg">
                    {t('jobDetail.deleteJob')}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Details */}
          <div className="space-y-4 rounded-[28px] border border-line bg-wh p-5 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-[20px] border border-g30 bg-g10 p-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-g50 font-brand text-lg font-extrabold text-wh">
                  ₱
                </span>
                <div className="min-w-0">
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    {t('jobDetail.budget')}
                  </p>
                  <p className="font-brand text-lg font-extrabold text-g60">
                    {job.budget.type === 'negotiable'
                      ? t('jobs.budgetNegotiable')
                      : `${formatPHP(job.budget.min)}${
                          job.budget.max !== job.budget.min
                            ? ` – ${formatPHP(job.budget.max)}`
                            : ''
                        }`}
                  </p>
                  {job.budget.type !== 'negotiable' ? (
                    <p className="font-body text-sm text-i2">
                      {t('jobDetail.per', { type: budgetTypeLabel(job.budget.type) })}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[20px] border border-d10 bg-d5 p-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh">
                  <MapPin className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    {t('jobDetail.location')}
                  </p>
                  <p className="font-body text-sm font-semibold leading-snug text-i0">
                    {locationLabel}
                  </p>
                </div>
              </div>
            </div>

            {(job.duration || job.startDate) && (
              <div className="flex items-start gap-3 rounded-[20px] border border-line bg-bg p-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                  <Clock className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    {t('jobDetail.schedule')}
                  </p>
                  <p className="font-body text-sm font-semibold text-i0">
                    {[
                      job.startDate
                        ? t('jobDetail.starts', { date: formatDate(job.startDate) })
                        : null,
                      job.duration,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            )}

            {job.description ? (
              <div className="border-t border-line pt-4">
                <h2 className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                  {t('jobDetail.description')}
                </h2>
                <p className="font-body text-base leading-relaxed text-i1">{job.description}</p>
              </div>
            ) : null}

            <div className={cn(job.description && 'border-t border-line pt-4')}>
              <h2 className="mb-2.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                {t('jobDetail.skills')}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {job.skillsRequired.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-d10 bg-d5 px-3 py-1.5 font-body text-sm font-semibold text-d60"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {(job.yearsOfExperienceRequired ||
              (job.certificationsRequired && job.certificationsRequired.length > 0)) && (
              <div className="border-t border-line pt-4">
                <h2 className="mb-2.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                  {t('jobDetail.requirements')}
                </h2>
                <div className="space-y-2">
                  {job.yearsOfExperienceRequired ? (
                    <p className="flex items-center gap-2 font-body text-sm font-semibold text-i1">
                      <Award className="h-4 w-4 text-d60" aria-hidden />
                      {t('jobDetail.yearsExp', { count: job.yearsOfExperienceRequired })}
                    </p>
                  ) : null}
                  {job.certificationsRequired?.map((cert) => (
                    <span
                      key={cert}
                      className="mr-1.5 inline-flex items-center gap-1 rounded-full border border-pos/30 bg-pos-bg px-2.5 py-1 font-body text-xs font-bold text-pos"
                    >
                      <Award className="h-3.5 w-3.5" aria-hidden />
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Applicants */}
          <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-d5 text-d60">
                <Users className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <h2 className="font-brand text-xl font-extrabold text-i0">
                  {t('jobDetail.applicants')}
                </h2>
                <p className="font-body text-sm text-i2">
                  {t('jobDetail.applicantsMeta', {
                    total: applications.length,
                    newCount: pendingCount,
                  })}
                </p>
              </div>
            </div>

            <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
              {(
                [
                  { label: t('jobDetail.filterAll'), value: 'all' as const, count: applications.length },
                  { label: t('jobDetail.filterApplied'), value: 'pending' as const, count: pendingCount },
                  { label: t('jobDetail.filterViewed'), value: 'viewed' as const, count: viewedCount },
                  {
                    label: t('jobDetail.filterShortlisted'),
                    value: 'shortlisted' as const,
                    count: shortlistedCount,
                  },
                  {
                    label: t('jobDetail.filterAccepted'),
                    value: 'accepted' as const,
                    count: acceptedCount,
                  },
                  {
                    label: t('jobDetail.filterDeclined'),
                    value: 'rejected' as const,
                    count: declinedCount,
                  },
                ] as const
              ).map((filter) => (
                <motion.button
                  key={filter.value}
                  type="button"
                  whileTap={tapScale}
                  transition={SPRING_SNAPPY}
                  onClick={() => setFilterStatus(filter.value)}
                  className={cn(
                    'flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 font-body text-sm font-bold transition-colors',
                    filterStatus === filter.value
                      ? 'bg-d60 text-wh'
                      : 'border border-line bg-bg text-i2',
                  )}
                >
                  {filter.label}
                  {filter.count > 0 ? (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10px] font-extrabold',
                        filterStatus === filter.value ? 'bg-wh text-d60' : 'bg-d5 text-d60',
                      )}
                    >
                      {filter.count}
                    </span>
                  ) : null}
                </motion.button>
              ))}
            </div>

            {filteredApplications.length === 0 ? (
              <EmptyPanel
                compact
                icon={Users}
                title={
                  filterStatus === 'all'
                    ? t('jobDetail.noApplicants')
                    : t('jobDetail.noFiltered', { filter: filterEmptyLabel })
                }
              />
            ) : (
              <div className="space-y-3">
                {Number.isFinite(applicantDetailLimit) &&
                applications.length > applicantDetailLimit ? (
                  <p className="rounded-[12px] border border-a20 bg-a10/60 px-3 py-2.5 font-body text-xs leading-relaxed text-i1">
                    {t('jobDetail.applicantUnlockHint', {
                      limit: applicantDetailLimit,
                      locked: Math.max(0, applications.length - applicantDetailLimit),
                    })}
                  </p>
                ) : null}
                {filteredApplications.map((application) => {
                  const isFocused = Boolean(
                    focusApplicantId && application.freelancerId === focusApplicantId,
                  );
                  const detailsUnlocked = isApplicantDetailUnlocked(
                    application.id,
                    unlockOrderedIds,
                    applicantDetailLimit,
                  );
                  return (
                  <div
                    key={application.id}
                    ref={isFocused ? focusedRowRef : undefined}
                    className={cn(
                      'rounded-[20px] border bg-bg p-4',
                      isFocused ? 'border-d60 ring-2 ring-d60/30' : 'border-line',
                      !detailsUnlocked && 'relative overflow-hidden',
                    )}
                  >
                    <div className="mb-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!detailsUnlocked) {
                            onRequirePremium?.();
                            return;
                          }
                          onViewApplicantProfile(application.freelancerId);
                        }}
                        className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-line bg-wh focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                        aria-label={application.freelancerName}
                      >
                        {detailsUnlocked && application.freelancerPhoto ? (
                          <img
                            src={application.freelancerPhoto}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-d60 font-brand text-lg font-bold text-wh">
                            {detailsUnlocked ? (
                              application.freelancerName.charAt(0)
                            ) : (
                              <Lock className="h-5 w-5" aria-hidden />
                            )}
                          </div>
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!detailsUnlocked) {
                                onRequirePremium?.();
                                return;
                              }
                              onViewApplicantProfile(application.freelancerId);
                            }}
                            className="truncate text-left font-brand text-base font-bold text-i0 hover:text-d60"
                          >
                            {detailsUnlocked
                              ? application.freelancerName
                              : t('jobDetail.lockedApplicantName')}
                          </button>
                          {appStatusBadge(application.status)}
                        </div>
                        <p className="mt-0.5 font-body text-xs text-i3">
                          {t('jobDetail.appliedOn', {
                            date: formatDate(application.appliedAt),
                          })}
                          {detailsUnlocked &&
                          application.viewedAt &&
                          application.status !== 'pending'
                            ? ` · ${t('jobDetail.reviewedOn', {
                                date: formatDate(application.viewedAt),
                              })}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {!detailsUnlocked ? (
                      <div className="mb-3 rounded-[12px] border border-line bg-wh px-3 py-3">
                        <p className="font-body text-sm text-i2">
                          {t('jobDetail.lockedApplicantBody')}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          className="mt-3"
                          onClick={() => onRequirePremium?.()}
                        >
                          {t('jobDetail.unlockApplicants')}
                        </Button>
                      </div>
                    ) : application.coverLetter ? (
                      <p className="mb-3 rounded-[12px] border border-line bg-wh px-3 py-2.5 font-body text-sm leading-relaxed text-i1">
                        {application.coverLetter}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
                      {detailsUnlocked && application.proposedRate ? (
                        <div>
                          <p className="font-body text-[11px] font-semibold text-i3">
                            {t('jobDetail.proposedRate')}
                          </p>
                          <p className="font-brand text-lg font-extrabold text-g60">
                            {formatPHP(application.proposedRate)}
                          </p>
                        </div>
                      ) : (
                        <span />
                      )}

                      <div className="flex flex-wrap justify-end gap-2">
                        {!detailsUnlocked ? null : (
                          <>
                            {['pending', 'viewed', 'shortlisted'].includes(application.status) &&
                              job.status === 'active' &&
                              !job.hiredFreelancerId && (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => onRejectApplicant(application.id)}
                                  >
                                    {t('jobDetail.decline')}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onMessageApplicant(application.freelancerId)}
                                    icon={<MessageSquare className="h-4 w-4" />}
                                  >
                                    {t('jobDetail.message')}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="primary"
                                    onClick={() => onAcceptApplicant(application.id)}
                                    icon={<CheckCircle className="h-4 w-4" />}
                                  >
                                    {t('jobDetail.accept')}
                                  </Button>
                                </>
                              )}

                            {application.status === 'accepted' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => onMessageApplicant(application.freelancerId)}
                                icon={<MessageSquare className="h-4 w-4" />}
                              >
                                {t('jobDetail.sendMessage')}
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default JobDetailScreenV2;
