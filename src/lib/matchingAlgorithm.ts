// Matching Algorithm - Core Scoring and Card Stack Generation
import { 
  UserProfile, 
  UserPreferences, 
  MatchScore, 
  CardStack, 
  Like,
  Match 
} from '../types/matching';
import { MatchReason } from '../types/safety';

// Algorithm weights (must sum to 100%)
const WEIGHTS = {
  DISTANCE: 0.40,
  SKILLS: 0.30,
  RATING: 0.15,
  RESPONSE_TIME: 0.10,
  RECENCY: 0.05,
};

const MAX_DISTANCE_KM = 50; // Maximum distance to consider
const DAYS_DECAY = 90; // Days for recency decay calculation
const CARD_STACK_SIZE = 50; // Number of profiles in initial stack
const REFRESH_THRESHOLD = 3; // Refresh when cards remaining < this (was 10, now 3 to avoid constant refreshes)

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Calculate distance score (closer = higher score)
 * Returns 0-100
 */
function calculateDistanceScore(distanceKm: number, maxDistance: number): number {
  if (distanceKm >= maxDistance) return 0;
  
  // Inverse relationship: closer = better
  // Use exponential decay for more realistic preference
  const normalizedDistance = distanceKm / maxDistance;
  return Math.max(0, 100 * Math.exp(-3 * normalizedDistance));
}

/**
 * Calculate skills match score
 * Returns 0-100
 */
function calculateSkillsScore(
  targetSkills: string[],
  preferredSkills: string[]
): number {
  if (preferredSkills.length === 0) return 100; // No preference = all match
  
  const matchCount = targetSkills.filter(skill =>
    preferredSkills.includes(skill)
  ).length;
  
  const matchRatio = matchCount / preferredSkills.length;
  return matchRatio * 100;
}

/**
 * Calculate rating score
 * Returns 0-100
 */
function calculateRatingScore(rating?: number): number {
  if (!rating) return 50; // Neutral score for unrated users
  
  // Convert 0-5 rating to 0-100 scale
  return (rating / 5) * 100;
}

/**
 * Calculate response time score (faster = better)
 * Returns 0-100
 */
function calculateResponseTimeScore(
  responseTimeHours?: number,
  completionRate?: number
): number {
  if (!responseTimeHours && !completionRate) return 50; // Neutral for new users
  
  let score = 50;
  
  // Response time component (50% weight)
  if (responseTimeHours !== undefined) {
    // Ideal: <1 hour = 100, >24 hours = 0
    const responseScore = Math.max(0, 100 - (responseTimeHours / 24) * 100);
    score = responseScore * 0.5;
  }
  
  // Completion rate component (50% weight)
  if (completionRate !== undefined) {
    score += (completionRate * 0.5);
  }
  
  return Math.min(100, score);
}

/**
 * Calculate recency score (more active = better)
 * Returns 0-100
 */
function calculateRecencyScore(lastActive?: Date): number {
  if (!lastActive) return 30; // Low score for never active
  
  const now = new Date();
  const daysSinceActive = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24);
  
  if (daysSinceActive <= 1) return 100; // Active today
  if (daysSinceActive <= 7) return 80;  // Active this week
  if (daysSinceActive <= 30) return 60; // Active this month
  
  // Exponential decay after 30 days
  const decayFactor = (daysSinceActive - 30) / DAYS_DECAY;
  return Math.max(0, 60 * Math.exp(-decayFactor));
}

/**
 * Calculate overall match score for a target profile
 */
export function calculateMatchScore(
  currentUser: UserProfile,
  targetUser: UserProfile,
  preferences: UserPreferences
): MatchScore {
  // Calculate distance
  const distance = calculateDistance(
    currentUser.location.lat,
    currentUser.location.lng,
    targetUser.location.lat,
    targetUser.location.lng
  );
  
  // Calculate individual scores
  const distanceScore = calculateDistanceScore(distance, preferences.maxDistance);
  const skillsScore = calculateSkillsScore(targetUser.skills, preferences.seekingSkills);
  const ratingScore = calculateRatingScore(targetUser.rating);
  const responseScore = calculateResponseTimeScore(
    targetUser.responseTime,
    targetUser.completionRate
  );
  const recencyScore = calculateRecencyScore(targetUser.lastActive);
  
  // Apply weights and calculate total
  const totalScore =
    distanceScore * WEIGHTS.DISTANCE +
    skillsScore * WEIGHTS.SKILLS +
    ratingScore * WEIGHTS.RATING +
    responseScore * WEIGHTS.RESPONSE_TIME +
    recencyScore * WEIGHTS.RECENCY;
  
  return {
    targetId: targetUser.id,
    totalScore: Math.round(totalScore * 100) / 100, // Round to 2 decimals
    breakdown: {
      distance: Math.round(distanceScore * 100) / 100,
      skills: Math.round(skillsScore * 100) / 100,
      rating: Math.round(ratingScore * 100) / 100,
      responseTime: Math.round(responseScore * 100) / 100,
      recency: Math.round(recencyScore * 100) / 100,
    },
  };
}

