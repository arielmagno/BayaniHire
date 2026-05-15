// Match Context - State management for matching system
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { MOCK_USER_PROFILES } from '../MockData';
import { FEATURE_FLAGS } from '../lib/featureFlags';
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
import {
  calculateDistance,
  getMatchedProfileIds,
  shouldRefreshStack,
} from '../lib/matchingAlgorithm';
import {
  Match,
  SwipeAction,
  SwipeFilters,
  SwipeResult,
  UserPreferences,
  UserProfile,
} from '../types/matching';

interface MatchContextType {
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

  // Utility
  getRemainingCards: () => number;
  canLikeMore: (premiumTier?: string) => boolean;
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
  const [usersWhoLikedYou, setUsersWhoLikedYou] = useState<string[]>([]);

  // LOCAL SESSION TRACKING: Track swiped profiles in this session to prevent duplicates
  // Even if Firebase index fails, we'll never show the same card twice in one session
  const [swipedInSession, setSwipedInSession] = useState<Set<string>>(new Set());

  // Search radius state - progressively expands from 25km → 50km → 100km
  const [maxDistance, setMaxDistance] = useState(25);

  // FILTERS STATE (NEW) - Swipe filters for Para Sa Iyo tab
  const [filters, setFilters] = useState<SwipeFilters>({
    accountType: 'all', // Default: show both freelancers and hiring managers
    verifiedOnly: false,
    availableNow: false,
    minRating: undefined,
    maxDistance: 50, // ✅ TESTING: Increased to 50km to see more mock profiles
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
      maxDistance: 25,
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

      // Use real Firestore profiles if available, otherwise fall back to mock
      const profilesPool =
        availableProfiles.length > 0
          ? availableProfiles.reduce(
              (acc, p) => ({ ...acc, [p.id]: p }),
              {} as Record<string, UserProfile>,
            )
          : MOCK_USER_PROFILES;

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
        profileSource: availableProfiles.length >= 60 ? 'MOCK_DATA' : 'FIRESTORE',
        usingRealProfiles: availableProfiles.length > 0,
        activeFilters: filters,
      });

      // ✅ DEMO MODE: Show ALL profiles within distance (no strict type matching for testing)
      // In production, getMatchingProfiles does skill-based filtering
      const allProfilesArray = Object.values(profilesPool);
      let matchingProfiles = allProfilesArray.filter((profile) => {
        // Don't show yourself
        if (profile.id === currentUser.id) return false;

        // Filter by distance only
        if (currentUser.location?.lat && profile.location?.lat) {
          const distance = calculateDistance(
            currentUser.location.lat,
            currentUser.location.lng,
            profile.location.lat,
            profile.location.lng,
          );
          return distance <= filters.maxDistance;
        }

        // If no location data, include the profile
        return true;
      });

      console.log('📍 Distance filtering complete:', {
        beforeDistance: allProfilesArray.length,
        afterDistance: matchingProfiles.length,
        maxDistance: `${filters.maxDistance}km`,
      });

      // ✅ REVAMP 2026: DYNAMIC ROLE FILTERING (OPTIONAL)
      // By default, show ALL profiles. Only filter by role if user explicitly selects it.
      matchingProfiles = matchingProfiles.filter((profile) => {
        // Don't show yourself
        if (profile.id === currentUser.id) {
          return false;
        }

        // OPTIONAL ROLE FILTER: Only apply if user explicitly selects a role
        // If filter is 'all' (default), show all profiles regardless of role
        if (filters.accountType && filters.accountType !== 'all') {
          const profileAccountType = profile.accountType || profile.type || 'freelancer';
          if (profileAccountType !== filters.accountType) {
            return false;
          }
        }

        // Verified only filter
        if (filters.verifiedOnly) {
          if (!profile.verificationTier || profile.verificationTier < 2) {
            return false;
          }
        }

        // Available now filter
        if (filters.availableNow) {
          const isAvailable = profile.isAvailable ?? profile.availability?.availableNow ?? false;
          if (!isAvailable) {
            return false;
          }
        }

        // Min rating filter
        if (filters.minRating && profile.rating) {
          if (profile.rating < filters.minRating) {
            return false;
          }
        }

        // Years of experience filter
        if (filters.yearsOfExperience && profile.yearsOfExperience !== undefined) {
          const { min, max } = filters.yearsOfExperience;
          if (min !== undefined && profile.yearsOfExperience < min) {
            return false;
          }
          if (max !== undefined && profile.yearsOfExperience > max) {
            return false;
          }
        }

        // Priority skills filter
        if (filters.prioritySkills && filters.prioritySkills.length > 0) {
          const hasAnyPrioritySkill = filters.prioritySkills.some((skill) =>
            profile.skills.includes(skill),
          );
          if (!hasAnyPrioritySkill) {
            return false;
          }
        }

        // Hide passed profiles filter
        if (filters.hidePassedProfiles && swipedInSession.has(profile.id)) {
          return false;
        }

        return true;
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
  }, [currentUser, demoMode, availableProfiles, filters, swipedInSession]); // Re-initialize when filters or profiles change

