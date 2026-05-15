/**
 * ChatInterfaceWrapper V2
 * Enhanced wrapper with job tracking and community features
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  subscribeToMessages,
} from '../../lib/messagingAPI';
import { subscribeToUserPresence } from '../../lib/presenceAPI';
import { getUserProfile } from '../../lib/userAPI';
import type { UserProfile } from '../../types/matching';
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
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUserPresence, setOtherUserPresence] = useState<UserPresence | null>(null);
  const [otherUserProfile, setOtherUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [jobStatus, setJobStatus] = useState<'not-started' | 'in-progress' | 'completed'>(
    'not-started',
  );

  // Fetch other user's profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await getUserProfile(otherUserId);
        setOtherUserProfile(profile);
      } catch (error) {
        console.error('Error fetching user profile:', error);
      }
    };

    fetchProfile();
  }, [otherUserId]);

  // Subscribe to messages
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

  // Subscribe to other user's presence
  useEffect(() => {
    console.log('👁️ Subscribing to presence for user:', otherUserId);
    const unsubscribe = subscribeToUserPresence(otherUserId, (presence) => {
      setOtherUserPresence(presence);
    });

    return unsubscribe;
  }, [otherUserId]);

  // Mark messages as read when viewing
  useEffect(() => {
    if (conversationId && user) {
      markMessagesAsRead(conversationId, user.uid);
    }
  }, [conversationId, user]);

  // Load job status from localStorage (in production, fetch from Firestore)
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
        await sendMessageAPI(conversationId, user.uid, otherUserId, text);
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

  // Transform messages to UI format
  const transformedMessages = messages.map((msg) => messageToUI(msg, user?.uid || ''));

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
      matchName={otherUserProfile?.displayName || 'Loading...'}
      matchPhoto={otherUserProfile?.photoURL || ''}
      matchSkill={otherUserProfile?.skills?.[0] || 'Worker'}
      matchRating={otherUserProfile?.rating}
      matchYearsExp={otherUserProfile?.yearsOfExperience}
      matchHourlyRate={otherUserProfile?.hourlyRate}
      matchPortfolioCount={otherUserProfile?.portfolioItems?.length || 0}
      messages={transformedMessages}
      available={otherUserPresence?.status === 'online'}
      verified={otherUserProfile?.verified}
      jobStatus={jobStatus}
      onSendMessage={handleSendMessage}
      onBack={onBack}
      onViewProfile={onViewProfile}
      onViewPortfolio={onViewPortfolio}
      onSchedule={onSchedule}
      onShareLocation={onShareLocation}
      onStartJob={onStartJob}
      onCompleteJob={handleCompleteJob}
    />
  );
};
