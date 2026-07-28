// Match Context - State management for matching system
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type CheckInResult, registerDailyCheckIn } from '../lib/checkInStreak';
import {
  BOOST_DURATION_MS,
  getBoostsUsedThisMonth,
  isBoostActive,
  recordBoostUsed,
} from '../lib/boosts';
import { getSuperLikesUsedToday, recordSuperLikeUsed } from '../lib/superLikes';
import { updateUserProfile } from '../lib/userAPI';
import { FEATURE_FLAGS, type PremiumTier } from '../lib/featureFlags';
import {
  type TierCapabilities,
  capabilitiesForTier,
  getTierOverride,
  resolveCapabilities,
} from '../lib/tierAccess';
import {
  generateAndStoreCardStack,
  getCardStack,
  getDailyLikeCount,
  getUserPreferences,
  getUsersWhoLikedYou,
  recordSwipe,
  removeCardFromStack,
  subscribeToMatches,
  updateUserPreferences,
} from '../lib/matchingAPI';
import { profileMatchesSwipeFilters } from '../lib/discoveryFilters';
import { calculateDistance, getMatchedProfileIds, shouldRefreshStack } from '../lib/matchingAlgorithm';
import {
  Match,
  SwipeAction,
  SwipeFilters,
  SwipeResult,
  UserPreferences,
  UserProfile,
} from '../types/matching';

interface MatchContextType {
  /** True when the signed-in user has a paid plan (pro/premier). Free users
   *  only see the FREE_NEARBY_PROFILE_LIMIT nearest profiles. */
  isPremiumUser: boolean;

  /** Resolved feature capabilities for the current tier (respects early
   *  access). The single gate every premium feature should read from. */
  capabilities: TierCapabilities;
  /** Free-tier nearby-card allowance for today = base limit + daily check-in
   *  bonus (Infinity for premium). Swipe + Discover lock cards beyond this. */
  freeNearbyLimit: number;
  /** Today's resolved check-in streak (day, bonus cards, whether it's a fresh
   *  day) — powers the "come back daily" reward UI. Null for guests. */
  checkInReward: CheckInResult | null;
  // Card Stack
  cardStack: string[];
  currentCardIndex: number;
  isLoadingStack: boolean;

  // Matches
  matches: Match[];
  newMatchId: string | null;
  isLoadingMatches: boolean;

  // Preferences
  preferences: UserPreferences | null;

  // Filters (NEW)
  filters: SwipeFilters;
  updateFilters: (filters: Partial<SwipeFilters>) => void;
  resetFilters: () => void;

  // Mode
  mode: 'worker' | 'rental';

  // Search Distance
  maxDistance: number;

  // Actions
  swipe: (targetId: string, action: SwipeAction) => Promise<SwipeResult>;
  loadCardStack: (forceRefresh?: boolean) => Promise<void>;
  switchMode: (newMode: 'worker' | 'rental') => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<void>;
  dismissMatch: () => void;
  expandSearchRadius: () => void;

  // Premium features
  dailyLikeCount: number;
  usersWhoLikedYou: string[];
  loadUsersWhoLikedYou: () => Promise<void>;

  // Super likes (daily-limited by tier)
  /** Super likes remaining today (capabilities.superLikesPerDay − used). */
  superLikesRemaining: number;
  /** Consume one super like for today. Returns false if none remain. */
  useSuperLike: () => boolean;

  // Boosts (monthly-limited by tier)
  /** Boosts remaining this month (capabilities.boostsPerMonth − used). */
  boostsRemaining: number;
  /** True while the current user's own Boost is active. */
  boostActive: boolean;
  /** Activate a Boost (writes boostedUntil to the profile). False if none left. */
  activateBoost: () => Promise<boolean>;

  // Utility
  getRemainingCards: () => number;
  canLikeMore: (premiumTier?: string) => boolean;

  /** Matched + passed/liked-in-session IDs — hide from Home map/grid (still in stack map for swipe) */
  excludedBrowseIds: ReadonlySet<string>;

  /** Align swipe deck with Home browse order (excludes session-passed + matched). */
  syncBrowseStack: (orderedProfileIds: string[]) => void;
  /** Restore the last left-swipe in the current session (local undo). */
  undoLastPass: () => boolean;
  canUndoPass: boolean;
}