  // Separate effect to reload cards when maxDistance changes (user expands radius)
  useEffect(() => {
    // Only reload in demo mode when maxDistance changes
    if (demoMode && currentUser && cardStack.length > 0) {
      console.log('🔄 Reloading cards with new radius:', `${maxDistance}km`);

      // Use real Firestore profiles if available, otherwise fall back to mock
      const profilesPool =
        availableProfiles.length > 0
          ? availableProfiles.reduce(
              (acc, p) => ({ ...acc, [p.id]: p }),
              {} as Record<string, UserProfile>,
            )
          : MOCK_USER_PROFILES;

      // ✅ DEMO MODE: Show ALL profiles within new distance (consistent with main initialization)
      const allProfilesArray = Object.values(profilesPool);
      const matchingProfiles = allProfilesArray.filter((profile) => {
        // Don't show yourself
        if (profile.id === currentUser.id) return false;

        // Filter by distance only
        if (currentUser.location?.lat && profile.location?.lat) {
          const distance = calculateDistance(
            currentUser.location.lat,
            currentUser.location.lng,
            profile.location.lat,
            profile.location.lng,
          );
          return distance <= maxDistance;
        }

        // If no location data, include the profile
        return true;
      });

      const demoStack = matchingProfiles.map((p) => p.id);

      console.log('✅ Cards reloaded:', {
        matchingProfilesCount: demoStack.length,
      });

      setCardStack(demoStack);
      setCurrentCardIndex(0);
    }
  }, [maxDistance]); // Only reload when maxDistance changes