/**
 * Filter candidates based on hard constraints
 */
export function filterCandidates(
  candidates: UserProfile[],
  currentUser: UserProfile,
  preferences: UserPreferences,
  alreadySeenIds: string[]
): UserProfile[] {
  return candidates.filter(candidate => {
    // Don't show self
    if (candidate.id === currentUser.id) return false;
    
    // Don't show already seen profiles
    if (alreadySeenIds.includes(candidate.id)) return false;
    
    // Skip candidates without valid location data
    if (!candidate.location || !candidate.location.lat || !candidate.location.lng) {
      console.warn('⚠️ Skipping candidate without location:', candidate.id, candidate.name);
      return false;
    }
    
    // Skip if current user doesn't have valid location
    if (!currentUser.location || !currentUser.location.lat || !currentUser.location.lng) {
      console.warn('⚠️ Current user missing location, cannot filter by distance');
      return true; // Include candidate anyway since we can't filter by distance
    }
    
    // Check distance constraint
    const distance = calculateDistance(
      currentUser.location.lat,
      currentUser.location.lng,
      candidate.location.lat,
      candidate.location.lng
    );
    if (distance > preferences.maxDistance) return false;
    
    // Check verification requirement (tier 2+ = verified worker)
    if (preferences.onlyVerified) {
      const t = candidate.verificationTier;
      if (t == null || t < 2) return false;
    }
    
    // Check minimum rating
    if (preferences.minRating && candidate.rating && candidate.rating < preferences.minRating) {
      return false;
    }
    
    // Check availability if specified
    if (preferences.availability && preferences.availability.length > 0) {
      if (!candidate.availability?.availableNow) return false;
    }
    
    return true;
  });
}

/**
 * Generate card stack for a user
 * Returns array of user IDs sorted by match score
 */
export function generateCardStack(
  currentUser: UserProfile,
  allCandidates: UserProfile[],
  preferences: UserPreferences,
  alreadySeenIds: string[]
): string[] {
  // Filter candidates
  const filteredCandidates = filterCandidates(
    allCandidates,
    currentUser,
    preferences,
    alreadySeenIds
  );
  
  // Calculate scores for all candidates
  const scoredCandidates = filteredCandidates.map(candidate =>
    calculateMatchScore(currentUser, candidate, preferences)
  );
  
  // Sort by score descending
  scoredCandidates.sort((a, b) => b.totalScore - a.totalScore);
  
  // Return top N profiles
  return scoredCandidates
    .slice(0, CARD_STACK_SIZE)
    .map(scored => scored.targetId);
}

/**
 * Check if card stack needs refresh
 */
export function shouldRefreshStack(remainingCards: number): boolean {
  return remainingCards < REFRESH_THRESHOLD;
}

/**
 * Generate human-readable match reason for a profile
 * Returns the primary reason why this profile was recommended
 */
