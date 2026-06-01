/**
 * ChatInterfaceWrapper V2
 * Enhanced wrapper with job tracking and community features
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isBookableWorkerProfile } from '../../lib/bookingAPI';
import {
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  subscribeToMessages,
  setTypingStatus,
  subscribeToConversation,
  uploadChatImage,
} from '../../lib/messagingAPI';
import { subscribeToUserPresence } from '../../lib/presenceAPI';
import { effectiveOpenForWorkToday } from '../../lib/availabilityTodaySync';
import { subscribeUserProfile } from '../../lib/userAPI';
import type { PortfolioItem, UserProfile } from '../../types/matching';
import type { Message, UserPresence } from '../../types/messaging';
import type { ActiveWorkSummary } from '../../types/workThread';
import { getActiveWorkSummary } from '../../lib/workThreadAPI';
import { getActiveJobPostsForClient, inviteWorkerToJobPosts, applyToJobFromChat } from '../../lib/jobInvitationAPI';
import { unmatchUser, isConversationUnmatched } from '../../lib/unmatchAPI';
import type { JobPosting } from '../../types/matching';
import { ChatInterfaceV2 } from './ChatInterface.v2';
import { ActiveWorkBanner } from '../ui/ActiveWorkBanner';
import { useSuccessToast, useErrorToast } from '../ui';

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
  return (
    profile.isAvailable === true ||
    profile.availability?.availableNow === true
  );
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
  const [isUnmatched, setIsUnmatched] = useState(false);
  const [unmatchedByMe, setUnmatchedByMe] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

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
      (myProfile.accountType === 'hiring-manager' || myProfile.type === 'client' || myProfile.type === 'both') &&
      (otherUserProfile.accountType === 'freelancer' || otherUserProfile.type === 'worker' || otherUserProfile.type === 'both');

    if (!isClientToWorker) {
      setActiveWorkSummary(null);
      return;
    }

    // Fetch active work summary
    getActiveWorkSummary(user.uid, otherUserId)
      .then((summary) => {
        setActiveWorkSummary(summary);
      })
      .catch((error) => {
        console.error('Failed to fetch active work summary:', error);
        setActiveWorkSummary(null);
      });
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
    [user?.uid, conversationId]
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
    [user?.uid, conversationId, updateTypingLocal]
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
    if (
      window.confirm(
        'Are you sure you want to delete this conversation? This will hide it from your messages list.'
      )
    ) {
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
      onBack();
    }
  }, [conversationId, onBack]);

  const handleSendMessage = useCallback(
    async (text: string, type?: Message['type'], metadata?: Message['metadata']) => {
      if (!user || !conversationId) return;

      // ── Pre-match 1-message gate ───────────────────────────────────────────
      if (!isMutualMatch) {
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
        await sendMessageAPI(
          conversationId,
          user.uid,
          otherUserId,
          text,
          type ?? 'text',
          metadata,
        );
      } catch (error) {
        console.error('❌ Error sending message:', error);
      } finally {
        setSending(false);
      }
    },
    [user, conversationId, otherUserId, isMutualMatch, messages, updateTypingLocal],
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
    [user?.uid, conversationId, handleSendMessage]
  );

  const transformedMessages = messages.map((msg) => messageToUI(msg, user?.uid || ''));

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
  }, [myProfile, otherUserProfile, user?.uid, otherUserId]);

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

  // Handle job application
  const handleApplyToJob = useCallback(
    async (jobId: string, negotiationMessage?: string) => {
      if (!user?.uid || !conversationId) return;

      try {
        await applyToJobFromChat(user.uid, jobId, conversationId, undefined, negotiationMessage);
        console.log('✅ Applied to job from chat');
      } catch (error) {
        console.error('Failed to apply to job:', error);
        alert(error instanceof Error ? error.message : 'Failed to submit application');
      }
    },
    [user?.uid, conversationId],
  );

  // Handle unmatch
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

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
  const isPreMatch = !isMutualMatch;
  const preMatchLocked = isPreMatch && mySentCount >= 1;

  if (loading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-bg">
        <div className="text-center">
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
        currentUserAccountType={myProfile?.accountType || myProfile?.type}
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
        onInviteWorkerToJobs={handleInviteWorkerToJobs}
        onApplyToJob={handleApplyToJob}
        onBookNow={onOpenBooking}
        onUnmatch={handleUnmatch}
        isUnmatched={isUnmatched}
        unmatchedByMe={unmatchedByMe}
      />
    </>
  );
};
