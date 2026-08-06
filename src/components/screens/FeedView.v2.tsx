import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpDown,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  DollarSign,
  Flame,
  Laptop,
  Loader2,
  MapPin,
  Monitor,
  Search,
  SlidersHorizontal,
  Star,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { getSkillSuggestions } from '../../constants/skillsCatalog';
import { useTranslation } from '../../context/TranslationContext';
import { applyToJob, getAllActiveJobs, getWorkerAppliedJobIds } from '../../lib/jobAPI';
import { isApplicationLimitError } from '../../lib/applicationQuota';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { getPassedUserIds, recordSwipe } from '../../lib/matchingAPI';
import {
  getAllActiveSkillOfferings,
  getClientInterestedOfferingIds,
  recordSkillOfferingInterest,
} from '../../lib/skillOfferingAPI';
import { cn, formatPHP } from '../../lib/utils';
import type { JobPosting, SkillOffering, UserProfile } from '../../types/matching';
import { SaveButton } from '../ui/SaveButton';
import { Avatar, EmptyPanel, useErrorToast, useSuccessToast } from '../ui';
import { FeedDetailModal, FeedItemData } from './FeedDetailModal';

interface FeedViewProps {
  currentUser: UserProfile | null;
  profileModels?: Record<string, UserProfile>;
  userLocation: { lat: number; lng: number };
  onRequireCompleteProfile?: () => void;
  onMatchDetected?: (matchedProfile: UserProfile) => void;
  browseOnlyMode?: boolean;
  /** Open own job post as hirer (applications / status). */
  onViewOwnJob?: (jobId: string) => void;
  /** Free daily application quota exhausted → Pro upgrade. */
  onRequirePremium?: () => void;
}

const QUICK_FILTERS = [
  {
    id: 'posted-recently',
    labelKey: 'feed.filterRecent' as const,
    icon: Clock,
    bg: 'bg-d5',
    text: 'text-d60',
    activeBorder: 'border-d60',
  },
  {
    id: 'popular',
    labelKey: 'feed.filterPopular' as const,
    icon: Flame,
    bg: 'bg-d5',
    text: 'text-d60',
    activeBorder: 'border-d60',
  },
  {
    id: 'near-me',
    labelKey: 'feed.filterNear' as const,
    icon: MapPin,
    bg: 'bg-d5',
    text: 'text-d60',
    activeBorder: 'border-d60',
  },
  {
    id: 'budget-friendly',
    labelKey: 'feed.filterBudget' as const,
    icon: DollarSign,
    bg: 'bg-g10',
    text: 'text-g60',
    activeBorder: 'border-g60',
  },
  {
    id: 'quick-gigs',
    labelKey: 'feed.filterQuick' as const,
    icon: Zap,
    bg: 'bg-d5',
    text: 'text-d60',
    activeBorder: 'border-d60',
  },
  {
    id: 'top-rated',
    labelKey: 'feed.filterTopRated' as const,
    icon: Award,
    bg: 'bg-g10',
    text: 'text-g60',
    activeBorder: 'border-g60',
  },
  {
    id: 'urgent',
    labelKey: 'feed.filterUrgent' as const,
    icon: AlertCircle,
    bg: 'bg-neg-bg',
    text: 'text-neg',
    activeBorder: 'border-neg',
  },
  {
    id: 'remote-only',
    labelKey: 'feed.filterRemote' as const,
    icon: Monitor,
    bg: 'bg-d5',
    text: 'text-d60',
    activeBorder: 'border-d60',
  },
];

