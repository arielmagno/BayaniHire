import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Crown,
  Filter,
  Grid3x3,
  LayoutList,
  MapIcon,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  Sparkles,
  Star,
  User,
  X,
  Zap,
} from 'lucide-react';
import { Map, Marker } from 'pigeon-maps';
import React, { useEffect, useMemo, useState } from 'react';
import { getSkillSuggestions } from '../../constants/skillsCatalog';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import { FREE_NEARBY_PROFILE_LIMIT, isNearbyPaywallActive } from '../../lib/nearbyPaywall';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import {
  NominatimHit,
  reverseGeocodePhilippines,
  searchPhilippinesPlaces,
} from '../../lib/nominatimGeocode';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import {
  Avatar,
  BrandScreenHeader,
  Logo,
  VerificationBadge,
  useErrorToast,
  useInfoToast,
  useSuccessToast,
} from '../ui';
import { FeedView } from './FeedView.v2';
import { FilterBottomSheet } from './FilterBottomSheet';

type ViewMode = 'grid' | 'map' | 'feed';

const BRAND_GRADIENTS = [
  'from-d60 to-d80', // Dagat teal
  'from-a50 to-a60', // Apoy orange
  'from-g50 to-g60', // Araw gold
  'from-pos to-pos/80', // Pos green
  'from-d70 to-a50', // Dagat to Apoy
  'from-g50 to-d60', // Araw to Dagat
];

const getProfileGradient = (userId: string): string => {
  const index =
    userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % BRAND_GRADIENTS.length;
  return BRAND_GRADIENTS[index];
};

// ✅ REVAMP 2026: Popular skill categories for filtering
const SKILL_CATEGORIES = [
  'All',
  'Plumbing',
  'Electrical',
  'Carpentry',
  'Cleaning',
  'Moving',
  'A/C Repair',
  'Masonry',
  'Painting',
  'Welding',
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
  /** Current authenticated user (for Feed View role detection). */
  currentUser?: UserProfile | null;
  /** Viewer used for distance + filter context (typically current user). */
  filterViewer?: UserProfile | null;
  onProfileClick: (profileId: string) => void;
  onBack?: () => void;
  onSOSClick?: () => void;
  userLocation?: { lat: number; lng: number };
  /** Quick sheet only; "View full profile" asks to complete setup */
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  /** Called when Feed View detects a mutual match. */
  onMatchDetected?: (matchedProfile: UserProfile) => void;
  /** Guest visitors get a sign-up CTA in empty states instead of filter advice. */
  isGuest?: boolean;
  onGuestSignUp?: () => void;
  /** Opens the pricing page when the free-tier nearby limit is reached. */
  onUpgrade?: () => void;
}

