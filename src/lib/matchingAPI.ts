/**
 * Matching API - Firebase operations for likes, matches, and card stacks
 * Production-ready with proper error handling and logging
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import config from '../config/app.config';
import { COLLECTIONS } from '../constants/firestore';
import {
  CardStack,
  Like,
  Match,
  SwipeAction,
  SwipeResult,
  UserPreferences,
  UserProfile,
} from '../types/matching';
import { logger } from '../utils/logger';
import { db } from './firebase';
import { addDiversityToStack, generateCardStack, getAlreadySeenIds } from './matchingAlgorithm';
import { getOrCreateConversation } from './messagingAPI';
import { getUserProfile } from './userAPI';

/**
 * Record a swipe action (like, superlike, or pass)
 */
export async function recordSwipe(
  userId: string,
  targetId: string,
  action: SwipeAction,
  mode: 'worker' | 'rental' = 'worker',
): Promise<SwipeResult> {
  try {
    const likeId = `${userId}_${targetId}`;
    const likeRef = doc(db, COLLECTIONS.LIKES, likeId);

    const likeData: Omit<Like, 'id'> = {
      userId,
      targetId,
      type: action,
      timestamp: new Date(),
      mode,
    };

    await setDoc(likeRef, {
      ...likeData,
      timestamp: Timestamp.now(),
    });

    logger.debug('Swipe recorded', { userId, targetId, action, mode });

    // Check for mutual match (only if action is like or superlike)
    if (action === 'like' || action === 'superlike') {
      const isMatch = await checkForMutualMatch(userId, targetId, mode);

      if (isMatch) {
        const matchId = await createMatch(userId, targetId, mode);
        logger.info('Match created', { userId, targetId, matchId });
        return {
          action,
          targetId,
          isMatch: true,
          matchId,
        };
      }
    }

    return {
      action,
      targetId,
      isMatch: false,
    };
  } catch (error) {
    logger.error('Failed to record swipe', error, { userId, targetId, action });
    throw error;
  }
}

/**
 * Check if there's a mutual like between two users
 */
async function checkForMutualMatch(
  userId: string,
  targetId: string,
  mode: 'worker' | 'rental',
): Promise<boolean> {
  try {
    // Production logic: Check if target user has liked current user
    const reverseLikeId = `${targetId}_${userId}`;
    const reverseLikeRef = doc(db, COLLECTIONS.LIKES, reverseLikeId);
    const reverseLikeSnap = await getDoc(reverseLikeRef);

    if (!reverseLikeSnap.exists()) return false;

    const reverseLike = reverseLikeSnap.data() as Like;

    // Must be same mode and a like (not pass)
    const isMatch =
      reverseLike.mode === mode &&
      (reverseLike.type === 'like' || reverseLike.type === 'superlike');

    if (isMatch) {
      logger.debug('Mutual match detected', { userId, targetId });
    }

    return isMatch;
  } catch (error) {
    logger.error('Failed to check mutual match', error, { userId, targetId });
    return false;
  }
}

/**
 * Create a match document when mutual like is detected
 */
