import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapIcon,
  Grid3x3,
  Filter,
  MapPin,
  Star,
  Search,
  X,
  ChevronDown,
  SlidersHorizontal,
  DollarSign,
  Zap,
} from 'lucide-react';
import { GrabBtn, StatsCard } from '../ui/GrabUI';
import { Avatar, VerificationBadge } from '../ui';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { UserProfile } from '../../types/matching';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { resolveBrowseRole, browseRoleLabel } from '../../lib/browseProfileRole';
import { formatPHP } from '../../lib/utils';
import { LeafletMap } from './LeafletMap';

interface CommunityDashboardV2Props {
  profiles: UserProfile[];
  currentUser: UserProfile;
  onProfileClick: (profileId: string) => void;
  onUpgrade: () => void;
  onBack?: () => void;
  /** Quick sheet only; full profile / modal opens after setup */
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  isGuest?: boolean;
  onGuestRestrict?: () => void;
}

type ProfileWithDistance = UserProfile & { distance: number };

type ViewMode = 'grid' | 'map';
type SortMode = 'nearest' | 'rating' | 'price';

interface Filters {
  skills: string[];
  maxDistance: number;
  minRating: number;
  maxPrice: number;
  availableOnly: boolean;
  verifiedOnly: boolean;
  sortBy: SortMode;
  role: 'all' | 'freelancer' | 'hiring-manager';
}