export function generateMatchReason(
  currentUser: UserProfile,
  targetUser: UserProfile,
  preferences: UserPreferences,
  matchScore: MatchScore
): MatchReason {
  const distance = calculateDistance(
    currentUser.location.lat,
    currentUser.location.lng,
    targetUser.location.lat,
    targetUser.location.lng
  );
  
  // Find matched skills
  const matchedSkills = targetUser.skills.filter(skill =>
    preferences.seekingSkills.includes(skill)
  );
  
  // Determine primary reason based on highest contributing factor
  const factors = matchScore.breakdown;
  const weightedScores = {
    distance: factors.distance * WEIGHTS.DISTANCE,
    skills: factors.skills * WEIGHTS.SKILLS,
    rating: factors.rating * WEIGHTS.RATING,
    responseTime: factors.responseTime * WEIGHTS.RESPONSE_TIME,
    recency: factors.recency * WEIGHTS.RECENCY,
  };
  
  // Find the highest weighted factor
  const sortedFactors = Object.entries(weightedScores)
    .sort(([, a], [, b]) => b - a);
  
  const topFactor = sortedFactors[0][0];
  
  // Generate primary reason message
  let primaryReason = '';
  
  if (topFactor === 'distance' && distance <= 2) {
    primaryReason = `Very close to you (${distance.toFixed(1)} km)`;
  } else if (topFactor === 'distance') {
    primaryReason = `Nearby location (${distance.toFixed(1)} km away)`;
  } else if (topFactor === 'skills' && matchedSkills.length > 0) {
    if (matchedSkills.length === 1) {
      primaryReason = `Specializes in ${matchedSkills[0]}`;
    } else {
      primaryReason = `Expert in ${matchedSkills.slice(0, 2).join(' & ')}`;
    }
  } else if (topFactor === 'rating' && targetUser.rating) {
    if (targetUser.rating >= 4.8) {
      primaryReason = `Highly rated (${targetUser.rating.toFixed(1)}★)`;
    } else {
      primaryReason = `Good ratings (${targetUser.rating.toFixed(1)}★)`;
    }
  } else if (topFactor === 'responseTime' && targetUser.responseTime && targetUser.responseTime <= 2) {
    primaryReason = 'Fast responder';
  } else if (topFactor === 'recency') {
    primaryReason = 'Recently active';
  } else {
    primaryReason = 'Great match for your needs';
  }
  
  // Build detailed factors object
  const reasonFactors: MatchReason['factors'] = {
    distance: {
      score: factors.distance,
      value: `${distance.toFixed(1)} km`,
    },
  };
  
  if (matchedSkills.length > 0) {
    reasonFactors.skills = {
      score: factors.skills,
      matchedSkills,
    };
  }
  
  if (targetUser.rating) {
    reasonFactors.rating = {
      score: factors.rating,
      value: targetUser.rating,
    };
  }
  
  if (targetUser.availability?.availableNow) {
    reasonFactors.availability = {
      score: 100,
      availableNow: true,
    };
  }
  
  if (targetUser.responseTime) {
    reasonFactors.responseTime = {
      score: factors.responseTime,
      value: targetUser.responseTime,
    };
  }
  
  return {
    targetId: targetUser.id,
    primaryReason,
    factors: reasonFactors,
    totalScore: matchScore.totalScore,
  };
}

/**
 * Get already seen profile IDs for a user
 * This should query likes/passes from Firestore
 */
export function getAlreadySeenIds(userLikes: Like[]): string[] {
  return userLikes.map(like => like.targetId);
}

/**
 * Get matched profile IDs from matches list
 * Extracts the other user's ID from each match
 */
export function getMatchedProfileIds(matches: Match[], currentUserId: string): string[] {
  return matches.map(match => {
    // Return the ID of the other user in the match
    return match.user1Id === currentUserId ? match.user2Id : match.user1Id;
  });
}

/**
 * Add diversity to recommendations (prevent algorithm bubble)
 * Inject some random profiles into the stack
 */
export function addDiversityToStack(
  stack: string[],
  allCandidates: UserProfile[],
  alreadySeenIds: string[],
  diversityPercentage: number = 0.1 // 10% random profiles
): string[] {
  const stackSet = new Set(stack);
  const seenSet = new Set(alreadySeenIds);
  
  // Get candidates not in stack or already seen
  const unseenCandidates = allCandidates
    .filter(c => !stackSet.has(c.id) && !seenSet.has(c.id))
    .map(c => c.id);
  
  // Calculate how many random profiles to add
  const randomCount = Math.floor(stack.length * diversityPercentage);
  
  // Shuffle and take N random profiles
  const shuffled = unseenCandidates.sort(() => Math.random() - 0.5);
  const randomProfiles = shuffled.slice(0, randomCount);
  
  // Insert random profiles at various positions
  const diverseStack = [...stack];
  randomProfiles.forEach((profileId, index) => {
    const position = Math.floor(stack.length * (index + 1) / (randomCount + 1));
    diverseStack.splice(position, 0, profileId);
  });
  
  return diverseStack;
}

/**
 * Calculate why this match was suggested (for UI display)
 */
export function getMatchReason(
  currentUser: UserProfile,
  targetUser: UserProfile,
  preferences: UserPreferences
): string {
  const score = calculateMatchScore(currentUser, targetUser, preferences);
  const breakdown = score.breakdown;
  
  // Find the highest scoring factor
  const factors = [
    { key: 'skills', value: breakdown.skills, reason: 'Perfect skill match' },
    { key: 'distance', value: breakdown.distance, reason: 'Very close to you' },
    { key: 'rating', value: breakdown.rating, reason: 'Highly rated' },
    { key: 'responseTime', value: breakdown.responseTime, reason: 'Quick responder' },
    { key: 'recency', value: breakdown.recency, reason: 'Active recently' },
  ];
  
  factors.sort((a, b) => b.value - a.value);
  
  // Return reason for highest factor if it's significant
  if (factors[0].value > 70) {
    return factors[0].reason;
  }
  
  // If no single factor dominates, return generic message
  return 'Good overall match';
}

export const ALGORITHM_CONFIG = {
  WEIGHTS,
  MAX_DISTANCE_KM,
  CARD_STACK_SIZE,
  REFRESH_THRESHOLD,
};