async function createMatch(
  user1Id: string,
  user2Id: string,
  mode: 'worker' | 'rental',
): Promise<string> {
  try {
    // Create deterministic match ID (sorted user IDs)
    const sortedIds = [user1Id, user2Id].sort();
    const matchId = `${sortedIds[0]}_${sortedIds[1]}_${mode}`;
    const matchRef = doc(db, COLLECTIONS.MATCHES, matchId);

    // Check if match already exists
    const existingMatch = await getDoc(matchRef);
    if (existingMatch.exists()) {
      logger.debug('Match already exists', { matchId });
      return matchId;
    }

    const matchData: Omit<Match, 'id'> = {
      user1Id: sortedIds[0],
      user2Id: sortedIds[1],
      matchedAt: new Date(),
      status: 'active',
      mode,
    };

    await setDoc(matchRef, {
      ...matchData,
      matchedAt: Timestamp.now(),
    });

    logger.info('Match created successfully', { matchId, user1Id, user2Id });

    // 🆕 Create conversation for the match
    try {
      logger.debug('Creating conversation for match', { user1Id, user2Id });

      // Fetch both users' profiles
      const [user1Profile, user2Profile] = await Promise.all([
        getUserProfile(sortedIds[0]),
        getUserProfile(sortedIds[1]),
      ]);

      if (user1Profile && user2Profile) {
        const conversationId = await getOrCreateConversation(
          sortedIds[0],
          sortedIds[1],
          {
            name: user1Profile.name,
            photoURL: user1Profile.photoURL || '',
            skills: user1Profile.skills || [],
          },
          {
            name: user2Profile.name,
            photoURL: user2Profile.photoURL || '',
            skills: user2Profile.skills || [],
          },
        );

        logger.info('Conversation created for match', { matchId, conversationId });
      } else {
        logger.warn('Could not create conversation - missing user profiles', {
          user1Exists: !!user1Profile,
          user2Exists: !!user2Profile,
        });
      }
    } catch (convError) {
      // Don't fail the match if conversation creation fails
      logger.error('Failed to create conversation for match', convError, { matchId });
    }

    return matchId;
  } catch (error) {
    logger.error('Failed to create match', error, { user1Id, user2Id });
    throw error;
  }
}

/**
 * Get all matches for a user
 */
export async function getUserMatches(userId: string, mode?: 'worker' | 'rental'): Promise<Match[]> {
  try {
    const matchesRef = collection(db, COLLECTIONS.MATCHES);

    // Need two queries since Firestore doesn't support OR on different fields
    const query1 = query(
      matchesRef,
      where('user1Id', '==', userId),
      where('status', '==', 'active'),
      mode ? where('mode', '==', mode) : where('mode', 'in', ['worker', 'rental']),
      orderBy('matchedAt', 'desc'),
    );

    const query2 = query(
      matchesRef,
      where('user2Id', '==', userId),
      where('status', '==', 'active'),
      mode ? where('mode', '==', mode) : where('mode', 'in', ['worker', 'rental']),
      orderBy('matchedAt', 'desc'),
    );

    const [snap1, snap2] = await Promise.all([getDocs(query1), getDocs(query2)]);

    const matches: Match[] = [];

    snap1.forEach((doc) => {
      matches.push({
        id: doc.id,
        ...doc.data(),
        matchedAt: doc.data().matchedAt.toDate(),
      } as Match);
    });

    snap2.forEach((doc) => {
      matches.push({
        id: doc.id,
        ...doc.data(),
        matchedAt: doc.data().matchedAt.toDate(),
      } as Match);
    });

    // Sort by date descending
    matches.sort((a, b) => b.matchedAt.getTime() - a.matchedAt.getTime());

    logger.debug('Fetched user matches', { userId, count: matches.length });
    return matches;
  } catch (error) {
    logger.error('Failed to fetch user matches', error, { userId });
    return [];
  }
}

/**
 * Get user's likes/passes (to exclude from card stack)
 */
export async function getUserLikes(userId: string): Promise<Like[]> {
  try {
    const likesRef = collection(db, COLLECTIONS.LIKES);
    const q = query(likesRef, where('userId', '==', userId), orderBy('timestamp', 'desc'));

    const snapshot = await getDocs(q);
    const likes: Like[] = [];

    snapshot.forEach((doc) => {
      likes.push({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp.toDate(),
      } as Like);
    });

    logger.debug('Fetched user likes', { userId, count: likes.length });
    return likes;
  } catch (error) {
    logger.error('Failed to fetch user likes', error, { userId });
    return [];
  }
}

/**
 * Get or create user preferences
 */