const MatchContext = createContext<MatchContextType | undefined>(undefined);

interface MatchProviderProps {
  children: React.ReactNode;
  currentUser: UserProfile | null;
  premiumTier?: string; // 'free' | 'pro' | 'premier'
  demoMode?: boolean; // Force demo mode (no Firebase)
  availableProfiles?: UserProfile[]; // Real profiles loaded from Firestore for demo mode
}

const FREE_TIER_DAILY_LIMIT = 10;

/**
 * Test User Configuration
 * Allows unlimited swipes and auto-matching for testing purposes
 */
const isTestModeEnabled = () => {
  return import.meta.env.VITE_TEST_MODE_ENABLED === 'true';
};

const getTestUserIds = (): string[] => {
  const ids = import.meta.env.VITE_TEST_USER_IDS || '';
  return ids
    .split(',')
    .map((id: string) => id.trim())
    .filter(Boolean);
};

const getTestProfileIds = (): string[] => {
  const ids = import.meta.env.VITE_TEST_PROFILE_IDS || '';
  return ids
    .split(',')
    .map((id: string) => id.trim())
    .filter(Boolean);
};

const isTestUser = (userId: string | undefined): boolean => {
  if (!userId || !isTestModeEnabled()) return false;
  return getTestUserIds().includes(userId);
};

const isTestProfile = (profileId: string): boolean => {
  if (!isTestModeEnabled()) return false;
  return getTestProfileIds().includes(profileId);
};

