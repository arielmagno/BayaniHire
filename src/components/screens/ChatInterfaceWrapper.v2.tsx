/**
 * ChatInterfaceWrapper V2
 * Enhanced wrapper with job tracking and community features
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isBookableWorkerProfile } from '../../lib/bookingAPI';
import {
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  subscribeToMessages,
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
    const stored = localStorage.getItem(`jobStatus_${conversationId}`);
    if (stored && ['not-started', 'in-progress', 'completed'].includes(stored)) {
      setJobStatus(stored as typeof jobStatus);
    }
  }, [conversationId]);

  const handleSendMessage = useCallback(
    async (text: string, type?: Message['type'], metadata?: Message['metadata']) => {
      if (!user || !conversationId) return;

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
        console.log('✅ Message sent');
      } catch (error) {
        console.error('❌ Error sending message:', error);
      } finally {
        setSending(false);
      }
    },
    [user, conversationId, otherUserId],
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