export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  if (!userId || typeof userId !== 'string') {
    const error = new Error(`Invalid userId: ${userId}`);
    logger.error('Invalid userId provided', error, { userId });
    throw error;
  }

  try {
    logger.debug('Fetching user preferences', { userId });
    const prefRef = doc(db, COLLECTIONS.PREFERENCES, userId);
    const prefSnap = await getDoc(prefRef);

    if (prefSnap.exists()) {
      logger.debug('Found existing preferences', { userId });
      return {
        userId,
        ...prefSnap.data(),
      } as UserPreferences;
    }

    // Return default preferences
    logger.debug('No preferences found, returning defaults', { userId });
    return {
      userId,
      seekingSkills: [],
      maxDistance: config.matching.defaultDistance,
      onlyVerified: false,
    };
  } catch (error) {
    logger.error('Failed to fetch user preferences', error, { userId });
    throw error;
  }
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(preferences: UserPreferences): Promise<void> {
  try {
    const prefRef = doc(db, COLLECTIONS.PREFERENCES, preferences.userId);
    await setDoc(prefRef, preferences, { merge: true });
    logger.debug('User preferences updated', { userId: preferences.userId });
  } catch (error) {
    logger.error('Failed to update preferences', error, { userId: preferences.userId });
    throw error;
  }
}

/**
 * Fetch all potential candidates (workers, employers, or renters)
 * TODO: Implement pagination for production
 */
export async function fetchCandidates(
  mode: 'worker' | 'employer' | 'rental' = 'worker',
): Promise<UserProfile[]> {
  try {
    logger.debug('Fetching candidates', { mode });
    const usersRef = collection(db, COLLECTIONS.USERS);

    const snapshot = await getDocs(usersRef);
    logger.debug('Fetched documents from Firestore', { count: snapshot.size });

    const candidates: UserProfile[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();

      // Filter based on accountType (new field) or type (legacy field)
      if (mode === 'worker') {
        const isFreelancer = data.accountType === 'freelancer';
        const isWorkerType = data.type === 'worker' || data.type === 'both';

        if (!isFreelancer && !isWorkerType) {
          logger.debug('Skipping non-worker profile', {
            id: doc.id,
            accountType: data.accountType,
            type: data.type,
          });
          return;
        }
      }

      if (mode === 'employer') {
        const isHiringManager = data.accountType === 'hiring-manager';
        const isClientType = data.type === 'client';
        if (!isHiringManager && !isClientType) {
          logger.debug('Skipping non-employer profile', {
            id: doc.id,
            accountType: data.accountType,
            type: data.type,
          });
          return;
        }
      }

      // Ensure location has valid data
      const location = data.location || {
        lat: 10.3157,
        lng: 123.8854,
        address: 'Cebu City, Philippines',
      };

      // Skip profiles without valid location coordinates
      if (!location.lat || !location.lng) {
        logger.warn('Skipping candidate without valid location', {
          id: doc.id,
          name: data.name,
        });
        return;
      }

      // Omit incomplete profiles from discovery decks
      if (data.profileSetupDeferred == true) {
        logger.debug('Skipping deferred profile from candidates', { id: doc.id });
        return;
      }

      candidates.push({
        id: doc.id,
        name: data.name,
        photoURL: data.photoURL,
        skills: data.skills || [],
        location: location,
        rating: data.rating,
        responseTime: data.responseTime,
        completionRate: data.completionRate,
        verificationTier: data.verificationTier,
        lastActive: data.lastActive?.toDate(),
        createdAt: data.createdAt?.toDate() || new Date(),
        type: data.type || 'worker',
        accountType: data.accountType || 'freelancer',
        availability: data.availability,
        bio: data.bio,
        yearsOfExperience: data.yearsOfExperience,
        hourlyRate: data.hourlyRate,
        isAvailable: data.isAvailable,
        availabilityCalendar: data.availabilityCalendar,
        profileSetupDeferred: data.profileSetupDeferred === true,
      } as UserProfile);
    });

    logger.info('Candidates fetched successfully', { count: candidates.length, mode });
    return candidates;
  } catch (error) {
    logger.error('Failed to fetch candidates', error, { mode });
    return [];
  }
}

