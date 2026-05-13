import React, { useState, useMemo } from 'react';
import {
  Map as MapIcon,
  Grid3x3,
  Filter,
  MapPin,
  Star,
  Search,
  ChevronDown,
  X,
  Lock,
} from 'lucide-react';
import { Badge, Button } from '../ui';
import { UserProfile } from '../../types/matching';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { motion, AnimatePresence } from 'framer-motion';
import { LeafletMap } from './LeafletMap';
import MapErrorBoundary from '../MapErrorBoundary';

// Fix Leaflet default marker icon issue
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface CommunityDashboardProps {
  profiles: UserProfile[];
  currentUser: UserProfile;
  onProfileClick: (profileId: string) => void;
  onUpgrade: () => void;
  viewedToday: number;
  dailyLimit: number;
}

type ViewMode = 'grid' | 'map';
type SortMode = 'nearest' | 'farthest';

interface Filters {
  skills: string[];
  maxDistance: number;
  minRating: number;
  availableOnly: boolean;
  verifiedOnly: boolean;
  sortBy: SortMode;
}

export const CommunityDashboard: React.FC<CommunityDashboardProps> = ({
  profiles,
  currentUser,
  onProfileClick,
  onUpgrade,
  viewedToday,
  dailyLimit,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [mapMountKey, setMapMountKey] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    skills: [],
    maxDistance: 25,
    minRating: 0,
    availableOnly: false,
    verifiedOnly: false,
    sortBy: 'nearest',
  });

  // Get all unique skills
  const allSkills = useMemo(() => {
    const skillSet = new Set<string>();
    profiles.forEach((p) => p.skills.forEach((s) => skillSet.add(s)));
    return Array.from(skillSet).sort();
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
          : 0, // Default to 0 if location data is missing
    }));

    // Apply filters
    filtered = filtered.filter((profile) => {
      // Distance filter
      if (profile.distance > filters.maxDistance) return false;

      // Skills filter
      if (filters.skills.length > 0) {
        const hasMatchingSkill = filters.skills.some((skill) => profile.skills.includes(skill));
        if (!hasMatchingSkill) return false;
      }

      // Rating filter
      if (filters.minRating > 0 && (!profile.rating || profile.rating < filters.minRating)) {
        return false;
      }

      // Available filter
      if (filters.availableOnly && !profile.availability?.availableNow) {
        return false;
      }

      // Verified filter
      if (filters.verifiedOnly && (!profile.verificationTier || profile.verificationTier < 2)) {
        return false;
      }

      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const nameMatch = profile.name.toLowerCase().includes(query);
        const skillMatch = profile.skills.some((s) => s.toLowerCase().includes(query));
        const locationMatch = profile.location.address?.toLowerCase().includes(query);
        if (!nameMatch && !skillMatch && !locationMatch) return false;
      }

      return true;
    });

    // Sort by distance
    if (filters.sortBy === 'nearest') {
      filtered.sort((a, b) => a.distance - b.distance);
    } else {
      filtered.sort((a, b) => b.distance - a.distance);
    }

    return filtered;
  }, [profiles, currentUser, filters, searchQuery]);

  // Debug logging
  console.log('📍 CommunityDashboard - Total profiles:', profiles.length);
  console.log('📍 CommunityDashboard - Filtered profiles:', filteredProfiles.length);
  console.log('📍 CommunityDashboard - View mode:', viewMode);

  const handleProfileClick = (profileId: string) => {
    if (!FEATURE_FLAGS.SHOW_PRICING_PAGE) {
      onProfileClick(profileId);
      return;
    }

    if (viewedToday >= dailyLimit) {
      onUpgrade();
    } else {
      onProfileClick(profileId);
    }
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
    filters.availableOnly ||
    filters.verifiedOnly ||
    filters.sortBy !== 'nearest' ||
    searchQuery.length > 0;

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Header */}
      <div className="bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Komunidad</h1>
            <p className="text-sm text-gray-600">
              {filteredProfiles.length} manggagawa malapit sa iyo
            </p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <Filter className="w-6 h-6 text-gray-600" />
            {hasActiveFilters && (
              <div className="absolute top-1 right-1 w-2 h-2 bg-[#16A696] rounded-full" />
            )}
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pangalan, skill, o lokasyon..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16A696] focus:border-transparent"
          />
        </div>

        {/* View Mode Toggle */}
        <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => {
              setViewMode('map');
              // Increment key to force fresh map mount
              setMapMountKey((prev) => prev + 1);
            }}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'map' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            Map
          </button>
        </div>

        {/* Daily Limit Indicator */}
        {FEATURE_FLAGS.SHOW_PRICING_PAGE && dailyLimit > 0 && (
          <div className="mt-4 flex items-center justify-between px-4 py-2 bg-blue-50 border border-blue-200 rounded-xl">
            <div>
              <span className="text-sm text-blue-900">
                Tingin ngayong araw:{' '}
                <strong>
                  {viewedToday}/{dailyLimit}
                </strong>
              </span>
              <p className="text-xs text-blue-700 mt-0.5">
                Profiles after #{dailyLimit} are blurred - upgrade to view all
              </p>
            </div>
            {viewedToday >= dailyLimit && (
              <button
                onClick={onUpgrade}
                className="text-sm font-medium text-[#16A696] hover:underline whitespace-nowrap"
              >
                Upgrade
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white border-b border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Filters</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-[#16A696] font-medium hover:underline"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Skills Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
              {allSkills.slice(0, 20).map((skill) => (
                <button
                  key={skill}
                  onClick={() => toggleSkillFilter(skill)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    filters.skills.includes(skill)
                      ? 'bg-[#16A696] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>

          {/* Distance Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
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
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1 km</span>
              <span>50 km</span>
            </div>
          </div>

          {/* Rating Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
            <div className="flex gap-2">
              {[0, 3, 4, 4.5, 5].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setFilters((prev) => ({ ...prev, minRating: rating }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filters.minRating === rating
                      ? 'bg-[#16A696] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {rating === 0 ? 'Any' : `${rating}★+`}
                </button>
              ))}
            </div>
          </div>

          {/* Toggle Filters */}
          <div className="flex gap-3">
            <button
              onClick={() =>
                setFilters((prev) => ({ ...prev, availableOnly: !prev.availableOnly }))
              }
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                filters.availableOnly
                  ? 'bg-[#16A696] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Available Now
            </button>
            <button
              onClick={() => setFilters((prev) => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                filters.verifiedOnly
                  ? 'bg-[#16A696] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Verified Only
            </button>
          </div>

          {/* Sort Order */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sort By Distance</label>
            <div className="flex gap-2">
              <button
                onClick={() => setFilters((prev) => ({ ...prev, sortBy: 'nearest' }))}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                  filters.sortBy === 'nearest'
                    ? 'bg-[#16A696] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📍 Nearest First
              </button>
              <button
                onClick={() => setFilters((prev) => ({ ...prev, sortBy: 'farthest' }))}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                  filters.sortBy === 'farthest'
                    ? 'bg-[#16A696] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🌍 Farthest First
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {filteredProfiles.length === 0 ? (
          <div className="flex items-center justify-center h-full p-6">
            <div className="text-center">
              <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Walang nakita</h3>
              <p className="text-gray-600 mb-4">
                Try adjusting your filters or expanding the search area
              </p>
              {hasActiveFilters && (
                <Button onClick={clearFilters} variant="outline">
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-6 h-full overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
              {filteredProfiles.map((profile, index) => {
                const isLocked = FEATURE_FLAGS.SHOW_PRICING_PAGE && index >= dailyLimit;

                return (
                  <button
                    key={profile.id}
                    onClick={() => (isLocked ? onUpgrade() : handleProfileClick(profile.id))}
                    className="rounded-2xl overflow-hidden shadow-md hover:shadow-lg transition-shadow bg-white relative"
                  >
                    {isLocked && (
                      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="text-center text-white">
                          <Lock className="w-8 h-8 mx-auto mb-2" />
                          <p className="text-sm font-medium">Upgrade to view</p>
                          <p className="text-xs mt-1 opacity-80">Free: {dailyLimit} profiles/day</p>
                        </div>
                      </div>
                    )}
                    <div className="aspect-[3/4] bg-gray-200 relative">
                      <img
                        src={profile.photoURL || 'https://via.placeholder.com/400'}
                        alt={profile.name}
                        className={`w-full h-full object-cover ${isLocked ? 'blur-md' : ''}`}
                      />

                      <div className="absolute top-2 right-2">
                        <Badge variant={profile.availability?.availableNow ? 'success' : 'default'}>
                          {profile.availability?.availableNow ? 'Available' : 'Busy'}
                        </Badge>
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />

                      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs">
                        <MapPin className="w-3 h-3" />
                        <span>{profile.distance.toFixed(1)} km</span>
                      </div>
                    </div>

                    <div className="p-3">
                      <h3
                        className={`font-semibold text-gray-900 truncate ${isLocked ? 'blur-sm' : ''}`}
                      >
                        {profile.name}
                      </h3>
                      {profile.yearsOfExperience && (
                        <p className={`text-xs text-gray-500 mb-1 ${isLocked ? 'blur-sm' : ''}`}>
                          {profile.yearsOfExperience} years exp
                        </p>
                      )}
                      <div
                        className={`flex items-center gap-2 text-sm text-gray-600 mb-2 ${isLocked ? 'blur-sm' : ''}`}
                      >
                        {profile.rating && (
                          <>
                            <Star className="w-3 h-3 text-yellow-500 fill-current" />
                            <span>{profile.rating.toFixed(1)}</span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {profile.skills.slice(0, 2).map((skill) => (
                          <span
                            key={skill}
                            className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          // Leaflet Map View
          <div className="relative w-full h-full">
            <MapErrorBoundary>
              <LeafletMap
                key={`map-${mapMountKey}`}
                profiles={filteredProfiles}
                currentUser={currentUser}
                onProfileClick={(profileId) => {
                  setSelectedMarkerId(profileId);
                  onProfileClick(profileId);
                }}
              />
            </MapErrorBoundary>

            {/* Profile Preview Card */}
            <AnimatePresence>
              {selectedMarkerId &&
                (() => {
                  const profile = filteredProfiles.find((p) => p.id === selectedMarkerId);
                  if (!profile) return null;

                  return (
                    <>
                      {/* Backdrop */}
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/30 z-[1000]"
                        onClick={() => setSelectedMarkerId(null)}
                      />

                      {/* Preview Card */}
                      <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.9 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="fixed z-[1001] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[20rem] max-w-[90vw]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 max-h-[85vh] overflow-y-auto">
                          {/* Close button */}
                          <button
                            onClick={() => setSelectedMarkerId(null)}
                            className="absolute top-2 right-2 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
                          >
                            <X className="w-5 h-5 text-gray-700" />
                          </button>

                          {/* Profile Image */}
                          <div className="relative h-48 bg-gray-200">
                            <img
                              src={profile.photoURL || 'https://via.placeholder.com/400x300'}
                              alt={profile.name}
                              className="w-full h-full object-cover"
                            />
                            {profile.availability?.availableNow && (
                              <div className="absolute top-3 right-3">
                                <Badge variant="success" className="font-semibold shadow-lg">
                                  Available Now
                                </Badge>
                              </div>
                            )}
                          </div>

                          {/* Profile Info */}
                          <div className="p-4">
                            <h3 className="font-bold text-lg text-gray-900 mb-1">{profile.name}</h3>
                            {profile.tagline && (
                              <p className="text-sm text-gray-600 mb-3">{profile.tagline}</p>
                            )}

                            {/* Stats */}
                            <div className="flex items-center gap-4 mb-3 text-sm">
                              <div className="flex items-center gap-1 text-gray-600">
                                <MapPin className="w-4 h-4" />
                                <span>{profile.distance.toFixed(1)} km</span>
                              </div>
                              {profile.rating && (
                                <div className="flex items-center gap-1 text-yellow-600">
                                  <Star className="w-4 h-4 fill-current" />
                                  <span className="font-semibold">{profile.rating.toFixed(1)}</span>
                                </div>
                              )}
                              {profile.yearsOfExperience && (
                                <span className="text-gray-600">
                                  {profile.yearsOfExperience}y exp
                                </span>
                              )}
                            </div>

                            {/* Skills */}
                            <div className="flex flex-wrap gap-2 mb-4">
                              {profile.skills.slice(0, 3).map((skill, idx) => {
                                const colors = [
                                  'bg-[#FDB913] text-gray-900',
                                  'bg-[#16A696] text-white',
                                  'bg-[#51CF66] text-gray-900',
                                ];
                                return (
                                  <span
                                    key={skill}
                                    className={`text-xs px-3 py-1 rounded-full font-semibold ${colors[idx % 3]}`}
                                  >
                                    {skill}
                                  </span>
                                );
                              })}
                            </div>

                            {/* Action Button */}
                            <Button
                              onClick={() => {
                                handleProfileClick(profile.id);
                                setSelectedMarkerId(null);
                              }}
                              className="w-full bg-[#16A696] hover:bg-[#138F7E] text-white"
                            >
                              View Full Profile
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    </>
                  );
                })()}
            </AnimatePresence>

            {/* Profile Count */}
            <div className="absolute top-4 right-4 bg-white rounded-xl shadow-lg px-4 py-2 z-[999] pointer-events-none">
              <p className="text-sm font-semibold text-gray-900">
                {filteredProfiles.length} workers nearby
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
