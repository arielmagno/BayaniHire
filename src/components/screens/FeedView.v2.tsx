import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  MapPin,
  Star,
  CheckCircle2,
  Loader2,
  Search,
  X,
  Clock,
  Flame,
  Monitor,
  Laptop,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';

import { calculateDistance } from '../../lib/matchingAlgorithm';
import { recordSwipe, getPassedUserIds } from '../../lib/matchingAPI';
import {
  getAllActiveSkillOfferings,
  getClientInterestedOfferingIds,
  recordSkillOfferingInterest,
} from '../../lib/skillOfferingAPI';
import { getAllActiveJobs, getWorkerAppliedJobIds, applyToJob } from '../../lib/jobAPI';
import { getSkillSuggestions } from '../../constants/skillsCatalog';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, useSuccessToast, useErrorToast } from '../ui';
import { FeedDetailModal, FeedItemData } from './FeedDetailModal';
import type { UserProfile, SkillOffering, JobPosting } from '../../types/matching';

interface FeedViewProps {
  currentUser: UserProfile | null;
  profileModels?: Record<string, UserProfile>;
  userLocation: { lat: number; lng: number };
  onRequireCompleteProfile?: () => void;
  onMatchDetected?: (matchedProfile: UserProfile) => void;
  browseOnlyMode?: boolean;
}

const CIRCLE_CATEGORIES = [
  { id: 'featured', label: 'Featured', icon: Star, bg: 'bg-[#EBF9F7]', text: 'text-d60', activeBorder: 'border-d60' },
  { id: 'limited-time', label: 'Limited-Time', icon: Clock, bg: 'bg-[#E8F0FE]', text: 'text-blue-500', activeBorder: 'border-blue-500' },
  { id: 'popular', label: 'Popular', icon: Flame, bg: 'bg-[#FFEBEB]', text: 'text-[#FF5F1F]', activeBorder: 'border-[#FF5F1F]' },
  { id: 'remote', label: 'Remote', icon: Monitor, bg: 'bg-[#F3E8FF]', text: 'text-[#9333EA]', activeBorder: 'border-[#9333EA]' },
];