export function MatchProvider({
  children,
  currentUser,
  premiumTier = 'free',
  demoMode = false,
  availableProfiles = [],
}: MatchProviderProps) {
  // Debug: Log props on every render
  console.log('🎯 MatchProvider rendered with props:', {
    hasCurrentUser: !!currentUser,
    currentUserId: currentUser?.id,
    currentUserName: currentUser?.name,
    currentUserLocation: currentUser?.location,
    premiumTier,
    demoMode,
    availableProfilesCount: availableProfiles.length,
  });

  // Debug: Log test mode configuration
  if (isTestModeEnabled()) {
    console.log('🧪 TEST MODE ENABLED:', {
      isCurrentUserTestUser: isTestUser(currentUser?.id),
      testUserIds: getTestUserIds(),
      testProfileIds: getTestProfileIds(),
      currentUserId: currentUser?.id,
    });
  }

  // Debug: Log when availableProfiles changes
  useEffect(() => {
    console.log('📦 availableProfiles changed:', {
      count: availableProfiles.length,
      firstThree: availableProfiles.slice(0, 3).map((p) => ({ id: p.id, name: p.name })),
    });
  }, [availableProfiles.length]);

  const [cardStack, setCardStack] = useState<string[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const cardStackRef = useRef<string[]>([]);
  const currentCardIndexRef = useRef(0);
  const [lastPassedId, setLastPassedId] = useState<string | null>(null);

  useEffect(() => {
    cardStackRef.current = cardStack;
  }, [cardStack]);
  useEffect(() => {
    currentCardIndexRef.current = currentCardIndex;
  }, [currentCardIndex]);

  const [isLoadingStack, setIsLoadingStack] = useState(false);

  // Debug: Log whenever cardStack changes
  useEffect(() => {
    console.log('🔔 CardStack state changed:', {
      length: cardStack.length,
      ids: cardStack.slice(0, 3),
      stackTrace: new Error().stack?.split('\n').slice(2, 5),
    });
  }, [cardStack]);

  const [matches, setMatches] = useState<Match[]>([]);
  const [newMatchId, setNewMatchId] = useState<string | null>(null);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [mode, setMode] = useState<'worker' | 'rental'>('worker');

  const [dailyLikeCount, setDailyLikeCount] = useState(0);
  const [checkInReward, setCheckInReward] = useState<CheckInResult | null>(null);
  const [superLikesUsedToday, setSuperLikesUsedToday] = useState(0);
  const [boostsUsedThisMonth, setBoostsUsedThisMonth] = useState(0);
  const [usersWhoLikedYou, setUsersWhoLikedYou] = useState<string[]>([]);

  // LOCAL SESSION TRACKING: Track swiped profiles in this session to prevent duplicates
  // Even if Firebase index fails, we'll never show the same card twice in one session
  const [swipedInSession, setSwipedInSession] = useState<Set<string>>(new Set());

  const swipedInSessionRef = useRef(swipedInSession);
  const matchesRef = useRef(matches);
  const availableProfilesRef = useRef(availableProfiles);
  swipedInSessionRef.current = swipedInSession;
  matchesRef.current = matches;
  availableProfilesRef.current = availableProfiles;

  const excludedBrowseIds = useMemo(() => {
    const s = new Set(swipedInSession);
    if (currentUser?.id && currentUser.id !== 'guest') {
      s.add(currentUser.id);
      for (const id of getMatchedProfileIds(matches, currentUser.id)) {
        s.add(id);
      }
    }
    return s;
  }, [swipedInSession, matches, currentUser?.id]);

  // FILTERS STATE (NEW) - Swipe filters for Para Sa Iyo tab
  const [filters, setFilters] = useState<SwipeFilters>({
    accountType: 'all',
    verifiedOnly: false,
    availableNow: false,
    minRating: undefined,
    maxDistance: 100,
    yearsOfExperience: undefined,
    prioritySkills: [],
    hidePassedProfiles: false,
  });

  // Update filters function
  const updateFilters = useCallback((newFilters: Partial<SwipeFilters>) => {
    console.log('🔧 Updating filters:', newFilters);
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
    }));
  }, []);

  // Reset filters to defaults
  const resetFilters = useCallback(() => {
    console.log('🔄 Resetting filters to defaults');
    setFilters({
      accountType: 'all',
      verifiedOnly: false,
      availableNow: false,
      minRating: undefined,
      maxDistance: 100,
      yearsOfExperience: undefined,
      prioritySkills: [],
      hidePassedProfiles: false,
    });
  }, []);

  // Demo mode - populate with mock data on mount if no Firebase
  useEffect(() => {
    // Check if we should use demo mode
    const initDemoMode = () => {
      if (!currentUser) {
        console.warn('Demo mode: No current user provided');
        return;
      }

      const profilesPool =
        availableProfiles.length > 0
          ? availableProfiles.reduce(
              (acc, p) => ({ ...acc, [p.id]: p }),
              {} as Record<string, UserProfile>,
            )
          : {};

      console.log('🔍 Starting demo mode matching...', {
        currentUserType: currentUser.type,
        currentUserAccountType: currentUser.accountType,
        currentUserSkills: currentUser.skills,
        currentUserLocation: currentUser.location?.address || 'Unknown',
        currentUserCoords: currentUser.location?.lat
          ? `${currentUser.location.lat.toFixed(4)}, ${currentUser.location.lng.toFixed(4)}`
          : 'No coords',
        maxDistance: `${filters.maxDistance}km`,
        totalProfiles: Object.keys(profilesPool).length,
        profileSource:
          availableProfiles.length > 0 ? 'AVAILABLE_PROFILES_POOL' : 'EMPTY',
        usingRealProfiles: availableProfiles.length > 0,
        activeFilters: filters,
      });

      const allProfilesArray = Object.values(profilesPool);
      const matchingProfiles = allProfilesArray.filter((profile) => {
        if (profile.id === currentUser.id) return false;
        if (swipedInSession.has(profile.id)) return false;
        if (currentUser.id) {
          const matchedIds = getMatchedProfileIds(matches, currentUser.id);
          if (matchedIds.includes(profile.id)) return false;
        }
        if (filters.hidePassedProfiles && swipedInSession.has(profile.id)) return false;
        return profileMatchesSwipeFilters(profile, filters, currentUser);
      });

      console.log('📍 Demo filter complete:', {
        beforeFilter: allProfilesArray.length,
        afterFilter: matchingProfiles.length,
        maxDistance: `${filters.maxDistance}km`,
      });

      // Extract IDs for the card stack
      const demoStack = matchingProfiles.map((p) => p.id);

      console.log('✅ Demo mode matching complete:', {
        matchingProfilesCount: demoStack.length,
        profileIds: demoStack.slice(0, 10), // Show first 10 IDs
        profileTypes: matchingProfiles.slice(0, 10).map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type || p.accountType,
        })),
        firstFewProfiles: matchingProfiles.slice(0, 3).map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type,
          skills: p.skills,
          distance:
            currentUser?.location?.lat && p?.location?.lat
              ? `${
                  Math.round(
                    calculateDistance(
                      currentUser.location.lat,
                      currentUser.location.lng,
                      p.location.lat,
                      p.location.lng,
                    ) * 10,
                  ) / 10
                }km`
              : 'Unknown',
        })),
      });

      console.log('📝 Setting card stack with', demoStack.length, 'profiles');
      setCardStack(demoStack);
      setCurrentCardIndex(0);
    };

    // Run in demo mode only if explicitly enabled via demoMode flag
    if (demoMode && currentUser && availableProfiles.length > 0) {
      console.log('🎯 Demo mode ACTIVE (forced), initializing...');
      initDemoMode();
    } else {
      console.log('⏭️ Skipping demo mode initialization:', {
        demoMode,
        hasCurrentUser: !!currentUser,
        profilesCount: availableProfiles.length,
      });
    }
  }, [currentUser, demoMode, availableProfiles, filters, swipedInSession, matches]); // Re-initialize when filters or profiles change

  // Load user preferences on mount (skip in demo mode; guests can't read Firestore)
  useEffect(() => {
    if (!currentUser || currentUser.id === 'guest' || demoMode) {
      if (demoMode) console.log('📦 Skipping Firebase preferences load (demo mode)');
      return;
    }

    const loadPreferences = async () => {
      try {
        console.log('📋 Attempting to load preferences from Firebase...');
        console.log('📋 Current user:', {
          id: currentUser.id,
          name: currentUser.name,
          hasId: !!currentUser.id,
        });
        const prefs = await getUserPreferences(currentUser.id);
        console.log('📋 Preferences loaded:', prefs);
        setPreferences(prefs);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('❌ Error loading preferences (staying in demo mode):', errorMessage);
        // Don't set preferences if Firebase fails - stay in demo mode
      }
    };

    loadPreferences();
  }, [currentUser, demoMode]);

  // Load daily like count (skip in demo mode; guests can't read Firestore)
  useEffect(() => {
    if (!currentUser || currentUser.id === 'guest' || demoMode) return;

    const loadDailyCount = async () => {
      const count = await getDailyLikeCount(currentUser.id);
      setDailyLikeCount(count);
    };

    loadDailyCount();
  }, [currentUser, demoMode]);

  // Daily check-in streak — grants escalating bonus free cards for returning
  // users (habit loop). Registered once per user session; persisted locally.
  useEffect(() => {
    if (!currentUser?.id || currentUser.id === 'guest') {
      setCheckInReward(null);
      return;
    }
    setCheckInReward(registerDailyCheckIn(currentUser.id));
  }, [currentUser?.id]);

  // Load today's super-like usage for the daily allowance.
  useEffect(() => {
    if (!currentUser?.id || currentUser.id === 'guest') {
      setSuperLikesUsedToday(0);
      return;
    }
    setSuperLikesUsedToday(getSuperLikesUsedToday(currentUser.id));
  }, [currentUser?.id]);

  // Load this month's boost usage.
  useEffect(() => {
    if (!currentUser?.id || currentUser.id === 'guest') {
      setBoostsUsedThisMonth(0);
      return;
    }
    setBoostsUsedThisMonth(getBoostsUsedThisMonth(currentUser.id));
  }, [currentUser?.id]);

  // Subscribe to matches in real-time (skip in demo mode; guests can't read Firestore)
  useEffect(() => {
    if (!currentUser || currentUser.id === 'guest' || demoMode) {
      setIsLoadingMatches(false);
      return;
    }

    setIsLoadingMatches(true);
    const unsubscribe = subscribeToMatches(currentUser.id, (newMatches) => {
      setMatches(newMatches);
      setIsLoadingMatches(false);
    });

    return unsubscribe;
  }, [currentUser, demoMode]);

  /**
   * Load card stack from Firestore or generate new one
   */
  const loadCardStack = useCallback(
    async (forceRefresh: boolean = false) => {
      console.log('🎴 ===== loadCardStack START =====', {
        forceRefresh,
        currentUserId: currentUser?.id,
        demoMode,
        hasPreferences: !!preferences,
      });

      if (!currentUser) {
        console.log('❌ loadCardStack: No current user, returning early');
        return;
      }

      // Skip Firebase in demo mode
      if (demoMode) {
        console.log('📦 Skipping loadCardStack (demo mode active)');
        return;
      }

      setIsLoadingStack(true);
      console.log('🎴 loadCardStack called', { forceRefresh, hasPreferences: !!preferences });

      try {
        // If no preferences, use defaults
        const effectivePreferences = preferences || {
          userId: currentUser.id,
          seekingSkills: [],
          maxDistance: 25,
          onlyVerified: false,
        };

        console.log('📋 Using preferences:', effectivePreferences);

        console.log('📞 Calling getCardStack...');
        let stack = await getCardStack(currentUser.id, mode);
        console.log('📦 Got existing stack:', stack.length, 'cards');

        // Generate new stack if empty or force refresh
        if (stack.length === 0 || forceRefresh) {
          console.log('🔄 Generating new card stack...');
          console.log('📊 Using availableProfiles from props:', availableProfiles.length);

          // Pass locally swiped IDs to ensure we never re-show them
          const localSwipedArray = Array.from(swipedInSessionRef.current);
          console.log('🏠 Passing', localSwipedArray.length, 'locally swiped IDs to filter');

          // CRITICAL: Extract matched profile IDs and filter them out from card stack
          // This ensures matched profiles never appear in Para Sa Iyo tab
          const matchedIds = getMatchedProfileIds(matchesRef.current, currentUser.id);
          console.log('💚 Passing', matchedIds.length, 'matched profile IDs to filter');

          // Use availableProfiles from props instead of fetching again
          stack = await generateAndStoreCardStack(
            currentUser,
            effectivePreferences,
            mode,
            localSwipedArray,
            matchedIds,
            availableProfilesRef.current, // Pass the profiles already loaded by App.tsx
          );
          console.log('✨ Generated card stack:', stack.length, 'cards');
        }

        console.log('✅ Card stack loaded:', stack.length, 'cards', 'IDs:', stack.slice(0, 5));
        console.log('📝 About to call setCardStack with:', stack);

        const hadStack = cardStackRef.current.length > 0;
        if (stack.length === 0 || !hadStack) {
          setCurrentCardIndex(0);
        } else {
          setCurrentCardIndex((i) => Math.min(i, Math.max(0, stack.length - 1)));
        }

        setCardStack(stack);
        console.log('🎴 ===== loadCardStack END (success) =====');
      } catch (error) {
        console.error('❌ Error loading card stack:', error);
        console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
        // Fallback to empty stack
        setCardStack([]);
        console.log('🎴 ===== loadCardStack END (error) =====');
      } finally {
        setIsLoadingStack(false);
      }
    },
    [currentUser?.id, preferences, mode, demoMode],
  );

  const loadCardStackRef = useRef(loadCardStack);
  loadCardStackRef.current = loadCardStack;

  /**
   * Expand search radius progressively: 25km → 50km → 100km
   */
  const expandSearchRadius = useCallback(() => {
    const d = filters.maxDistance;
    if (d < 50) {
      updateFilters({ maxDistance: 50 });
      console.log('Search radius expanded to 50km');
    } else if (d < 100) {
      updateFilters({ maxDistance: 100 });
      console.log('Search radius expanded to 100km');
    } else {
      console.log('Already at maximum search radius (100km)');
    }
  }, [filters.maxDistance, updateFilters]);

  const syncBrowseStack = useCallback(
    (orderedProfileIds: string[]) => {
      if (demoMode) return;
      if (!currentUser?.id) return;
      const prevStack = cardStackRef.current;
      const idx = currentCardIndexRef.current;
      const currentId = prevStack.length ? prevStack[Math.min(idx, prevStack.length - 1)] : undefined;
      const next = [...orderedProfileIds];
      const newIdx =
        currentId !== undefined && next.includes(currentId)
          ? next.indexOf(currentId)
          : Math.min(idx, Math.max(0, next.length - 1));
      cardStackRef.current = next;
      currentCardIndexRef.current = newIdx;
      setCardStack(next);
      setCurrentCardIndex(newIdx);
    },
    [demoMode, currentUser?.id],
  );

  const undoLastPass = useCallback(() => {
    const tid = lastPassedId;
    if (!tid || currentCardIndex <= 0) return false;
    setLastPassedId(null);
    setCurrentCardIndex((i) => Math.max(0, i - 1));
    currentCardIndexRef.current = Math.max(0, currentCardIndexRef.current - 1);
    setSwipedInSession((prev) => {
      const n = new Set(prev);
      n.delete(tid);
      return n;
    });
    return true;
  }, [lastPassedId, currentCardIndex]);

  const canUndoPass = lastPassedId !== null && currentCardIndex > 0;

  // Load card stack on mount and mode change (Firebase mode only)
  useEffect(() => {
    console.log('🔄 ===== CARD STACK LOAD EFFECT TRIGGERED =====');
    console.log('🔄 Firebase loading effect triggered', {
      demoMode,
      hasCurrentUser: !!currentUser,
      currentUserId: currentUser?.id,
      currentUserName: currentUser?.name,
      hasPreferences: !!preferences,
      mode,
      timestamp: new Date().toISOString(),
    });

    if (!currentUser) {
      console.log('⚠️ Skipping Firebase card stack load - NO CURRENT USER');
      console.log('🔄 ===== EFFECT END (no user) =====');
      return;
    }

    if (!currentUser.id) {
      console.log('⚠️ Skipping Firebase card stack load - CURRENT USER HAS NO ID');
      console.log('🔄 ===== EFFECT END (no user id) =====');
      return;
    }

    if (demoMode) {
      console.log('📦 Skipping Firebase card stack load (demo mode ACTIVE)');
      console.log('🔄 ===== EFFECT END (demo mode) =====');
      return;
    }

    if (currentUser.id === 'guest') {
      console.log('⚠️ Skipping persisted card stack for guest — deck follows Home/browse list');
      return;
    }

    // Load card stack even without preferences (will use defaults)
    console.log('☁️ Loading card stack from Firebase for user:', currentUser.id);
    loadCardStackRef.current(false).catch((err) => {
      console.error('💥 Fatal error in loadCardStack:', err);
      console.error('💥 Error stack:', err instanceof Error ? err.stack : String(err));
    });
  }, [currentUser?.id, mode, preferences, demoMode]);

  /**
   * Handle swipe action
   */
  const swipe = useCallback(
    async (targetId: string, action: SwipeAction): Promise<SwipeResult> => {
      console.log('👆 ===== SWIPE ACTION START =====', { targetId, action, demoMode });

      if (!currentUser) {
        console.error('❌ Swipe failed: No current user');
        throw new Error('No current user');
      }

      if (targetId === currentUser.id) {
        console.warn('Ignored self-swipe in MatchContext', { targetId });
        return { action, targetId, isMatch: false };
      }

      try {
        // DEMO MODE: Skip Firebase, just update local state
        if (demoMode) {
          console.log('🎮 Demo mode swipe:', { action, targetId, currentCardIndex });

          setSwipedInSession((prev) => new Set(prev).add(targetId));

          if (action === 'pass') {
            setLastPassedId(targetId);
          } else {
            setLastPassedId(null);
          }

          // Check daily limit in demo mode
          if (action === 'like' || action === 'superlike') {
            if (!canLikeMore(premiumTier)) {
              throw new Error('DAILY_LIMIT_REACHED');
            }
            setDailyLikeCount((prev) => prev + 1);
          }

          // Just move to next card (no Firebase operations)
          setCurrentCardIndex((prev) => prev + 1);

          // Mutual match only: demo mode does not create matches locally (use Firebase + real reciprocal likes).
          let simulateMatch = false;

          // If match, update state
          if (simulateMatch) {
            const matchId = `match-${targetId}-${Date.now()}`;
            console.log('💚 Creating demo match:', matchId);
            setNewMatchId(matchId);
          }

          console.log('✅ Demo swipe complete:', {
            simulateMatch,
            isTestProfile: isTestProfile(targetId),
          });
          console.log('👆 ===== SWIPE ACTION END (demo) =====');
          return {
            action,
            targetId,
            isMatch: simulateMatch,
            matchId: simulateMatch ? `match-${targetId}-${Date.now()}` : undefined,
          };
        }

        // FIREBASE MODE: Full Firebase operations
        console.log('🔥 Firebase swipe mode');

        // Check if user can like more (free tier limit)
        if (action === 'like' || action === 'superlike') {
          if (!canLikeMore(premiumTier)) {
            console.log('⚠️ Daily limit reached');
            throw new Error('DAILY_LIMIT_REACHED');
          }
        }

        if (action === 'pass') {
          setLastPassedId(targetId);
        } else {
          setLastPassedId(null);
        }

        // Update local state synchronously first
        console.log('📍 Updating card index synchronously...');
        setCurrentCardIndex((prev) => prev + 1);

        // Record daily likes synchronously
        if (action === 'like' || action === 'superlike') {
          setDailyLikeCount((prev) => prev + 1);
        }

        // Run Firestore operations in background and return promise
        return (async () => {
          try {
            console.log('📝 Recording swipe in Firestore...');
            const result = await recordSwipe(currentUser.id, targetId, action, mode);
            console.log('✅ Swipe recorded:', result);

            console.log('🗑️ Removing card from stack...');
            const remainingCount = await removeCardFromStack(currentUser.id, targetId, mode);
            console.log('📊 Cards remaining:', remainingCount);

            if (result.isMatch) {
              console.log("💚 It's a match!");
              setNewMatchId(result.matchId || null);
              setSwipedInSession((prev) => new Set(prev).add(targetId));
            } else {
              setSwipedInSession((prev) => new Set(prev).add(targetId));
            }

            if (shouldRefreshStack(remainingCount)) {
              console.log('🔄 Card stack low, refreshing...');
              loadCardStack(true).catch((err) => {
                console.error('❌ Error refreshing stack:', err);
              });
            }

            return result;
          } catch (error) {
            console.error('❌ Error in background swipe execution:', error);
            throw error;
          }
        })();
      } catch (error) {
        console.error('❌ Error during swipe:', error);
        console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack');
        console.log('👆 ===== SWIPE ACTION END (error) =====');
        throw error;
      }
    },
    [currentUser, mode, premiumTier, loadCardStack, demoMode, currentCardIndex],
  );

  /**
   * Switch between worker and rental modes
   */

  /**
   * Switch between worker and rental modes
   */
  const switchMode = useCallback((newMode: 'worker' | 'rental') => {
    setMode(newMode);
    setCurrentCardIndex(0);
  }, []);

  /**
   * Update user preferences
   */
  const updatePreferencesCallback = useCallback(
    async (prefs: Partial<UserPreferences>) => {
      if (!currentUser || !preferences) return;

      const updated = { ...preferences, ...prefs };

      try {
        await updateUserPreferences(updated);
        setPreferences(updated);

        // Refresh card stack with new preferences
        await loadCardStack(true);
      } catch (error) {
        console.error('Error updating preferences:', error);
        throw error;
      }
    },
    [currentUser, preferences, loadCardStack],
  );

  /**
   * Dismiss match notification
   */
  const dismissMatch = useCallback(() => {
    setNewMatchId(null);
  }, []);

  /**
   * Get number of remaining cards
   */
  const getRemainingCards = useCallback(() => {
    return Math.max(0, cardStack.length - currentCardIndex);
  }, [cardStack, currentCardIndex]);

  /**
   * Check if user can like more profiles today
   */
  const canLikeMore = useCallback(
    (tier: string = premiumTier): boolean => {
      // 🧪 Test users get unlimited swipes
      if (isTestUser(currentUser?.id)) {
        console.log('🧪 Test user detected - unlimited swipes enabled');
        return true;
      }

      // 🎉 Early Access: unlimited for everyone — unless a dev tier override is
      // active (so gates can be tested before enforcement is turned on).
      if (!getTierOverride() && !FEATURE_FLAGS.DAILY_LIKE_LIMIT_ENFORCED) {
        return true;
      }

      // Enforce the tier's daily like allowance.
      const limit = capabilitiesForTier(tier as PremiumTier).dailyLikeLimit;
      return dailyLikeCount < limit;
    },
    [dailyLikeCount, premiumTier, currentUser?.id],
  );

  /**
   * Load users who liked you (premium feature)
   */
  const loadUsersWhoLikedYou = useCallback(async () => {
    if (!currentUser) return;

    try {
      const likers = await getUsersWhoLikedYou(currentUser.id);
      setUsersWhoLikedYou(likers);
    } catch (error) {
      console.error('Error loading users who liked you:', error);
    }
  }, [currentUser]);

  const isPremiumUser = premiumTier === 'pro' || premiumTier === 'premier';
  const capabilities = resolveCapabilities(premiumTier as PremiumTier);
  const superLikesRemaining = Math.max(0, capabilities.superLikesPerDay - superLikesUsedToday);

  const useSuperLike = useCallback((): boolean => {
    if (!currentUser?.id || currentUser.id === 'guest') return false;
    if (capabilities.superLikesPerDay - superLikesUsedToday <= 0) return false;
    setSuperLikesUsedToday(recordSuperLikeUsed(currentUser.id));
    return true;
  }, [currentUser?.id, capabilities.superLikesPerDay, superLikesUsedToday]);

  const boostsRemaining = Math.max(0, capabilities.boostsPerMonth - boostsUsedThisMonth);
  const boostActive = isBoostActive(currentUser);

  const activateBoost = useCallback(async (): Promise<boolean> => {
    if (!currentUser?.id || currentUser.id === 'guest') return false;
    if (capabilities.boostsPerMonth - boostsUsedThisMonth <= 0) return false;
    const boostedUntil = new Date(Date.now() + BOOST_DURATION_MS).toISOString();
    try {
      await updateUserProfile(currentUser.id, { boostedUntil });
      setBoostsUsedThisMonth(recordBoostUsed(currentUser.id));
      return true;
    } catch (error) {
      console.error('Error activating boost:', error);
      return false;
    }
  }, [currentUser?.id, capabilities.boostsPerMonth, boostsUsedThisMonth]);
  const freeNearbyLimit = Number.isFinite(capabilities.nearbyProfileLimit)
    ? capabilities.nearbyProfileLimit + (checkInReward?.bonusToday ?? 0)
    : Number.POSITIVE_INFINITY;

  const value: MatchContextType = {
    isPremiumUser,
    capabilities,
    freeNearbyLimit,
    checkInReward,
    cardStack,
    currentCardIndex,
    isLoadingStack,
    matches,
    newMatchId,
    isLoadingMatches,
    preferences,
    filters,
    updateFilters,
    resetFilters,
    mode,
    maxDistance: filters.maxDistance,
    swipe,
    loadCardStack,
    switchMode,
    updatePreferences: updatePreferencesCallback,
    dismissMatch,
    expandSearchRadius,
    dailyLikeCount,
    usersWhoLikedYou,
    loadUsersWhoLikedYou,
    superLikesRemaining,
    useSuperLike,
    boostsRemaining,
    boostActive,
    activateBoost,
    getRemainingCards,
    canLikeMore,
    excludedBrowseIds,
    syncBrowseStack,
    undoLastPass,
    canUndoPass,
  };

  return <MatchContext.Provider value={value}>{children}</MatchContext.Provider>;
}

/**
 * Hook to use Match context
 */
export function useMatch() {
  const context = useContext(MatchContext);

  if (context === undefined) {
    throw new Error('useMatch must be used within a MatchProvider');
  }

  return context;
}

/**
 * Hook to get current card being displayed
 */
export function useCurrentCard(profiles: Record<string, UserProfile>) {
  const { cardStack, currentCardIndex } = useMatch();

  const currentCardId = cardStack[currentCardIndex];
  return currentCardId ? profiles[currentCardId] : null;
}

/**
 * Hook to check if daily limit reached
 */
export function useDailyLimitReached(premiumTier: string = 'free') {
  const { dailyLikeCount, canLikeMore } = useMatch();

  return {
    limitReached: !canLikeMore(premiumTier),
    count: dailyLikeCount,
    limit: FREE_TIER_DAILY_LIMIT,
    remaining: Math.max(0, FREE_TIER_DAILY_LIMIT - dailyLikeCount),
  };
}