/**
 * Generate and store card stack for user
 */
export async function generateAndStoreCardStack(
  currentUser: UserProfile,
  preferences: UserPreferences,
  mode: 'worker' | 'rental' = 'worker',
  localSwipedIds: string[] = [],
  matchedProfileIds: string[] = [],
  availableProfiles: UserProfile[] = [],
): Promise<string[]> {
  try {
    logger.debug('Generating card stack', {
      userId: currentUser.id,
      userName: currentUser.name,
      mode,
      localSwipedCount: localSwipedIds.length,
      matchedCount: matchedProfileIds.length,
      availableProfilesCount: availableProfiles.length,
    });

    // Use provided profiles or fetch from Firestore as fallback
    let candidates: UserProfile[];

    if (availableProfiles.length > 0) {
      console.log('✅ Using profiles from props:', availableProfiles.length);
      candidates = availableProfiles;
    } else {
      console.log('📥 No profiles provided, fetching from Firestore...');
      candidates = await fetchCandidates(mode);
      console.log('✅ Fetched candidates:', candidates.length);
    }

    console.log(
      '👥 First 3 candidates:',
      candidates.slice(0, 3).map((c) => ({
        id: c.id,
        name: c.name,
        accountType: c.accountType,
        type: c.type,
        skills: c.skills?.slice(0, 2),
      })),
    );

    if (candidates.length === 0) {
      console.error('❌ No candidates available! Card stack will be empty.');
      return [];
    }

    // Get already seen profiles with fallback
    let alreadySeenIds: string[] = [];
    try {
      const userLikes = await getUserLikes(currentUser.id);
      alreadySeenIds = getAlreadySeenIds(userLikes);
      logger.debug('Fetched seen profiles from Firestore', { count: alreadySeenIds.length });
    } catch (error) {
      logger.warn('Failed to fetch user likes, using local session data', error);
      alreadySeenIds = [];
    }

    // Merge all seen profile IDs to prevent duplicates
    const allSeenIds = [...new Set([...alreadySeenIds, ...localSwipedIds, ...matchedProfileIds])];
    console.log('🔍 Total profiles to filter:', {
      firestoreSeenCount: alreadySeenIds.length,
      localSwipedCount: localSwipedIds.length,
      matchedCount: matchedProfileIds.length,
      totalFilteredCount: allSeenIds.length,
      filteredIds: allSeenIds.slice(0, 5),
    });

    console.log('🎯 Generating card stack with algorithm...');
    let stack = generateCardStack(currentUser, candidates, preferences, allSeenIds);
    console.log('📊 Initial stack size:', stack.length);

    console.log('🎲 Adding diversity to stack...');
    stack = addDiversityToStack(stack, candidates, allSeenIds);
    console.log('📊 Final stack size:', stack.length);
    console.log('🃏 Card IDs:', stack.slice(0, 10));

    // Store in Firestore
    const stackId = `${currentUser.id}_${mode}`;
    const stackRef = doc(db, COLLECTIONS.CARD_STACKS, stackId);

    const stackData: Omit<CardStack, 'generatedAt'> & { generatedAt: Timestamp } = {
      userId: currentUser.id,
      cards: stack,
      generatedAt: Timestamp.now(),
      mode,
    };

    await setDoc(stackRef, stackData);
    console.log('💾 Card stack stored in Firestore');

    logger.info('Card stack generated', { userId: currentUser.id, cardCount: stack.length });
    return stack;
  } catch (error) {
    console.error('❌ Failed to generate card stack:', error);
    logger.error('Failed to generate card stack', error, { userId: currentUser.id });
    return [];
  }
}

/**
 * Get stored card stack
 */