  // Load user preferences on mount (skip in demo mode)
  useEffect(() => {
    if (!currentUser || demoMode) {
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

  // Load daily like count (skip in demo mode)
  useEffect(() => {
    if (!currentUser || demoMode) return;

    const loadDailyCount = async () => {
      const count = await getDailyLikeCount(currentUser.id);
      setDailyLikeCount(count);
    };

    loadDailyCount();
  }, [currentUser, demoMode]);

  // Subscribe to matches in real-time (skip in demo mode)
  useEffect(() => {
    if (!currentUser || demoMode) {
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
          const localSwipedArray = Array.from(swipedInSession);
          console.log('🏠 Passing', localSwipedArray.length, 'locally swiped IDs to filter');

          // CRITICAL: Extract matched profile IDs and filter them out from card stack
          // This ensures matched profiles never appear in Para Sa Iyo tab
          const matchedIds = getMatchedProfileIds(matches, currentUser.id);
          console.log('💚 Passing', matchedIds.length, 'matched profile IDs to filter');

          // Use availableProfiles from props instead of fetching again
          stack = await generateAndStoreCardStack(
            currentUser,
            effectivePreferences,
            mode,
            localSwipedArray,
            matchedIds,
            availableProfiles, // Pass the profiles already loaded by App.tsx
          );
          console.log('✨ Generated card stack:', stack.length, 'cards');
        }

        console.log('✅ Card stack loaded:', stack.length, 'cards', 'IDs:', stack.slice(0, 5));
        console.log('📝 About to call setCardStack with:', stack);

        // IMPORTANT: When refreshing (not initial load), don't reset the card index
        // This prevents showing cards the user already swiped
        if (forceRefresh && currentCardIndex > 0) {
          console.log('🔄 Refresh mode: Keeping card index at', currentCardIndex);
          // Stack will continue from current position
        } else {
          console.log('🆕 New stack: Resetting index to 0');
          setCurrentCardIndex(0);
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
    [
      currentUser,
      preferences,
      mode,
      demoMode,
      swipedInSession,
      currentCardIndex,
      matches,
      availableProfiles,
    ],
  );

  /**
   * Expand search radius progressively: 25km → 50km → 100km
   */
  const expandSearchRadius = useCallback(() => {
    if (maxDistance < 50) {
      setMaxDistance(50);
      console.log('Search radius expanded to 50km');
    } else if (maxDistance < 100) {
      setMaxDistance(100);
      console.log('Search radius expanded to 100km');
    } else {
      console.log('Already at maximum search radius (100km)');
    }
  }, [maxDistance]);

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

    // Load card stack even without preferences (will use defaults)
    console.log('☁️ Loading card stack from Firebase for user:', currentUser.id);
    loadCardStack(false).catch((err) => {
      console.error('💥 Fatal error in loadCardStack:', err);
      console.error('💥 Error stack:', err.stack);
    });
  }, [currentUser?.id, mode, preferences, demoMode, loadCardStack]);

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

      try {
        // DEMO MODE: Skip Firebase, just update local state
        if (demoMode) {
          console.log('🎮 Demo mode swipe:', { action, targetId, currentCardIndex });

          // Check daily limit in demo mode
          if (action === 'like' || action === 'superlike') {
            if (!canLikeMore(premiumTier)) {
              throw new Error('DAILY_LIMIT_REACHED');
            }
            setDailyLikeCount((prev) => prev + 1);
          }

          // Just move to next card (no Firebase operations)
          setCurrentCardIndex((prev) => prev + 1);

          // 🧪 Auto-match with test profiles if test user
          let simulateMatch = false;
          if (action === 'like' || action === 'superlike') {
            // Check if this is a test profile and current user is a test user
            if (isTestUser(currentUser.id) && isTestProfile(targetId)) {
              simulateMatch = true;
              console.log('🧪 Auto-matching test user with test profile:', targetId);
            } else if (import.meta.env.VITE_MATCH_SIMULATION === 'true') {
              // Use existing match simulation (30% of the time)
              simulateMatch = Math.random() < 0.3;
            }
          }

          // If match, update state
          if (simulateMatch) {
            const matchId = `match-${targetId}-${Date.now()}`;
            console.log('💚 Creating demo match:', matchId);
            setNewMatchId(matchId);
            setSwipedInSession((prev) => new Set(prev).add(targetId));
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

        // Record swipe in Firestore
        console.log('📝 Recording swipe in Firestore...');
        const result = await recordSwipe(currentUser.id, targetId, action, mode);
        console.log('✅ Swipe recorded:', result);

        // Remove card from stack
        console.log('🗑️ Removing card from stack...');
        const remainingCount = await removeCardFromStack(currentUser.id, targetId, mode);
        console.log('📊 Cards remaining:', remainingCount);

        // Update local state
        console.log('📍 Updating card index...');
        setCurrentCardIndex((prev) => {
          console.log('  Current index:', prev, '→', prev + 1);
          return prev + 1;
        });

        // If match, show notification and add to session swiped list immediately
        if (result.isMatch) {
          console.log("💚 It's a match!");
          setNewMatchId(result.matchId || null);
          // Immediately add to swiped session so matched profile doesn't reappear
          // The matches list will update via subscribeToMatches, then card stack will refresh
          console.log('💚 Adding matched profile to session swiped list:', targetId);
          setSwipedInSession((prev) => new Set(prev).add(targetId));
        }

        // Increment daily like count
        if (action === 'like' || action === 'superlike') {
          setDailyLikeCount((prev) => prev + 1);
        }

        // Track this profile as swiped in current session (prevents re-showing even if Firestore fails)
        // Only add if not already added (match case already added above)
        if (!result.isMatch) {
          console.log('📝 Adding to session swiped list:', targetId);
          setSwipedInSession((prev) => new Set(prev).add(targetId));
        }

        // Check if stack needs refresh (only when very few cards remain)
        if (shouldRefreshStack(remainingCount)) {
          console.log('🔄 Card stack low, refreshing... (remaining:', remainingCount, ')');
          loadCardStack(true).catch((err) => {
            console.error('❌ Error refreshing stack:', err);
          });
        } else {
          console.log('✅ No refresh needed yet (remaining:', remainingCount, ')');
        }

        console.log('✅ Swipe action complete');
        console.log('👆 ===== SWIPE ACTION END (firebase) =====');
        return result;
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

      // 🎉 Early Access: Unlimited likes for everyone until we reach 1000 users
      if (!FEATURE_FLAGS.DAILY_LIKE_LIMIT_ENFORCED) {
        return true;
      }

      // After 1000 users: Premium tiers get unlimited
      if (tier === 'pro' || tier === 'premier') {
        return true;
      }

      // After 1000 users: Free tier has 10 likes/day
      return dailyLikeCount < FREE_TIER_DAILY_LIMIT;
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

  const value: MatchContextType = {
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
    maxDistance,
    swipe,
    loadCardStack,
    switchMode,
    updatePreferences: updatePreferencesCallback,
    dismissMatch,
    expandSearchRadius,
    dailyLikeCount,
    usersWhoLikedYou,
    loadUsersWhoLikedYou,
    getRemainingCards,
    canLikeMore,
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
