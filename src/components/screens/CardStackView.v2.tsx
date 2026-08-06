/**
 * CardStackView V2 — Tinder-style swipe deck
 *
 * Filter chrome and action buttons sit in a flex column so the card
 * stage always shows the full rounded frame (no top clipping).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { isProfileAvailableNow, profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import { rankDiscoveryIds } from '../../lib/boosts';
import { SPRING_SNAPPY } from '../../lib/motion';
import { isNearbyPaywallActive, sortProfileIdsByDistance } from '../../lib/nearbyPaywall';
import { cn, distanceKm, getInitials, getRandomAccentColor } from '../../lib/utils';
import { UserProfile } from '../../types/matching';
import { ScreenSkeleton, useInfoToast, useSuccessToast } from '../ui';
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
  /** Return to the previous screen (back button in the header). */
  onBack?: () => void;
  onViewProfile: (profileId: string) => void;
  /** Instant-hire: skip the mutual-match wall and go straight to booking. */
  onBook?: (profileId: string) => void;
  onUpgrade?: () => void;
  onMatchFound?: (matchedProfile: UserProfile) => void;
  onNavigateToMatches?: () => void;
  onOpenChat?: (userId: string, firstMessage?: string) => void;
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  allowJobApply?: boolean;
  onSOSClick?: () => void;
  /** Guest visitors see a sign-up CTA in the empty state */
  isGuest?: boolean;
  onGuestSignUp?: () => void;
  onRecommendSomeone?: () => void;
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
  onBack,
  onMatchFound,
  onUpgrade,
  onViewProfile,
  onBook,
  onNavigateToMatches,
  onOpenChat,
  browseOnlyMode = false,
  onRequireCompleteProfile,
  allowJobApply = true,
  onSOSClick,
  isGuest = false,
  onGuestSignUp,
  onRecommendSomeone,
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
    isPremiumUser,
    capabilities,
    freeNearbyLimit,
    checkInReward,
    superLikesRemaining,
    useSuperLike,
  } = useMatch();
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const infoToast = useInfoToast();

  // Daily check-in celebration — reinforces the "come back tomorrow" loop.
  // Once per calendar day (guarded via sessionStorage) when the streak advances.
  useEffect(() => {
    if (!checkInReward?.isNewDay || checkInReward.bonusToday <= 0) return;
    const key = `hh-checkin-toast_${checkInReward.state.lastDate}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* ignore */
    }
    successToast(
      t('checkIn.rewardTitle', { count: String(checkInReward.bonusToday) }),
      t('checkIn.rewardDesc', { day: String(checkInReward.state.day) }),
    );
  }, [checkInReward, successToast, t]);

  // Nearby paywall — same rule as Discover grid: free users unlock the N
  // nearest profiles only (distance-sorted). Guests use the signup gate.
  const paywallActive = isNearbyPaywallActive({
    isGuest,
    hasUser: Boolean(currentUser?.id),
    isPremiumUser,
  });

  const nearestOrderedIds = useMemo(() => {
    const viewerLat = currentUser?.location?.lat ?? 14.5995;
    const viewerLng = currentUser?.location?.lng ?? 120.9842;
    const byDistance = sortProfileIdsByDistance(cardStack, profiles, viewerLat, viewerLng);
    // Boosted profiles first, then Featured (Premier), then nearest.
    return rankDiscoveryIds(byDistance, profiles);
  }, [cardStack, profiles, currentUser?.location?.lat, currentUser?.location?.lng]);

  // Grindr model: everyone stays in the deck. For free users, profiles beyond
  // today's free allowance (base limit + daily check-in bonus) are "locked" —
  // shown blurred; passing is free but liking routes to the upgrade sheet.
  const lockedIdSet = useMemo(() => {
    if (!paywallActive) return new Set<string>();
    return new Set(nearestOrderedIds.slice(freeNearbyLimit));
  }, [nearestOrderedIds, paywallActive]);

  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null);

  // Gate advanced filters behind the tier; free users get the upgrade sheet.
  const openAdvancedFilters = () =>
    capabilities.advancedFilters && isPremiumUser
      ? setShowAdvancedFilters(true)
      : onUpgrade?.();

  const tailIdsWithProfiles = useMemo(() => {
    // Progress through the full nearest-first set (locked cards stay in-deck).
    const orderedSet = new Set(nearestOrderedIds);
    const remaining = nearestOrderedIds.filter((id) => {
      const idx = cardStack.indexOf(id);
      // Already swiped past this card in the session stack
      if (idx >= 0 && idx < currentCardIndex) return false;
      return Boolean(profiles[id]);
    });
    // Preserve swipe order among IDs still ahead in the raw stack
    const aheadInStack = cardStack
      .slice(currentCardIndex)
      .filter((id) => orderedSet.has(id) && Boolean(profiles[id]));
    return aheadInStack.length > 0 ? aheadInStack : remaining;
  }, [nearestOrderedIds, cardStack, currentCardIndex, profiles]);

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
    // Nearby paywall: liking a locked (blurred) profile requires an upgrade.
    // Passing stays free and falls through to the normal swipe flow.
    if (direction === 'like' && lockedIdSet.has(profileId)) {
      onUpgrade?.();
      return;
    }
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
    if (!currentProfile) return;
    // Super-liking a locked (paywalled) card requires an upgrade.
    if (lockedIdSet.has(currentProfile.id)) {
      onUpgrade?.();
      return;
    }
    // Out of super likes for today → nudge upgrade (more per higher tier).
    if (superLikesRemaining <= 0) {
      infoToast(t('superLike.noneLeftTitle'), t('superLike.noneLeftDesc'));
      onUpgrade?.();
      return;
    }
    if (!useSuperLike()) return;

    if (capabilities.instantMessageOnSuperLike) {
      // Pro/Premier: open a direct chat immediately — no mutual match needed.
      onOpenChat?.(currentProfile.id, t('superLike.opener'));
    } else {
      // Free: super like acts as a strong like through the normal match flow.
      handleSwipe(currentProfile.id, 'like');
    }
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

  const remainingTailCount = Math.max(0, nearestOrderedIds.length - currentCardIndex);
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
    return <ScreenSkeleton variant="swipe" />;
  }

  if (noCardsMatchFilters) {
    return (
      <>
        {/* Filter bar still visible as overlay */}
        <div data-presence="immersive" className="relative flex-1 bg-d90 font-body">
          <SwipeFilterBar
            onBack={onBack}
            onOpenAdvancedFilters={openAdvancedFilters}
            profileCount={0}
          />
          <div className="flex flex-col items-center justify-center px-8 pt-32 pb-24 text-center">
            <p className="font-brand text-lg font-bold text-wh mb-2">{t('swipe.noFilterMatch')}</p>
            <p className="font-body text-sm text-wh/70 leading-relaxed max-w-sm">
              {t('swipe.noFilterMatchDesc')}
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
        <div data-presence="immersive" className="relative flex-1 bg-d90 font-body">
          <SwipeFilterBar
            onBack={onBack}
            onOpenAdvancedFilters={openAdvancedFilters}
            profileCount={0}
          />
          <EmptyState
            isGuest={isGuest}
            onSignUp={onGuestSignUp}
            onRecommendSomeone={isGuest ? undefined : onRecommendSomeone}
          />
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
    <div
      data-presence="immersive"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-d90 font-body"
    >
      {/* Filter chrome — in flow so the card never clips under it */}
      <div className="relative z-20 shrink-0">
        <SwipeFilterBar
          onBack={onBack}
          onOpenAdvancedFilters={openAdvancedFilters}
          profileCount={filteredTailIds.length}
          overlayMode
        />
      </div>

      {/* Deck stage — full card visible with breathing room */}
      <div
        data-tour="swipe-stage"
        className="relative z-10 min-h-0 flex-1 px-3.5 pb-1 pt-2.5"
      >
        <div className="relative h-full w-full">
          <AnimatePresence>
            {visibleProfiles.map((profile, index) => (
              <SwipeCard
                key={profile.id}
                profile={profile}
                stackIndex={index}
                isMutuallyMatched={mutualMatchIds.has(profile.id)}
                matchReason={getMatchReason(profile, currentUser)}
                locked={lockedIdSet.has(profile.id)}
                onLockedInteract={() => onUpgrade?.()}
                onSwipe={handleSwipe}
                onTap={handleTap}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Actions — in flow above bottom nav padding */}
      <div className="relative z-20 shrink-0">
        {/* Instant-hire CTA: a swipe-right isn't required to book — the
            client can go straight to booking from the top card. */}
        {onBook && currentProfile && (
          <div className="flex justify-center px-6 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={() => onBook(currentProfile.id)}
              className="flex w-full max-w-[320px] items-center justify-center gap-2 rounded-2xl
                         bg-a50 px-5 py-3 font-body text-[15px] font-bold text-wh shadow-apoy
                         hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wh/50"
            >
              <CalendarCheck size={19} strokeWidth={2.6} />
              {t('discover.bookNow')}
            </motion.button>
          </div>
        )}
        <SwipeActions
          onLike={handleLike}
          onPass={handlePass}
          onRewind={
            capabilities.undoSwipe
              ? canUndoPass
                ? handleRewind
                : undefined
              : () => onUpgrade?.()
          }
          onSuperLike={currentProfile ? handleSuperLike : undefined}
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