export async function getCardStack(
  userId: string,
  mode: 'worker' | 'rental' = 'worker',
): Promise<string[]> {
  try {
    const stackId = `${userId}_${mode}`;
    const stackRef = doc(db, COLLECTIONS.CARD_STACKS, stackId);
    const stackSnap = await getDoc(stackRef);

    if (stackSnap.exists()) {
      const data = stackSnap.data() as CardStack;
      logger.debug('Found existing card stack', { userId, cardCount: data.cards?.length || 0 });
      return data.cards || [];
    }

    logger.debug('No existing card stack found', { userId });
    return [];
  } catch (error) {
    logger.error('Failed to fetch card stack', error, { userId });
    return [];
  }
}

/**
 * Remove card from stack after swipe
 */
export async function removeCardFromStack(
  userId: string,
  targetId: string,
  mode: 'worker' | 'rental' = 'worker',
): Promise<number> {
  try {
    const stackId = `${userId}_${mode}`;
    const stackRef = doc(db, COLLECTIONS.CARD_STACKS, stackId);
    const stackSnap = await getDoc(stackRef);

    if (!stackSnap.exists()) {
      logger.warn('Stack not found when trying to remove card', { userId, targetId });
      return 0;
    }

    const data = stackSnap.data() as CardStack;
    const updatedCards = data.cards.filter((id) => id !== targetId);

    await setDoc(stackRef, { ...data, cards: updatedCards }, { merge: true });

    logger.debug('Card removed from stack', { userId, targetId, remaining: updatedCards.length });
    return updatedCards.length;
  } catch (error) {
    logger.error('Failed to remove card from stack', error, { userId, targetId });
    return 0;
  }
}

/**
 * Listen to new matches in real-time
 */
export function subscribeToMatches(
  userId: string,
  callback: (matches: Match[]) => void,
): () => void {
  const matchesRef = collection(db, COLLECTIONS.MATCHES);

  const q1 = query(matchesRef, where('user1Id', '==', userId), where('status', '==', 'active'));

  const q2 = query(matchesRef, where('user2Id', '==', userId), where('status', '==', 'active'));

  let allMatches: Match[] = [];

  const unsubscribe1 = onSnapshot(q1, (snapshot) => {
    const matches1 = snapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
          matchedAt: doc.data().matchedAt.toDate(),
        }) as Match,
    );

    allMatches = [...matches1];
    callback(allMatches);
  });

  const unsubscribe2 = onSnapshot(q2, (snapshot) => {
    const matches2 = snapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
          matchedAt: doc.data().matchedAt.toDate(),
        }) as Match,
    );

    allMatches = [...allMatches, ...matches2];
    callback(allMatches);
  });

  // Return cleanup function
  return () => {
    unsubscribe1();
    unsubscribe2();
  };
}

/**
 * Get users who liked you (for premium feature)
 */
export async function getUsersWhoLikedYou(userId: string): Promise<string[]> {
  try {
    const likesRef = collection(db, COLLECTIONS.LIKES);
    const q = query(
      likesRef,
      where('targetId', '==', userId),
      where('type', 'in', ['like', 'superlike']),
    );

    const snapshot = await getDocs(q);
    const likerIds: string[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data() as Like;
      likerIds.push(data.userId);
    });

    return likerIds;
  } catch (error) {
    console.error('Error getting users who liked you:', error);
    return [];
  }
}

/**
 * Archive a match (user can unarchive later)
 */
export async function archiveMatch(matchId: string): Promise<void> {
  try {
    const matchRef = doc(db, COLLECTIONS.MATCHES, matchId);
    await setDoc(matchRef, { status: 'archived' }, { merge: true });
  } catch (error) {
    console.error('Error archiving match:', error);
    throw error;
  }
}

/**
 * Get daily like count for free tier limits
 */
export async function getDailyLikeCount(userId: string): Promise<number> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const likesRef = collection(db, COLLECTIONS.LIKES);
    const q = query(
      likesRef,
      where('userId', '==', userId),
      where('type', 'in', ['like', 'superlike']),
      where('timestamp', '>=', Timestamp.fromDate(today)),
    );

    const snapshot = await getDocs(q);
    return snapshot.size;
  } catch (error) {
    console.error('Error getting daily like count:', error);
    return 0;
  }
}
