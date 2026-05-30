import { AnimatePresence, motion } from 'framer-motion';
import {
  Filter,
  Grid3x3,
  MapIcon,
  MapPin,
  Navigation,
  Search,
  Star,
  User,
  X,
  Zap,
} from 'lucide-react';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import React, { useMemo, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import type { UserProfile } from '../../types/matching';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, BrandScreenHeader, VerificationBadge } from '../ui';
import { FilterBottomSheet } from './FilterBottomSheet';

type ViewMode = 'grid' | 'map';

// ✅ REVAMP 2026: Popular skill categories for filtering
const SKILL_CATEGORIES = [
  'Lahat', // All
  'Plomero',
  'Elektrisyan',
  'Karpintero',
  'Limpyo',
  'Lipat-Bahay',
  'A/C Repair',
  'Mason',
  'Painter',
  'Welder',
];

interface Profile {
  id: string;
  name: string;
  photo?: string;
  photoURL?: string;
  initials?: string;
  accentColor?: string;
  distance: number;
  rating: number;
  hourlyRate?: number;
  dailyRate?: number;
  skills: string[];
  available?: boolean;
  availability?: string;
  verificationTier?: string;
  yearsOfExperience?: number;
  lat?: number;
  lng?: number;
}

interface GridMapViewV2Props {
  profiles: Profile[];
  /** Full models for filter logic (verified tier, calendar, etc.). */
  profileModels?: Record<string, UserProfile>;
  /** Viewer used for distance + filter context (typically current user). */
  filterViewer?: UserProfile | null;
  onProfileClick: (profileId: string) => void;
  onBack?: () => void;
  onSOSClick?: () => void;
  userLocation?: { lat: number; lng: number };
  /** Quick sheet only; "View full profile" asks to complete setup */
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
}

