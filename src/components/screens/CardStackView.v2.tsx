/**
 * CardStackView V2 — Tinder-style full-screen swipe deck
 *
 * Cards fill the entire screen. Filter bar and action buttons
 * are translucent overlays — no whitespace around the card.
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

const EMPTY_MATCH_IDS = new Set<string>();

interface CardStackViewV2Props {
  currentUser: UserProfile;
  profiles: Record<string, UserProfile>;
  mutualMatchIds?: ReadonlySet<string>;
  onViewProfile: (profileId: string) => void;
  onUpgrade?: () => void;
  onMatchFound?: (matchedProfile: UserProfile) => void;
  onNavigateToMatches?: () => void;
  onOpenChat?: (userId: string) => void;
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  allowJobApply?: boolean;
}

function enrichProfileForV2(profile: UserProfile, currentUser: UserProfile): UserProfile {
  return {
    ...profile,
    age: profile.age || Math.floor(Math.random() * 15) + 25,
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
  mutualMatchIds = EMPTY_MATCH_IDS,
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
    undoLastPass,
    canUndoPass,
  } = useMatch();

  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);

  const tailIdsWithProfiles = useMemo(
    () => cardStack.slice(currentCardIndex).filter((id) => Boolean(profiles[id])),
    [cardStack, currentCardIndex, profiles],
  );

  const filteredTailIds = useMemo(
    () =>
      tailIdsWithProfiles.filter((id) => {
        const p = profiles[id];
        return p ? profileMatchesSwipeFilters(p, filters, currentUser) : false;
      }),
    [tailIdsWithProfiles, profiles, filters, currentUser],
  );

  const visibleProfiles = useMemo(() => {
    const out: UserProfile[] = [];
    for (const id of filteredTailIds.slice(0, 3)) {
      const raw = profiles[id];
      if (raw) out.push(enrichProfileForV2(raw, currentUser));
    }
    return out;
  }, [filteredTailIds, profiles, currentUser]);

  const noCardsMatchFilters =
    !isLoadingStack &&
    tailIdsWithProfiles.length > 0 &&
    filteredTailIds.length === 0;

  const currentProfile = visibleProfiles[0];

  const handleSwipe = async (profileId: string, direction: 'like' | 'pass') => {
    if (!canLikeMore() && direction === 'like') {
      setShowDailyLimit(true);
      return;
    }
    try {
      const result = await swipe(profileId, direction);
      if (result.isMatch) {
        const matchedProf = profiles[profileId];
        if (matchedProf) {
          setMatchedProfile(matchedProf);
          onMatchFound?.(matchedProf);
        }
      }
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') setShowDailyLimit(true);
      console.error('Swipe error:', error);
    }
  };

  const handleLike = () => { if (currentProfile) handleSwipe(currentProfile.id, 'like'); };
  const handlePass = () => { if (currentProfile) handleSwipe(currentProfile.id, 'pass'); };
  const handleRewind = () => { undoLastPass(); };
  const handleSuperLike = () => { console.log('Super Like — premium feature'); };

  const handleTap = (profile: UserProfile) => {
    setSelectedProfile(profile);
    setShowProfileModal(true);
  };

  const handleCloseProfile = () => {
    setShowProfileModal(false);
    setSelectedProfile(null);
  };

  const handleLikeFromModal = () => {
    if (selectedProfile) { handleSwipe(selectedProfile.id, 'like'); handleCloseProfile(); }
  };

  const handlePassFromModal = () => {
    if (selectedProfile) { handleSwipe(selectedProfile.id, 'pass'); handleCloseProfile(); }
  };

  const handleMatchDismiss = () => { dismissMatch(); setMatchedProfile(null); };

  const handleSendMessage = () => {
    dismissMatch();
    if (matchedProfile && onOpenChat) onOpenChat(matchedProfile.id);
    setMatchedProfile(null);
  };

  const handleViewFullProfile = () => {
    if (matchedProfile && onViewProfile) {
      dismissMatch();
      setMatchedProfile(null);
      onViewProfile(matchedProfile.id);
    }
  };

  const remainingTailCount = Math.max(0, cardStack.length - currentCardIndex);
  const showStackLoadingSpinner =
    isLoadingStack && tailIdsWithProfiles.length === 0 && remainingTailCount === 0;

  // ── Special screens ──────────────────────────────────────────────────────
  if (showDailyLimit) {
    return (
      <DailyLimitReached
        onUpgrade={() => { setShowDailyLimit(false); onUpgrade?.(); }}
        onKeepSwiping={() => setShowDailyLimit(false)}
      />
    );
  }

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

  if (showStackLoadingSpinner) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center px-6">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-d10 border-t-d60 mx-auto mb-4" />
          <p className="font-brand text-lg font-bold text-i0 mb-2">Finding your matches...</p>
          <p className="font-body text-sm text-i2">Hang tight, we're loading profiles nearby</p>
        </div>
      </div>
    );
  }

  if (noCardsMatchFilters) {
    return (
      <>
        {/* Filter bar still visible as overlay */}
        <div className="relative flex-1 bg-bg">
          <SwipeFilterBar
            onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
            profileCount={0}
          />
          <div className="flex flex-col items-center justify-center px-8 pt-32 pb-24 text-center">
            <p className="font-brand text-lg font-bold text-i0 mb-2">Walang tumugma sa filter</p>
            <p className="font-body text-sm text-i2 leading-relaxed max-w-sm">
              Subukan i-off ang <strong className="text-i0">Verified</strong> o{' '}
              <strong className="text-i0">Available</strong>, o luwagan ang layo (km).
            </p>
          </div>
        </div>
        <AdvancedFiltersModal
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
        />
      </>
    );
  }

  if (!isLoadingStack && visibleProfiles.length === 0) {
    return (
      <>
        <div className="relative flex-1 bg-bg">
          <SwipeFilterBar
            onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
            profileCount={0}
          />
          <EmptyState />
        </div>
        <AdvancedFiltersModal
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
        />
      </>
    );
  }

  // ── Main swipe deck ──────────────────────────────────────────────────────
  return (
    <div className="relative flex-1 min-h-0 overflow-hidden bg-i0">
      {/* ── Card Stack — fills entire area ── */}
      <div className="absolute inset-0">
        <AnimatePresence>
          {visibleProfiles.map((profile, index) => (
            <SwipeCard
              key={profile.id}
              profile={profile}
              stackIndex={index}
              isMutuallyMatched={mutualMatchIds.has(profile.id)}
              onSwipe={handleSwipe}
              onTap={handleTap}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* ── Filter bar — fixed overlay at top ── */}
      <div className="absolute top-0 inset-x-0 z-50 pointer-events-auto">
        <SwipeFilterBar
          onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
          profileCount={filteredTailIds.length}
          overlayMode
        />
      </div>

      {/* ── Action buttons — fixed overlay at bottom, above bottom nav ── */}
      <div className="absolute bottom-0 inset-x-0 z-50 pointer-events-auto">
        <SwipeActions
          onLike={handleLike}
          onPass={handlePass}
          onRewind={canUndoPass ? handleRewind : undefined}
          onSuperLike={handleSuperLike}
          disabled={!currentProfile}
        />
      </div>

      {/* ── Modals ── */}
      <AdvancedFiltersModal
        isOpen={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
      />

      {showProfileModal && selectedProfile && (
        <ProfileDetailModal
          profile={selectedProfile}
          currentUser={currentUser}
          onClose={handleCloseProfile}
          onLike={handleLikeFromModal}
          onPass={handlePassFromModal}
          isMatched={mutualMatchIds.has(selectedProfile.id)}
          browseOnlyMode={browseOnlyMode}
          onRequireCompleteProfile={onRequireCompleteProfile}
          allowJobApply={allowJobApply}
        />
      )}
    </div>
  );
};