export const GridMapViewV2: React.FC<GridMapViewV2Props> = ({
  profiles,
  profileModels,
  currentUser = null,
  filterViewer = null,
  onProfileClick,
  onBack,
  onSOSClick,
  userLocation = { lat: 10.3157, lng: 123.8854 }, // Default to Cebu City
  browseOnlyMode = false,
  onRequireCompleteProfile,
  onMatchDetected,
  isGuest = false,
  onGuestSignUp,
  onUpgrade,
}) => {
  const isClient = currentUser?.accountType === 'hiring-manager';
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  // Feed tab is experimental — users can freely toggle between all three views
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(14);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const infoToast = useInfoToast();
  const { filters, updateFilters, resetFilters, isPremiumUser } = useMatch();
  const { t } = useTranslation();

  const activeFilterCount = [
    filters.verifiedOnly,
    filters.availableNow,
    filters.minRating != null,
    filters.maxDistance !== 25,
  ].filter(Boolean).length;

  const [locationQuery, setLocationQuery] = useState('');
  const [showLocationInput, setShowLocationInput] = useState(false);
  const shortLocationName = useMemo(() => {
    if (!locationQuery) return 'Select Location';
    const firstComma = locationQuery.indexOf(',');
    return firstComma > -1 ? locationQuery.substring(0, firstComma) : locationQuery;
  }, [locationQuery]);
  const [locationSuggestions, setLocationSuggestions] = useState<NominatimHit[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [activeSearchFocus, setActiveSearchFocus] = useState<'feed' | 'grid' | 'map' | null>(null);

  // Filtered autocomplete suggestions based on the searchQuery
  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(searchQuery);
  }, [searchQuery]);

  // Dynamic Distance Recalculation based on current map center
  const computedProfiles = useMemo(() => {
    return profiles.map((p) => {
      const lat = p.lat;
      const lng = p.lng;
      if (lat !== undefined && lng !== undefined) {
        const dist = calculateDistance(center[0], center[1], lat, lng);
        return { ...p, distance: dist };
      }
      return { ...p, distance: 999 };
    });
  }, [profiles, center]);

  const handleZoomToFitCluster = (clusterProfiles: Profile[]) => {
    if (clusterProfiles.length === 0) return;

    const lats = clusterProfiles.map((p) => p.lat).filter((l): l is number => l !== undefined);
    const lngs = clusterProfiles.map((p) => p.lng).filter((l): l is number => l !== undefined);

    if (lats.length === 0 || lngs.length === 0) return;

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const avgLat = (minLat + maxLat) / 2;
    const avgLng = (minLng + maxLng) / 2;

    const latDiff = maxLat - minLat;
    const lngDiff = maxLng - minLng;
    const maxDifference = Math.max(latDiff, lngDiff);

    let targetZoom = 14;
    if (maxDifference > 0) {
      targetZoom = Math.floor(Math.log2(360 / maxDifference) - 1.5);
      // Ensure we always zoom in by at least 2 levels to expand clusters, up to max zoom 18
      targetZoom = Math.max(zoom + 2, targetZoom);
      targetZoom = Math.max(12, Math.min(18, targetZoom));
    } else {
      targetZoom = Math.min(18, zoom + 3);
    }

    setCenter([avgLat, avgLng]);
    setZoom(targetZoom);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      errorToast('Not supported', 'This browser does not support geolocation.');
      return;
    }
    infoToast('Detecting location...', 'Fetching your GPS coordinates.');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter([latitude, longitude]);
        setZoom(14);
        successToast(
          'Location detected!',
          'Map centered on your current position.',
        );

        try {
          const displayName = await reverseGeocodePhilippines(latitude, longitude);
          setLocationQuery(displayName);
        } catch (err) {
          setLocationQuery(`My Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
        errorToast('Location not found', 'Please check your browser permissions.');
      },
      { timeout: 8000 },
    );
  };

  // Debounce location search queries to Nominatim
  useEffect(() => {
    if (locationQuery.trim().length < 3) {
      setLocationSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const hits = await searchPhilippinesPlaces(locationQuery);
        setLocationSuggestions(hits);
      } catch (err) {
        console.error('Error fetching location suggestions:', err);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [locationQuery]);

  const viewerForFilters: UserProfile = useMemo(
    () => {
      const base = filterViewer ?? {
        id: 'map-guest',
        name: '',
        skills: [],
        location: {
          lat: center[0],
          lng: center[1],
          city: '',
        },
        createdAt: new Date(),
      };
      return {
        ...base,
        location: {
          ...base.location,
          lat: center[0],
          lng: center[1],
        },
      };
    },
    [filterViewer, center],
  );

  const handleRecenter = () => {
    setCenter([userLocation.lat, userLocation.lng]);
    setZoom(14);
    setLocationQuery('');
  };

  const handleDistanceChange = () => {
    // Cycle through preset radii: 10km → 25km → 50km → 100km → All (9999)
    const distances = [10, 25, 50, 100, 9999];
    const currentIndex = distances.indexOf(filters.maxDistance);
    const nextIndex = (currentIndex + 1) % distances.length;
    updateFilters({ maxDistance: distances[nextIndex] });
  };

  // ✅ REVAMP 2026: Optimized filtering with useMemo for high volume data
  const allMatchingProfiles = useMemo(() => {
    return computedProfiles.filter((profile) => {
      const matchesSearch =
        !searchQuery ||
        profile.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        profile.skills.some((skill) => skill.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'All' ||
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
  }, [computedProfiles, profileModels, searchQuery, selectedCategory, filters, viewerForFilters]);

  // Nearby paywall (Grindr model): same rule as Swipe — free users unlock the
  // N nearest results; beyond that, blurred teasers. Premium unlocks all.
  const paywallActive = isNearbyPaywallActive({
    isGuest,
    hasUser: Boolean(currentUser),
    isPremiumUser,
  });
  const sortedMatchingProfiles = useMemo(
    () => [...allMatchingProfiles].sort((a, b) => a.distance - b.distance),
    [allMatchingProfiles],
  );
  const filteredProfiles = useMemo(
    () =>
      paywallActive
        ? sortedMatchingProfiles.slice(0, FREE_NEARBY_PROFILE_LIMIT)
        : sortedMatchingProfiles,
    [sortedMatchingProfiles, paywallActive],
  );
  /** Up to 9 locked profiles shown blurred as upgrade motivation. */
  const lockedPreviewProfiles = useMemo(
    () =>
      paywallActive
        ? sortedMatchingProfiles.slice(FREE_NEARBY_PROFILE_LIMIT, FREE_NEARBY_PROFILE_LIMIT + 9)
        : [],
    [sortedMatchingProfiles, paywallActive],
  );
  const lockedNearbyCount = paywallActive
    ? Math.max(0, sortedMatchingProfiles.length - FREE_NEARBY_PROFILE_LIMIT)
    : 0;

  // ✅ REVAMP 2026: Count online workers for TARA! banner
  const onlineWorkers = useMemo(
    () => filteredProfiles.filter((p) => p.available),
    [filteredProfiles],
  );

  // Dynamic Distance-Based Clustering for Map markers
  const mapClusters = useMemo(() => {
    const clusters: Array<{
      id: string;
      lat: number;
      lng: number;
      profiles: Profile[];
      isCluster: boolean;
    }> = [];
    const processed = new Set<string>();

    // Stop clustering entirely at zoom >= 16 to allow individual marker visibility
    const threshold = zoom >= 16 ? 0 : 0.035 / Math.pow(2, Math.max(0, zoom - 10));

    for (let i = 0; i < filteredProfiles.length; i++) {
      const p = filteredProfiles[i];
      if (processed.has(p.id)) continue;

      const clusterProfiles = [p];
      processed.add(p.id);

      const pLat = p.lat ?? userLocation.lat;
      const pLng = p.lng ?? userLocation.lng;

      for (let j = i + 1; j < filteredProfiles.length; j++) {
        const neighbor = filteredProfiles[j];
        if (processed.has(neighbor.id)) continue;

        const nLat = neighbor.lat ?? userLocation.lat;
        const nLng = neighbor.lng ?? userLocation.lng;

        const dist = Math.sqrt(Math.pow(pLat - nLat, 2) + Math.pow(pLng - nLng, 2));
        if (dist < threshold) {
          clusterProfiles.push(neighbor);
          processed.add(neighbor.id);
        }
      }

      if (clusterProfiles.length > 1) {
        const avgLat =
          clusterProfiles.reduce((sum, cp) => sum + (cp.lat ?? userLocation.lat), 0) /
          clusterProfiles.length;
        const avgLng =
          clusterProfiles.reduce((sum, cp) => sum + (cp.lng ?? userLocation.lng), 0) /
          clusterProfiles.length;
        clusters.push({
          id: `cluster-${p.id}`,
          lat: avgLat,
          lng: avgLng,
          profiles: clusterProfiles,
          isCluster: true,
        });
      } else {
        clusters.push({
          id: p.id,
          lat: pLat,
          lng: pLng,
          profiles: clusterProfiles,
          isCluster: false,
        });
      }
    }

    // Jitter overlapping or very close markers at high zoom levels (zoom >= 16)
    if (zoom >= 16) {
      const groupThreshold = 0.0002; // ~20 meters
      const groups: Array<typeof clusters> = [];

      clusters.forEach((c) => {
        let placed = false;
        for (const group of groups) {
          const rep = group[0];
          const dist = Math.sqrt(Math.pow(c.lat - rep.lat, 2) + Math.pow(c.lng - rep.lng, 2));
          if (dist < groupThreshold) {
            group.push(c);
            placed = true;
            break;
          }
        }
        if (!placed) {
          groups.push([c]);
        }
      });

      groups.forEach((group) => {
        if (group.length > 1) {
          const centerLat = group.reduce((sum, c) => sum + c.lat, 0) / group.length;
          const centerLng = group.reduce((sum, c) => sum + c.lng, 0) / group.length;
          const radius = 0.00025; // ~25 meters spreading circle

          group.forEach((c, idx) => {
            const angle = (idx * 2 * Math.PI) / group.length;
            c.lat = centerLat + Math.cos(angle) * radius;
            c.lng = centerLng + Math.sin(angle) * radius;
          });
        }
      });
    }

    return clusters;
  }, [filteredProfiles, zoom, userLocation]);

  // Debug: Log when selectedProfile changes
  useEffect(() => {
    if (selectedProfile) {
      console.log('🗺️ Selected profile:', selectedProfile.name);
    }
  }, [selectedProfile]);

  // Segmented control: 3 tabs. Calculate indicator x offset (0% | 33.33% | 66.66%)
  const tabIndex = viewMode === 'grid' ? 0 : viewMode === 'map' ? 1 : 2;

  return (
    <div className="h-full min-h-0 flex flex-col bg-bg relative">
      {/* Unified Screen Header (Grab/Foodpanda inspired layout) */}
      <div className="flex-shrink-0 bg-d80 border-b border-d90/25 shadow-sm z-[120] px-4 pt-safe pb-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2.5">
          {/* Left Side: Logo & Location Clickable Selector */}
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-8.5 h-8.5 rounded-full bg-wh/10 hover:bg-wh/20 text-wh flex items-center justify-center border border-wh/10 transition-colors shrink-0 cursor-pointer"
              >
                <ArrowLeft size={15} strokeWidth={2.5} />
              </button>
            )}
            <div className="flex flex-col min-w-0">
              <Logo showWordmark={true} size={15} variant="white" />
              <button
                type="button"
                onClick={() => setShowLocationInput(!showLocationInput)}
                className="flex items-center gap-1 mt-0.5 text-[10.5px] font-body font-bold text-wh/90 hover:text-wh bg-wh/10 hover:bg-wh/20 px-2 py-0.5 rounded-full cursor-pointer shrink-0 transition-all self-start"
              >
                <MapPin size={9} className="text-wh" />
                <span className="truncate max-w-[110px]">{shortLocationName}</span>
                <span className="text-[7.5px] text-wh/85">▼</span>
              </button>
            </div>
          </div>

          {/* Right Side: Compact View switcher segmented control */}
          <div className="relative flex p-1 bg-wh/10 rounded-full border border-wh/10 pointer-events-auto w-[210px] h-[38px] shrink-0">
            {/* Active Highlight (Sliding background) */}
            <div className="absolute inset-y-1 left-1 right-1 pointer-events-none flex" aria-hidden>
              <motion.div
                className="h-full bg-wh rounded-full shadow-sm"
                style={{ width: '33.33%' }}
                initial={false}
                animate={{ x: `${tabIndex * 100}%` }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            </div>

            {/* List Tab */}
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'relative z-10 flex-1 flex items-center justify-center gap-1.5 py-1 rounded-full font-brand font-black text-xs transition-colors duration-200 cursor-pointer min-h-0 h-full',
                viewMode === 'grid' ? 'text-d80 font-black' : 'text-wh hover:text-wh',
              )}
            >
              <Grid3x3 className="w-3.5 h-3.5" />
              <span>{t('discover.viewGrid')}</span>
            </button>

            {/* Map Tab */}
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={cn(
                'relative z-10 flex-1 flex items-center justify-center gap-1.5 py-1 rounded-full font-brand font-black text-xs transition-colors duration-200 cursor-pointer min-h-0 h-full',
                viewMode === 'map' ? 'text-d80 font-black' : 'text-wh hover:text-wh',
              )}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t('discover.viewMap')}</span>
            </button>

            {/* Jobs Tab */}
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              aria-pressed={viewMode === 'feed'}
              className={cn(
                'relative z-10 flex-1 flex items-center justify-center gap-1.5 py-1 rounded-full font-brand font-black text-xs transition-colors duration-200 cursor-pointer min-h-0 h-full',
                viewMode === 'feed' ? 'text-d80 font-black' : 'text-wh hover:text-wh',
              )}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>{t('discover.viewFeed')}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Search Location input row */}
        {showLocationInput && (
          <div className="relative flex gap-2 items-center bg-wh/10 border border-wh/15 rounded-2xl h-11 px-3 mt-1 z-30">
            <MapPin className="text-wh/75 mr-1.5 w-4 h-4 shrink-0" />
            <input
              type="text"
              placeholder="Type city or location name..."
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              className="flex-1 bg-transparent font-body text-sm text-wh placeholder:text-wh/50 focus:outline-none h-full"
            />
            {locationQuery && (
              <button
                type="button"
                onClick={() => setLocationQuery('')}
                className="p-1 hover:bg-wh/10 rounded-full text-wh/75 hover:text-wh transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                handleDetectLocation();
                setShowLocationInput(false);
              }}
              className="p-1.5 bg-wh/15 border border-wh/10 rounded-xl text-wh hover:bg-wh/25 active:scale-95 transition-all shrink-0 cursor-pointer"
              title="Use current GPS location"
            >
              <Navigation className="w-3.5 h-3.5 fill-current" />
            </button>

            {/* Location Suggestions Dropdown */}
            {locationQuery.trim().length >= 3 && locationSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-[140] bg-wh border border-line rounded-2xl shadow-xl mt-1.5 overflow-hidden text-i0">
                {locationSuggestions.map((hit) => (
                  <button
                    key={`${hit.lat}-${hit.lng}`}
                    type="button"
                    onMouseDown={() => {
                      setCenter([hit.lat, hit.lng]);
                      setLocationQuery(hit.displayName);
                      setLocationSuggestions([]);
                      setShowLocationInput(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-xs text-i1 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-i3 shrink-0" />
                    <span className="truncate">{hit.displayName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
        {/* Feed View */}
        {viewMode === 'feed' && (
          <AnimatePresence mode="wait">
            <motion.div
              key="feed"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="flex-1 flex flex-col h-full overflow-hidden"
            >
              <FeedView
                currentUser={currentUser}
                profileModels={profileModels}
                userLocation={userLocation}
                onRequireCompleteProfile={onRequireCompleteProfile}
                onMatchDetected={onMatchDetected}
                browseOnlyMode={browseOnlyMode}
              />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Grid View */}
        {viewMode === 'grid' ? (
          <div className="h-full overflow-y-auto pb-nav relative">

            {/* Search, location, category & live banner panel - scrolls under sticky header */}
            <div className="bg-wh border-b border-line shadow-sm flex-shrink-0 relative z-10">
              {/* Search bar + Pasabog chip + Filter */}
              <div className="px-4 py-3 space-y-2 relative z-20">
                <div className="flex gap-2 items-center h-12">
                  <div className="relative flex-1 min-w-0 h-full">
                    <div className="relative h-full flex items-center">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-i3 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search skills (e.g., Carpentry, Plumbing)..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setActiveSearchFocus('grid')}
                        onBlur={() => setTimeout(() => setActiveSearchFocus(null), 200)}
                        className="w-full h-full pl-11 pr-10 bg-wh border border-line/50 shadow-sm rounded-2xl font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 focus:border-d60 transition-all"
                      />
                      <AnimatePresence>
                        {searchQuery && (
                          <motion.button
                            type="button"
                            aria-label="Clear search"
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

                    {/* Search suggestions dropdown */}
                    {activeSearchFocus === 'grid' && searchSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-[130] bg-wh border border-line/60 rounded-2xl shadow-xl mt-1.5 overflow-hidden">
                        {searchSuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onMouseDown={() => {
                              setSearchQuery(suggestion);
                              setActiveSearchFocus(null);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-sm text-i1 flex items-center gap-2.5 transition-colors"
                          >
                            <Search className="w-4 h-4 text-i3" />
                            <span>{suggestion}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {onSOSClick ? (
                    <button
                      type="button"
                      onClick={onSOSClick}
                      aria-label={t('common.emergency')}
                      className="h-12 shrink-0 px-3 rounded-2xl bg-a50 text-wh shadow-md hover:opacity-95 active:scale-[0.98] transition-all flex flex-col items-center justify-center min-w-[3.25rem]"
                    >
                      <Zap className="w-4.5 h-4.5 fill-white text-white" />
                      <span className="font-body font-extrabold text-[8px] leading-none mt-0.5 tracking-wide">
                        SOS
                      </span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setShowFilterSheet(true)}
                    aria-label={
                      activeFilterCount > 0
                        ? `${t('common.filters')} · ${t('common.filtersActive', { count: activeFilterCount })}`
                        : t('common.filters')
                    }
                    className="relative h-12 shrink-0 px-4 bg-d60 text-wh rounded-2xl shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center gap-1.5 justify-center"
                  >
                    <Filter className="w-4.5 h-4.5" />
                    <span className="font-body font-bold text-xs">{t('common.filters')}</span>
                    {activeFilterCount > 0 && (
                      <span className="ml-0.5 min-w-[20px] h-5 px-1.5 bg-wh text-d60 text-xs font-extrabold rounded-full flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>


              </div>

              {/* Category pills & Proximity selection Control */}
              <div className="px-4 pb-3 relative z-10">
                <div className="flex gap-2 overflow-x-auto scrollbar-hide py-2 px-1">
                  {/* Quick Distance Selector Pill */}
                  <button
                    type="button"
                    onClick={handleDistanceChange}
                    className="flex-shrink-0 min-h-[38px] px-4 py-1.5 rounded-full font-body font-semibold text-xs backdrop-blur-md transition-all flex items-center gap-1.5 active:scale-95 bg-i0/5 hover:bg-i0/10 border border-line/35 text-i2 hover:text-i1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-d60" />
                    <span>
                      {filters.maxDistance === 9999 ? 'All' : `${filters.maxDistance}km`} Radius
                    </span>
                  </button>

                  {SKILL_CATEGORIES.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={cn(
                          'flex-shrink-0 min-h-[38px] px-4.5 py-1.5 rounded-full font-body font-semibold text-xs transition-all active:scale-95 hover:scale-[1.02]',
                          isActive
                            ? isClient
                              ? 'bg-a50 text-white border-transparent shadow-sm shadow-a50/20 font-bold scale-[1.03]'
                              : 'bg-d70 text-white border-transparent shadow-sm shadow-d60/20 font-bold scale-[1.03]'
                            : 'bg-i0/5 hover:bg-i0/10 border border-line/35 text-i2 hover:text-i1 backdrop-blur-md',
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TARA! live banner */}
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
                        TARA! {onlineWorkers.length} workers available NOW
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Grid layout container */}
            <div className="px-3 py-4">
              {filteredProfiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-12">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 10 }}
                    className="w-24 h-24 bg-d10 rounded-full flex items-center justify-center mb-6"
                  >
                    <Search className="w-12 h-12 text-d60" />
                  </motion.div>
                  <h3 className="font-brand text-xl font-extrabold text-i0 mb-2">
                    {isGuest ? t('guest.signInToBrowse') : t('common.noMatches')}
                  </h3>
                  <p className="font-body text-base text-i2 mb-6 leading-relaxed">
                    {isGuest ? t('guest.signInToBrowseDesc') : t('common.noMatchesDesc')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (isGuest && onGuestSignUp) {
                        onGuestSignUp();
                        return;
                      }
                      setSearchQuery('');
                      setSelectedCategory('All');
                      resetFilters();
                    }}
                    className="px-6 py-3 bg-d60 text-wh font-body font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                  >
                    {isGuest ? t('common.signUp') : t('common.resetFilters')}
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
                        className="bg-wh rounded-2xl overflow-hidden text-left w-full min-w-0 premium-shadow hover:shadow-lg active:shadow-xl transition-all border border-line flex flex-col"
                        whileTap={{ scale: 0.97 }}
                        whileHover={{ y: -3 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                      >
                        {/* Pillar 1: Visual (Photo/Initials) */}
                        <div className="h-36 w-full bg-d5 relative flex-shrink-0 overflow-hidden">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt={profile.name}
                              className="w-full h-full object-cover animate-fade-in"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-3xl font-brand font-bold text-d60 bg-d5">
                              {profile.initials || profile.name[0]}
                            </div>
                          )}

                          {/* Availability / Online Indicator */}
                          {isAvailable && (
                            <div className="absolute top-2 right-2 px-2 py-0.5 bg-pos text-wh text-[10px] font-extrabold rounded-full flex items-center gap-1 shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-wh animate-pulse" />
                              OPEN
                            </div>
                          )}
                          {/* Verification badge */}
                          {profile.verificationTier === 'verified' && (
                            <div className="absolute top-2 left-2">
                              <VerificationBadge tier={2} size="sm" />
                            </div>
                          )}
                        </div>

                        {/* Content Area */}
                        <div className="p-3 h-28 flex-shrink-0 flex flex-col justify-between min-w-0">
                          {/* Pillar 2: Name */}
                          <div>
                            <h3 className="font-brand font-extrabold text-base text-i0 leading-tight truncate">
                              {profile.name}
                            </h3>
                          </div>

                          {/* Pillar 3: Distance / Status */}
                          <div className="flex items-center gap-1 text-i2 mt-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-d60 flex-shrink-0" />
                            <span className="font-body font-bold text-xs text-i1 truncate block">
                              {profile.distance.toFixed(1)} km away
                            </span>
                          </div>

                          {/* Pillar 4: Rating & Price */}
                          <div className="flex items-center justify-between gap-1 mt-2.5 pt-2 border-t border-line/40 min-w-0">
                            <div className="flex items-center gap-1 min-w-0 flex-shrink-0">
                              <Star className="w-3.5 h-3.5 fill-g50 text-g50 flex-shrink-0" />
                              <span className="font-body font-extrabold text-xs text-i0 truncate">
                                {profile.rating?.toFixed(1) || 'New'}
                              </span>
                            </div>
                            {(profile.hourlyRate || profile.dailyRate) && (
                              <div className="font-brand font-extrabold text-xs text-d70 truncate flex-shrink-0">
                                {profile.dailyRate
                                  ? formatPHP(profile.dailyRate, 'day')
                                  : formatPHP(profile.hourlyRate!, 'hr')}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}

                  {/* Locked teasers — blurred details until unlocked */}
                  {lockedPreviewProfiles.map((profile) => {
                    const photoUrl = profile.photo || profile.photoURL;
                    return (
                      <button
                        key={`locked-${profile.id}`}
                        type="button"
                        onClick={onUpgrade}
                        aria-label={t('paywall.cta')}
                        className="relative flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-wh text-left premium-shadow"
                      >
                        <div className="relative h-36 w-full flex-shrink-0 overflow-hidden bg-d5">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt=""
                              aria-hidden
                              draggable={false}
                              className="h-full w-full scale-110 object-cover blur-md"
                            />
                          ) : (
                            <div className="h-full w-full bg-d10" />
                          )}
                          <div className="absolute inset-0 bg-i0/30" />
                          <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-g50 text-wh shadow-md">
                            <Crown className="h-5 w-5" />
                          </span>
                        </div>
                        <div className="p-3">
                          <div className="h-3.5 w-24 rounded-full bg-line" />
                          <div className="mt-2 h-3 w-16 rounded-full bg-line/70" />
                          <div className="mt-2.5 flex items-center gap-1 border-t border-line/40 pt-2">
                            <MapPin className="h-3.5 w-3.5 text-d60" />
                            <span className="font-body text-xs font-bold text-i1">
                              {profile.distance.toFixed(1)}km
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {/* Nearby paywall — free tier saw the N nearest; rest locked */}
                  {lockedNearbyCount > 0 && (
                    <button
                      type="button"
                      onClick={onUpgrade}
                      className="col-span-2 flex items-center gap-4 rounded-2xl border border-g30 bg-g10 px-4 py-4 text-left transition-transform active:scale-[0.99]"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-g50 text-wh">
                        <Crown className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-brand text-base font-extrabold text-i0">
                          {t('paywall.gridLocked', { locked: lockedNearbyCount })}
                        </span>
                        <span className="block font-body text-sm text-i2">
                          {t('paywall.gridLockedDesc')}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-a50 px-4 py-2 font-body text-xs font-bold text-wh">
                        {t('paywall.cta')}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : viewMode === 'map' ? (
          <div className="relative h-full w-full bg-[#121212]">
            {/* Map (Spans 100% of container height) */}
            <div className="absolute inset-0 z-0 [&_img]:opacity-50">
              <Map
                center={center}
                zoom={zoom}
                onBoundsChanged={({ center, zoom }) => {
                  setCenter(center);
                  setZoom(zoom);
                }}
              >
                {/* User Location Marker */}
                <Marker width={48} anchor={[userLocation.lat, userLocation.lng]}>
                  <div className="relative pointer-events-none">
                    <div className="w-12 h-12 bg-d60 rounded-full border-[3px] border-wh shadow-xl flex items-center justify-center text-wh relative z-10">
                      <User className="w-6 h-6" />
                    </div>
                    <div className="absolute -inset-2 bg-d30 rounded-full animate-ping opacity-25" />
                  </div>
                </Marker>

                {/* Clustered / Single Markers */}
                {mapClusters.map((cluster) => {
                  if (cluster.isCluster) {
                    const count = cluster.profiles.length;
                    return (
                      <Marker
                        key={cluster.id}
                        width={46}
                        anchor={[cluster.lat, cluster.lng]}
                        onClick={() => {
                          console.log(`🗺️ Expanding cluster with ${count} profiles`);
                          handleZoomToFitCluster(cluster.profiles);
                          return true;
                        }}
                      >
                        <div
                          className="relative pointer-events-auto cursor-pointer hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
                          style={{ width: 46, height: 46 }}
                        >
                          <div className="absolute -inset-1.5 bg-d50/20 rounded-full animate-ping opacity-75 pointer-events-none" />
                          <div className="w-full h-full rounded-full bg-d70 border-[3.5px] border-wh shadow-2xl flex items-center justify-center text-wh font-brand font-extrabold text-base">
                            {count}
                          </div>
                        </div>
                      </Marker>
                    );
                  }

                  const profile = cluster.profiles[0];
                  const photoUrl = profile.photo || profile.photoURL;
                  const isAvailable = profile.available || profile.availability === 'available';
                  const isSelected = selectedProfile?.id === profile.id;
                  const markerSize = isSelected ? 56 : 44;

                  return (
                    <Marker
                      key={profile.id}
                      width={markerSize}
                      anchor={[cluster.lat, cluster.lng]}
                      onClick={() => {
                        console.log('🎯 Marker clicked:', profile.name);
                        setSelectedProfile(profile);
                        setCenter([cluster.lat, cluster.lng]);
                        return true;
                      }}
                    >
                      <div
                        className="relative pointer-events-auto cursor-pointer"
                        style={{ width: markerSize, height: markerSize }}
                      >
                        {isAvailable && (
                          <div className="absolute -inset-2 bg-pos rounded-full animate-ping opacity-25 pointer-events-none" />
                        )}
                        <motion.div
                          className={cn(
                            'w-full h-full rounded-full border-[3px] border-wh shadow-xl relative z-10 overflow-hidden',
                            isAvailable ? 'bg-pos' : 'bg-i2',
                            isSelected && 'ring-4 ring-d60',
                          )}
                          animate={{ scale: isSelected ? 1.18 : 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                        >
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt=""
                              className="w-full h-full object-cover pointer-events-none select-none !opacity-100"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-wh font-brand font-bold text-sm pointer-events-none select-none">
                              {profile.initials || profile.name[0]}
                            </div>
                          )}
                        </motion.div>
                      </div>
                    </Marker>
                  );
                })}
              </Map>
            </div>

            {/* Gradient Scrim - Faint Black + Teal overlay at the top of the map */}
            <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-black/25 via-d80/10 to-transparent z-[5] pointer-events-none" />

            {/* Recenter Button (Floats dynamically at bottom right above bottom toggle/nav) */}
            <div className="absolute bottom-24 right-4 z-10 pointer-events-auto">
              <button
                type="button"
                onClick={handleRecenter}
                className="bg-wh p-3 rounded-full shadow-lg border border-line/60 hover:bg-d5 transition-colors active:scale-95 text-d60 flex items-center justify-center"
                title="Go to my location"
              >
                <Navigation className="w-5 h-5 fill-current" />
              </button>
            </div>

            {/* Custom Map Zoom Controls */}
            <div className="absolute top-44 right-4 z-10 flex flex-col gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.min(18, prev + 1))}
                className="bg-wh w-10 h-10 rounded-full shadow-lg border border-line/60 hover:bg-d5 transition-colors active:scale-95 text-d60 flex items-center justify-center"
                title="Zoom In"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.max(10, prev - 1))}
                className="bg-wh w-10 h-10 rounded-full shadow-lg border border-line/60 hover:bg-d5 transition-colors active:scale-95 text-d60 flex items-center justify-center"
                title="Zoom Out"
              >
                <Minus className="w-5 h-5" />
              </button>
            </div>

            {/* Floating Search Panel (Overlay on map) */}
            <div className="absolute top-4 left-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
              {/* Row 1: Compact Search Pill (Back + Input + Toggle Pin + SOS + Filter) */}
              <div className="relative z-[50] flex gap-2 pointer-events-auto items-center bg-wh/95 backdrop-blur-md rounded-2xl shadow-lg border border-line/50 h-12 px-3">
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="mr-1 text-i2 hover:text-i0 hover:bg-bg p-1.5 rounded-xl transition-colors shrink-0 flex items-center justify-center"
                    aria-label="Back"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                )}

                <div className="relative flex-1 min-w-0 h-full">
                  <div className="relative h-full flex items-center">
                    <Search className="h-4.5 w-4.5 text-i3 mr-2 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search skills (e.g., Carpentry, Plumbing)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setActiveSearchFocus('map')}
                      onBlur={() => setTimeout(() => setActiveSearchFocus(null), 200)}
                      className="w-full h-full bg-transparent font-body text-sm text-i0 placeholder:text-i3 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="p-1 hover:bg-bg rounded-full text-i3 hover:text-i1 transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="w-[1px] h-6 bg-line self-center shrink-0" />

                {/* SOS Button */}
                {onSOSClick && (
                  <button
                    type="button"
                    onClick={onSOSClick}
                    className="p-2.5 bg-a50 text-wh rounded-xl shadow-sm hover:opacity-95 active:scale-95 transition-all shrink-0 flex items-center justify-center"
                    title="SOS broadcast"
                  >
                    <Zap className="w-4 h-4 fill-white" />
                  </button>
                )}

                {/* Filter Button */}
                <button
                  type="button"
                  onClick={() => setShowFilterSheet(true)}
                  className="relative p-2.5 bg-d60 text-wh rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all shrink-0 flex items-center justify-center"
                >
                  <Filter className="w-4 h-4" />
                  {(filters.verifiedOnly ||
                    filters.availableNow ||
                    filters.minRating != null ||
                    filters.maxDistance !== 25) && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-a50 text-wh text-[9px] font-extrabold rounded-full flex items-center justify-center">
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

                {/* Search suggestions dropdown - placed under parent container for full width and top layering */}
                {activeSearchFocus === 'map' && searchSuggestions.length > 0 && (
                  <div className="absolute top-[calc(100%+10px)] left-0 right-0 z-[130] bg-wh border border-line/60 rounded-2xl shadow-xl overflow-hidden pointer-events-auto">
                    {searchSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onMouseDown={() => {
                          setSearchQuery(suggestion);
                          setActiveSearchFocus(null);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-sm text-i1 flex items-center gap-2.5 transition-colors"
                      >
                        <Search className="w-4 h-4 text-i3" />
                        <span>{suggestion}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>


              {/* Row 3: Category pills floating horizontally */}
              <div className="relative z-[10] pointer-events-auto flex gap-2 overflow-x-auto scrollbar-hide py-1.5 px-0.5">
                {/* Quick Distance Selector Pill */}
                <button
                  type="button"
                  onClick={handleDistanceChange}
                  className="flex-shrink-0 min-h-[38px] px-4 py-1.5 bg-white/70 hover:bg-white/85 backdrop-blur-md border border-line/35 rounded-full font-body font-semibold text-xs text-i2 hover:text-i1 transition-all active:scale-95 shadow-sm flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-d60" />
                  <span>{filters.maxDistance === 9999 ? 'All' : `${filters.maxDistance}km`}</span>
                </button>

                {SKILL_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        'flex-shrink-0 min-h-[38px] px-4.5 py-1.5 rounded-full font-body font-semibold text-xs transition-all active:scale-95 hover:scale-[1.02] shadow-sm',
                        isActive
                          ? isClient
                            ? 'bg-a50 text-white border-transparent shadow-sm shadow-a50/20 font-bold scale-[1.03]'
                            : 'bg-d70 text-white border-transparent shadow-sm shadow-d60/20 font-bold scale-[1.03]'
                          : 'bg-white/70 hover:bg-white/85 border border-line/35 text-i2 hover:text-i1 backdrop-blur-md',
                      )}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {/* Row 4: TARA! live banner */}
              <AnimatePresence>
                {onlineWorkers.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                    className="pointer-events-auto p-2 bg-pos-bg/95 backdrop-blur-md border-l-4 border-pos rounded-r-lg shadow-sm w-fit"
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-pos animate-pulse" />
                      <span className="font-body font-bold text-xs text-pos">
                        TARA! {onlineWorkers.length} available NOW
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Selected Profile Quick View Modal */}
            <AnimatePresence mode="wait">
              {selectedProfile && (
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                  className="absolute bottom-20 left-0 right-0 z-[100] pointer-events-auto"
                >
                  <div
                    className="bg-wh mx-4 mb-4 rounded-[24px] shadow-[0_16px_40px_rgba(8,87,77,0.16)] border border-line/80 relative overflow-hidden flex flex-col pointer-events-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Premium Cover Banner */}
                    <div
                      className={cn(
                        'h-20 w-full bg-gradient-to-r relative shrink-0',
                        getProfileGradient(selectedProfile.id),
                      )}
                    >
                      {/* Close button (top-right of banner) */}
                      <button
                        type="button"
                        aria-label="Isara"
                        onClick={() => setSelectedProfile(null)}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-sm flex items-center justify-center text-wh border-0 cursor-pointer transition-colors z-10"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </div>

                    {/* Card Content Area */}
                    <div className="relative px-5 pb-5 pt-3">
                      {/* Avatar Overlapping Banner */}
                      <div className="-mt-14 mb-3 relative flex items-end justify-between">
                        <div className="relative">
                          <Avatar
                            src={selectedProfile.photo || selectedProfile.photoURL}
                            name={selectedProfile.name}
                            size={76}
                            verified={selectedProfile.verificationTier === 'verified'}
                          />
                          {(selectedProfile.available ||
                            selectedProfile.availability === 'available') && (
                            <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-pos rounded-full border-[2.5px] border-white shadow-sm animate-pulse" />
                          )}
                        </div>

                        {/* Starting Rate Badge */}
                        {(selectedProfile.hourlyRate || selectedProfile.dailyRate) && (
                          <div className="bg-g10 border border-g30/30 px-3 py-1.5 rounded-xl text-g60 font-brand font-black text-sm shadow-sm">
                            {selectedProfile.dailyRate
                              ? formatPHP(selectedProfile.dailyRate, 'day')
                              : formatPHP(selectedProfile.hourlyRate!, 'hr')}
                          </div>
                        )}
                      </div>

                      {/* Name & Title */}
                      <div className="mb-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-brand font-black text-xl text-i0 leading-tight">
                            {selectedProfile.name}
                          </h3>
                        </div>
                        <p className="font-body text-[13px] font-semibold text-i2 mt-0.5">
                          {selectedProfile.skills?.[0] || 'Skilled Worker'}
                        </p>
                      </div>

                      {/* Micro Pill Badges (Modern & Clean Stats) */}
                      <div className="flex items-center gap-2 flex-wrap mb-4">
                        {/* Rating Badge */}
                        <div className="bg-[#FFF9E6] border border-g30/20 text-g60 px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-brand font-black">
                          <Star className="w-3.5 h-3.5 fill-g50 text-g50" />
                          <span>{selectedProfile.rating?.toFixed(1) || 'New'}</span>
                        </div>

                        {/* Distance Badge */}
                        <div className="bg-d5 border border-d10/40 text-d70 px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-brand font-black">
                          <MapPin className="w-3.5 h-3.5 text-d60" />
                          <span>{selectedProfile.distance.toFixed(1)} km</span>
                        </div>

                        {/* Experience Badge */}
                        {selectedProfile.yearsOfExperience !== undefined &&
                          selectedProfile.yearsOfExperience > 0 && (
                            <div className="bg-[#FFF3E6] border border-a30/20 text-a60 px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-brand font-black">
                              <Briefcase className="w-3.5 h-3.5 text-a50" />
                              <span>{selectedProfile.yearsOfExperience} yrs exp</span>
                            </div>
                          )}
                      </div>

                      {/* Tagline directly from Profile Model */}
                      {(() => {
                        const tagline = profileModels?.[selectedProfile.id]?.tagline?.trim();
                        if (!tagline) return null;
                        return (
                          <p className="font-brand font-black text-sm text-d80 italic leading-snug mb-3">
                            "{tagline}"
                          </p>
                        );
                      })()}

                      {/* Bio Snippet directly from Profile Model (No Bullshit Info) */}
                      {(() => {
                        const bio = profileModels?.[selectedProfile.id]?.bio?.trim();
                        if (!bio) return null;
                        return (
                          <p className="text-xs text-i2 font-body italic line-clamp-1 mb-4 leading-relaxed bg-bg/50 p-2.5 rounded-xl border border-line/30">
                            "{bio}"
                          </p>
                        );
                      })()}

                      {/* Top Skills Tags (max 3) */}
                      {selectedProfile.skills && selectedProfile.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-5">
                          {selectedProfile.skills.slice(0, 3).map((skill, idx) => (
                            <span
                              key={`${skill}-${idx}`}
                              className="text-[10px] font-body font-bold px-2.5 py-0.5 bg-d5 border border-d10/10 text-d70 rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                          {selectedProfile.skills.length > 3 && (
                            <span className="text-[10px] font-bold text-i3 self-center ml-1">
                              +{selectedProfile.skills.length - 3} iba pa
                            </span>
                          )}
                        </div>
                      )}

                      {/* View Full Profile CTA */}
                      <button
                        onClick={() => {
                          if (browseOnlyMode) {
                            onRequireCompleteProfile?.();
                            return;
                          }
                          console.log('👁️ View full profile:', selectedProfile.id);
                          onProfileClick(selectedProfile.id);
                        }}
                        className="w-full py-3.5 bg-a50 hover:from-a60 hover:to-a70 text-wh rounded-2xl font-body font-bold text-base transition-all shadow-[0_6px_16px_rgba(255,95,31,0.25)] flex items-center justify-center gap-2 border-0 cursor-pointer"
                      >
                        <span>
                          {browseOnlyMode
                            ? 'Kumpletuhin ang profile para sa buong detalye'
                            : 'View Full Profile'}
                        </span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : null}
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
