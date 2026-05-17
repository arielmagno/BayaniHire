/**
 * CardStackView V2
 *
 * Redesigned card stack interface using v2 components
 */

import { AnimatePresence } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { isProfileAvailableNow, profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import { distanceKm, getInitials, getRandomAccentColor } from '../../lib/utils';
import { UserProfile } from '../../types/matching';
import { AdvancedFiltersModal } from './AdvancedFiltersModal';
import { DailyLimitReached } from './DailyLimitReached';
import { EmptyState } from './EmptyState';
import { MatchNotificationModal } from './MatchNotificationModal';
import { ProfileDetailModal } from './ProfileDetailModal';
import { SwipeActions } from './SwipeActions.v2';
import { SwipeCard } from './SwipeCard.v2';
import { SwipeFilterBar } from './SwipeFilterBar';

interface CardStackViewV2Props {
  currentUser: UserProfile;
  profiles: Record<string, UserProfile>;
  onViewProfile: (profileId: string) => void;
  onUpgrade?: () => void;
  onMatchFound?: (matchedProfile: UserProfile) => void;
  onNavigateToMatches?: () => void; // Navigate to Mensahe tab after match
  onOpenChat?: (userId: string) => void; // Open direct chat with matched user
  /** Logged-in user deferred profile setup: card tap shows quick peek only */
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  /** When false, hide job apply UI on client profiles (e.g. guests / hirers). */
  allowJobApply?: boolean;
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
    isAvailable: isProfileAvailableNow(profile),
    hourlyRate: profile.hourlyRate,
    dailyRate: profile.dailyRate,
    reviewCount: profile.reviewCount || Math.floor(Math.random() * 50) + 5,
    distance:
      profile.distance ||
      (currentUser?.location?.lat && profile?.location?.lat
        ? distanceKm(
            currentUser.location.lat,
            currentUser.location.lng,
            profile.location.lat,
            profile.location.lng,
          )
        : 0),
    location: {
      ...profile.location,
      city: profile.location?.city || 'Manila',
    },
  };
}

export const CardStackViewV2: React.FC<CardStackViewV2Props> = ({
  currentUser,
  profiles,
  onMatchFound,
  onUpgrade,
  onViewProfile,
  onNavigateToMatches,
  onOpenChat,
  browseOnlyMode = false,
  onRequireCompleteProfile,
  allowJobApply = true,
}) => {
  const {
    cardStack,
    currentCardIndex,
    isLoadingStack,
    newMatchId,
    swipe,
    dismissMatch,
    canLikeMore,
    filters,
  } = useMatch();

  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [rewindStack, setRewindStack] = useState<string[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);

  const filteredTailIds = useMemo(
    () =>
      cardStack
        .slice(currentCardIndex)
        .filter((id) => {
          const p = profiles[id];
          return p ? profileMatchesSwipeFilters(p, filters, currentUser) : false;
        }),
    [cardStack, currentCardIndex, profiles, filters, currentUser],
  );

  // Next cards that actually match quick filters (verified, available, distance, etc.)
  const visibleProfiles = useMemo(
    () =>
      filteredTailIds
        .slice(0, 3)
        .map((id) => profiles[id])
        .filter(Boolean)
        .map((profile) => enrichProfileForV2(profile, currentUser)),
    [filteredTailIds, profiles, currentUser],
  );

  const noCardsMatchFilters =
    !isLoadingStack &&
    cardStack.length > 0 &&
    currentCardIndex < cardStack.length &&
    filteredTailIds.length === 0;

  const currentProfile = visibleProfiles[0];

  const handleSwipe = async (profileId: string, direction: 'like' | 'pass') => {
    if (!canLikeMore() && direction === 'like') {
      setShowDailyLimit(true);
      return;
    }

    try {
      // Add to rewind stack
      setRewindStack((prev) => [...prev, profileId]);

      const result = await swipe(profileId, direction);

      if (result.isMatch) {
        const matchedProf = profiles[profileId];
        if (matchedProf) {
          setMatchedProfile(matchedProf);
          onMatchFound?.(matchedProf);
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
    setSelectedProfile(profile);
    setShowProfileModal(true);
  };

  const handleCloseProfile = () => {
    setShowProfileModal(false);
    setSelectedProfile(null);
  };

  const handleLikeFromModal = () => {
    if (selectedProfile) {
      handleSwipe(selectedProfile.id, 'like');
      handleCloseProfile();
    }
  };

  const handlePassFromModal = () => {
    if (selectedProfile) {
      handleSwipe(selectedProfile.id, 'pass');
      handleCloseProfile();
    }
  };

  const handleMatchDismiss = () => {
    dismissMatch();
    setMatchedProfile(null);
  };

  const handleSendMessage = () => {
    dismissMatch();
    if (matchedProfile && onOpenChat) {
      // Directly open chat with matched user
      console.log('📱 Opening chat with:', matchedProfile.name, matchedProfile.id);
      onOpenChat(matchedProfile.id);
    }
    setMatchedProfile(null);
  };

  const handleViewFullProfile = () => {
    if (matchedProfile && onViewProfile) {
      dismissMatch();
      setMatchedProfile(null);
      onViewProfile(matchedProfile.id);
    }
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
        matchedProfile={matchedProfile}
        matchedUserSkills={matchedProfile.skills}
        matchedUserLocation={matchedProfile.location.address}
        onSendMessage={handleSendMessage}
        onViewProfile={handleViewFullProfile}
        onKeepSwiping={handleMatchDismiss}
      />
    );
  }

  // Loading state - Brand-compliant
  if (isLoadingStack) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center px-6">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-d10 border-t-d60 mx-auto mb-4"></div>
          <p className="font-brand text-lg font-bold text-i0 mb-2">Finding your matches...</p>
          <p className="font-body text-sm text-i2">Hang tight, we're loading profiles nearby</p>
        </div>
      </div>
    );
  }

  if (noCardsMatchFilters) {
    return (
      <>
        <SwipeFilterBar
          onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
          profileCount={0}
        />
        <div className="flex-1 flex flex-col items-center justify-center px-8 pb-24 text-center bg-bg">
          <p className="font-brand text-lg font-bold text-i0 mb-2">Walang tumugma sa filter</p>
          <p className="font-body text-sm text-i2 leading-relaxed max-w-sm">
            Subukan i-off ang <strong className="text-i0">Verified</strong> o <strong className="text-i0">Available</strong>,
            o luwagan ang layo (km).
          </p>
        </div>
        <AdvancedFiltersModal
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
        />
      </>
    );
  }

  // Empty state (stack exhausted)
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
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Filter Bar */}
      <SwipeFilterBar
        onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
        profileCount={filteredTailIds.length}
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

      {/* Profile Detail Modal - Swipe down to dismiss */}
      {showProfileModal && selectedProfile && (
        <ProfileDetailModal
          profile={selectedProfile}
          currentUser={currentUser}
          onClose={handleCloseProfile}
          onLike={handleLikeFromModal}
          onPass={handlePassFromModal}
          isMatched={false}
          browseOnlyMode={browseOnlyMode}
          onRequireCompleteProfile={onRequireCompleteProfile}
          allowJobApply={allowJobApply}
        />
      )}
    </div>
  );
};
