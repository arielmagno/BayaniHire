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
} from 'lucide-react';
import { GrabTopBar, GrabBtn, StatsCard } from '../ui/GrabUI';
import { Avatar, VerificationBadge } from '../ui';
import { UserProfile } from '../../types/matching';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { formatPHP } from '../../lib/utils';
import { LeafletMap } from './LeafletMap';

interface CommunityDashboardV2Props {
  profiles: UserProfile[];
  currentUser: UserProfile;
  onProfileClick: (profileId: string) => void;
  onUpgrade: () => void;
  onBack?: () => void;
}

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
}

export const CommunityDashboardV2: React.FC<CommunityDashboardV2Props> = ({
  profiles,
  currentUser,
  onProfileClick,
  onUpgrade,
  onBack,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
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
  });

  // Get all unique skills
  const allSkills = useMemo(() => {
    const skillSet = new Set<string>();
    profiles.forEach((p) => p.skills.forEach((s) => skillSet.add(s)));
    return Array.from(skillSet).sort().slice(0, 20);
  }, [profiles]);

  // Filter and sort profiles
  const filteredProfiles = useMemo(() => {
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

      if (filters.availableOnly && profile.availability !== 'available') {
        return false;
      }

      if (filters.verifiedOnly && profile.verificationTier !== 'verified') {
        return false;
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
    filters.sortBy !== 'nearest' ||
    searchQuery.length > 0;

  return (
    <div className="h-screen flex flex-col bg-bg">
      {/* Header */}
      <GrabTopBar
        title="Komunidad"
        subtitle={`${filteredProfiles.length} workers nearby`}
        onBack={onBack}
        rightAction={
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="relative p-2 hover:bg-d5 rounded-full transition-colors"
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
            className="w-full pl-10 pr-4 py-2.5 bg-bg border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-d60"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-d5 rounded-full"
            >
              <X className="w-4 h-4 text-i2" />
            </button>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="flex gap-2 p-1 bg-bg rounded-xl mt-3">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'grid' ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:bg-d5'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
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
                  onClick={() => onProfileClick(profile.id)}
                  className="card-grab overflow-hidden text-left"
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

                    {/* Availability Badge */}
                    {profile.availability === 'available' && (
                      <div className="absolute top-2 right-2 px-2 py-1 bg-pos text-wh text-xs font-semibold rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-wh" />
                        Available
                      </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-i0/60" />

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
                      {profile.verificationTier === 'verified' && (
                        <VerificationBadge tier={2} size="sm" />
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
                          <span className="font-semibold text-d60">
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
                <p className="text-i1 font-medium mb-2">No workers found</p>
                <p className="text-sm text-i2 mb-4">Try adjusting your filters</p>
                {hasActiveFilters && (
                  <GrabBtn onClick={clearFilters} color="dagat">
                    Clear Filters
                  </GrabBtn>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full">
            <LeafletMap
              profiles={filteredProfiles}
              currentUser={currentUser}
              onProfileClick={onProfileClick}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunityDashboardV2;
