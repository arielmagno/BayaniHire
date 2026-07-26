/**
 * CardStackView V2 — Tinder-style full-screen swipe deck
 *
 * Cards fill the entire screen. Filter bar and action buttons
 * are translucent overlays — no whitespace around the card.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { isProfileAvailableNow, profileMatchesSwipeFilters } from '../../lib/discoveryFilters';
import {
  FREE_NEARBY_PROFILE_LIMIT,
  applyNearbyPaywallIds,
  isNearbyPaywallActive,
  sortProfileIdsByDistance,
} from '../../lib/nearbyPaywall';
import { cn, distanceKm, getInitials, getRandomAccentColor } from '../../lib/utils';
import { UserProfile } from '../../types/matching';
import { ScreenSkeleton } from '../ui';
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
  /** Guest visitors see a sign-up CTA in the empty state */
  isGuest?: boolean;
  onGuestSignUp?: () => void;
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
  isGuest = false,
  onGuestSignUp,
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
  } = useMatch();
  const { t } = useTranslation();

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
    return sortProfileIdsByDistance(cardStack, profiles, viewerLat, viewerLng);
  }, [cardStack, profiles, currentUser?.location?.lat, currentUser?.location?.lng]);

  const { unlockedIds, lockedCount: lockedProfileCount } = useMemo(
    () => applyNearbyPaywallIds(nearestOrderedIds, paywallActive),
    [nearestOrderedIds, paywallActive],
  );

  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null);

  const tailIdsWithProfiles = useMemo(() => {
    // Progress through the unlocked nearest set (not the raw algorithm stack).
    const unlockedSet = new Set(unlockedIds);
    const remainingUnlocked = unlockedIds.filter((id) => {
      const idx = cardStack.indexOf(id);
      // Already swiped past this card in the session stack
      if (idx >= 0 && idx < currentCardIndex) return false;
      return unlockedSet.has(id) && Boolean(profiles[id]);
    });
    // Preserve swipe order among unlocked IDs still ahead in the raw stack
    const aheadInStack = cardStack
      .slice(currentCardIndex)
      .filter((id) => unlockedSet.has(id) && Boolean(profiles[id]));
    return aheadInStack.length > 0 ? aheadInStack : remainingUnlocked;
  }, [unlockedIds, cardStack, currentCardIndex, profiles]);

  const paywallReached =
    paywallActive &&
    lockedProfileCount > 0 &&
    tailIdsWithProfiles.length === 0 &&
    !isLoadingStack;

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

  const unlockedStackLength = unlockedIds.length;
  const remainingTailCount = Math.max(0, unlockedStackLength - currentCardIndex);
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
            onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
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

  // ── Nearby paywall — free tier exhausted the N nearest profiles ──────────
  if (paywallReached && visibleProfiles.length === 0) {
    const nextLockedId = nearestOrderedIds[FREE_NEARBY_PROFILE_LIMIT];
    const nextLockedPhoto = nextLockedId ? profiles[nextLockedId]?.photoURL : undefined;
    return (
      <div data-presence="immersive" className="relative flex-1 overflow-hidden bg-d90 font-body">
        {/* Blurred teaser of the next locked profile behind the paywall */}
        {nextLockedPhoto && (
          <>
            <img
              src={nextLockedPhoto}
              alt=""
              aria-hidden
              draggable={false}
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
            />
            <div className="absolute inset-0 bg-d90/70" />
          </>
        )}
        <SwipeFilterBar
          onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
          profileCount={0}
        />
        <div className="relative flex min-h-screen flex-col items-center justify-center px-8 pb-24 text-center">
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-g50">
            <Crown className="h-12 w-12 text-wh" />
          </div>
          <h2 className="mb-3 font-brand text-2xl font-extrabold leading-tight text-wh">
            {t('paywall.title', { count: FREE_NEARBY_PROFILE_LIMIT })}
          </h2>
          <p className="mb-8 max-w-sm font-body text-base leading-relaxed text-d10">
            {t('paywall.desc', { locked: lockedProfileCount })}
          </p>
          <button
            type="button"
            onClick={onUpgrade}
            className="w-full max-w-xs rounded-2xl bg-a50 py-4 font-brand text-base font-extrabold text-wh shadow-lg transition-colors hover:bg-a60 active:bg-a60"
          >
            {t('paywall.cta')}
          </button>
        </div>
      </div>
    );
  }

  if (!isLoadingStack && visibleProfiles.length === 0) {
    return (
      <>
        <div data-presence="immersive" className="relative flex-1 bg-d90 font-body">
          <SwipeFilterBar
            onOpenAdvancedFilters={() => setShowAdvancedFilters(true)}
            profileCount={0}
          />
          <EmptyState isGuest={isGuest} onSignUp={onGuestSignUp} />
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
    <div data-presence="immersive" className="relative min-h-0 flex-1 overflow-hidden bg-d90 font-body">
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
