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
  onStartJob?: () => void;
  onCompleteJob?: () => void;
  /** When false, hides QR/demo job shortcuts (workers). Booking cards still control real jobs when present. */
  allowLegacyJobShortcuts?: boolean;
  /**
   * Whether the current user and otherUser have BOTH swiped right on each other.
   * When false, only 1 message is allowed (ice-breaker), and the input is then
   * locked with a "Match muna para makipag-usap" prompt.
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
  onStartJob,
  onCompleteJob,
  allowLegacyJobShortcuts = true,
  isMutualMatch = true,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUserPresence, setOtherUserPresence] = useState<UserPresence | null>(null);
  const [otherUserProfile, setOtherUserProfile] = useState<UserProfile | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [jobStatus, setJobStatus] = useState<'not-started' | 'in-progress' | 'completed'>(
    'not-started',
  );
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

  useEffect(() => {
    const stored = localStorage.getItem(`jobStatus_${conversationId}`);
    if (stored && ['not-started', 'in-progress', 'completed'].includes(stored)) {
      setJobStatus(stored as typeof jobStatus);
    }
  }, [conversationId]);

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

  const handleStartJob = () => {
    setJobStatus('in-progress');
    localStorage.setItem(`jobStatus_${conversationId}`, 'in-progress');
    handleSendMessage('Job started! Looking forward to working together.', 'text');
  };

  const handleCompleteJob = () => {
    setJobStatus('completed');
    localStorage.setItem(`jobStatus_${conversationId}`, 'completed');
    handleSendMessage('Job completed! Thank you for the great work!', 'text');
  };

  const transformedMessages = messages.map((msg) => messageToUI(msg, user?.uid || ''));

  const hasBookingWorkflowMessage = messages.some((m) => {
    const meta = m.metadata;
    return (
      m.type === 'system' &&
      meta?.bookingEvent === 'booking_created' &&
      typeof meta.bookingId === 'string' &&
      meta.bookingId.trim().length > 0
    );
  });

  const suppressLegacyJobControls = !allowLegacyJobShortcuts || hasBookingWorkflowMessage;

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
      workAvailable={workAvailable}
      presenceOnline={presenceOnline}
      verified={otherUserProfile?.verificationTier ?? 0}
      jobStatus={jobStatus}
      suppressLegacyJobControls={suppressLegacyJobControls}
      showNegotiate={negotiateEnabled}
      myPortfolioItems={myProfile?.portfolioItems ?? []}
      onSharePortfolioItem={handleSharePortfolioItem}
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
      onStartJob={
        suppressLegacyJobControls
          ? undefined
          : () => {
              handleStartJob();
              onStartJob?.();
            }
      }
      onCompleteJob={
        suppressLegacyJobControls
          ? undefined
          : () => {
              handleCompleteJob();
              onCompleteJob?.();
            }
      }
    />
  );
};