export const FeedView: React.FC<FeedViewProps> = ({
  currentUser,
  profileModels = {},
  userLocation,
  onRequireCompleteProfile,
  onMatchDetected,
  browseOnlyMode = false,
  onViewOwnJob,
  onRequirePremium,
}) => {
  const { t, language } = useTranslation();
  const [offerings, setOfferings] = useState<SkillOffering[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // States for search and interactive filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchFocus, setActiveSearchFocus] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'for-you' | 'all'>('all');
  const [sortBy, setSortBy] = useState<
    'recent' | 'price-low' | 'price-high' | 'distance' | 'rating'
  >('recent');
  /** Collapsed by default so listings get the screen; expand to filter/sort. */
  const [filtersOpen, setFiltersOpen] = useState(false);
  const collapseTimer = useRef<number | null>(null);

  // Track client's interested offering IDs or worker's applied job IDs locally
  const [myInterestedOfferingIds, setMyInterestedOfferingIds] = useState<Set<string>>(new Set());
  const [myAppliedJobIds, setMyAppliedJobIds] = useState<Set<string>>(new Set());

  // IDs of users this user has already passed in Swipe — hide their listings
  const [passedUserIds, setPassedUserIds] = useState<Set<string>>(new Set());

  const [selectedItem, setSelectedItem] = useState<FeedItemData | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const isClient = currentUser?.accountType === 'hiring-manager' || currentUser?.type === 'client';
  const isGuest = !currentUser || currentUser.id === 'guest';

  const searchSuggestions = useMemo(() => {
    if (!searchQuery) return [];
    return getSkillSuggestions(searchQuery).slice(0, 5);
  }, [searchQuery]);

  // Fetch feed items on mount/role-switch
  useEffect(() => {
    async function loadFeedData() {
      setLoading(true);
      try {
        const [passedIds] = await Promise.all([
          currentUser?.id && !isGuest ? getPassedUserIds(currentUser.id) : Promise.resolve([]),
        ]);
        setPassedUserIds(new Set(passedIds));

        if (isClient) {
          const allOfferings = await getAllActiveSkillOfferings();
          setOfferings(allOfferings);

          if (currentUser?.id && !isGuest) {
            const interestedIds = await getClientInterestedOfferingIds(currentUser.id);
            setMyInterestedOfferingIds(new Set(interestedIds));
          }
        } else {
          const allJobs = await getAllActiveJobs();
          setJobs(allJobs);

          if (currentUser?.id && !isGuest) {
            const appliedIds = await getWorkerAppliedJobIds(currentUser.id);
            setMyAppliedJobIds(new Set(appliedIds));
          }
        }
      } catch (err) {
        console.error('Failed to load feed data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadFeedData();
  }, [isClient, currentUser?.id, isGuest]);

  useEffect(
    () => () => {
      if (collapseTimer.current != null) window.clearTimeout(collapseTimer.current);
    },
    [],
  );

  const scheduleFilterCollapse = () => {
    if (collapseTimer.current != null) window.clearTimeout(collapseTimer.current);
    collapseTimer.current = window.setTimeout(() => setFiltersOpen(false), 450);
  };

  const handleFilterClick = (filterId: string) => {
    setSelectedFilter((prev) => (prev === filterId ? null : filterId));
    scheduleFilterCollapse();
  };

  const handleSortClick = (value: typeof sortBy) => {
    setSortBy(value);
    scheduleFilterCollapse();
  };

  // Map and filter raw feed documents into normalized FeedItemData
  const rawFeedItems = useMemo(() => {
    if (isClient) {
      return offerings
        .map((offering) => {
          const workerProfile = profileModels[offering.workerId];
          const workerName = workerProfile?.name || 'Skilled Worker';
          const workerPhoto = workerProfile?.photoURL || undefined;
          const workerRating = workerProfile?.rating || 0;
          const workerVerified = (workerProfile?.verificationTier ?? 0) >= 2;

          const lat = workerProfile?.location?.lat ?? userLocation.lat;
          const lng = workerProfile?.location?.lng ?? userLocation.lng;
          const distance = calculateDistance(userLocation.lat, userLocation.lng, lat, lng);
          const city =
            workerProfile?.location?.city || workerProfile?.location?.address || 'Nearby';

          // Determine if Remote
          const isRemote =
            offering.title.toLowerCase().includes('remote') ||
            offering.title.toLowerCase().includes('online') ||
            offering.title.toLowerCase().includes('wfh') ||
            offering.description.toLowerCase().includes('remote') ||
            offering.description.toLowerCase().includes('online') ||
            offering.skills?.some(
              (s) => s.toLowerCase().includes('remote') || s.toLowerCase().includes('online'),
            );

          // Posted date
          const postedAtDate =
            offering.postedAt instanceof Date
              ? offering.postedAt
              : (offering.postedAt as any)?.toDate
                ? (offering.postedAt as any).toDate()
                : new Date(offering.postedAt || Date.now());

          return {
            id: offering.id,
            type: 'offering' as const,
            title: offering.title,
            description: offering.description,
            skills: offering.skills || [],
            distance,
            rate: offering.rateMin,
            rateMax: offering.rateMax,
            rateType: offering.rateType,
            isNegotiable: offering.isNegotiable,
            posterId: offering.workerId,
            posterName: workerName,
            posterPhoto: workerPhoto,
            posterRating: workerRating,
            posterVerified: workerVerified,
            city,
            isRemote,
            postedAtDate,
            // Real-signal fields for the smart filters (offerings carry no
            // engagement counts, so popularity falls back to rating).
            reviewCount: workerProfile?.reviewCount ?? 0,
            popularityScore: workerRating,
            isUrgent: false,
            isQuickGig: false,
          };
        })
        .filter((item) => !passedUserIds.has(item.posterId));
    } else {
      return jobs
        .map((job) => {
          const clientProfile = profileModels[job.hirerId];
          const clientName = clientProfile?.name || job.hirerName || 'Client';
          const clientPhoto = clientProfile?.photoURL || undefined;
          const clientRating = clientProfile?.rating || 0;
          const clientVerified = (clientProfile?.verificationTier ?? 0) >= 2;

          const lat = job.location?.lat ?? userLocation.lat;
          const lng = job.location?.lng ?? userLocation.lng;
          const distance = calculateDistance(userLocation.lat, userLocation.lng, lat, lng);
          const city = job.location?.city || job.location?.address || 'Nearby';

          // Determine if Remote
          const isRemote =
            job.title.toLowerCase().includes('remote') ||
            job.title.toLowerCase().includes('online') ||
            job.title.toLowerCase().includes('wfh') ||
            job.description.toLowerCase().includes('remote') ||
            job.description.toLowerCase().includes('online') ||
            job.skillsRequired?.some(
              (s) => s.toLowerCase().includes('remote') || s.toLowerCase().includes('online'),
            );

          // Posted date
          const postedAtDate =
            job.postedAt instanceof Date
              ? job.postedAt
              : (job.postedAt as any)?.toDate
                ? (job.postedAt as any).toDate()
                : new Date(job.postedAt || Date.now());

          // Popularity = real engagement: applications weigh 3× a view.
          const popularityScore =
            (job.applicantsCount ?? 0) * 3 + (job.viewsCount ?? 0);
          // Urgent = the hirer flagged it (emergency / urgent), not mere recency.
          const isUrgent =
            job.isEmergency === true ||
            job.urgency === 'urgent' ||
            job.urgency === 'emergency';
          // Quick gig = short/same-day duration (real field, not a title keyword).
          const durationLower = (job.duration ?? '').toLowerCase();
          const isQuickGig =
            /hour|same[- ]day|today|half[- ]day/.test(durationLower) ||
            /\b1\s*day\b/.test(durationLower) ||
            /\bone day\b/.test(durationLower);

          return {
            id: job.id,
            type: 'job' as const,
            title: job.title,
            description: job.description,
            skills: job.skillsRequired || [],
            distance,
            budgetMin: job.budget?.min,
            budgetMax: job.budget?.max,
            budgetType: job.budget?.type,
            posterId: job.hirerId,
            posterName: clientName,
            posterPhoto: clientPhoto,
            posterRating: clientRating,
            posterVerified: clientVerified,
            city,
            isRemote,
            postedAtDate,
            reviewCount: clientProfile?.reviewCount ?? 0,
            popularityScore,
            isUrgent,
            isQuickGig,
            rawJob: job,
          };
        })
        .filter((item) => !passedUserIds.has(item.posterId));
    }
  }, [isClient, offerings, jobs, profileModels, userLocation, passedUserIds]);

  // Interactive filtering and sorting logic
  const feedItems = useMemo(() => {
    let list = [...rawFeedItems];

    // 1. Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.posterName.toLowerCase().includes(q) ||
          item.skills.some((s) => s.toLowerCase().includes(q)),
      );
    }

    // 2. Filter by Quick Filters
    if (selectedFilter) {
      const now = new Date();
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

      switch (selectedFilter) {
        case 'posted-recently':
          list = list.filter((item) => item.postedAtDate >= threeDaysAgo);
          break;
        case 'popular':
          // Real engagement only (applications + views). Empty until there's
          // activity — honest rather than faked with ratings.
          list = list.filter((item) => (item.popularityScore ?? 0) > 0);
          break;
        case 'near-me':
          list = list.filter((item) => item.distance <= 10); // Within 10km
          break;
        case 'budget-friendly':
          list = list.filter((item) => {
            if (item.type === 'offering') {
              return item.rate && item.rate <= 300; // ₱300/hr or less
            } else {
              return item.budgetMax && item.budgetMax <= 5000; // ₱5000 or less
            }
          });
          break;
        case 'quick-gigs':
          // Short / same-day jobs by real duration field.
          list = list.filter((item) => item.isQuickGig);
          break;
        case 'top-rated':
          // Genuine rating filter — requires at least one real review.
          list = list.filter(
            (item) => (item.reviewCount ?? 0) >= 1 && item.posterRating >= 4.5,
          );
          break;
        case 'urgent':
          // Hirer-flagged emergency/urgent jobs (not recency).
          list = list.filter((item) => item.isUrgent);
          break;
        case 'remote-only':
          list = list.filter((item) => item.isRemote);
          break;
      }
    }

    // 3. Filter by Active Tab
    if (activeTab === 'for-you' && currentUser) {
      const mySkills = currentUser.skills || [];
      if (mySkills.length > 0) {
        list = list.filter((item) =>
          item.skills.some((s) =>
            mySkills.some((mySkill) => mySkill.toLowerCase() === s.toLowerCase()),
          ),
        );
      } else {
        list = [];
      }
    }

    // 4. Apply Sorting
    switch (sortBy) {
      case 'recent':
        list.sort((a, b) => b.postedAtDate.getTime() - a.postedAtDate.getTime());
        break;
      case 'price-low':
        list.sort((a, b) => {
          const aPrice = a.type === 'offering' ? a.rate || 0 : a.budgetMin || 0;
          const bPrice = b.type === 'offering' ? b.rate || 0 : b.budgetMin || 0;
          return aPrice - bPrice;
        });
        break;
      case 'price-high':
        list.sort((a, b) => {
          const aPrice = a.type === 'offering' ? a.rate || 0 : a.budgetMax || a.budgetMin || 0;
          const bPrice = b.type === 'offering' ? b.rate || 0 : b.budgetMax || b.budgetMin || 0;
          return bPrice - aPrice;
        });
        break;
      case 'distance':
        list.sort((a, b) => a.distance - b.distance);
        break;
      case 'rating':
        list.sort((a, b) => (b.posterRating || 0) - (a.posterRating || 0));
        break;
    }

    // Filter-specific default ordering (only when the user hasn't picked an
    // explicit sort): Popular → most engaged first, Top-rated → highest rating.
    if (sortBy === 'recent') {
      if (selectedFilter === 'popular') {
        list.sort((a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0));
      } else if (selectedFilter === 'top-rated') {
        list.sort((a, b) => (b.posterRating || 0) - (a.posterRating || 0));
      }
    }

    return list;
  }, [rawFeedItems, searchQuery, selectedFilter, activeTab, currentUser, sortBy]);

  // Handle Swipe matching + Firestore action
  const handleExpressInterest = async (item: FeedItemData) => {
    if (isGuest || browseOnlyMode) {
      onRequireCompleteProfile?.();
      return;
    }
    if (!currentUser) return;
    if (item.type === 'job' && item.posterId === currentUser.id) {
      onViewOwnJob?.(item.id);
      return;
    }

    setActionLoading(item.id);
    try {
      // 1. Record Swipe (Like) in matching engine
      const swipeRes = await recordSwipe(currentUser.id, item.posterId, 'like', 'worker');

      // 2. Perform Firestore specific interest creation
      if (item.type === 'offering') {
        await recordSkillOfferingInterest(item.id, currentUser.id, currentUser.name);
        setMyInterestedOfferingIds((prev) => {
          const next = new Set(prev);
          next.add(item.id);
          return next;
        });
        successToast('Interest Sent!', `We notified ${item.posterName} that you are interested.`);
      } else {
        await applyToJob(
          item.id,
          currentUser.id,
          `Hi, I am interested in your job posting: "${item.title}". Let's discuss!`,
        );
        setMyAppliedJobIds((prev) => {
          const next = new Set(prev);
          next.add(item.id);
          return next;
        });
        successToast('Applied!', `Your application has been sent to ${item.posterName}.`);
      }

      // 3. Handle mutual match celebration
      if (swipeRes.isMatch) {
        const posterProfile = profileModels[item.posterId] || {
          id: item.posterId,
          name: item.posterName,
          photoURL: item.posterPhoto || '',
          skills: item.skills,
        };
        onMatchDetected?.(posterProfile as UserProfile);
        setIsDetailOpen(false);
      }
    } catch (err: unknown) {
      console.error('Action failed:', err);
      if (isApplicationLimitError(err)) {
        errorToast('Daily limit reached', err.message);
        onRequirePremium?.();
      } else {
        errorToast(
          'Action Failed',
          err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        );
      }
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-bg p-8 font-body">
        <Loader2 className="mb-2 h-10 w-10 animate-spin text-d60" />
        <p className="font-body text-sm text-i2">{t('feed.loading')}</p>
      </div>
    );
  }

  const sortOptions = [
    { label: t('feed.sortRecent'), value: 'recent' as const },
    { label: t('feed.sortPriceLow'), value: 'price-low' as const },
    { label: t('feed.sortPriceHigh'), value: 'price-high' as const },
    { label: t('feed.sortNear'), value: 'distance' as const },
    { label: t('feed.sortRated'), value: 'rating' as const },
  ];
  const locale = language === 'tl' ? 'fil-PH' : 'en-PH';
  const activeFilterDef = QUICK_FILTERS.find((f) => f.id === selectedFilter);
  const activeSortLabel =
    sortOptions.find((o) => o.value === sortBy)?.label ?? t('feed.sortRecent');
  const filterBadgeCount = (selectedFilter ? 1 : 0) + (sortBy !== 'recent' ? 1 : 0);

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-bg font-body">
      <div className="z-20 flex-shrink-0 border-b border-line bg-wh">
        <div className="flex items-start gap-3 px-4 pb-2 pt-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-brand text-[17px] font-extrabold tracking-tight text-i0">
              {isClient ? t('feed.titleOffers') : t('feed.titleJobs')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-label={t('feed.toggleFilters')}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              filtersOpen || filterBadgeCount > 0
                ? 'border-d60 bg-d5 text-d60'
                : 'border-line bg-bg text-i1',
            )}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            <span>{t('feed.filters')}</span>
            {filterBadgeCount > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-d60 px-1.5 font-body text-[10px] font-bold text-wh">
                {filterBadgeCount}
              </span>
            ) : (
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  filtersOpen ? 'rotate-180' : '',
                )}
                aria-hidden
              />
            )}
          </button>
        </div>

        <div className="relative px-4 pb-2.5">
          <div className="relative flex h-12 items-center">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-i3" />
            <input
              type="text"
              placeholder={isClient ? t('feed.searchOffers') : t('feed.searchJobs')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setActiveSearchFocus(true)}
              onBlur={() => setTimeout(() => setActiveSearchFocus(false), 200)}
              className="h-full w-full rounded-xl border-2 border-line bg-wh pl-10 pr-10 font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t('feed.clearSearch')}
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-i2 hover:bg-d5"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {activeSearchFocus && searchSuggestions.length > 0 ? (
            <div className="absolute left-4 right-4 top-full z-[130] mt-1.5 overflow-hidden rounded-[20px] border border-line bg-wh shadow-xl">
              {searchSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onMouseDown={() => {
                    setSearchQuery(suggestion);
                    setActiveSearchFocus(false);
                  }}
                  className="flex w-full items-center gap-2 border-b border-line/30 px-4 py-2.5 text-left font-body text-sm text-i1 transition-colors last:border-b-0 hover:bg-d5"
                >
                  <Search className="h-3.5 w-3.5 text-i3" />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex gap-1 px-4 pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('for-you')}
            className={cn(
              'relative min-h-10 flex-1 rounded-xl px-2 font-brand text-xs font-extrabold uppercase tracking-wider transition-colors',
              activeTab === 'for-you' ? 'bg-d5 text-d60' : 'text-i2 hover:bg-bg',
            )}
          >
            {t('feed.tabForYou')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={cn(
              'relative min-h-10 flex-1 rounded-xl px-2 font-brand text-xs font-extrabold uppercase tracking-wider transition-colors',
              activeTab === 'all' ? 'bg-d5 text-d60' : 'text-i2 hover:bg-bg',
            )}
          >
            {isClient ? t('feed.tabAllOffers') : t('feed.tabAllJobs')}
          </button>
        </div>

        {!filtersOpen && filterBadgeCount > 0 ? (
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="mx-4 mb-2.5 flex min-h-10 w-[calc(100%-2rem)] items-center gap-2 rounded-full border border-d30 bg-d5/60 px-3.5 text-left"
          >
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-d60" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-body text-xs font-semibold text-d70">
              {[activeFilterDef ? t(activeFilterDef.labelKey) : null, activeSortLabel]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <span className="shrink-0 font-body text-[11px] font-bold text-d60">
              {t('feed.editFilters')}
            </span>
          </button>
        ) : null}

        <AnimatePresence initial={false}>
          {filtersOpen ? (
            <motion.div
              key="filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-line/50"
            >
              <div className="flex gap-3 overflow-x-auto px-4 py-3 scrollbar-hide">
                {QUICK_FILTERS.map((filter) => {
                  const isActive = selectedFilter === filter.id;
                  const Icon = filter.icon;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => handleFilterClick(filter.id)}
                      className="group flex flex-shrink-0 cursor-pointer flex-col items-center gap-1.5 transition-transform active:scale-95"
                    >
                      <div
                        className={cn(
                          'flex h-11 w-11 items-center justify-center rounded-full border-2 border-transparent shadow-sm transition-all',
                          filter.bg,
                          filter.text,
                          isActive ? `${filter.activeBorder} scale-105 shadow-md` : '',
                        )}
                      >
                        <Icon size={17} strokeWidth={2.5} aria-hidden />
                      </div>
                      <span
                        className={cn(
                          'font-body text-[10px] transition-colors',
                          isActive ? 'font-bold text-i0' : 'font-medium text-i2',
                        )}
                      >
                        {t(filter.labelKey)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto px-4 pb-2 scrollbar-hide">
                <div className="mr-1 flex flex-shrink-0 items-center gap-1.5">
                  <ArrowUpDown className="h-3.5 w-3.5 text-i3" aria-hidden />
                  <span className="font-body text-[10px] font-bold uppercase tracking-wide text-i2">
                    {t('feed.sort')}
                  </span>
                </div>
                {sortOptions.map((option) => (
                  <motion.button
                    key={option.value}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSortClick(option.value)}
                    className={cn(
                      'flex-shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 font-body text-xs font-bold transition-all',
                      sortBy === option.value
                        ? 'bg-d60 text-wh shadow-sm'
                        : 'border border-line bg-bg text-i2 hover:border-d60/30 hover:bg-d5',
                    )}
                  >
                    {option.label}
                  </motion.button>
                ))}
              </div>

              <div className="px-4 pb-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-bg font-body text-sm font-bold text-i1 transition-colors hover:bg-d5"
                >
                  <ChevronDown className="h-4 w-4 rotate-180" aria-hidden />
                  {t('feed.hideFilters')}
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 pb-28">
        {feedItems.length === 0 ? (
          <EmptyPanel
            icon={Briefcase}
            title={activeTab === 'for-you' ? t('feed.emptyForYouTitle') : t('feed.emptyAllTitle')}
            description={
              activeTab === 'for-you'
                ? (currentUser?.skills || []).length > 0
                  ? t('feed.emptyForYouDescSkills')
                  : t('feed.emptyForYouDescNoSkills')
                : isClient
                  ? t('feed.emptyAllDescOffers')
                  : t('feed.emptyAllDescJobs')
            }
          />
        ) : (
          feedItems.map((item, idx) => {
            const isOwnJob =
              !isClient &&
              item.type === 'job' &&
              Boolean(currentUser?.id) &&
              item.posterId === currentUser?.id;
            const isInterested = isClient
              ? myInterestedOfferingIds.has(item.id)
              : myAppliedJobIds.has(item.id);
            const posterRating = item.posterRating ?? 0;

            let rateText = '';
            let rateSuffix = '';
            if (item.type === 'offering') {
              if (item.rateType === 'negotiable') {
                rateText = t('feed.nego');
              } else if (item.rate) {
                rateText = formatPHP(item.rate);
                rateSuffix =
                  item.rateType === 'hourly'
                    ? t('feed.perHour')
                    : item.rateType === 'daily'
                      ? t('feed.perDay')
                      : '';
                if (item.isNegotiable) rateSuffix += ` · ${t('feed.nego').toLowerCase()}`;
              }
            } else {
              if (item.budgetMin && item.budgetMax) {
                rateText = `${formatPHP(item.budgetMin)}–${formatPHP(item.budgetMax)}`;
              } else if (item.budgetMin) {
                rateText = formatPHP(item.budgetMin);
              } else {
                rateText = t('feed.nego');
              }
              rateSuffix =
                item.budgetType === 'hourly'
                  ? t('feed.perHour')
                  : item.budgetType === 'daily'
                    ? t('feed.perDay')
                    : t('feed.perProject');
            }

            const postedLabel = item.postedAtDate
              ? item.postedAtDate.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
              : '—';

            return (
              <div key={item.id} className="relative">
              <motion.div
                role="button"
                tabIndex={0}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.3), duration: 0.2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  if (isOwnJob && onViewOwnJob) {
                    onViewOwnJob(item.id);
                    return;
                  }
                  setSelectedItem(item);
                  setIsDetailOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isOwnJob && onViewOwnJob) {
                      onViewOwnJob(item.id);
                    } else {
                      setSelectedItem(item);
                      setIsDetailOpen(true);
                    }
                  }
                }}
                className={cn(
                  'relative flex w-full cursor-pointer flex-col gap-3 overflow-hidden rounded-[28px] border bg-wh p-4 text-left shadow-sm transition-colors hover:bg-d5/30 active:bg-d5 focus:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                  isOwnJob ? 'border-a30' : 'border-line',
                )}
              >
                {isOwnJob ? (
                  <span className="absolute right-3 top-3 rounded-full bg-a10 px-2 py-0.5 font-body text-[10px] font-extrabold uppercase tracking-wide text-a60">
                    {t('feed.yourPost')}
                  </span>
                ) : null}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar
                      src={item.posterPhoto}
                      name={item.posterName}
                      size={36}
                      verified={item.posterVerified}
                      className="rounded-full border border-line/30"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-body text-xs font-semibold text-i2">
                        {item.posterName}
                      </span>
                      {posterRating > 0 ? (
                        <div className="mt-0.5 flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5 fill-g50 text-g50" aria-hidden />
                          <span className="font-body text-[10px] font-bold text-i1">
                            {posterRating.toFixed(1)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {rateText ? (
                      <div className="whitespace-nowrap rounded-xl bg-g10 px-3 py-1 font-brand text-base font-extrabold text-g60">
                        {rateText}
                        <span className="ml-0.5 font-body text-[10px] font-bold text-g60/80">
                          {rateSuffix}
                        </span>
                      </div>
                    ) : null}
                    {item.type === 'job' && item.rawJob && !isOwnJob ? (
                      <SaveButton
                        target={{ kind: 'job', job: item.rawJob }}
                        variant="plain"
                        size="sm"
                      />
                    ) : null}
                  </div>
                </div>

                <h4 className="truncate font-brand text-[17px] font-extrabold leading-snug tracking-tight text-i0">
                  {item.title}
                </h4>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line/40 pt-3">
                  <div className="flex min-w-0 items-center gap-2 text-i2">
                    <Clock size={14} className="flex-shrink-0 text-i3" aria-hidden />
                    <span className="truncate font-body text-xs font-medium">{postedLabel}</span>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-i2">
                    <Briefcase size={14} className="flex-shrink-0 text-i3" aria-hidden />
                    <span className="truncate font-body text-xs font-medium">
                      {item.skills?.[0] || t('feed.general')}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-i2">
                    <Laptop size={14} className="flex-shrink-0 text-i3" aria-hidden />
                    <span className="truncate font-body text-xs font-medium uppercase">
                      {item.isRemote ? t('feed.remote') : t('feed.onSite')}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-i2">
                    <MapPin size={14} className="flex-shrink-0 text-i3" aria-hidden />
                    <span className="truncate font-body text-xs font-medium">
                      {item.city || t('feed.nearby')}
                    </span>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {item.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="whitespace-nowrap rounded-full bg-d5 px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-d60"
                      >
                        {skill}
                      </span>
                    ))}
                    {item.skills.length > 3 ? (
                      <span className="font-body text-[10px] font-bold text-i3">
                        +{item.skills.length - 3}
                      </span>
                    ) : null}
                  </div>
                  {isOwnJob ? (
                    <span className="inline-flex items-center gap-1 font-body text-xs font-bold text-a60">
                      {t('feed.viewApplications')}
                    </span>
                  ) : isInterested ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-pos/30 bg-pos/10 px-2.5 py-1 font-body text-[11px] font-bold text-pos">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {isClient ? t('feed.interested') : t('feed.applied')}
                    </span>
                  ) : (
                    <span className="font-body text-xs font-bold text-d60">{t('feed.viewDetails')}</span>
                  )}
                </div>
              </motion.div>
              </div>
            );
          })
        )}
      </div>

      {/* Details Sheet Modal */}
      {selectedItem && (
        <FeedDetailModal
          isOpen={isDetailOpen}
          onClose={() => {
            setIsDetailOpen(false);
            setSelectedItem(null);
          }}
          item={selectedItem}
          isOwnPost={
            selectedItem.type === 'job' &&
            Boolean(currentUser?.id) &&
            selectedItem.posterId === currentUser?.id
          }
          hasExpressedInterest={
            selectedItem.type === 'offering'
              ? myInterestedOfferingIds.has(selectedItem.id)
              : myAppliedJobIds.has(selectedItem.id)
          }
          isGuest={isGuest}
          isActionLoading={actionLoading === selectedItem.id}
          onAction={() => handleExpressInterest(selectedItem)}
          onViewOwnPost={
            onViewOwnJob
              ? () => {
                  setIsDetailOpen(false);
                  setSelectedItem(null);
                  onViewOwnJob(selectedItem.id);
                }
              : undefined
          }
        />
      )}
    </div>
  );
};
export default FeedView;