export const GridMapViewV2: React.FC<GridMapViewV2Props> = ({
  profiles,
  profileModels,
  filterViewer = null,
  onProfileClick,
  onBack,
  onSOSClick,
  userLocation = { lat: 10.3157, lng: 123.8854 }, // Default to Cebu City
  browseOnlyMode = false,
  onRequireCompleteProfile,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(14);

  const { filters, updateFilters, resetFilters } = useMatch();

  const viewerForFilters: UserProfile = useMemo(
    () =>
      filterViewer ?? {
        id: 'map-guest',
        name: '',
        skills: [],
        location: {
          lat: userLocation.lat,
          lng: userLocation.lng,
          city: '',
        },
        createdAt: new Date(),
      },
    [filterViewer, userLocation.lat, userLocation.lng],
  );

  const handleRecenter = () => {
    setCenter([userLocation.lat, userLocation.lng]);
    setZoom(14);
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Lahat');
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  // ✅ REVAMP 2026: Optimized filtering with useMemo for high volume data
  const filteredProfiles = useMemo(() => {
    return profiles.filter((profile) => {
      const matchesSearch =
        !searchQuery ||
        profile.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        profile.skills.some((skill) => skill.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'Lahat' ||
        profile.skills.some((skill) =>
          skill.toLowerCase().includes(selectedCategory.toLowerCase()),
        );

      const full = profileModels?.[profile.id];
      const matchesQuickFilters = full
        ? profileMatchesSwipeFilters(full, filters, viewerForFilters)
        : (() => {
            const matchesDistance = profile.distance <= filters.maxDistance;
            const matchesVerified =
              !filters.verifiedOnly || profile.verificationTier === 'verified';
            const matchesAvailable = !filters.availableNow || profile.available;
            const matchesRating =
              filters.minRating == null ||
              (profile.rating != null && profile.rating >= filters.minRating);
            return matchesDistance && matchesVerified && matchesAvailable && matchesRating;
          })();

      return matchesSearch && matchesCategory && matchesQuickFilters;
    });
  }, [
    profiles,
    profileModels,
    searchQuery,
    selectedCategory,
    filters,
    viewerForFilters,
  ]);

  // ✅ REVAMP 2026: Count online workers for TARA! banner
  const onlineWorkers = useMemo(
    () => filteredProfiles.filter((p) => p.available),
    [filteredProfiles],
  );

  // Debug: Log when selectedProfile changes
  React.useEffect(() => {
    if (selectedProfile) {
      console.log('🗺️ Selected profile:', selectedProfile.name);
    }
  }, [selectedProfile]);

  return (
    <div className="h-full min-h-0 flex flex-col bg-bg">
      {/* Branded header */}
      <div className="bg-wh border-b border-line shadow-sm flex-shrink-0">
        <BrandScreenHeader
          subtitle={`${filteredProfiles.length} ${filteredProfiles.length === 1 ? 'trabahante' : 'mga trabahante'} · Hanapin ang bayani sa iyong lugar`}
          onBack={onBack}
        />

        {/* Search bar + Pasabog chip + Filter */}
        <div className="px-4 py-3">
          <div className="flex gap-2 items-stretch">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-i3" />
              <input
                type="text"
                placeholder="Hanap: plomero, karpintero..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-10 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 focus:border-d60 transition-all"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    type="button"
                    aria-label="I-clear ang search"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-i3/20 hover:bg-i3/40 flex items-center justify-center transition-colors"
                  >
                    <X className="w-3.5 h-3.5 text-i1" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {onSOSClick ? (
              <button
                type="button"
                onClick={onSOSClick}
                aria-label="SOS Pasabog broadcast"
                className="shrink-0 px-3.5 py-3 rounded-2xl bg-gradient-to-br from-a50 to-a60 text-wh shadow-md hover:opacity-95 active:scale-[0.98] transition-all flex flex-col items-center justify-center min-w-[3.25rem]"
              >
                <Zap className="w-6 h-6 fill-white text-white" />
                <span className="font-body font-extrabold text-[9px] leading-tight mt-0.5 tracking-wide">
                  SOS
                </span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setShowFilterSheet(true)}
              className="relative shrink-0 px-4 py-3.5 bg-gradient-to-r from-d60 to-d50 text-wh rounded-2xl shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center gap-2"
            >
              <Filter className="w-5 h-5" />
              {(filters.verifiedOnly ||
                filters.availableNow ||
                filters.minRating != null ||
                filters.maxDistance !== 25) && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-a50 text-wh text-xs font-extrabold rounded-full flex items-center justify-center">
                  {
                    [
                      filters.verifiedOnly,
                      filters.availableNow,
                      filters.minRating != null,
                      filters.maxDistance !== 25,
                    ].filter(Boolean).length
                  }
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ✅ REVAMP 2026: Category pills - Improved design */}
        <div className="px-4 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {SKILL_CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'flex-shrink-0 px-5 py-2.5 rounded-full font-body font-bold text-sm transition-all border-2',
                  selectedCategory === category
                    ? 'bg-d60 text-wh border-d60 shadow-md scale-105'
                    : 'bg-wh border-line text-i1 hover:border-d60 hover:bg-d5',
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* ✅ REVAMP 2026: TARA! live banner */}
        <AnimatePresence>
          {onlineWorkers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="mx-4 mb-3 p-3 bg-pos-bg border-l-4 border-pos rounded-r-lg"
            >
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-pos animate-pulse" />
                <span className="font-body font-bold text-sm text-pos">
                  TARA! {onlineWorkers.length} manggagawa available NOW
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* View Mode Toggle - Enhanced Design */}
      <div className="px-4 py-3 bg-wh border-b border-line">
        <div className="flex gap-2 p-1 bg-bg rounded-2xl">
          <button
            onClick={() => setViewMode('grid')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-body font-bold text-base transition-all',
              viewMode === 'grid'
                ? 'bg-gradient-to-r from-d60 to-d50 text-wh shadow-md'
                : 'text-i2 hover:bg-d5',
            )}
          >
            <Grid3x3 className="w-5 h-5" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-body font-bold text-base transition-all',
              viewMode === 'map'
                ? 'bg-gradient-to-r from-d60 to-d50 text-wh shadow-md'
                : 'text-i2 hover:bg-d5',
            )}
          >
            <MapIcon className="w-5 h-5" />
            Map
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <div className="h-full overflow-y-auto px-3 py-4 pb-nav">
            {filteredProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', damping: 10 }}
                  className="w-24 h-24 bg-d10 rounded-full flex items-center justify-center mb-6"
                >
                  <Search className="w-12 h-12 text-d60" />
                </motion.div>
                <h3 className="font-brand text-xl font-extrabold text-i0 mb-2">Walang nahanap</h3>
                <p className="font-body text-base text-i2 mb-6 leading-relaxed">
                  Try adjusting your filters or search
                  <br />
                  for different skills
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('Lahat');
                    resetFilters();
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-d60 to-d50 text-wh font-body font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 w-full max-w-full">
                {filteredProfiles.map((profile) => {
                  const photoUrl = profile.photo || profile.photoURL;
                  const isAvailable = profile.available || profile.availability === 'available';

                  return (
                    <motion.button
                      key={profile.id}
                      onClick={() => {
                        if (browseOnlyMode) {
                          setSelectedProfile(profile);
                          return;
                        }
                        onProfileClick(profile.id);
                      }}
                      className="bg-wh rounded-2xl overflow-hidden text-left w-full min-w-0 premium-shadow hover:shadow-lg active:shadow-xl transition-all border border-line"
                      whileTap={{ scale: 0.97 }}
                      whileHover={{ y: -3 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                    >
                      {/* ✅ REVAMP 2026: Compact photo with gradient overlay */}
                      <div className="aspect-square bg-d5 relative">
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={profile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl font-brand font-bold text-d60">
                            {profile.initials || profile.name[0]}
                          </div>
                        )}

                        {/* Availability Badge */}
                        {isAvailable && (
                          <div className="absolute top-2 right-2 px-2.5 py-1 bg-pos text-wh text-xs font-extrabold rounded-full flex items-center gap-1 shadow-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-wh animate-pulse" />
                            OPEN
                          </div>
                        )}

                        {/* Verification Badge - Top Left */}
                        {profile.verificationTier === 'verified' && (
                          <div className="absolute top-2 left-2">
                            <VerificationBadge tier={2} size="sm" />
                          </div>
                        )}

                        {/* Subtle gradient for readability */}
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-i0/40" />
                      </div>

                      {/* ✅ REVAMP 2026: Info-rich content section */}
                      <div className="p-3 space-y-2">
                        {/* Name + Experience */}
                        <div>
                          <h3 className="font-brand font-bold text-sm text-i0 leading-tight line-clamp-1">
                            {profile.name}
                          </h3>
                          {profile.yearsOfExperience && (
                            <p className="font-body text-xs text-i2 mt-0.5">
                              {profile.yearsOfExperience}{' '}
                              {profile.yearsOfExperience === 1 ? 'yr' : 'yrs'} exp
                            </p>
                          )}
                        </div>

                        {/* Rating + Distance Row */}
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-g50 text-g50" />
                            <span className="font-bold text-i0">
                              {profile.rating?.toFixed(1) || 'New'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-i2">
                            <MapPin className="w-3 h-3" />
                            <span className="font-medium">{profile.distance.toFixed(1)}km</span>
                          </div>
                        </div>

                        {/* Rate */}
                        {(profile.hourlyRate || profile.dailyRate) && (
                          <div className="flex items-center gap-1 py-1.5 px-2.5 bg-g10 rounded-lg">
                            <span className="font-brand font-extrabold text-xs text-g50">
                              {profile.dailyRate
                                ? formatPHP(profile.dailyRate, 'day')
                                : formatPHP(profile.hourlyRate!, 'hr')}
                            </span>
                          </div>
                        )}

                        {/* Skills */}
                        <div className="flex flex-wrap gap-1">
                          {profile.skills.slice(0, 2).map((skill) => (
                            <span
                              key={skill}
                              className="font-body text-xs font-semibold px-2 py-1 bg-d10 text-d60 rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                          {profile.skills.length > 2 && (
                            <span className="font-body text-xs font-semibold px-2 py-1 bg-d5 text-i2 rounded-full">
                              +{profile.skills.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="relative h-full">
            {/* Map */}
            <div className="absolute inset-0">
              <Map
                center={center}
                zoom={zoom}
                onBoundsChanged={({ center, zoom }) => {
                  setCenter(center);
                  setZoom(zoom);
                }}
              >
                <ZoomControl />

                {/* User Location Marker */}
                <Marker width={48} anchor={[userLocation.lat, userLocation.lng]}>
                  <div className="relative pointer-events-none">
                    <div className="w-12 h-12 bg-gradient-to-br from-d60 to-d50 rounded-full border-[3px] border-wh shadow-xl flex items-center justify-center text-wh relative z-10">
                      <User className="w-6 h-6" />
                    </div>
                    <div className="absolute -inset-2 bg-d30 rounded-full animate-ping opacity-25" />
                  </div>
                </Marker>

                {/* Worker Markers - CRITICAL FIX: Must set pointerEvents: 'auto' on direct child */}
                {filteredProfiles.map((profile) => {
                  const photoUrl = profile.photo || profile.photoURL;
                  const isAvailable = profile.available || profile.availability === 'available';
                  const markerLat = profile.lat || userLocation.lat;
                  const markerLng = profile.lng || userLocation.lng;
                  const isSelected = selectedProfile?.id === profile.id;
                  const markerSize = isSelected ? 56 : 44;

                  return (
                    <Marker
                      key={profile.id}
                      width={markerSize}
                      anchor={[markerLat, markerLng]}
                      onClick={(event: any) => {
                        console.log('🎯 MARKER CLICKED:', profile.name, event);
                        setSelectedProfile(profile);
                        setCenter([markerLat, markerLng]);
                        return true;
                      }}
                    >
                      <motion.div
                        className={cn(
                          'rounded-full border-[3px] border-wh shadow-xl',
                          isAvailable ? 'bg-pos' : 'bg-i2',
                          isSelected && 'ring-4 ring-d60',
                        )}
                        animate={{ scale: isSelected ? 1.18 : 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                        style={{
                          width: markerSize,
                          height: markerSize,
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          pointerEvents: 'auto',
                        }}
                      >
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt=""
                            className="w-full h-full rounded-full object-cover"
                            style={{ pointerEvents: 'none', userSelect: 'none' }}
                          />
                        ) : (
                          <div
                            className="w-full h-full rounded-full flex items-center justify-center text-wh font-bold text-sm"
                            style={{ pointerEvents: 'none', userSelect: 'none' }}
                          >
                            {profile.initials || profile.name[0]}
                          </div>
                        )}
                      </motion.div>
                    </Marker>
                  );
                })}
              </Map>
            </div>

            {/* Recenter Button */}
            <div className="absolute top-4 right-4 z-10">
              <button
                onClick={handleRecenter}
                className="bg-wh p-3 rounded-full shadow-lg hover:bg-d5 transition-colors active:scale-95"
                title="Go to my location"
              >
                <Navigation className="w-5 h-5 text-d60" />
              </button>
            </div>

            {/* Selected Profile Quick View Modal */}
            <AnimatePresence mode="wait">
              {selectedProfile && (
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                  className="absolute bottom-0 left-0 right-0 z-[100]"
                >
                  <div
                    className="bg-wh mx-4 mb-4 p-5 rounded-[24px] shadow-2xl border border-line relative"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Close button */}
                    <button
                      type="button"
                      aria-label="Isara"
                      onClick={() => setSelectedProfile(null)}
                      className="absolute top-4 right-4 w-10 h-10 rounded-full bg-d5 hover:bg-d10 flex items-center justify-center text-i1 transition-colors z-10"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="flex gap-3 mb-3">
                      <div className="flex-shrink-0">
                        <Avatar
                          src={selectedProfile.photo || selectedProfile.photoURL}
                          alt={selectedProfile.name}
                          size={64}
                        />
                      </div>
                      <div className="flex-1 min-w-0 pr-8">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-brand font-bold text-i0 text-base truncate">
                            {selectedProfile.name}
                          </h3>
                          {selectedProfile.verificationTier === 'verified' && (
                            <VerificationBadge tier={2} size="sm" />
                          )}
                        </div>

                        {/* Stats Row */}
                        <div className="flex items-center gap-3 text-xs text-i2 mb-2 flex-wrap">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            <span className="font-medium">
                              {selectedProfile.distance.toFixed(1)} km
                            </span>
                          </div>
                          <span className="text-i3">•</span>
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 fill-g50 text-g50 flex-shrink-0" />
                            <span className="font-medium">
                              {selectedProfile.rating?.toFixed(1)}
                            </span>
                          </div>
                          {selectedProfile.yearsOfExperience && (
                            <>
                              <span className="text-i3">•</span>
                              <span className="font-medium">
                                {selectedProfile.yearsOfExperience}+ yrs
                              </span>
                            </>
                          )}
                        </div>

                        {/* Rate */}
                        {(selectedProfile.hourlyRate || selectedProfile.dailyRate) && (
                          <div className="flex items-center gap-1 text-d60 font-bold text-sm">
                            <span className="font-body text-xs text-i2">Php</span>
                            <span>
                              {selectedProfile.dailyRate
                                ? formatPHP(selectedProfile.dailyRate, 'day')
                                : formatPHP(selectedProfile.hourlyRate!, 'hr')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Skills Tags */}
                    {selectedProfile.skills && selectedProfile.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {selectedProfile.skills.slice(0, 3).map((skill, idx) => (
                          <span
                            key={`${skill}-${idx}`}
                            className="text-xs px-2.5 py-1 bg-d5 text-d70 rounded-full font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                        {selectedProfile.skills.length > 3 && (
                          <span className="text-xs px-2.5 py-1 text-i2 font-medium">
                            +{selectedProfile.skills.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* View Full Profile Button */}
                    <button
                      onClick={() => {
                        if (browseOnlyMode) {
                          onRequireCompleteProfile?.();
                          return;
                        }
                        console.log('👁️ View full profile:', selectedProfile.id);
                        onProfileClick(selectedProfile.id);
                      }}
                     className="w-full py-3.5 bg-a50 hover:bg-a60 text-wh rounded-xl font-body font-semibold text-sm transition-all shadow-md active:scale-[0.98]"
                    >
                      {browseOnlyMode ? 'Kumpletuhin ang profile para sa buong detalye' : 'View Full Profile'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        isOpen={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        maxDistance={filters.maxDistance}
        setMaxDistance={(n) => updateFilters({ maxDistance: n })}
        verifiedOnly={filters.verifiedOnly}
        setVerifiedOnly={(v) => updateFilters({ verifiedOnly: v })}
        availableOnly={filters.availableNow}
        setAvailableOnly={(v) => updateFilters({ availableNow: v })}
        minRating={filters.minRating}
        setMinRating={(v) => updateFilters({ minRating: v })}
        onReset={() => {
          resetFilters();
          setShowFilterSheet(false);
        }}
        onApply={() => setShowFilterSheet(false)}
      />
    </div>
  );
};

export default GridMapViewV2;
