/**
 * ChatInterfaceWrapper V2
 * Enhanced wrapper with job tracking and community features
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { effectiveOpenForWorkToday } from '../../lib/availabilityTodaySync';
import { getLatestBookingBetweenUsers, isBookableWorkerProfile } from '../../lib/bookingAPI';
import {
  applyToJobFromChat,
  getActiveJobPostsForClient,
  getAppliedJobIdsForClient,
  getPendingApplicationsForConversation,
  inviteWorkerToJobPosts,
} from '../../lib/jobInvitationAPI';
import {
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  setTypingStatus,
  subscribeToConversation,
  subscribeToMessages,
  uploadChatImage,
} from '../../lib/messagingAPI';
import { subscribeToUserPresence } from '../../lib/presenceAPI';
import { isConversationUnmatched, unmatchUser } from '../../lib/unmatchAPI';
import { subscribeUserProfile } from '../../lib/userAPI';
import { subscribeToActiveWorkSummary } from '../../lib/workThreadAPI';
import type { JobPosting, PortfolioItem, UserProfile } from '../../types/matching';
import type { Message, UserPresence } from '../../types/messaging';
import type { ActiveWorkSummary } from '../../types/workThread';
import { useErrorToast, useSuccessToast } from '../ui';
import { ActiveWorkBanner } from '../ui/ActiveWorkBanner';
import { LogoBadge } from '../ui/Logo';
import { DeleteConversationModal } from '../modals/DeleteConversationModal';
import {
  PendingApplicationsBanner,
  type PendingApplication,
} from '../ui/PendingApplicationsBanner';
import { ChatInterfaceV2 } from './ChatInterface.v2';

interface ChatInterfaceWrapperV2Props {
  conversationId: string;
  otherUserId: string;
  onBack: () => void;
  onViewProfile: () => void;
  onViewPortfolio?: () => void;
  onCall?: () => void;
  onSchedule?: () => void;
  onShareLocation?: () => void;
  onOpenVerifiedStartFromBooking?: (bookingId: string) => Promise<void> | void;
  onOpenWorkThread?: (workThreadId: string) => void;
  onOpenBooking?: () => void; // Navigate to booking screen
  onOpenJobPostSelection?: (jobPosts: JobPosting[]) => void; // For client to invite worker
  /**
   * Whether the current user and otherUser have BOTH swiped right on each other.
   * When false, only 1 message is allowed (ice-breaker), and the input is then
   * locked with a "match first" prompt.
   */
  isMutualMatch?: boolean;
}

function isOpenForWork(profile: UserProfile | null): boolean {
  if (!profile) return false;
  if (profile.availabilityCalendar) {
    return effectiveOpenForWorkToday(profile.availabilityCalendar);
  }
  return profile.isAvailable === true || profile.availability?.availableNow === true;
}

