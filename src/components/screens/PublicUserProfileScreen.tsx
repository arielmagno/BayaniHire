/**
 * Full-screen public profile — same UI as UnifiedProfile "own" layout, read-only view.
 * Subscribes to Firestore so edits on the user's Profile sync live.
 */

import { ArrowLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { canUserActAsClientForBooking, isBookableWorkerProfile } from '../../lib/bookingAPI';
import { subscribeUserProfile } from '../../lib/userAPI';
import type { UserProfile } from '../../types/matching';
import { UnifiedProfile } from './UnifiedProfile';

function profileViewRole(profile: UserProfile): 'freelancer' | 'employer' {
  return profile.accountType === 'hiring-manager' ? 'employer' : 'freelancer';
}

interface PublicUserProfileScreenProps {
  initialProfile: UserProfile;
  currentUser: UserProfile | null;
  onBack: () => void;
  onMessage: () => void;
  onBook: () => void;
  onOpenChatWithUser?: (userId: string) => void | Promise<void>;
  onViewJob?: (jobId: string) => void;
  /** Keeps parent state in sync for booking / navigation */
  onLiveProfileSync?: (profile: UserProfile) => void;
}

export const PublicUserProfileScreen: React.FC<PublicUserProfileScreenProps> = ({
  initialProfile,
  currentUser,
  onBack,
  onMessage,
  onBook,
  onOpenChatWithUser,
  onViewJob,
  onLiveProfileSync,
}) => {
  const [liveProfile, setLiveProfile] = useState<UserProfile | null>(null);
  const userId = initialProfile.id;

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

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-bg overflow-hidden">
      <button
        type="button"
        onClick={onBack}
        className="fixed top-[52px] left-4 z-[70] w-[38px] h-[38px] rounded-full bg-white/90 backdrop-blur-sm border-none flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,.14)]"
        aria-label="Balik"
      >
        <ArrowLeft size={18} strokeWidth={2} className="text-[#1A1209]" />
      </button>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
        <UnifiedProfile
          profile={profile}
          currentRole={currentRole}
          isOwnProfile={false}
          viewerCanBook={viewerCanBook}
          onMessage={onMessage}
          onBook={onBook}
          onOpenChatWithUser={onOpenChatWithUser}
          onViewJob={onViewJob}
          activeJobs={[]}
          pastHires={[]}
        />
      </div>
    </div>
  );
};
