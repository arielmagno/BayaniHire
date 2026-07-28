import React, { useEffect, useRef, useState } from 'react';
import { canUserActAsClientForBooking, isBookableWorkerProfile } from '../../lib/bookingAPI';
import { resolveActiveView, resolveRoles } from '../../lib/roles';
import { withSyncedWorkerSkills } from '../../lib/profileSkills';
import { subscribeUserProfile } from '../../lib/userAPI';
import type { SkillOffering, UserProfile } from '../../types/matching';
import { UnifiedProfile } from './UnifiedProfile';

/**
 * Public face of a dual-role user: show the side relevant to the viewer.
 * Worker viewing → client face. Client viewing → worker face.
 */
function publicProfileRole(
  profile: UserProfile,
  viewer: UserProfile | null,
): 'freelancer' | 'employer' {
  const roles = resolveRoles(profile);
  if (roles.client && !roles.worker) return 'employer';
  if (roles.worker && !roles.client) return 'freelancer';

  if (viewer) {
    const viewerView = resolveActiveView(viewer);
    if (viewerView === 'offer' && roles.client) return 'employer';
    if (viewerView === 'hire' && roles.worker) return 'freelancer';
  }

  return resolveActiveView(profile) === 'hire' ? 'employer' : 'freelancer';
}

interface PublicUserProfileScreenProps {
  initialProfile: UserProfile;
  currentUser: UserProfile | null;
  /** True when viewer and profile owner have an active mutual match from Swipe. */
  viewerHasMutualMatch?: boolean;
  onBack: () => void;
  /** Privacy-limited CTA: open Swipe deck to like/match this worker. */
  onSwipeToMatch?: () => void;
  onInviteToJob?: () => void;
  pendingApplicationJobTitle?: string;
  onReviewPendingApplication?: () => void;
  onMessage: () => void;
  onBook: () => void;
  onOpenChatWithUser?: (userId: string) => void | Promise<void>;
  onViewJob?: (jobId: string) => void;
  /** When false, hirers cannot send skill-offering interest (guest / browse-only). */
  allowSkillInterestActions?: boolean;
  /** Matched client: open chat with a draft about a skill offering */
  onInquireSkillOffering?: (offering: SkillOffering) => void | Promise<void>;
  /** Keeps parent state in sync for booking / navigation */
  onLiveProfileSync?: (profile: UserProfile) => void;
}

export const PublicUserProfileScreen: React.FC<PublicUserProfileScreenProps> = ({
  initialProfile,
  currentUser,
  viewerHasMutualMatch = false,
  onBack,
  onSwipeToMatch,
  onInviteToJob,
  pendingApplicationJobTitle,
  onReviewPendingApplication,
  onMessage,
  onBook,
  onOpenChatWithUser,
  onViewJob,
  allowSkillInterestActions = true,
  onInquireSkillOffering,
  onLiveProfileSync,
}) => {
  const [liveProfile, setLiveProfile] = useState<UserProfile | null>(null);
  const userId = initialProfile.id;
  const syncRef = useRef(onLiveProfileSync);
  syncRef.current = onLiveProfileSync;

  useEffect(() => {
    setLiveProfile(null);
    const unsub = subscribeUserProfile(userId, (snap) => {
      const synced = snap ? withSyncedWorkerSkills(snap) : null;
      setLiveProfile(synced);
      if (synced) syncRef.current?.(synced);
    });
    return () => unsub();
  }, [userId]);

  const profile = withSyncedWorkerSkills(liveProfile ?? initialProfile);
  const currentRole = publicProfileRole(profile, currentUser);

  const viewerCanBook =
    currentRole === 'freelancer'
      ? !!currentUser &&
        canUserActAsClientForBooking(currentUser) &&
        isBookableWorkerProfile(profile)
      : false;

  const skillInterestViewer =
    allowSkillInterestActions &&
    currentUser &&
    canUserActAsClientForBooking(currentUser) &&
    currentRole === 'freelancer'
      ? { userId: currentUser.id, displayName: currentUser.name?.trim() || 'Client' }
      : undefined;

  return (
    <div
      data-presence="operational"
      className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-bg font-body text-i0"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
        <UnifiedProfile
          profile={profile}
          currentRole={currentRole}
          isOwnProfile={false}
          viewerCanBook={viewerCanBook}
          visitorPrivacyLimited={!viewerHasMutualMatch}
          visitorCanMessage={true}
          onInviteToJob={onInviteToJob}
          pendingApplicationJobTitle={pendingApplicationJobTitle}
          onReviewPendingApplication={onReviewPendingApplication}
          onMessage={onMessage}
          onBook={onBook}
          onOpenChatWithUser={onOpenChatWithUser}
          onViewJob={onViewJob}
          skillInterestViewer={skillInterestViewer}
          onInquireSkillOffering={onInquireSkillOffering}
          onSwipeToMatch={onSwipeToMatch ?? onBack}
          onBack={onBack}
          activeJobs={[]}
          pastHires={[]}
        />
      </div>
    </div>
  );
};
