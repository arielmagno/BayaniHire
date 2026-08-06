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
import { resolvePrimaryWorkerSkill, resolveWorkerSkills } from '../../lib/profileSkills';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import { isNearbyPaywallActive } from '../../lib/nearbyPaywall';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import {
  NominatimHit,
  reverseGeocodePhilippines,
  searchPhilippinesPlaces,
} from '../../lib/nominatimGeocode';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { SaveButton } from '../ui/SaveButton';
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
import { LockedProfilePreview } from './LockedProfilePreview';

type ViewMode = 'grid' | 'map' | 'feed';

const BRAND_GRADIENTS = [
  'bg-d60',
  'bg-d70',
  'bg-d80',
  'bg-d50',
  'bg-d90',
  'bg-d40',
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
  /** Opens the pricing / upgrade sheet when the free-tier nearby limit is reached. */
  onUpgrade?: () => void;
  /** Worker viewing their own client job post → applications / status. */
  onViewOwnJob?: (jobId: string) => void;
  /** Initial / controlled discover mode from route (`/discover`, `/discover/map`, `/discover/jobs`). */
  initialViewMode?: ViewMode;
  /** Sync URL when user switches List / Map / Jobs without stacking history. */
  onViewModeChange?: (mode: ViewMode) => void;
  /** Enter the immersive Swipe deck (CardStackView) from the Hanap switcher. */
  onEnterSwipe?: () => void;
  /** Seed the category filter (e.g. tapped from the Home service grid). */
  initialCategory?: string;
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
  onViewOwnJob,
  initialViewMode = 'grid',
  onViewModeChange,
  onEnterSwipe,
  initialCategory,
}) => {
  const isClient = currentUser?.accountType === 'hiring-manager';
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [lockedPreview, setLockedPreview] = useState<Profile | null>(null);
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(14);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const infoToast = useInfoToast();
  const { filters, updateFilters, resetFilters, isPremiumUser, freeNearbyLimit } = useMatch();
  const { t } = useTranslation();

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    onViewModeChange?.(mode);
  };

  const activeFilterCount = [
    filters.verifiedOnly,
    filters.availableNow,
    filters.minRating != null,
    filters.maxDistance !== 25,
  ].filter(Boolean).length;

  const [locationQuery, setLocationQuery] = useState('');
  const [showLocationInput, setShowLocationInput] = useState(false);
  // Default the discover location label to the area set on Home (profile.location),
  // so /discover, /discover/map and /discover/jobs open on the user's location
  // instead of "Select location". A manual search (locationQuery) takes over.
  const homeLocationLabel =
    currentUser?.location?.city?.trim() || currentUser?.location?.address?.trim() || '';
  const shortLocationName = useMemo(() => {
    const source = locationQuery || homeLocationLabel;
    if (!source) return t('discover.selectLocation');
    const firstComma = source.indexOf(',');
    return firstComma > -1 ? source.substring(0, firstComma) : source;
  }, [locationQuery, homeLocationLabel, t]);
  const [locationSuggestions, setLocationSuggestions] = useState<NominatimHit[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory ?? 'All');

  // Seed / re-seed the category filter when Home passes a tapped trade.
  useEffect(() => {
    if (initialCategory) setSelectedCategory(initialCategory);
  }, [initialCategory]);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [activeSearchFocus, setActiveSearchFocus] = useState<'feed' | 'grid' | 'map' | null>(null);

  // Filtered autocomplete suggestions based on the searchQuery
  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(searchQuery);
  }, [searchQuery]);

  // Dynamic Distance Recalculation based on current map center
  const computedProfiles = useMemo(() => {
    return profiles.map((p) => {
      const full = profileModels?.[p.id];
      const syncedSkills = resolveWorkerSkills(full ?? p);
      const lat = p.lat;
      const lng = p.lng;
      const withSkills = syncedSkills.length > 0 ? { ...p, skills: syncedSkills } : p;
      if (lat !== undefined && lng !== undefined) {
        const dist = calculateDistance(center[0], center[1], lat, lng);
        return { ...withSkills, distance: dist };
      }
      return { ...withSkills, distance: 999 };
    });
  }, [profiles, profileModels, center]);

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
    infoToast('Detecting location...', 'Fetching your GPS coordinates.');
    void (async () => {
      const { getDevicePosition } = await import('../../lib/nativePermissions');
      const pos = await getDevicePosition({
        enableHighAccuracy: true,
        timeout: 8_000,
        maximumAge: 0,
      });
      if (!pos) {
        errorToast('Location not found', 'Please check your browser permissions.');
        return;
      }
      const { lat: latitude, lng: longitude } = pos;
      setCenter([latitude, longitude]);
      setZoom(14);
      successToast('Location detected!', 'Map centered on your current position.');
      try {
        const displayName = await reverseGeocodePhilippines(latitude, longitude);
        setLocationQuery(displayName);
      } catch {
        setLocationQuery(`My Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
      }
    })();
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
      const skills = resolveWorkerSkills(profile);
      const matchesSearch =
        !searchQuery ||
        profile.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skills.some((skill) => skill.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'All' ||
        skills.some((skill) =>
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
  // Grindr model: everyone is visible in grid/map. For free users, profiles
  // beyond today's free allowance (base + check-in bonus) are "locked" — blurred;
  // tapping one routes to the upgrade sheet instead of opening the profile.
  const filteredProfiles = sortedMatchingProfiles;
  const lockedIdSet = useMemo(() => {
    if (!paywallActive) return new Set<string>();
    return new Set(sortedMatchingProfiles.slice(freeNearbyLimit).map((p) => p.id));
  }, [sortedMatchingProfiles, paywallActive, freeNearbyLimit]);
  const lockedNearbyCount = lockedIdSet.size;

  // ✅ REVAMP 2026: Count online workers for TARA! banner
  const onlineWorkers = useMemo(
    () => filteredProfiles.filter((p) => p.available),
    [filteredProfiles],
  );

  /** Top skills in the current map filter — quick scan of the neighborhood. */
  const neighborhoodSkills = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const profile of filteredProfiles) {
      for (const skill of resolveWorkerSkills(profile).slice(0, 4)) {
        const key = skill.trim();
        if (!key) continue;
        counts[key] = (counts[key] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10);
  }, [filteredProfiles]);

  const focusSkillOnMap = (skill: string) => {
    setSearchQuery(skill);
    setSelectedCategory('All');
    setSelectedProfile(null);
  };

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

  // Hanap segmented control: 4 tabs (Listahan · Swipe · Mapa · Trabaho).
  // Swipe (index 1) opens the immersive CardStackView, so it never holds the
  // slider here; the pill highlights the active list/map/feed mode only.
  const tabIndex = viewMode === 'grid' ? 0 : viewMode === 'map' ? 2 : 3;

  return (
    <div data-presence="operational" className="relative flex h-full min-h-0 flex-col bg-bg font-body">
      {/* Discover chrome — roomy Dagat strip */}
      <div className="z-[120] flex-shrink-0 border-b border-d90/25 bg-d80 px-4 pb-4 pt-safe shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('discover.back')}
            disabled={!onBack}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-d30/80 bg-d90/80 text-wh transition-colors hover:bg-d60 focus:outline-none focus:ring-2 focus:ring-wh/40 disabled:opacity-40"
          >
            <ArrowLeft size={18} strokeWidth={2.5} />
          </button>

          <div className="min-w-0 flex-1">
            <Logo showWordmark size={18} variant="white" />
          </div>

          <div
            className="relative flex h-11 w-[196px] shrink-0 rounded-full border border-d30 bg-d90 p-1"
            role="tablist"
            aria-label={t('discover.viewSwitch')}
          >
            <div className="pointer-events-none absolute inset-y-1 left-1 right-1 flex" aria-hidden>
              <motion.div
                className="h-full rounded-full bg-wh shadow-sm"
                style={{ width: '25%' }}
                initial={false}
                animate={{ x: `${tabIndex * 100}%` }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            </div>

            {(
              [
                {
                  key: 'grid',
                  label: t('discover.viewGrid'),
                  icon: Grid3x3,
                  active: viewMode === 'grid',
                  onClick: () => changeViewMode('grid'),
                },
                {
                  key: 'swipe',
                  label: t('discover.viewSwipe'),
                  icon: Sparkles,
                  active: false,
                  onClick: () => onEnterSwipe?.(),
                },
                {
                  key: 'map',
                  label: t('discover.viewMap'),
                  icon: MapPin,
                  active: viewMode === 'map',
                  onClick: () => changeViewMode('map'),
                },
                {
                  key: 'feed',
                  label: isClient ? t('discover.viewOffers') : t('discover.viewFeed'),
                  icon: Briefcase,
                  active: viewMode === 'feed',
                  onClick: () => changeViewMode('feed'),
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  onClick={tab.onClick}
                  aria-label={tab.label}
                  aria-pressed={tab.active}
                  title={tab.label}
                  className={cn(
                    'relative z-10 flex h-full min-h-0 flex-1 items-center justify-center rounded-full transition-colors duration-200',
                    tab.active ? 'text-d80' : 'text-wh/85 hover:text-wh',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLocationInput(!showLocationInput)}
          className="mt-3 flex min-h-11 w-full items-center gap-2 rounded-2xl border border-d30/70 bg-d90/70 px-3.5 py-2.5 text-left transition-colors hover:bg-d60 focus:outline-none focus:ring-2 focus:ring-wh/40"
        >
          <MapPin size={14} className="shrink-0 text-wh" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-body text-sm font-semibold text-wh/95">
            {shortLocationName}
          </span>
          <span className="shrink-0 font-body text-[10px] text-wh/70" aria-hidden>
            ▼
          </span>
        </button>

        {/* Collapsible Search Location input row */}
        {showLocationInput && (
          <div className="relative z-30 mt-2.5 flex h-12 items-center gap-2 rounded-2xl border border-d30 bg-d90 px-3">
            <MapPin className="mr-1 h-4 w-4 shrink-0 text-wh/75" />
            <input
              type="text"
              placeholder={t('discover.locationPlaceholder')}
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              className="h-full flex-1 bg-transparent font-body text-base text-wh placeholder:text-wh/50 focus:outline-none"
            />
            {locationQuery && (
              <button
                type="button"
                onClick={() => setLocationQuery('')}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-wh/75 transition-colors hover:bg-d60 hover:text-wh"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                handleDetectLocation();
                setShowLocationInput(false);
              }}
              className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-d30 bg-d60 p-1.5 text-wh transition-all hover:bg-d70 active:scale-95"
              title={t('discover.useGps')}
            >
              <Navigation className="h-3.5 w-3.5 fill-current" />
            </button>

            {locationQuery.trim().length >= 3 && locationSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-[140] mt-1.5 overflow-hidden rounded-[20px] border border-line bg-wh text-i0 shadow-xl">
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
                    className="flex w-full cursor-pointer items-center gap-2 border-b border-line/30 px-4 py-2.5 text-left font-body text-xs text-i1 transition-colors last:border-b-0 hover:bg-d5"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-i3" />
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
                onViewOwnJob={onViewOwnJob}
                onRequirePremium={onUpgrade}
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
                        className="w-full h-full pl-11 pr-10 bg-wh border border-line/50 shadow-sm rounded-xl font-body text-base text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 focus:border-d60 transition-all"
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
                      <div className="absolute top-full left-0 right-0 z-[130] bg-wh border border-line/60 rounded-[20px] shadow-xl mt-1.5 overflow-hidden">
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
                      className="flex h-12 min-w-[3.25rem] shrink-0 flex-col items-center justify-center rounded-2xl bg-neg px-3 text-wh shadow-md transition-all hover:bg-neg-light active:scale-[0.98]"
                    >
                      <Zap className="w-4.5 h-4.5 fill-wh text-wh" />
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
                    className="flex min-h-11 flex-shrink-0 items-center gap-1.5 rounded-full border border-line bg-bg px-4 py-1.5 font-body text-xs font-semibold text-i2 transition-all hover:bg-d5 hover:text-i1 active:scale-95"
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
                              ? 'bg-d60 text-wh border-transparent shadow-sm font-bold scale-[1.03]'
                              : 'bg-d70 text-wh border-transparent shadow-sm font-bold scale-[1.03]'
                            : 'bg-bg hover:bg-d5 border border-line text-i2 hover:text-i1',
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
                    className="mx-4 mb-3 rounded-r-xl border-l-4 border-d60 bg-d5 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 animate-pulse rounded-full bg-d60" />
                      <span className="font-body text-sm font-bold text-d70">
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
                    const locked = lockedIdSet.has(profile.id);
                    const primarySkill = resolvePrimaryWorkerSkill(profile);

                    const workerModel = profileModels?.[profile.id] ?? (profile as unknown as UserProfile);
                    return (
                      <div key={profile.id} className="relative min-w-0">
                      <motion.div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (locked) {
                            // Open the card normally, but as a blurred/redacted
                            // preview (no PII, no contact) with an upgrade CTA.
                            setLockedPreview(profile);
                            return;
                          }
                          if (browseOnlyMode) {
                            setSelectedProfile(profile);
                            return;
                          }
                          onProfileClick(profile.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (locked) setLockedPreview(profile);
                            else if (browseOnlyMode) setSelectedProfile(profile);
                            else onProfileClick(profile.id);
                          }
                        }}
                        aria-label={
                          locked
                            ? t('paywall.cta')
                            : primarySkill
                              ? `${profile.name}, ${primarySkill}`
                              : profile.name
                        }
                        className="flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[28px] border border-line bg-wh text-left premium-shadow transition-all hover:shadow-card active:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                        whileTap={{ scale: 0.97 }}
                        whileHover={{ y: -3 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                      >
                        {/* Pillar 1: Visual (Photo/Initials) */}
                        <div className="h-36 w-full bg-d5 relative flex-shrink-0 overflow-hidden">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt={locked ? '' : profile.name}
                              aria-hidden={locked || undefined}
                              draggable={locked ? false : undefined}
                              className={cn(
                                'w-full h-full object-cover animate-fade-in',
                                locked && 'scale-110 blur-md',
                              )}
                            />
                          ) : (
                            <div
                              className={cn(
                                'w-full h-full flex items-center justify-center text-3xl font-brand font-bold text-d60 bg-d5',
                                locked && 'blur-md',
                              )}
                            >
                              {locked ? '' : profile.initials || profile.name[0]}
                            </div>
                          )}

                          {locked ? (
                            <>
                              <div className="absolute inset-0 bg-i0/30" />
                              <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-g50 text-wh shadow-md">
                                <Crown className="h-5 w-5" />
                              </span>
                            </>
                          ) : (
                            <>
                              {/* Availability / Online Indicator */}
                              {isAvailable && (
                                <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-d60 px-2 py-0.5 text-[10px] font-extrabold text-wh shadow-sm">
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
                            </>
                          )}
                        </div>

                        {/* Content Area */}
                        <div className="flex h-[7.5rem] min-w-0 flex-shrink-0 flex-col justify-between p-3">
                          {/* Pillar 2: Name + skill (+ save) */}
                          <div className="flex min-w-0 items-start justify-between gap-1.5">
                            <div className="min-w-0 flex-1">
                              {locked ? (
                                <div className="h-4 w-24 rounded-full bg-line" />
                              ) : (
                                <>
                                  <h3 className="truncate font-brand text-base font-extrabold leading-tight text-i0">
                                    {profile.name}
                                  </h3>
                                  {primarySkill ? (
                                    <p className="mt-0.5 truncate font-body text-xs font-semibold text-d70">
                                      {primarySkill}
                                    </p>
                                  ) : null}
                                </>
                              )}
                            </div>
                            {!locked ? (
                              <div className="-mr-1 -mt-1 shrink-0">
                                <SaveButton
                                  target={{ kind: 'worker', worker: workerModel }}
                                  variant="plain"
                                  size="sm"
                                />
                              </div>
                            ) : null}
                          </div>

                          {/* Pillar 3: Distance / Status */}
                          <div className="mt-1 flex min-w-0 items-center gap-1 text-i2">
                            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-d60" />
                            <span className="block truncate font-body text-xs font-bold text-i1">
                              {profile.distance.toFixed(1)} km away
                            </span>
                          </div>

                          {/* Pillar 4: Rating & Price */}
                          {locked ? (
                            <div className="mt-2.5 flex items-center gap-1 border-t border-line/40 pt-2">
                              <Crown className="h-3.5 w-3.5 text-g50" />
                              <span className="truncate font-body text-xs font-bold text-g60">
                                {t('paywall.cta')}
                              </span>
                            </div>
                          ) : (
                            <div className="mt-2.5 flex min-w-0 items-center justify-between gap-1 border-t border-line/40 pt-2">
                              <div className="flex min-w-0 flex-shrink-0 items-center gap-1">
                                <Star className="h-3.5 w-3.5 flex-shrink-0 fill-g50 text-g50" />
                                <span className="truncate font-body text-xs font-extrabold text-i0">
                                  {profile.rating?.toFixed(1) || 'New'}
                                </span>
                              </div>
                              {(profile.hourlyRate || profile.dailyRate) && (
                                <div className="flex-shrink-0 truncate font-brand text-xs font-extrabold text-d70">
                                  {profile.dailyRate
                                    ? formatPHP(profile.dailyRate, 'day')
                                    : formatPHP(profile.hourlyRate!, 'hr')}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                      </div>
                    );
                  })}

                  {/* Nearby paywall — free tier saw the N nearest; rest locked */}
                  {lockedNearbyCount > 0 && (
                    <button
                      type="button"
                      onClick={onUpgrade}
                      className="col-span-2 flex items-center gap-4 rounded-[28px] border border-g30 bg-g10 px-4 py-4 text-left transition-transform active:scale-[0.99]"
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
          <div className="relative h-full w-full bg-i0">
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

                {/* Clustered / Single Markers (unlocked nearest set) */}
                {mapClusters.map((cluster) => {
                  if (cluster.isCluster) {
                    const count = cluster.profiles.length;
                    return (
                      <Marker
                        key={cluster.id}
                        width={46}
                        anchor={[cluster.lat, cluster.lng]}
                        onClick={() => {
                          handleZoomToFitCluster(cluster.profiles);
                          return true;
                        }}
                      >
                        <div
                          className="relative flex cursor-pointer items-center justify-center pointer-events-auto transition-all hover:scale-105 active:scale-95"
                          style={{ width: 46, height: 46 }}
                        >
                          <div className="pointer-events-none absolute -inset-1.5 animate-ping rounded-full bg-d50/20 opacity-75" />
                          <div className="flex h-full w-full items-center justify-center rounded-full border-[3.5px] border-wh bg-d70 font-brand text-base font-extrabold text-wh shadow-2xl">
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
                  const locked = lockedIdSet.has(profile.id);
                  const markerSize = isSelected ? 52 : 42;
                  const primarySkill = resolvePrimaryWorkerSkill(profile);
                  const showSkillLabel = zoom >= 13 && Boolean(primarySkill) && !locked;

                  return (
                    <Marker
                      key={profile.id}
                      width={markerSize}
                      anchor={[cluster.lat, cluster.lng]}
                      onClick={() => {
                        if (locked) {
                          setLockedPreview(profile);
                          return true;
                        }
                        setSelectedProfile(profile);
                        setCenter([cluster.lat, cluster.lng]);
                        return true;
                      }}
                    >
                      <div
                        className="relative flex cursor-pointer flex-col items-center pointer-events-auto"
                        style={{ width: showSkillLabel ? 96 : markerSize }}
                      >
                        <div
                          className="relative"
                          style={{ width: markerSize, height: markerSize }}
                        >
                          {isAvailable && (
                            <div className="pointer-events-none absolute -inset-2 animate-ping rounded-full bg-d60 opacity-25" />
                          )}
                          <motion.div
                            className={cn(
                              'relative z-10 h-full w-full overflow-hidden rounded-full border-[3px] border-wh shadow-xl',
                              isAvailable ? 'bg-d60' : 'bg-i2',
                              isSelected && 'ring-4 ring-d30 ring-offset-1 ring-offset-transparent',
                            )}
                            animate={{ scale: isSelected ? 1.12 : 1 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                          >
                            {photoUrl ? (
                              <img
                                src={photoUrl}
                                alt=""
                                className={cn(
                                  'pointer-events-none h-full w-full select-none object-cover !opacity-100',
                                  locked && 'blur-[6px]',
                                )}
                              />
                            ) : (
                              <div className="pointer-events-none flex h-full w-full select-none items-center justify-center font-brand text-sm font-bold text-wh">
                                {locked ? '' : profile.initials || profile.name[0]}
                              </div>
                            )}
                            {locked && (
                              <span className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-i0/25">
                                <Crown className="h-4 w-4 text-wh" aria-hidden />
                              </span>
                            )}
                          </motion.div>
                        </div>
                        {showSkillLabel ? (
                          <span className="mt-1 max-w-[92px] truncate rounded-full border border-line bg-wh px-2 py-0.5 text-center font-body text-[9px] font-bold text-d70 shadow-sm">
                            {primarySkill}
                          </span>
                        ) : null}
                      </div>
                    </Marker>
                  );
                })}

              </Map>
            </div>

            {/* Soft top fade — map stays readable under controls */}
            <div className="pointer-events-none absolute left-0 right-0 top-0 z-[5] h-16 bg-gradient-to-b from-d90/50 to-transparent" />

            <div
              className={cn(
                'pointer-events-auto absolute bottom-24 right-4 z-20 flex flex-col items-center gap-2',
                showFilterSheet && 'invisible pointer-events-none',
              )}
            >
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.min(18, prev + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-wh text-d60 shadow-lg transition-colors hover:bg-d5 active:scale-95"
                title={t('map.zoomIn')}
                aria-label={t('map.zoomIn')}
              >
                <Plus className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.max(10, prev - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-wh text-d60 shadow-lg transition-colors hover:bg-d5 active:scale-95"
                title={t('map.zoomOut')}
                aria-label={t('map.zoomOut')}
              >
                <Minus className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleRecenter}
                className="mt-1 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-d60 shadow-lg transition-colors hover:bg-d5 active:scale-95"
                title={t('map.recenter')}
                aria-label={t('map.recenter')}
              >
                <Navigation className="h-5 w-5 fill-current" />
              </button>
            </div>

            <div
              className={cn(
                'pointer-events-none absolute left-0 right-0 top-3 z-[100] flex flex-col gap-2 px-4 pr-4',
                showFilterSheet && 'invisible pointer-events-none',
              )}
            >
              <div className="pointer-events-auto relative z-[50] flex h-12 items-center gap-2 rounded-2xl border border-line bg-wh px-3 shadow-sm">
                <Search className="h-4 w-4 shrink-0 text-i3" aria-hidden />
                <input
                  type="text"
                  placeholder={t('map.searchSkills')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setActiveSearchFocus('map')}
                  onBlur={() => setTimeout(() => setActiveSearchFocus(null), 200)}
                  className="h-full min-w-0 flex-1 bg-transparent font-body text-base text-i0 placeholder:text-i3 focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t('map.clearSkill')}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-i3 hover:bg-bg hover:text-i1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}

                {onSOSClick ? (
                  <button
                    type="button"
                    onClick={onSOSClick}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neg text-wh shadow-sm transition-all hover:bg-neg-light active:scale-95"
                    title={t('common.emergency')}
                    aria-label={t('common.emergency')}
                  >
                    <Zap className="h-4 w-4 fill-wh text-wh" />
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
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh shadow-sm transition-all hover:bg-d70 active:scale-95"
                >
                  <Filter className="h-4 w-4" />
                  {activeFilterCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-a50 px-1 font-body text-[9px] font-extrabold text-wh">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                {activeSearchFocus === 'map' && searchSuggestions.length > 0 ? (
                  <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[130] overflow-hidden rounded-[20px] border border-line bg-wh shadow-xl">
                    {searchSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onMouseDown={() => {
                          setSearchQuery(suggestion);
                          setActiveSearchFocus(null);
                        }}
                        className="flex w-full items-center gap-2.5 border-b border-line/30 px-4 py-3 text-left font-body text-sm text-i1 transition-colors last:border-b-0 hover:bg-d5"
                      >
                        <Search className="h-4 w-4 text-i3" />
                        <span>{suggestion}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto scrollbar-hide">
                <button
                  type="button"
                  onClick={handleDistanceChange}
                  className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-wh px-3.5 font-body text-xs font-semibold text-i2 shadow-sm transition-all hover:bg-d5 active:scale-95"
                >
                  <MapPin className="h-3.5 w-3.5 text-d60" aria-hidden />
                  <span>
                    {filters.maxDistance === 9999 ? 'All' : `${filters.maxDistance} km`}
                  </span>
                </button>
                {SKILL_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        'min-h-10 shrink-0 rounded-full px-3.5 font-body text-xs font-semibold shadow-sm transition-all active:scale-95',
                        isActive
                          ? 'bg-d60 font-bold text-wh'
                          : 'border border-line bg-wh text-i2 hover:bg-d5',
                      )}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="pointer-events-auto rounded-[20px] border border-line bg-wh/95 px-3 py-2 shadow-sm backdrop-blur-sm">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="font-brand text-xs font-extrabold tracking-tight text-i0">
                    {t('map.skillsNearby')}
                  </p>
                  <p className="font-body text-[10px] font-semibold text-i2">
                    {t('map.peopleCount', { count: filteredProfiles.length })}
                    {onlineWorkers.length > 0
                      ? ` · ${t('map.availableCount', { count: onlineWorkers.length })}`
                      : ''}
                  </p>
                </div>
                {neighborhoodSkills.length === 0 ? (
                  <p className="font-body text-xs text-i2">{t('map.noOneHere')}</p>
                ) : (
                  <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
                    {neighborhoodSkills.map(([skill, count]) => {
                      const active =
                        searchQuery.trim().toLowerCase() === skill.toLowerCase();
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() =>
                            active ? setSearchQuery('') : focusSkillOnMap(skill)
                          }
                          className={cn(
                            'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 font-body text-xs font-bold transition-colors active:scale-95',
                            active
                              ? 'border-d60 bg-d60 text-wh'
                              : 'border-line bg-d5 text-d70 hover:border-d60/40',
                          )}
                        >
                          <span className="max-w-[9rem] truncate">{skill}</span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[10px] font-extrabold',
                              active ? 'bg-wh/20 text-wh' : 'bg-wh text-d60',
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {lockedNearbyCount > 0 && !selectedProfile && !showFilterSheet ? (
              <div className="pointer-events-auto absolute bottom-24 left-4 right-20 z-20">
                <button
                  type="button"
                  onClick={onUpgrade}
                  className="flex w-full max-w-sm items-center gap-3 rounded-[20px] border border-g30 bg-wh/95 px-3 py-2.5 text-left shadow-lg backdrop-blur-sm transition-transform active:scale-[0.99]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-g50 text-wh">
                    <Crown className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-brand text-sm font-extrabold text-i0">
                      {t('paywall.gridLocked', { locked: lockedNearbyCount })}
                    </span>
                    <span className="block truncate font-body text-[11px] text-i2">
                      {t('paywall.gridLockedDesc')}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-a50 px-3 py-1.5 font-body text-[10px] font-bold text-wh">
                    {t('paywall.cta')}
                  </span>
                </button>
              </div>
            ) : null}

            <AnimatePresence mode="wait">
              {selectedProfile ? (
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                  className="pointer-events-auto absolute bottom-20 left-0 right-0 z-[100]"
                >
                  <div
                    className="relative mx-4 mb-3 overflow-hidden rounded-[28px] border border-line bg-wh p-4 shadow-lg"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="absolute right-14 top-3 z-10">
                      <SaveButton
                        target={{
                          kind: 'worker',
                          worker:
                            profileModels?.[selectedProfile.id] ??
                            (selectedProfile as unknown as UserProfile),
                        }}
                        variant="plain"
                        size="sm"
                      />
                    </span>
                    <button
                      type="button"
                      aria-label={t('discover.back')}
                      onClick={() => setSelectedProfile(null)}
                      className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-bg text-i2 transition-colors hover:bg-d5 hover:text-i0"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    <div className="flex items-start gap-3 pr-20">
                      <div className="relative shrink-0">
                        <Avatar
                          src={selectedProfile.photo || selectedProfile.photoURL}
                          name={selectedProfile.name}
                          size={56}
                          verified={selectedProfile.verificationTier === 'verified'}
                        />
                        <span
                          className={cn(
                            'absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-wh',
                            selectedProfile.available ||
                              selectedProfile.availability === 'available'
                              ? 'bg-pos'
                              : 'bg-i3',
                          )}
                          aria-hidden
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-brand text-[17px] font-extrabold tracking-tight text-i0">
                          {selectedProfile.name}
                        </h3>
                        <p className="mt-0.5 font-body text-xs font-semibold text-i2">
                          {(selectedProfile.available ||
                            selectedProfile.availability === 'available')
                            ? t('map.availableNow')
                            : t('map.statusAway')}
                          {' · '}
                          {t('map.kmAway', {
                            km: selectedProfile.distance.toFixed(1),
                          })}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-g10 px-2 py-0.5 font-brand text-[11px] font-bold text-g60">
                            <Star className="h-3 w-3 fill-g50 text-g50" aria-hidden />
                            {selectedProfile.rating?.toFixed(1) || '—'}
                          </span>
                          {(selectedProfile.hourlyRate || selectedProfile.dailyRate) && (
                            <span className="rounded-full bg-g10 px-2 py-0.5 font-brand text-[11px] font-extrabold text-g60">
                              {selectedProfile.dailyRate
                                ? formatPHP(selectedProfile.dailyRate, 'day')
                                : formatPHP(selectedProfile.hourlyRate!, 'hr')}
                            </span>
                          )}
                          {selectedProfile.yearsOfExperience != null &&
                          selectedProfile.yearsOfExperience > 0 ? (
                            <span className="rounded-full bg-d5 px-2 py-0.5 font-body text-[11px] font-bold text-d70">
                              {t('map.yrsExp', {
                                years: selectedProfile.yearsOfExperience,
                              })}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {(() => {
                      const sheetSkills = resolveWorkerSkills(selectedProfile);
                      if (sheetSkills.length === 0) return null;
                      return (
                      <div className="mt-3">
                        <p className="mb-1.5 font-body text-[10px] font-bold uppercase tracking-wide text-i3">
                          {t('map.skillsNearby')}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {sheetSkills.slice(0, 6).map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => focusSkillOnMap(skill)}
                              className="rounded-full border border-d30 bg-d5 px-2.5 py-1 font-body text-xs font-bold text-d70 transition-colors hover:border-d60 hover:bg-d60 hover:text-wh"
                            >
                              {skill}
                            </button>
                          ))}
                          {sheetSkills.length > 6 ? (
                            <span className="self-center font-body text-[11px] font-bold text-i3">
                              {t('map.moreSkills', {
                                count: sheetSkills.length - 6,
                              })}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => {
                        if (browseOnlyMode) {
                          onRequireCompleteProfile?.();
                          return;
                        }
                        onProfileClick(selectedProfile.id);
                      }}
                      className="mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl border-2 border-a50 bg-a50 font-body text-base font-bold text-wh shadow-sm transition-all hover:bg-a60 active:scale-[0.98]"
                    >
                      {browseOnlyMode ? t('map.completeProfile') : t('map.viewProfile')}
                    </button>
                  </div>
                </motion.div>
              ) : null}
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
        canUseAdvanced={isPremiumUser}
        onAdvancedLocked={() => onUpgrade?.()}
      />

      {lockedPreview ? (
        <LockedProfilePreview
          profile={lockedPreview}
          onClose={() => setLockedPreview(null)}
          onUpgrade={() => {
            setLockedPreview(null);
            onUpgrade?.();
          }}
        />
      ) : null}
    </div>
  );
};

export default GridMapViewV2;