export const ChatInterfaceWrapperV2: React.FC<ChatInterfaceWrapperV2Props> = ({
  conversationId,
  otherUserId,
  onBack,
  onViewProfile,
  onViewPortfolio,
  onCall,
  onSchedule,
  onShareLocation,
  onOpenVerifiedStartFromBooking,
  onOpenWorkThread,
  onOpenBooking,
  isMutualMatch = true,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUserPresence, setOtherUserPresence] = useState<UserPresence | null>(null);
  const [otherUserProfile, setOtherUserProfile] = useState<UserProfile | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [activeWorkSummary, setActiveWorkSummary] = useState<ActiveWorkSummary | null>(null);
  const [clientJobPosts, setClientJobPosts] = useState<JobPosting[]>([]);
  const [workerJobPosts, setWorkerJobPosts] = useState<JobPosting[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [pendingApplications, setPendingApplications] = useState<PendingApplication[]>([]);
  const [isUnmatched, setIsUnmatched] = useState(false);
  const [unmatchedByMe, setUnmatchedByMe] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [hasBookingWorkflowAccess, setHasBookingWorkflowAccess] = useState(false);
  const [viewerIsBookedWorker, setViewerIsBookedWorker] = useState(false);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const unsub = subscribeUserProfile(otherUserId, (profile) => {
      setOtherUserProfile(profile);
    });
    return unsub;
  }, [otherUserId]);

  useEffect(() => {
    if (!user?.uid) {
      setMyProfile(null);
      return;
    }
    const unsub = subscribeUserProfile(user.uid, (profile) => {
      setMyProfile(profile);
    });
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (!conversationId) return;

    console.log('💬 Subscribing to messages for conversation:', conversationId);
    const unsubscribe = subscribeToMessages(conversationId, (updatedMessages) => {
      console.log('📩 Messages updated:', updatedMessages.length);
      setMessages(updatedMessages);
      setLoading(false);
    });

    return unsubscribe;
  }, [conversationId]);

  useEffect(() => {
    console.log('👁️ Subscribing to presence for user:', otherUserId);
    const unsubscribe = subscribeToUserPresence(otherUserId, (presence) => {
      setOtherUserPresence(presence);
    });

    return unsubscribe;
  }, [otherUserId]);

  useEffect(() => {
    if (conversationId && user) {
      markMessagesAsRead(conversationId, user.uid);
    }
  }, [conversationId, user]);

  useEffect(() => {
    if (!conversationId || !otherUserId) return;
    const unsubscribe = subscribeToConversation(conversationId, (convo) => {
      const typingMap = convo.typing || {};
      setOtherUserTyping(!!typingMap[otherUserId]);
    });
    return unsubscribe;
  }, [conversationId, otherUserId]);

  // Check for active work between users
  useEffect(() => {
    if (!user?.uid || !otherUserId || !myProfile || !otherUserProfile) return;

    // Determine client and worker roles
    const isClientToWorker =
      (myProfile.accountType === 'hiring-manager' ||
        myProfile.type === 'client' ||
        myProfile.type === 'both') &&
      (otherUserProfile.accountType === 'freelancer' ||
        otherUserProfile.type === 'worker' ||
        otherUserProfile.type === 'both');

    if (!isClientToWorker) {
      setActiveWorkSummary(null);
      return;
    }

    const unsubscribe = subscribeToActiveWorkSummary(user.uid, otherUserId, (summary) => {
      setActiveWorkSummary(summary);
    });

    return unsubscribe;
  }, [user?.uid, otherUserId, myProfile, otherUserProfile]);

  const updateTypingLocal = useCallback(
    async (isTyping: boolean) => {
      if (!user?.uid || !conversationId) return;
      if (isTypingRef.current === isTyping) return;
      isTypingRef.current = isTyping;
      try {
        await setTypingStatus(conversationId, user.uid, isTyping);
      } catch (err) {
        console.error('Error setting typing status:', err);
      }
    },
    [user?.uid, conversationId],
  );

  const handleInputChange = useCallback(
    (value: string) => {
      if (!user?.uid || !conversationId) return;
      void updateTypingLocal(true);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        void updateTypingLocal(false);
      }, 2500);
    },
    [user?.uid, conversationId, updateTypingLocal],
  );

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (user?.uid && conversationId && isTypingRef.current) {
        void setTypingStatus(conversationId, user.uid, false);
      }
    };
  }, [conversationId, user?.uid]);

  // Pinned/Archived state management
  const [isPinned, setIsPinned] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!conversationId || !otherUserId) return;

    const pinned = localStorage.getItem('pinnedMatches');
    if (pinned) {
      try {
        const parsed = JSON.parse(pinned);
        setIsPinned(parsed.includes(otherUserId));
      } catch (e) {
        console.error(e);
      }
    }

    const archived = localStorage.getItem('archivedConversations');
    if (archived) {
      try {
        const parsed = JSON.parse(archived);
        setIsArchived(parsed.includes(conversationId));
      } catch (e) {
        console.error(e);
      }
    }
  }, [conversationId, otherUserId]);

  const handlePinToggle = useCallback(() => {
    const pinned = localStorage.getItem('pinnedMatches');
    let pinnedList: string[] = [];
    if (pinned) {
      try {
        pinnedList = JSON.parse(pinned);
      } catch (e) {
        console.error(e);
      }
    }
    const index = pinnedList.indexOf(otherUserId);
    if (index > -1) {
      pinnedList.splice(index, 1);
      setIsPinned(false);
    } else {
      pinnedList.push(otherUserId);
      setIsPinned(true);
    }
    localStorage.setItem('pinnedMatches', JSON.stringify(pinnedList));
  }, [otherUserId]);

  const handleArchiveToggle = useCallback(() => {
    const archived = localStorage.getItem('archivedConversations');
    let archivedList: string[] = [];
    if (archived) {
      try {
        archivedList = JSON.parse(archived);
      } catch (e) {
        console.error(e);
      }
    }
    const index = archivedList.indexOf(conversationId);
    if (index > -1) {
      archivedList.splice(index, 1);
      setIsArchived(false);
    } else {
      archivedList.push(conversationId);
      setIsArchived(true);
    }
    localStorage.setItem('archivedConversations', JSON.stringify(archivedList));
  }, [conversationId]);

  const handleDeleteConversation = useCallback(() => {
    setShowDeleteConfirm(true);
  }, []);

  const confirmDeleteConversation = useCallback(() => {
    const deleted = localStorage.getItem('deletedConversations');
    let deletedList: string[] = [];
    if (deleted) {
      try {
        deletedList = JSON.parse(deleted);
      } catch (e) {
        console.error(e);
      }
    }
    if (!deletedList.includes(conversationId)) {
      deletedList.push(conversationId);
      localStorage.setItem('deletedConversations', JSON.stringify(deletedList));
    }
    setShowDeleteConfirm(false);
    onBack();
  }, [conversationId, onBack]);

  const handleSendMessage = useCallback(
    async (text: string, type?: Message['type'], metadata?: Message['metadata']) => {
      if (!user || !conversationId) return;
      const otherUserHasMessagedFirst = messages.some(
        (m) => m.senderId === otherUserId && m.type !== 'system',
      );
      const bookingWorkflowUnlocked =
        hasBookingWorkflowAccess && (!viewerIsBookedWorker || otherUserHasMessagedFirst);

      if (hasBookingWorkflowAccess && viewerIsBookedWorker && !otherUserHasMessagedFirst) {
        return;
      }

      // ── Pre-match 1-message gate ───────────────────────────────────────────
      if (!isMutualMatch && !bookingWorkflowUnlocked) {
        const mySentCount = messages.filter(
          (m) => m.senderId === user.uid && m.type !== 'system',
        ).length;
        if (mySentCount >= 1) {
          // Already sent 1 ice-breaker — silently block.
          return;
        }
      }
      // ─────────────────────────────────────────────────────────────────────

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      void updateTypingLocal(false);

      setSending(true);
      try {
        await sendMessageAPI(conversationId, user.uid, otherUserId, text, type ?? 'text', metadata);
      } catch (error) {
        console.error('❌ Error sending message:', error);
      } finally {
        setSending(false);
      }
    },
    [
      user,
      conversationId,
      otherUserId,
      isMutualMatch,
      messages,
      updateTypingLocal,
      hasBookingWorkflowAccess,
      viewerIsBookedWorker,
    ],
  );

  const handleUploadImage = useCallback(
    async (file: File) => {
      if (!user?.uid || !conversationId) return;
      setIsUploadingImage(true);
      try {
        const downloadUrl = await uploadChatImage(conversationId, file);
        await handleSendMessage('Sent an image attachment', 'image', {
          imageUrl: downloadUrl,
        });
      } catch (error) {
        console.error('❌ Error uploading chat image:', error);
      } finally {
        setIsUploadingImage(false);
      }
    },
    [user?.uid, conversationId, handleSendMessage],
  );

  const transformedMessages = messages.map((msg) => messageToUI(msg, user?.uid || ''));
  const currentUserAccountType =
    myProfile?.accountType === 'freelancer' ||
    myProfile?.accountType === 'hiring-manager'
      ? myProfile.accountType
      : myProfile?.type === 'worker' || myProfile?.type === 'client'
        ? myProfile.type
        : undefined;

  const workAvailable = isOpenForWork(otherUserProfile);
  const presenceOnline = otherUserPresence?.online === true;

  const negotiateEnabled = useMemo(() => {
    if (!myProfile || !otherUserProfile) return false;
    if (!isBookableWorkerProfile(otherUserProfile)) return false;
    return myProfile.accountType === 'hiring-manager' || myProfile.type === 'client';
  }, [myProfile, otherUserProfile]);

  const handleSharePortfolioItem = useCallback(
    async (item: PortfolioItem) => {
      await handleSendMessage(`Portfolio: ${item.title}`, 'text', {
        portfolioShare: {
          title: item.title,
          description: item.description,
          imageUrls: item.images,
          skills: [item.skillCategory],
        },
      });
    },
    [handleSendMessage],
  );

  // Check unmatch status
  useEffect(() => {
    if (!conversationId || !user?.uid) return;

    isConversationUnmatched(conversationId, user.uid)
      .then((result) => {
        setIsUnmatched(result.isUnmatched);
        setUnmatchedByMe(result.unmatchedByMe);
      })
      .catch((error) => {
        console.error('Failed to check unmatch status:', error);
      });
  }, [conversationId, user?.uid]);

  useEffect(() => {
    if (!user?.uid || !otherUserId) {
      setHasBookingWorkflowAccess(false);
      setViewerIsBookedWorker(false);
      return;
    }

    let cancelled = false;
    void getLatestBookingBetweenUsers(user.uid, otherUserId)
      .then((booking) => {
        if (cancelled || !booking) {
          if (!cancelled) {
            setHasBookingWorkflowAccess(false);
            setViewerIsBookedWorker(false);
          }
          return;
        }

        const unlockedStatuses = new Set(['confirmed', 'check_in_pending', 'in_progress', 'completed']);
        if (!cancelled) {
          setHasBookingWorkflowAccess(unlockedStatuses.has(booking.status));
          setViewerIsBookedWorker(booking.workerId === user.uid);
        }
      })
      .catch((error) => {
        console.error('Failed to check booking workflow access:', error);
        if (!cancelled) {
          setHasBookingWorkflowAccess(false);
          setViewerIsBookedWorker(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user?.uid, otherUserId, conversationId]);

  // Fetch job posts for action bars
  useEffect(() => {
    if (!myProfile || !otherUserProfile || !user?.uid) return;

    // If I'm a client and other is worker, fetch my job posts for invitation
    const iAmClient =
      myProfile.accountType === 'hiring-manager' ||
      myProfile.type === 'client' ||
      myProfile.type === 'both';
    const theyAreWorker =
      otherUserProfile.accountType === 'freelancer' ||
      otherUserProfile.type === 'worker' ||
      otherUserProfile.type === 'both';

    if (iAmClient && theyAreWorker) {
      getActiveJobPostsForClient(user.uid)
        .then((posts) => setClientJobPosts(posts))
        .catch((error) => console.error('Failed to fetch client job posts:', error));
    }

    // If I'm a worker and other is client, fetch their job posts for application
    const iAmWorker =
      myProfile.accountType === 'freelancer' ||
      myProfile.type === 'worker' ||
      myProfile.type === 'both';
    const theyAreClient =
      otherUserProfile.accountType === 'hiring-manager' ||
      otherUserProfile.type === 'client' ||
      otherUserProfile.type === 'both';

    if (iAmWorker && theyAreClient) {
      getActiveJobPostsForClient(otherUserId)
        .then((posts) => setWorkerJobPosts(posts))
        .catch((error) => console.error('Failed to fetch worker job posts:', error));
    }
  }, [myProfile, otherUserProfile, user?.uid, otherUserId, conversationId]);

  // Fetch applied job IDs and pending applications for worker
  useEffect(() => {
    if (!user?.uid || !conversationId || workerJobPosts.length === 0) return;

    const jobIds = workerJobPosts.map((j) => j.id);

    // Get applied job IDs
    getAppliedJobIdsForClient(user.uid, jobIds)
      .then((ids) => setAppliedJobIds(ids))
      .catch((error) => console.error('Failed to fetch applied job IDs:', error));

    // Get pending applications for this conversation
    getPendingApplicationsForConversation(user.uid, conversationId)
      .then((apps) => setPendingApplications(apps))
      .catch((error) => console.error('Failed to fetch pending applications:', error));
  }, [user?.uid, conversationId, workerJobPosts]);

  // Handle job invitation
  const handleInviteWorkerToJobs = useCallback(
    async (jobPostIds: string[]) => {
      if (!user?.uid || !conversationId) return;

      try {
        await inviteWorkerToJobPosts(user.uid, otherUserId, jobPostIds, conversationId);
        console.log('✅ Worker invited to job posts');
      } catch (error) {
        console.error('Failed to invite worker:', error);
        alert(error instanceof Error ? error.message : 'Failed to send invitation');
      }
    },
    [user?.uid, otherUserId, conversationId],
  );

  // Toast hooks - must be declared before callbacks that use them
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Handle job application
  const handleApplyToJob = useCallback(
    async (jobId: string, negotiationMessage?: string) => {
      if (!user?.uid || !conversationId) return;

      try {
        await applyToJobFromChat(user.uid, jobId, conversationId, undefined, negotiationMessage);
        console.log('✅ Applied to job from chat');
        
        // Update applied job IDs immediately
        setAppliedJobIds((prev) => [...prev, jobId]);
        
        // Refresh pending applications
        const apps = await getPendingApplicationsForConversation(user.uid, conversationId);
        setPendingApplications(apps);
        
        successToast('Application sent!', 'The client will review your application.');
      } catch (error) {
        console.error('Failed to apply to job:', error);
        errorToast('Failed to apply', error instanceof Error ? error.message : 'Please try again');
      }
    },
    [user?.uid, conversationId, successToast, errorToast],
  );

  // Handle unmatch
  const handleUnmatch = useCallback(async () => {
    if (!user?.uid || !conversationId) return;

    try {
      await unmatchUser(user.uid, otherUserId, conversationId);
      console.log('✅ Unmatched user');
      successToast('Unmatched', 'You have unmatched from this conversation');
      // Optionally navigate back
      setTimeout(() => onBack(), 1000); // Delay to show toast
    } catch (error) {
      console.error('Failed to unmatch:', error);
      errorToast('Unmatch Failed', error instanceof Error ? error.message : 'Failed to unmatch');
    }
  }, [user?.uid, otherUserId, conversationId, onBack, successToast, errorToast]);

  // Count how many messages the current user has sent (for pre-match gate)
  const mySentCount = useMemo(
    () => messages.filter((m) => m.senderId === user?.uid && m.type !== 'system').length,
    [messages, user?.uid],
  );
  const otherUserHasMessagedFirst = useMemo(
    () => messages.some((m) => m.senderId === otherUserId && m.type !== 'system'),
    [messages, otherUserId],
  );
  const bookingWorkflowUnlocked =
    hasBookingWorkflowAccess && (!viewerIsBookedWorker || otherUserHasMessagedFirst);
  const isPreMatch = !isMutualMatch && !bookingWorkflowUnlocked;
  const preMatchLockReason =
    hasBookingWorkflowAccess && viewerIsBookedWorker && !otherUserHasMessagedFirst
      ? 'waiting_for_client'
      : 'match_required';
  const preMatchLocked =
    preMatchLockReason === 'waiting_for_client' ? true : isPreMatch && mySentCount >= 1;

  if (loading) {
    return (
      <div data-presence="focused" className="absolute inset-0 flex items-center justify-center bg-bg font-body">
        <div className="text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-3" />
          <p className="font-body text-base text-i2">Loading chat...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {activeWorkSummary && onOpenWorkThread && (
        <ActiveWorkBanner
          summary={activeWorkSummary}
          onClick={() => onOpenWorkThread(activeWorkSummary.workThreadId)}
        />
      )}
      <ChatInterfaceV2
        matchName={otherUserProfile?.name?.trim() || 'User'}
        matchPhoto={otherUserProfile?.photoURL || ''}
        matchSkill={otherUserProfile?.skills?.[0] || 'Worker'}
        matchRating={otherUserProfile?.rating}
        matchYearsExp={otherUserProfile?.yearsOfExperience}
        matchHourlyRate={otherUserProfile?.hourlyRate}
        matchPortfolioCount={otherUserProfile?.portfolioItems?.length || 0}
        messages={transformedMessages}
        currentUserId={user?.uid ?? ''}
        currentUserAccountType={currentUserAccountType}
        workAvailable={workAvailable}
        presenceOnline={presenceOnline}
        verified={otherUserProfile?.verificationTier ?? 0}
        showNegotiate={negotiateEnabled}
        myPortfolioItems={myProfile?.portfolioItems ?? []}
        onSharePortfolioItem={handleSharePortfolioItem}
        onOpenVerifiedStartFromBooking={onOpenVerifiedStartFromBooking}
        onSendMessage={handleSendMessage}
        onBack={onBack}
        onViewProfile={onViewProfile}
        onViewPortfolio={onViewPortfolio}
        onSchedule={onSchedule}
        onShareLocation={onShareLocation}
        isPreMatch={isPreMatch}
        preMatchLocked={preMatchLocked}
        preMatchLockReason={preMatchLockReason}
        otherUserTyping={otherUserTyping}
        onUploadImage={handleUploadImage}
        isUploadingImage={isUploadingImage}
        onInputChange={handleInputChange}
        isPinned={isPinned}
        isArchived={isArchived}
        onPinToggle={handlePinToggle}
        onArchiveToggle={handleArchiveToggle}
        onDeleteConversation={handleDeleteConversation}
        clientJobPosts={clientJobPosts}
        workerJobPosts={workerJobPosts}
        appliedJobIds={appliedJobIds}
        pendingApplications={pendingApplications}
        onInviteWorkerToJobs={handleInviteWorkerToJobs}
        onApplyToJob={handleApplyToJob}
        onViewJob={(jobId) => {
          // Navigate to job detail page
          window.location.href = `/jobs/${jobId}`;
        }}
        onBookNow={onOpenBooking}
        onUnmatch={handleUnmatch}
        isUnmatched={isUnmatched}
        unmatchedByMe={unmatchedByMe}
      />
      <DeleteConversationModal
        isOpen={showDeleteConfirm}
        otherUserName={otherUserProfile?.name?.trim() || 'User'}
        onConfirm={confirmDeleteConversation}
        onClose={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};