export const FeedView: React.FC<FeedViewProps> = ({
  currentUser,
  profileModels = {},
  userLocation,
  onRequireCompleteProfile,
  onMatchDetected,
  browseOnlyMode = false,
}) => {
  const [offerings, setOfferings] = useState<SkillOffering[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // States for search and interactive filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchFocus, setActiveSearchFocus] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'for-you' | 'all'>('for-you');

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

  const handleCategoryClick = (categoryId: string) => {
    if (selectedCategory === categoryId) {
      setSelectedCategory(null);
    } else {
      setSelectedCategory(categoryId);
    }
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
          const city = workerProfile?.location?.city || workerProfile?.location?.address || 'Nearby';

          // Determine if Remote
          const isRemote =
            offering.title.toLowerCase().includes('remote') ||
            offering.title.toLowerCase().includes('online') ||
            offering.title.toLowerCase().includes('wfh') ||
            offering.description.toLowerCase().includes('remote') ||
            offering.description.toLowerCase().includes('online') ||
            offering.skills?.some(
              (s) => s.toLowerCase().includes('remote') || s.toLowerCase().includes('online')
            );

          // Posted date
          const postedAtDate = offering.postedAt instanceof Date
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
              (s) => s.toLowerCase().includes('remote') || s.toLowerCase().includes('online')
            );

          // Posted date
          const postedAtDate = job.postedAt instanceof Date
            ? job.postedAt
            : (job.postedAt as any)?.toDate
              ? (job.postedAt as any).toDate()
              : new Date(job.postedAt || Date.now());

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
          };
        })
        .filter((item) => !passedUserIds.has(item.posterId));
    }
  }, [isClient, offerings, jobs, profileModels, userLocation, passedUserIds]);

  // Interactive filtering logic based on Search, Circular Categories, and Tabs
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
          item.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    // 2. Filter by Circular Categories
    if (selectedCategory) {
      if (selectedCategory === 'featured') {
        list = list.filter((item) => item.posterRating >= 4.0 || item.posterVerified);
      } else if (selectedCategory === 'limited-time') {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 30);
        list = list.filter((item) => item.postedAtDate >= cutoff);
      } else if (selectedCategory === 'popular') {
        list = list.filter((item) => item.posterRating >= 4.5);
      } else if (selectedCategory === 'remote') {
        list = list.filter((item) => item.isRemote);
      }
    }

    // 3. Filter by Active Tab
    if (activeTab === 'for-you' && currentUser) {
      const mySkills = currentUser.skills || [];
      if (mySkills.length > 0) {
        list = list.filter((item) =>
          item.skills.some((s) =>
            mySkills.some((mySkill) => mySkill.toLowerCase() === s.toLowerCase())
          )
        );
      } else {
        list = [];
      }
    }

    // Sort by distance as default
    return list.sort((a, b) => a.distance - b.distance);
  }, [rawFeedItems, searchQuery, selectedCategory, activeTab, currentUser]);

  // Handle Swipe matching + Firestore action
  const handleExpressInterest = async (item: FeedItemData) => {
    if (isGuest || browseOnlyMode) {
      onRequireCompleteProfile?.();
      return;
    }
    if (!currentUser) return;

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
          `Hi, I am interested in your job posting: "${item.title}". Let's discuss!`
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
    } catch (err: any) {
      console.error('Action failed:', err);
      errorToast('Action Failed', err.message || 'Something went wrong. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-bg">
        <Loader2 className="w-10 h-10 text-d60 animate-spin mb-2" />
        <p className="font-body text-sm text-i2">Loading listings near you...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-bg">
      {/* Feed Page Header */}
      <div className="flex-shrink-0 bg-wh px-4 pt-3.5 pb-3 border-b border-line shadow-xs z-20">
        {/* Search Input */}
        <div className="relative">
          <div className="relative h-11 flex items-center">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-i3 pointer-events-none" />
            <input
              type="text"
              placeholder={
                isClient
                  ? 'Search worker service offerings...'
                  : 'Search job postings...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setActiveSearchFocus(true)}
              onBlur={() => setTimeout(() => setActiveSearchFocus(false), 200)}
              className="w-full h-full pl-10 pr-10 bg-i0/5 border border-transparent shadow-inner rounded-full font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:bg-wh focus:border-line focus:ring-1 focus:ring-line transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-i3/25 hover:bg-i3/45 flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3 text-i1" />
              </button>
            )}
          </div>

          {/* Search suggestions */}
          {activeSearchFocus && searchSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-[130] bg-wh border border-line rounded-2xl shadow-xl mt-1.5 overflow-hidden">
              {searchSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onMouseDown={() => {
                    setSearchQuery(suggestion);
                    setActiveSearchFocus(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-xs text-i1 flex items-center gap-2 transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-i3" />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Circular Categories List */}
        <div className="flex gap-4 overflow-x-auto scrollbar-hide py-3 mt-2 px-1">
          {CIRCLE_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className="flex-shrink-0 flex flex-col items-center gap-1.5 active:scale-95 transition-transform group cursor-pointer"
              >
                <div
                  className={cn(
                    'w-12 h-12 rounded-full flex items-center justify-center shadow-xs transition-all border-2 border-transparent',
                    cat.bg,
                    cat.text,
                    isActive ? cat.activeBorder + ' scale-105 shadow-md border-current' : 'group-hover:scale-102'
                  )}
                >
                  <Icon size={20} strokeWidth={2.2} />
                </div>
                <span
                  className={cn(
                    'font-body text-[10px] transition-colors',
                    isActive ? 'font-bold text-i0' : 'font-medium text-i2'
                  )}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex border-b border-line/50 mt-2">
          <button
            type="button"
            onClick={() => setActiveTab('for-you')}
            className="flex-1 py-2.5 font-brand text-sm relative text-center transition-colors cursor-pointer"
          >
            <span className={cn(
              'font-extrabold text-xs tracking-wider uppercase',
              activeTab === 'for-you' ? 'text-d60' : 'text-i2'
            )}>
              For You
            </span>
            {activeTab === 'for-you' && (
              <motion.div
                layoutId="activeFeedTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="flex-1 py-2.5 font-brand text-sm relative text-center transition-colors cursor-pointer"
          >
            <span className={cn(
              'font-extrabold text-xs tracking-wider uppercase',
              activeTab === 'all' ? 'text-d60' : 'text-i2'
            )}>
              {isClient ? 'All Offerings' : 'All Jobs'}
            </span>
            {activeTab === 'all' && (
              <motion.div
                layoutId="activeFeedTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
          </button>
        </div>
      </div>

      {/* Main List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-28">
        {feedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center px-6 py-16">
            <div className="w-20 h-20 bg-d10 rounded-full flex items-center justify-center mb-5">
              <Briefcase className="w-10 h-10 text-d60" />
            </div>
            <h3 className="font-brand text-lg font-bold text-i0 mb-1.5">
              {activeTab === 'for-you' ? 'No Matching Gigs' : 'No listings found'}
            </h3>
            <p className="font-body text-sm text-i2 max-w-xs leading-relaxed">
              {activeTab === 'for-you'
                ? (currentUser?.skills || []).length > 0
                  ? 'No matching gigs found for your skills yet. Try adding more skills in your Profile Settings to see customized recommendations!'
                  : 'Set up your skills in your Profile Settings to get personalized job recommendations!'
                : `There are no active ${isClient ? 'service offerings' : 'job postings'} matching your criteria in this view.`}
            </p>
          </div>
        ) : (
          feedItems.map((item, idx) => {
            const isInterested = isClient
              ? myInterestedOfferingIds.has(item.id)
              : myAppliedJobIds.has(item.id);

            const posterRating = item.posterRating ?? 0;

            // Format rate text
            let rateText = '';
            let rateSuffix = '';
            if (item.type === 'offering') {
              if (item.rateType === 'negotiable') {
                rateText = 'Nego';
              } else if (item.rate) {
                rateText = formatPHP(item.rate);
                rateSuffix = item.rateType === 'hourly' ? '/hr' : item.rateType === 'daily' ? '/day' : '';
                if (item.isNegotiable) rateSuffix += ' · nego';
              }
            } else {
              if (item.budgetMin && item.budgetMax) {
                rateText = `${formatPHP(item.budgetMin)}–${formatPHP(item.budgetMax)}`;
              } else if (item.budgetMin) {
                rateText = formatPHP(item.budgetMin);
              } else {
                rateText = 'Nego';
              }
              rateSuffix = item.budgetType === 'hourly' ? '/hr' : item.budgetType === 'daily' ? '/day' : '/project';
            }

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.3), duration: 0.2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  setSelectedItem(item);
                  setIsDetailOpen(true);
                }}
                className="bg-wh rounded-[28px] shadow-[0_4px_16px_rgba(8,87,77,0.06)] border border-line p-5 transition-all hover:shadow-[0_8px_24px_rgba(8,87,77,0.1)] active:shadow-sm cursor-pointer flex flex-col gap-3.5 relative overflow-hidden"
              >
                {/* Header Row: Avatar, Name, Rating + Rate Highlight */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={item.posterPhoto}
                      name={item.posterName}
                      size={36}
                      verified={item.posterVerified}
                      className="rounded-full border border-line/30"
                    />
                    <div className="min-w-0 flex flex-col">
                      <span className="font-body font-semibold text-xs text-i2 truncate">
                        {item.posterName}
                      </span>
                      {posterRating > 0 && (
                        <div className="flex items-center gap-0.5 mt-0.5">
                          <Star className="w-2.5 h-2.5 fill-g50 text-g50" />
                          <span className="font-body font-bold text-[9px] text-i1">
                            {posterRating.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {rateText && (
                    <div className="font-brand font-black text-base text-d60 whitespace-nowrap bg-d5 px-3 py-1 rounded-xl">
                      {rateText}
                      <span className="text-[10px] font-body font-bold text-d70/80 ml-0.5">
                        {rateSuffix}
                      </span>
                    </div>
                  )}
                </div>

                {/* Title */}
                <div>
                  <h4 className="font-brand font-extrabold text-base text-i0 leading-snug truncate">
                    {item.title}
                  </h4>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-0.5 border-t border-b border-line/40 py-3">
                  {/* Date */}
                  <div className="flex items-center gap-2 text-i2 min-w-0">
                    <Clock size={14} className="text-i3 flex-shrink-0" />
                    <span className="font-body text-xs text-i2 truncate font-medium">
                      {item.postedAtDate ? item.postedAtDate.toISOString().split('T')[0] : '2026-03-01'}
                    </span>
                  </div>

                  {/* Category */}
                  <div className="flex items-center gap-2 text-i2 min-w-0">
                    <Briefcase size={14} className="text-i3 flex-shrink-0" />
                    <span className="font-body text-xs text-i2 truncate font-medium">
                      {item.skills[0] || 'Services'}
                    </span>
                  </div>

                  {/* Work Mode */}
                  <div className="flex items-center gap-2 text-i2 min-w-0">
                    <Laptop size={14} className="text-i3 flex-shrink-0" />
                    <span className="font-body text-xs text-i2 truncate font-bold text-d60">
                      {item.isRemote ? 'REMOTE' : 'ON-SITE'}
                    </span>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-2 text-i2 min-w-0">
                    <MapPin size={14} className="text-i3 flex-shrink-0" />
                    <span className="font-body text-xs text-i2 truncate font-medium">
                      {item.city}
                    </span>
                  </div>
                </div>

                {/* Skill badges + Action status */}
                <div className="flex items-center justify-between gap-2 mt-1">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    {item.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="text-[9px] font-brand font-black px-2 py-0.5 rounded bg-d5 border border-d30/20 text-d70 tracking-wider uppercase whitespace-nowrap"
                      >
                        {skill}
                      </span>
                    ))}
                    {item.skills.length > 3 && (
                      <span className="text-[10px] font-bold text-i3 font-body">
                        +{item.skills.length - 3}
                      </span>
                    )}
                  </div>

                  <div>
                    {isInterested ? (
                      <div className="flex items-center gap-1 px-2.5 py-1 bg-pos/10 border border-pos/25 text-pos rounded-lg text-[10px] font-brand font-black">
                        <CheckCircle2 size={10} className="fill-pos text-white" />
                        <span>{isClient ? 'Sent' : 'Applied'}</span>
                      </div>
                    ) : (
                      <span className="text-xs font-brand font-bold text-d60 flex items-center gap-1 hover:underline">
                        View details →
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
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
          hasExpressedInterest={
            selectedItem.type === 'offering'
              ? myInterestedOfferingIds.has(selectedItem.id)
              : myAppliedJobIds.has(selectedItem.id)
          }
          isGuest={isGuest}
          isActionLoading={actionLoading === selectedItem.id}
          onAction={() => handleExpressInterest(selectedItem)}
        />
      )}
    </div>
  );
};
export default FeedView;
