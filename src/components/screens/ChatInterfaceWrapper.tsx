/**
 * ChatInterfaceWrapper
 * Wrapper with real-time messaging functionality
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getConversation,
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  subscribeToMessages,
} from '../../lib/messagingAPI';
import { subscribeToUserPresence } from '../../lib/presenceAPI';
import type { Message, UserPresence } from '../../types/messaging';
import { ChatInterface } from './ChatInterface';

interface ChatInterfaceWrapperProps {
  conversationId: string;
  otherUserId: string;
  onBack: () => void;
  onViewProfile: () => void;
  onCall?: () => void;
  onTracker?: () => void;
  onSendTip?: () => void;
  onStartJob?: () => void;
}

export const ChatInterfaceWrapper: React.FC<ChatInterfaceWrapperProps> = ({
  conversationId,
  otherUserId,
  onBack,
  onViewProfile,
  onCall,
  onTracker,
  onSendTip,
  onStartJob,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUserPresence, setOtherUserPresence] = useState<UserPresence | null>(null);
  const [otherUserDetails, setOtherUserDetails] = useState<{
    name: string;
    photoURL: string;
    skills: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Load conversation details
  useEffect(() => {
    async function loadConversation() {
      if (!user) return;

      try {
        const conversation = await getConversation(conversationId);
        if (conversation) {
          const details = conversation.participantDetails[otherUserId];
          setOtherUserDetails(details);
        }
      } catch (error) {
        console.error('Error loading conversation:', error);
      } finally {
        setLoading(false);
      }
    }

    loadConversation();
  }, [conversationId, otherUserId, user]);

  // Subscribe to messages
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToMessages(conversationId, (newMessages) => {
      setMessages(newMessages);

      // Mark messages as read
      markMessagesAsRead(conversationId, user.uid).catch(console.error);
    });

    return () => unsubscribe();
  }, [conversationId, user]);

  // Subscribe to other user's presence
  useEffect(() => {
    const unsubscribe = subscribeToUserPresence(otherUserId, (presence) => {
      setOtherUserPresence(presence);
    });

    return () => unsubscribe();
  }, [otherUserId]);

  // Send message handler
  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!user || !text.trim() || sending) return;

      setSending(true);
      try {
        await sendMessageAPI(conversationId, user.uid, otherUserId, text.trim());
      } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Please try again.');
      } finally {
        setSending(false);
      }
    },
    [conversationId, user, otherUserId, sending],
  );

  if (loading || !user || !otherUserDetails) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-d60 animate-spin" />
      </div>
    );
  }

  // Convert messages to UI format
  const messagesUI = messages.map((msg) => messageToUI(msg, user.uid));

  return (
    <ChatInterface
      matchName={otherUserDetails.name}
      matchPhoto={otherUserDetails.photoURL}
      matchSkill={otherUserDetails.skills[0]}
      messages={messagesUI}
      available={otherUserPresence?.online || false}
      verified={0} // TODO: Get verification status
      onSendMessage={handleSendMessage}
      onBack={onBack}
      onViewProfile={onViewProfile}
      onCall={onCall}
      onTracker={onTracker}
      onSendTip={onSendTip}
      onStartJob={onStartJob}
    />
  );
};
