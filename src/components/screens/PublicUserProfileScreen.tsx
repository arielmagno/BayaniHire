import { ArrowLeft } from 'lucide-react';
import React, { useEffect, useState, useRef } from 'react';
import { canUserActAsClientForBooking, isBookableWorkerProfile } from '../../lib/bookingAPI';
import { subscribeUserProfile } from '../../lib/userAPI';
import type { SkillOffering, UserProfile } from '../../types/matching';
import { LogoBadge } from '../ui/Logo';
import { UnifiedProfile } from './UnifiedProfile';
import { useToast } from '../ui';

function profileViewRole(profile: UserProfile): 'freelancer' | 'employer' {
  return profile.accountType === 'hiring-manager' ? 'employer' : 'freelancer';
}

interface PublicUserProfileScreenProps {
  initialProfile: UserProfile;
  currentUser: UserProfile | null;
  /** True when viewer and profile owner have an active mutual match from Swipe. */
  viewerHasMutualMatch?: boolean;
  onBack: () => void;
  onInviteToJob?: () => void;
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
  onInviteToJob,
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
  const { showToast } = useToast();
  const toastShownRef = useRef<string | null>(null);
  const showToastRef = useRef(showToast);
  const currentUserRef = useRef(currentUser);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    setLiveProfile(null);
    const unsub = subscribeUserProfile(userId, (snap) => {
      setLiveProfile(snap);
      if (snap) {
        onLiveProfileSync?.(snap);
      }
    });
    return () => unsub();
  }, [userId]);

  const profile = liveProfile ?? initialProfile;

  const currentRole = profileViewRole(profile);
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
    <div data-presence="operational" className="absolute inset-0 z-40 flex flex-col bg-bg overflow-hidden font-body text-i0">
      <div className="fixed top-[52px] left-4 z-[70] flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-wh shadow-sm focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft size={18} strokeWidth={2} className="text-i0" />
        </button>
        <LogoBadge size={28} className="rounded-full border border-line bg-wh shadow-sm p-1" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
        <UnifiedProfile
          profile={profile}
          currentRole={currentRole}
          isOwnProfile={false}
          viewerCanBook={viewerCanBook}
          visitorPrivacyLimited={!viewerHasMutualMatch}
          visitorCanMessage={true}
          onInviteToJob={onInviteToJob}
          onMessage={onMessage}
          onBook={onBook}
          onOpenChatWithUser={onOpenChatWithUser}
          onViewJob={onViewJob}
          skillInterestViewer={skillInterestViewer}
          onInquireSkillOffering={onInquireSkillOffering}
          onSwipeToMatch={onBack}
          onBack={onBack}
          activeJobs={[]}
          pastHires={[]}
        />
      </div>
    </div>
  );
};