export const CommunityDashboardV2: React.FC<CommunityDashboardV2Props> = ({
  profiles,
  currentUser,
  onProfileClick,
  onUpgrade,
  onBack,
  browseOnlyMode = false,
  onRequireCompleteProfile,
  isGuest = false,
  onGuestRestrict,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [quickViewProfile, setQuickViewProfile] = useState<ProfileWithDistance | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({
    skills: [],
    maxDistance: 25,
    minRating: 0,
    maxPrice: 10000,
    availableOnly: false,
    verifiedOnly: false,
    sortBy: 'nearest',
    role: 'all',
  });

  // Get all unique skills
  const allSkills = useMemo(() => {
    const skillSet = new Set<string>();
    profiles.forEach((p) => p.skills.forEach((s) => skillSet.add(s)));
    return Array.from(skillSet).sort().slice(0, 20);
  }, [profiles]);

  const isAvailableNow = (p: UserProfile) =>
    p.isAvailable === true || p.availability?.availableNow === true;

  const isVerifiedProfile = (p: UserProfile) => (p.verificationTier ?? 0) >= 2;

  // Filter and sort profiles
  const filteredProfiles = useMemo((): ProfileWithDistance[] => {
    let filtered = profiles.map((profile) => ({
      ...profile,
      distance:
        currentUser?.location?.lat && profile?.location?.lat
          ? calculateDistance(
              currentUser.location.lat,
              currentUser.location.lng,
              profile.location.lat,
              profile.location.lng,
            )
          : 0,
    }));

    // Apply filters
    filtered = filtered.filter((profile) => {
      if (profile.distance > filters.maxDistance) return false;

      if (filters.skills.length > 0) {
        const hasMatchingSkill = filters.skills.some((skill) => profile.skills.includes(skill));
        if (!hasMatchingSkill) return false;
      }

      if (filters.minRating > 0 && (!profile.rating || profile.rating < filters.minRating)) {
        return false;
      }

      if (filters.maxPrice < 10000 && profile.hourlyRate && profile.hourlyRate > filters.maxPrice) {
        return false;
      }

      if (filters.availableOnly && !isAvailableNow(profile)) {
        return false;
      }

      if (filters.verifiedOnly && !isVerifiedProfile(profile)) {
        return false;
      }

      if (filters.role !== 'all') {
        const r = resolveBrowseRole(profile);
        if (r !== filters.role) return false;
      }

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const nameMatch = profile.name.toLowerCase().includes(query);
        const skillMatch = profile.skills.some((s) => s.toLowerCase().includes(query));
        if (!nameMatch && !skillMatch) return false;
      }

      return true;
    });

    // Sort
    if (filters.sortBy === 'nearest') {
      filtered.sort((a, b) => a.distance - b.distance);
    } else if (filters.sortBy === 'rating') {
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (filters.sortBy === 'price') {
      filtered.sort((a, b) => (a.hourlyRate || 0) - (b.hourlyRate || 0));
    }

    return filtered;
  }, [profiles, currentUser, filters, searchQuery]);

  const openProfile = (profileId: string) => {
    if (isGuest) {
      onGuestRestrict?.();
      return;
    }
    const row = filteredProfiles.find((p) => p.id === profileId);
    if (!row) return;
    if (browseOnlyMode) {
      setQuickViewProfile(row);
      return;
    }
    onProfileClick(profileId);
  };

  const toggleSkillFilter = (skill: string) => {
    setFilters((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  };

  const clearFilters = () => {
    setFilters({
      skills: [],
      maxDistance: 25,
      minRating: 0,
      maxPrice: 10000,
      availableOnly: false,
      verifiedOnly: false,
      sortBy: 'nearest',
      role: 'all',
    });
    setSearchQuery('');
  };

  const hasActiveFilters =
    filters.skills.length > 0 ||
    filters.maxDistance < 25 ||
    filters.minRating > 0 ||
    filters.maxPrice < 10000 ||
    filters.availableOnly ||
    filters.verifiedOnly ||
    filters.role !== 'all' ||
    filters.sortBy !== 'nearest' ||
    searchQuery.length > 0;

  return (
    <div data-presence="operational" className="h-screen flex flex-col bg-bg font-body text-i0">
      {/* Header */}
      <BrandScreenHeader
        subtitle={`Komunidad · ${filteredProfiles.length} sa paligid`}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Toggle filters"
            className="relative min-h-11 min-w-11 p-2 hover:bg-d5 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            <SlidersHorizontal className="w-5 h-5 text-i1" />
            {hasActiveFilters && (
              <div className="absolute top-1 right-1 w-2 h-2 bg-a50 rounded-full" />
            )}
          </button>
        }
      />

      {/* Search Bar */}
      <div className="px-5 pt-3 pb-2 bg-wh border-b border-line">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-i2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or skill..."
            className="w-full min-h-11 pl-10 pr-11 py-2.5 bg-bg border border-line rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 p-1 hover:bg-d5 rounded-full flex items-center justify-center"
            >
              <X className="w-4 h-4 text-i2" />
            </button>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="flex gap-2 p-1 bg-bg rounded-xl mt-3">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-colors ${
              viewMode === 'grid' ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:bg-d5'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-colors ${
              viewMode === 'map' ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:bg-d5'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            Map
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-wh border-b border-line overflow-hidden"
          >
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-brand font-semibold text-i0">Filters</h3>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-d60 font-medium hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-i1 mb-2">Profile type</label>
                <div className="flex gap-2">
                  {(
                    [
                      ['all', 'Lahat'],
                      ['freelancer', 'Workers'],
                      ['hiring-manager', 'Clients'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, role: value }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filters.role === value
                          ? 'bg-d60 text-wh'
                          : 'bg-d5 text-i1 hover:bg-d10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Skills */}
              <div>
                <label className="block text-sm font-medium text-i1 mb-2">Skills</label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {allSkills.map((skill) => (
                    <button
                      key={skill}
                      onClick={() => toggleSkillFilter(skill)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        filters.skills.includes(skill)
                          ? 'bg-d60 text-wh'
                          : 'bg-d5 text-d70 hover:bg-d10'
                      }`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              {/* Distance */}
              <div>
                <label className="block text-sm font-medium text-i1 mb-2">
                  Max Distance: {filters.maxDistance} km
                </label>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={filters.maxDistance}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, maxDistance: parseInt(e.target.value) }))
                  }
                  className="w-full accent-d60"
                />
              </div>

              {/* Min Rating */}
              <div>
                <label className="block text-sm font-medium text-i1 mb-2">Minimum Rating</label>
                <div className="flex gap-2">
                  {[0, 3, 4, 4.5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setFilters((prev) => ({ ...prev, minRating: rating }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filters.minRating === rating
                          ? 'bg-d60 text-wh'
                          : 'bg-d5 text-i1 hover:bg-d10'
                      }`}
                    >
                      {rating === 0 ? 'Any' : `${rating}+`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-i1 mb-2">Sort By</label>
                <div className="flex gap-2">
                  {[
                    { value: 'nearest', label: 'Nearest' },
                    { value: 'rating', label: 'Rating' },
                    { value: 'price', label: 'Price' },
                  ].map((sort) => (
                    <button
                      key={sort.value}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, sortBy: sort.value as SortMode }))
                      }
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filters.sortBy === sort.value
                          ? 'bg-d60 text-wh'
                          : 'bg-d5 text-i1 hover:bg-d10'
                      }`}
                    >
                      {sort.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="flex gap-3">
                <button
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, availableOnly: !prev.availableOnly }))
                  }
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    filters.availableOnly ? 'bg-pos text-wh' : 'bg-d5 text-i1 hover:bg-d10'
                  }`}
                >
                  Available Only
                </button>
                <button
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))
                  }
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    filters.verifiedOnly ? 'bg-d60 text-wh' : 'bg-d5 text-i1 hover:bg-d10'
                  }`}
                >
                  Verified Only
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <div className="h-full overflow-y-auto p-5">
            <div className="grid grid-cols-2 gap-3">
              {filteredProfiles.map((profile) => (
                <motion.button
                  key={profile.id}
                  onClick={() => openProfile(profile.id)}
                    className="card-grab overflow-hidden text-left rounded-[28px] border border-line bg-wh shadow-sm"
                  whileTap={{ scale: 0.97 }}
                >
                  <div className="aspect-[3/4] bg-d5 relative">
                    {profile.photoURL ? (
                      <img
                        src={profile.photoURL}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-d40">
                        {profile.initials || profile.name[0]}
                      </div>
                    )}

                    {(() => {
                      const br = resolveBrowseRole(profile);
                      return (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-i0/85 text-wh text-[10px] font-bold rounded-full uppercase tracking-wide">
                          {browseRoleLabel(br)}
                        </div>
                      );
                    })()}

                    {/* Availability Badge */}
                    {isAvailableNow(profile) && (
                      <div className="absolute top-2 right-2 px-2 py-1 bg-pos text-wh text-xs font-semibold rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-wh" />
                        Available
                      </div>
                    )}

                    <div className="absolute inset-0 bg-i0/35" />

                    {/* Distance */}
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 text-wh text-xs font-medium">
                      <MapPin className="w-3 h-3" />
                      {profile.distance.toFixed(1)} km
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="flex items-center gap-1 mb-1">
                      <h3 className="font-brand font-semibold text-i0 text-sm truncate flex-1">
                        {profile.name}
                      </h3>
                      {isVerifiedProfile(profile) && (
                        <VerificationBadge tier={profile.verificationTier ?? 2} size="sm" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-i2 mb-2">
                      <div className="flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-g50 text-g50" />
                        <span className="font-medium">{profile.rating?.toFixed(1) || 'N/A'}</span>
                      </div>
                      {profile.hourlyRate && (
                        <>
                          <span>•</span>
                          <span className="font-brand font-bold text-d60">
                            {formatPHP(profile.hourlyRate)}/hr
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {profile.skills.slice(0, 2).map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2 py-0.5 bg-d5 text-d70 rounded-full"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>

            {filteredProfiles.length === 0 && (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-d5 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-d40" />
                </div>
                <p className="text-i1 font-medium mb-2">Walang profile sa filter na ito</p>
                <p className="text-sm text-i2 mb-4">Try adjusting your filters</p>
                {hasActiveFilters && (
                  <GrabBtn label="Clear Filters" onClick={clearFilters} color="var(--color-a50)" />
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full">
            <LeafletMap
              profiles={filteredProfiles}
              currentUser={currentUser}
              onProfileClick={openProfile}
            />
          </div>
        )}
      </div>

      <AnimatePresence>
        {quickViewProfile && browseOnlyMode && (
          <>
            <motion.button
              type="button"
              aria-label="Close"
              className="fixed inset-0 z-[90] bg-i0/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickViewProfile(null)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-none"
            >
              <div
                data-presence="focused"
                className="pointer-events-auto mx-4 mb-4 p-5 rounded-[28px] shadow-premium border border-line bg-wh relative font-body"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setQuickViewProfile(null)}
                  className="absolute top-3 right-3 min-h-11 min-w-11 rounded-full bg-d5 hover:bg-d10 flex items-center justify-center text-i1 transition-colors z-10"
                  aria-label="Close"
                >
                  ×
                </button>

                <div className="flex gap-3 mb-3">
                  <div className="flex-shrink-0">
                    <Avatar
                      src={quickViewProfile.photoURL}
                      alt={quickViewProfile.name}
                      size={64}
                    />
                  </div>
                  <div className="flex-1 min-w-0 pr-8">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-d10 text-d60">
                        {browseRoleLabel(resolveBrowseRole(quickViewProfile))}
                      </span>
                      <h3 className="font-brand font-bold text-i0 text-base truncate">
                        {quickViewProfile.name}
                      </h3>
                      {isVerifiedProfile(quickViewProfile) && (
                        <VerificationBadge tier={quickViewProfile.verificationTier ?? 2} size="sm" />
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-i2 mb-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="font-medium">{quickViewProfile.distance.toFixed(1)} km</span>
                      </div>
                      <span className="text-i3">•</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-g50 text-g50 flex-shrink-0" />
                        <span className="font-medium">
                          {quickViewProfile.rating?.toFixed(1) ?? '—'}
                        </span>
                      </div>
                    </div>

                    {quickViewProfile.hourlyRate ? (
                      <div className="flex items-center gap-1 text-d60 font-brand font-bold text-sm">
                        <DollarSign className="w-4 h-4" />
                        <span>{formatPHP(quickViewProfile.hourlyRate)}/hr</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {quickViewProfile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {quickViewProfile.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="text-xs px-2.5 py-1 bg-d5 text-d70 rounded-full font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {quickViewProfile.skills.length > 3 ? (
                      <span className="text-xs px-2.5 py-1 text-i2 font-medium">
                        +{quickViewProfile.skills.length - 3} more
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    onRequireCompleteProfile?.();
                  }}
                  className="w-full min-h-11 py-3 bg-a50 hover:bg-a60 text-wh rounded-2xl font-semibold text-sm transition-colors shadow-apoy active:scale-[0.98]"
                >
                  Kumpletuhin ang profile para sa buong detalye
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CommunityDashboardV2;
