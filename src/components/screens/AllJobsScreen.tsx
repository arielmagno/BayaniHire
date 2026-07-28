/**
 * AllJobsScreen — client job list (Kapít operational)
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Eye,
  MapPin,
  Plus,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fadeUp, SPRING_SNAPPY, tapScale } from '../../lib/motion';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';
import { Badge, BrandScreenHeader, Button, EmptyPanel } from '../ui';

type SortBy = 'recent' | 'most-applicants' | 'most-viewed';
type JobFilter = 'all' | 'needs-review' | 'no-applicants';

interface AllJobsScreenProps {
  activeJobs: JobPosting[];
  pastJobs: JobPosting[];
  initialFilter?: JobFilter;
  onBack: () => void;
  onPostJob: () => void;
  onViewJob: (jobId: string) => void;
}

const PAGE_SIZE = 20;

function formatJobLocation(job: JobPosting): string {
  const city = job.location.city?.trim();
  if (city) return city;
  const address = job.location.address?.trim();
  if (!address) return '';
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).join(', ');
  return address.length > 42 ? `${address.slice(0, 40)}…` : address;
}

function jobMatchesQuery(job: JobPosting, query: string): boolean {
  if (!query) return true;
  const haystack = [
    job.title,
    job.description,
    formatJobLocation(job),
    ...(job.skillsRequired || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

export const AllJobsScreen: React.FC<AllJobsScreenProps> = ({
  activeJobs,
  pastJobs,
  initialFilter = 'all',
  onBack,
  onPostJob,
  onViewJob,
}) => {
  const { t, language } = useTranslation();
  const [activeTab, setActiveTab] = useState<'active' | 'past'>('active');
  const [sortBy, setSortBy] = useState<SortBy>('recent');
  const [filterBy, setFilterBy] = useState<JobFilter>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setFilterBy(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, sortBy, filterBy, searchQuery]);

  const filteredSortedJobs = useMemo(() => {
    const jobs = activeTab === 'active' ? activeJobs : pastJobs;
    const q = searchQuery.trim().toLowerCase();

    return [...jobs]
      .filter((job) => jobMatchesQuery(job, q))
      .filter((job) => {
        const applicants = job.applicantsCount || 0;
        if (filterBy === 'needs-review') return applicants > 0 && job.status === 'active';
        if (filterBy === 'no-applicants') return applicants === 0 && job.status === 'active';
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'recent':
            return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
          case 'most-applicants':
            return (b.applicantsCount || 0) - (a.applicantsCount || 0);
          case 'most-viewed':
            return (b.viewsCount || 0) - (a.viewsCount || 0);
          default:
            return 0;
        }
      });
  }, [activeTab, activeJobs, pastJobs, sortBy, filterBy, searchQuery]);

  const displayedJobs = filteredSortedJobs.slice(0, visibleCount);
  const hasMore = visibleCount < filteredSortedJobs.length;
  const needsReviewCount = activeJobs.filter((j) => (j.applicantsCount || 0) > 0).length;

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

  const statusVariant = (
    status: JobPosting['status'],
  ): 'success' | 'secondary' | 'default' => {
    if (status === 'active') return 'success';
    if (status === 'filled') return 'secondary';
    return 'default';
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
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return t('jobs.today');
    if (days === 1) return t('jobs.yesterday');
    if (days < 7) return t('jobs.daysAgo', { count: days });
    const weeks = Math.floor(days / 7);
    if (days < 30) {
      return weeks === 1 ? t('jobs.weekAgo') : t('jobs.weeksAgo', { count: weeks });
    }
    const locale = language === 'tl' ? 'fil-PH' : 'en-PH';
    return new Date(date).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  };

  const applicantsLabel = (count: number) =>
    count === 1 ? t('jobs.applicantOne') : t('jobs.applicantMany', { count });

  const viewsLabel = (count: number) =>
    count === 1 ? t('jobs.viewOne') : t('jobs.viewMany', { count });

  const subtitle =
    activeTab === 'active'
      ? t('jobs.subtitleActive', { count: activeJobs.length })
      : t('jobs.subtitlePast', { count: pastJobs.length });

  return (
    <div
      data-presence="operational"
      data-tour="all-jobs-list"
      className="flex min-h-screen flex-col bg-bg pb-nav font-body"
    >
      <BrandScreenHeader
        onBack={onBack}
        subtitle={`${t('jobs.title')} · ${subtitle}`}
        right={
          <Button
            type="button"
            size="sm"
            variant={displayedJobs.length === 0 ? 'outline' : 'primary'}
            onClick={onPostJob}
            icon={<Plus className="h-4 w-4" aria-hidden />}
            className="!min-h-11 !px-3.5 !text-sm"
          >
            {t('jobs.post')}
          </Button>
        }
      />

      <div className="flex-shrink-0 border-b border-line bg-wh px-4 pb-3 pt-2">
        <div
          className="flex gap-1 rounded-2xl bg-bg p-1"
          role="tablist"
          aria-label={t('jobs.title')}
        >
          {(
            [
              { value: 'active' as const, label: t('jobs.tabActive'), count: activeJobs.length },
              { value: 'past' as const, label: t('jobs.tabPast'), count: pastJobs.length },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                'min-h-11 flex-1 rounded-xl font-body text-sm font-bold transition-all duration-150 active:scale-[0.98]',
                activeTab === tab.value
                  ? 'bg-d60 text-wh shadow-sm'
                  : 'bg-transparent text-i2 hover:text-i0',
              )}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      <div className="flex-shrink-0 space-y-2.5 border-b border-line bg-wh px-4 py-2.5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-bg px-3.5 py-2.5 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10">
          <Search className="h-4 w-4 shrink-0 text-i3" aria-hidden />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('jobs.searchPlaceholder')}
            aria-label={t('jobs.searchPlaceholder')}
            className="min-w-0 flex-1 bg-transparent font-body text-base text-i0 outline-none placeholder:text-i3"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('jobs.clearSearch')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-i2 hover:bg-d5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {activeTab === 'active' ? (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
            {(
              [
                { value: 'all' as const, label: t('jobs.filterAll') },
                {
                  value: 'needs-review' as const,
                  label: t('jobs.filterNeedsReview'),
                  count: needsReviewCount,
                },
                { value: 'no-applicants' as const, label: t('jobs.filterNoApplicants') },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilterBy(option.value)}
                className={cn(
                  'min-h-9 shrink-0 rounded-full px-3 font-body text-xs font-bold transition-colors',
                  filterBy === option.value
                    ? 'bg-d60 text-wh'
                    : 'border border-line bg-bg text-i2 hover:text-i0',
                )}
              >
                {option.label}
                {'count' in option && option.count != null ? ` (${option.count})` : ''}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <span className="shrink-0 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
            {t('jobs.sort')}
          </span>
          {(
            [
              { value: 'recent' as const, label: t('jobs.sortRecent') },
              { value: 'most-applicants' as const, label: t('jobs.sortApplicants') },
              { value: 'most-viewed' as const, label: t('jobs.sortViewed') },
            ] as const
          ).map((option) => (
            <motion.button
              key={option.value}
              type="button"
              whileTap={tapScale}
              transition={SPRING_SNAPPY}
              onClick={() => setSortBy(option.value)}
              className={cn(
                'min-h-9 shrink-0 rounded-full px-3.5 py-1.5 font-body text-sm font-semibold transition-colors',
                sortBy === option.value
                  ? 'bg-d60 text-wh'
                  : 'border border-line bg-bg text-i2 hover:text-i0',
              )}
            >
              {option.label}
            </motion.button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {filteredSortedJobs.length > 0 ? (
          <p className="mb-2 px-0.5 font-body text-[11px] font-semibold text-i3">
            {t('jobs.showing', {
              shown: displayedJobs.length,
              total: filteredSortedJobs.length,
            })}
          </p>
        ) : null}
        <AnimatePresence mode="wait">
          {displayedJobs.length === 0 ? (
            <motion.div
              key="empty"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              exit="hidden"
              className="py-8"
            >
              <EmptyPanel
                icon={Briefcase}
                title={
                  searchQuery.trim() || filterBy !== 'all'
                    ? t('jobs.noSearchResults')
                    : activeTab === 'active'
                      ? t('empty.allJobsActiveTitle')
                      : t('empty.allJobsPastTitle')
                }
                description={
                  searchQuery.trim() || filterBy !== 'all'
                    ? t('jobs.noSearchResultsDesc')
                    : activeTab === 'active'
                      ? t('empty.allJobsActiveDesc')
                      : t('empty.allJobsPastDesc')
                }
                actionLabel={
                  searchQuery.trim() || filterBy !== 'all'
                    ? t('jobs.clearSearch')
                    : activeTab === 'active'
                      ? t('empty.allJobsCta')
                      : undefined
                }
                onAction={
                  searchQuery.trim() || filterBy !== 'all'
                    ? () => {
                        setSearchQuery('');
                        setFilterBy('all');
                      }
                    : activeTab === 'active'
                      ? onPostJob
                      : undefined
                }
                actionVariant="primary"
              />
            </motion.div>
          ) : (
            <motion.div key="jobs-list" className="space-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {displayedJobs.map((job, index) => {
                const locationLabel = formatJobLocation(job) || t('jobs.locationTbd');
                const isHot =
                  job.status === 'active' && (job.viewsCount ?? 0) > 50;
                const pendingReview =
                  job.status === 'active' && (job.applicantsCount || 0) > 0;

                return (
                  <motion.button
                    key={job.id}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 8) * 0.03, duration: 0.2 }}
                    whileTap={tapScale}
                    onClick={() => onViewJob(job.id)}
                    className={cn(
                      'w-full rounded-[20px] border bg-wh p-4 text-left shadow-sm transition-colors active:bg-d5',
                      pendingReview ? 'border-a30' : 'border-line',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-brand text-[17px] font-bold leading-snug tracking-tight text-i0">
                            {job.title}
                          </h3>
                          <Badge variant={statusVariant(job.status)} size="sm" className="shrink-0">
                            {statusLabel(job.status)}
                          </Badge>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {job.skillsRequired.slice(0, 2).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-d5 px-2 py-0.5 font-body text-[11px] font-semibold text-d60"
                            >
                              {skill}
                            </span>
                          ))}
                          {job.skillsRequired.length > 2 ? (
                            <span className="font-body text-[11px] font-semibold text-i3">
                              +{job.skillsRequired.length - 2}
                            </span>
                          ) : null}
                          {isHot ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-a10 px-2 py-0.5 font-body text-[11px] font-bold text-a60">
                              <TrendingUp className="h-3 w-3" aria-hidden />
                              {t('jobs.hot')}
                            </span>
                          ) : null}
                          {pendingReview ? (
                            <span className="rounded-full bg-a10 px-2 py-0.5 font-body text-[11px] font-bold text-a60">
                              {t('jobs.filterNeedsReview')}
                            </span>
                          ) : null}
                        </div>

                        <p className="mt-2 flex items-center gap-1.5 font-body text-sm text-i2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-i3" aria-hidden />
                          <span className="truncate">{locationLabel}</span>
                        </p>

                        <p className="mt-1 flex items-baseline gap-1.5 font-body text-sm">
                          <span className="font-brand font-bold text-g60">
                            {job.budget.type === 'negotiable'
                              ? t('jobs.budgetNegotiable')
                              : `${formatPHP(job.budget.min)}${
                                  job.budget.max !== job.budget.min
                                    ? ` – ${formatPHP(job.budget.max)}`
                                    : ''
                                }`}
                          </span>
                          {job.budget.type !== 'negotiable' ? (
                            <span className="text-i3">/ {budgetTypeLabel(job.budget.type)}</span>
                          ) : null}
                        </p>
                      </div>
                      <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-i3" aria-hidden />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 font-body text-xs text-i3">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden />
                        {applicantsLabel(job.applicantsCount || 0)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" aria-hidden />
                        {viewsLabel(job.viewsCount || 0)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden />
                        {formatDate(job.postedAt)}
                      </span>
                    </div>

                    {job.status === 'filled' && job.hiredFreelancerId ? (
                      <div className="mt-2.5 flex items-center gap-1.5 font-body text-sm font-semibold text-pos">
                        <CheckCircle className="h-4 w-4" aria-hidden />
                        {t('jobs.filled')}
                      </div>
                    ) : null}
                  </motion.button>
                );
              })}

              {hasMore ? (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  fullWidth
                  className="mt-2"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                >
                  {t('jobs.loadMore')}
                </Button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AllJobsScreen;
