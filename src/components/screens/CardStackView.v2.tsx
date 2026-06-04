/**
 * CardStackView V2 — Tinder-style full-screen swipe deck
 *
 * Cards fill the entire screen. Filter bar and action buttons
 * are translucent overlays — no whitespace around the card.
 */

import { AnimatePresence, motion } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { isProfileAvailableNow, profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import { cn, distanceKm, getInitials, getRandomAccentColor } from '../../lib/utils';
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
  onOpenChat?: (userId: string, firstMessage?: string) => void;
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  allowJobApply?: boolean;
  onSOSClick?: () => void;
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

function getMatchReason(profile: UserProfile, currentUser: UserProfile | null): string {
  if (!currentUser) return '';

  // 1. Common skills
  const commonSkills = profile.skills.filter((s) =>
    currentUser.skills?.some((cs) => cs.toLowerCase() === s.toLowerCase()),
  );
  if (commonSkills.length > 0) {
    return `Pareho kayong may skill sa ${commonSkills[0]}`;
  }

  // 2. Proximity
  const dist = profile.distance;
  if (dist !== undefined && dist > 0 && dist < 5) {
    return `${dist.toFixed(1)}km ang layo sa iyo`;
  }

  // 3. Same City
  if (
    profile.location?.city &&
    currentUser.location?.city &&
    profile.location.city.toLowerCase() === currentUser.location.city.toLowerCase()
  ) {
    return `Nasa parehong lungsod (${profile.location.city})`;
  }

  return '';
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
  onSOSClick,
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
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null);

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
    !isLoadingStack && tailIdsWithProfiles.length > 0 && filteredTailIds.length === 0;

  const currentProfile = visibleProfiles[0];

  const handleSwipe = async (profileId: string, direction: 'like' | 'pass') => {
    if (!canLikeMore() && direction === 'like') {
      setShowDailyLimit(true);
      return;
    }

    // Set flash color for micro-interaction feedback
    setFlashColor(direction === 'like' ? 'green' : 'red');
    const timer = setTimeout(() => setFlashColor(null), 250);

    // ✨ FIX: Don't await swipe result — let it run in background for instant UI response
    // The card has already animated off screen, so user can swipe next card immediately
    swipe(profileId, direction)
      .then((result) => {
        if (result.isMatch) {
          const matchedProf = profiles[profileId];
          if (matchedProf) {
            clearTimeout(timer);
            setFlashColor(null); // Clear flash early on match notification
            setMatchedProfile(matchedProf);
            onMatchFound?.(matchedProf);
          }
        }
      })
      .catch((error: any) => {
        if (error.message === 'DAILY_LIMIT_REACHED') setShowDailyLimit(true);
        console.error('Swipe error:', error);
      });
  };

  const handleLike = () => {
    if (currentProfile) handleSwipe(currentProfile.id, 'like');
  };
  const handlePass = () => {
    if (currentProfile) handleSwipe(currentProfile.id, 'pass');
  };
  const handleRewind = () => {
    undoLastPass();
  };
  const handleSuperLike = () => {
    if (browseOnlyMode) {
      onRequireCompleteProfile?.();
      return;
    }
    onSOSClick?.();
  };

  const handleTap = (profile: UserProfile) => {
    onViewProfile(profile.id);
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

  const handleSendMessage = (messageText: string) => {
    dismissMatch();
    if (matchedProfile && onOpenChat) onOpenChat(matchedProfile.id, messageText);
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
        onUpgrade={() => {
          setShowDailyLimit(false);
          onUpgrade?.();
        }}
        onKeepSwiping={() => setShowDailyLimit(false)}
      />
    );
  }

  if (newMatchId && matchedProfile) {
    return (
      <MatchNotificationModal
        yourPhoto={currentUser.photoURL || ''}
        yourName={currentUser.name || 'Ikaw'}
        matchedUserPhoto={matchedProfile.photoURL || ''}
        matchedUserName={matchedProfile.name}
        matchedProfile={matchedProfile}
        matchedUserSkills={matchedProfile.skills}
        onSendMessage={handleSendMessage}
        onViewProfile={handleViewFullProfile}
        onKeepSwiping={handleMatchDismiss}
      />
    );
  }

  if (showStackLoadingSpinner) {
    return (
      <div className="relative flex-1 min-h-0 overflow-hidden bg-d90">
        {/* ── Filter bar skeleton (translucent overlay at top) ── */}
        <div className="absolute top-0 inset-x-0 z-50 pointer-events-none p-4 pt-[max(16px,env(safe-area-inset-top))] flex items-center justify-between">
          <div className="w-10 h-10 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
          <div className="flex gap-2">
            <div className="w-24 h-9 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
            <div className="w-24 h-9 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
          </div>
        </div>

        {/* ── Card Stack Skeleton ── */}
        <div className="absolute inset-0">
          {[2, 1, 0].map((stackIndex) => {
            const scale = [1, 0.958, 0.916][stackIndex] ?? 0.916;
            const yOffset = stackIndex * 14;
            return (
              <div
                key={stackIndex}
                style={{
                  transform: `translateY(${-yOffset}px) scale(${scale})`,
                  zIndex: 10 - stackIndex,
                }}
                className={cn(
                  'absolute inset-x-3 top-36 bottom-[140px] rounded-[28px] overflow-hidden bg-gradient-to-b from-i1/80 via-i0/95 to-i0 border border-wh/5 shadow-2xl flex flex-col justify-end pointer-events-none',
                  stackIndex === 0 ? 'animate-pulse' : '',
                )}
              >
                {/* Shimmer gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

                {/* Floating badges & photo indicators for top card */}
                {stackIndex === 0 && (
                  <>
                    <div className="absolute top-10 left-3 w-16 h-6 rounded-full bg-wh/10 animate-shimmer" />
                    <div className="absolute top-10 right-3 w-20 h-6 rounded-full bg-wh/10 animate-shimmer" />
                    <div className="absolute top-4 inset-x-4 flex gap-1">
                      <div className="flex-1 h-[3px] rounded-full bg-wh/20" />
                      <div className="flex-1 h-[3px] rounded-full bg-wh/10" />
                      <div className="flex-1 h-[3px] rounded-full bg-wh/10" />
                    </div>
                  </>
                )}

                {/* Content Placeholder */}
                <div className="relative z-10 px-4 pb-6 pt-20 space-y-3">
                  {/* Role label placeholder */}
                  <div className="w-24 h-5 rounded-full bg-wh/20 animate-shimmer" />

                  {/* Name placeholder */}
                  <div className="w-2/3 h-8 rounded-lg bg-wh/20 animate-shimmer" />

                  {/* Skill placeholder */}
                  <div className="w-1/2 h-5 rounded-lg bg-wh/10 animate-shimmer" />

                  {/* Rating / Distance placeholder */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-4 rounded bg-wh/15 animate-shimmer" />
                    <div className="w-16 h-4 rounded bg-wh/15 animate-shimmer" />
                  </div>

                  {/* Chips placeholder */}
                  <div className="flex gap-2">
                    <div className="w-20 h-6 rounded-full bg-wh/10 animate-shimmer" />
                    <div className="w-24 h-6 rounded-full bg-wh/10 animate-shimmer" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Action buttons skeleton at bottom ── */}
        <div className="absolute bottom-0 inset-x-0 z-50 pointer-events-none p-5 pb-[max(20px,env(safe-area-inset-bottom))] flex items-center justify-center gap-4">
          <div className="w-12 h-12 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
          <div className="w-14 h-14 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
          <div className="w-14 h-14 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
          <div className="w-12 h-12 rounded-full bg-wh/10 backdrop-blur-md border border-wh/15 shadow-sm" />
        </div>
      </div>
    );
  }

  if (noCardsMatchFilters) {
    return (
      <>
        {/* Filter bar still visible as overlay */}
        <div className="relative flex-1 bg-d90">
          <SwipeFilterBar
            onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
            profileCount={0}
          />
          <div className="flex flex-col items-center justify-center px-8 pt-32 pb-24 text-center">
            <p className="font-brand text-lg font-bold text-wh mb-2">Walang tumugma sa filter</p>
            <p className="font-body text-sm text-wh/70 leading-relaxed max-w-sm">
              Subukan i-off ang <strong className="text-wh font-extrabold">Verified</strong> o{' '}
              <strong className="text-wh font-extrabold">Available</strong>, o luwagan ang layo
              (km).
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
        <div className="relative flex-1 bg-d90">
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
    <div className="relative flex-1 min-h-0 overflow-hidden bg-d90">
      {/* ── Card Stack — fills entire area ── */}
      <div className="absolute inset-0">
        <AnimatePresence>
          {visibleProfiles.map((profile, index) => (
            <SwipeCard
              key={profile.id}
              profile={profile}
              stackIndex={index}
              isMutuallyMatched={mutualMatchIds.has(profile.id)}
              matchReason={getMatchReason(profile, currentUser)}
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
      {/* Full-Screen Flash Overlay */}
      <AnimatePresence>
        {flashColor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'fixed inset-0 z-[999] pointer-events-none',
              flashColor === 'green' ? 'bg-pos/15' : 'bg-neg/15',
            )}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
