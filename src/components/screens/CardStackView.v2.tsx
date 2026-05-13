/**
 * CardStackView V2
 *
 * Redesigned card stack interface using v2 components
 */

import { AnimatePresence } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { distanceKm, getInitials, getRandomAccentColor } from '../../lib/utils';
import { UserProfile } from '../../types/matching';
import { AdvancedFiltersModal } from './AdvancedFiltersModal';
import { DailyLimitReached } from './DailyLimitReached';
import { EmptyState } from './EmptyState';
import { MatchNotificationModal } from './MatchNotificationModal';
import { SwipeActions } from './SwipeActions.v2';
import { SwipeCard } from './SwipeCard.v2';
import { SwipeFilterBar } from './SwipeFilterBar';

interface CardStackViewV2Props {
  currentUser: UserProfile;
  profiles: Record<string, UserProfile>;
  onViewProfile: (profileId: string) => void;
  onUpgrade?: () => void;
  onMatchFound?: (matchedProfile: UserProfile) => void;
}

/**
 * Enrich profile with v2 UI fields
 */
function enrichProfileForV2(profile: UserProfile, currentUser: UserProfile): UserProfile {
  return {
    ...profile,
    // Add v2-specific fields if missing
    age: profile.age || Math.floor(Math.random() * 15) + 25, // 25-40
    accentColor: profile.accentColor || getRandomAccentColor(),
    initials: profile.initials || getInitials(profile.name),
    skill: profile.skill || profile.skills[0] || 'Skilled Worker',
    isAvailable: profile.isAvailable ?? profile.availability?.availableNow ?? true,
    hourlyRate: profile.hourlyRate || Math.floor(Math.random() * 200) + 150, // ₱150-350/hr
    reviewCount: profile.reviewCount || Math.floor(Math.random() * 50) + 5,
    distance:
      profile.distance ||
      (currentUser.location.lat && profile.location.lat
        ? distanceKm(
            currentUser.location.lat,
            currentUser.location.lng,
            profile.location.lat,
            profile.location.lng,
          )
        : 0),
    location: {
      ...profile.location,
      city: profile.location.city || 'Manila',
    },
  };
}

export const CardStackViewV2: React.FC<CardStackViewV2Props> = ({
  currentUser,
  profiles,
  onMatchFound,
  onUpgrade,
  onViewProfile,
}) => {
  const {
    cardStack,
    currentCardIndex,
    isLoadingStack,
    newMatchId,
    swipe,
    dismissMatch,
    canLikeMore,
  } = useMatch();

  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [rewindStack, setRewindStack] = useState<string[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Get visible profiles (current + next 2 for stacking effect)
  const visibleCardIds = cardStack.slice(currentCardIndex, currentCardIndex + 3);
  const visibleProfiles = visibleCardIds
    .map((id) => profiles[id])
    .filter(Boolean)
    .map((profile) => enrichProfileForV2(profile, currentUser));

  const currentProfile = visibleProfiles[0];

  // Handle match notification
  useEffect(() => {
    if (newMatchId && currentProfile) {
      setMatchedProfile(currentProfile);
    }
  }, [newMatchId, currentProfile]);

  const handleSwipe = async (profileId: string, direction: 'like' | 'pass') => {
    if (!canLikeMore() && direction === 'like') {
      setShowDailyLimit(true);
      return;
    }

    try {
      // Add to rewind stack
      setRewindStack((prev) => [...prev, profileId]);

      const result = await swipe(profileId, direction);

      // Check if it's a match
      if (result.isMatch && onMatchFound) {
        const matchedProf = profiles[profileId];
        if (matchedProf) {
          onMatchFound(matchedProf);
        }
      }
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') {
        setShowDailyLimit(true);
      }
      console.error('Swipe error:', error);
    }
  };

  const handleLike = () => {
    if (currentProfile) handleSwipe(currentProfile.id, 'like');
  };

  const handlePass = () => {
    if (currentProfile) handleSwipe(currentProfile.id, 'pass');
  };

  const handleRewind = () => {
    // TODO: Implement rewind functionality (premium feature)
    console.log('Rewind - Premium feature');
  };

  const handleSuperLike = () => {
    // TODO: Implement super like (premium feature)
    console.log('Super Like - Premium feature');
  };

  const handleTap = (profile: UserProfile) => {
    onViewProfile(profile.id);
  };

  const handleMatchDismiss = () => {
    dismissMatch();
    setMatchedProfile(null);
  };

  const handleSendMessage = () => {
    dismissMatch();
    setMatchedProfile(null);
    console.log('Navigate to messages');
  };

  // Show daily limit modal
  if (showDailyLimit) {
    return (
      <DailyLimitReached
        onUpgrade={() => {
          setShowDailyLimit(false);
          onUpgrade?.();
        }}
        onKeepSwiping={() => setShowDailyLimit(false)}
      />
    );
  }

  // Show match notification
  if (newMatchId && matchedProfile) {
    return (
      <MatchNotificationModal
        yourPhoto={currentUser.photoURL || ''}
        matchedUserPhoto={matchedProfile.photoURL || ''}
        matchedUserName={matchedProfile.name}
        onSendMessage={handleSendMessage}
        onKeepSwiping={handleMatchDismiss}
      />
    );
  }

  // Loading state
  if (isLoadingStack) {
    return (
      <div className="min-h-screen bg-[#F5F2EE] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#12A898] mx-auto mb-4"></div>
          <p className="font-body text-[#7A6E63]">Loading profiles...</p>
        </div>
      </div>
    );
  }

  // Empty state
  if (visibleProfiles.length === 0) {
    return (
      <>
        <SwipeFilterBar
          onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
          profileCount={0}
        />
        <EmptyState />
        <AdvancedFiltersModal
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F2EE] flex flex-col v2-ui">
      {/* Filter Bar */}
      <SwipeFilterBar
        onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
        profileCount={cardStack.length - currentCardIndex}
      />

      {/* Card Stack Area */}
      <div className="flex-1 relative">
        <div className="absolute inset-0">
          <AnimatePresence>
            {visibleProfiles.map((profile, index) => (
              <SwipeCard
                key={profile.id}
                profile={profile}
                stackIndex={index}
                onSwipe={handleSwipe}
                onTap={handleTap}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Swipe Actions */}
      <SwipeActions
        onLike={handleLike}
        onPass={handlePass}
        onRewind={rewindStack.length > 0 ? handleRewind : undefined}
        onSuperLike={handleSuperLike}
        disabled={!currentProfile}
      />

      {/* Advanced Filters Modal */}
      <AdvancedFiltersModal
        isOpen={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
      />
    </div>
  );
};
