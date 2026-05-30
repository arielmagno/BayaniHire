/**
 * MatchesListWrapper V2
 *
 * Enhanced wrapper with community features
 * - Pin/unpin matches
 * - Match quality scores
 * - Portfolio update tracking
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subscribeToConversations } from '../../lib/messagingAPI';
import { subscribeToMultipleUsersPresence } from '../../lib/presenceAPI';
import { getUserProfile } from '../../lib/userAPI';
import type { UserProfile } from '../../types/matching';
import type { Conversation, UserPresence } from '../../types/messaging';
import { MatchesListV2 } from './MatchesList.v2';

interface MatchesListWrapperV2Props {
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
}

export const MatchesListWrapperV2: React.FC<MatchesListWrapperV2Props> = ({
  onMatchClick,
  onProfileClick,
}) => {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [presenceMap, setPresenceMap] = useState<Map<string, UserPresence>>(new Map());
  const [profilesMap, setProfilesMap] = useState<Map<string, UserProfile>>(new Map());
  const [pinnedMatches, setPinnedMatches] = useState<Set<string>>(new Set());
  const [archivedConversations, setArchivedConversations] = useState<Set<string>>(new Set());
  const [deletedConversations, setDeletedConversations] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [initialProfilesLoaded, setInitialProfilesLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to conversations (real-time messages)
  useEffect(() => {
    if (!user) {
      setLoading(false);
      setInitialProfilesLoaded(true);
      return;
    }

    console.log('💬 Subscribing to conversations for user:', user.uid);
    const unsubscribe = subscribeToConversations(user.uid, (updatedConversations) => {
      console.log('📩 Conversations updated:', updatedConversations.length);
      setConversations(updatedConversations);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  // Get all other user IDs from conversations
  const otherUserIds = useMemo(() => {
    if (!user) return [];
    return conversations
      .map((conv) => conv.participants.find((id) => id !== user.uid))
      .filter((id): id is string => Boolean(id) && typeof id === 'string');
  }, [conversations, user]);

  // Fetch profiles for all other users
  useEffect(() => {
    async function fetchProfiles() {
      if (otherUserIds.length === 0) {
        setInitialProfilesLoaded(true);
        return;
      }

      setInitialProfilesLoaded(false);

      const profileResults = await Promise.all(
        otherUserIds.map(async (uid) => {
          try {
            const profile = await getUserProfile(uid);
            return profile ? ([uid, profile] as [string, UserProfile]) : null;
          } catch (error) {
            console.warn(`⚠️ Failed to fetch profile for ${uid}:`, error);
            return null;
          }
        }),
      );

      const validProfiles = profileResults.filter((p): p is [string, UserProfile] => p !== null);
      setProfilesMap(new Map(validProfiles));
      setInitialProfilesLoaded(true);
      console.log('✅ Fetched profiles:', validProfiles.length);
    }

    fetchProfiles();
  }, [otherUserIds]);

  // Subscribe to presence for all users
  useEffect(() => {
    if (otherUserIds.length === 0) return;

    console.log('👁️ Subscribing to presence for:', otherUserIds.length, 'users');

    const unsubscribe = subscribeToMultipleUsersPresence(otherUserIds, (updatedMap) => {
      setPresenceMap(updatedMap);
    });

    return unsubscribe;
  }, [otherUserIds]);

  // Handle pin toggle
  const handlePinToggle = (matchId: string) => {
    setPinnedMatches((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(matchId)) {
        newSet.delete(matchId);
      } else {
        newSet.add(matchId);
      }
      localStorage.setItem('pinnedMatches', JSON.stringify([...newSet]));
      return newSet;
    });
  };

  // Handle archive toggle
  const handleArchiveToggle = (conversationId: string) => {
    setArchivedConversations((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(conversationId)) {
        newSet.delete(conversationId);
      } else {
        newSet.add(conversationId);
      }
      localStorage.setItem('archivedConversations', JSON.stringify([...newSet]));
      return newSet;
    });
  };

  // Handle delete conversation
  const handleDeleteConversation = (conversationId: string) => {
    if (
      window.confirm(
        'Are you sure you want to delete this conversation? This will hide it from your messages list.'
      )
    ) {
      setDeletedConversations((prev) => {
        const newSet = new Set(prev);
        newSet.add(conversationId);
        localStorage.setItem('deletedConversations', JSON.stringify([...newSet]));
        return newSet;
      });
    }
  };

  // Load pinned, archived, and deleted conversations/matches from storage
  useEffect(() => {
    const storedPinned = localStorage.getItem('pinnedMatches');
    if (storedPinned) {
      try {
        setPinnedMatches(new Set(JSON.parse(storedPinned)));
      } catch (e) {
        console.error('Failed to load pinned matches:', e);
      }
    }
    const storedArchived = localStorage.getItem('archivedConversations');
    if (storedArchived) {
      try {
        setArchivedConversations(new Set(JSON.parse(storedArchived)));
      } catch (e) {
        console.error('Failed to load archived conversations:', e);
      }
    }
    const storedDeleted = localStorage.getItem('deletedConversations');
    if (storedDeleted) {
      try {
        setDeletedConversations(new Set(JSON.parse(storedDeleted)));
      } catch (e) {
        console.error('Failed to load deleted conversations:', e);
      }
    }
  }, []);

  // Transform data for MatchesList V2
  const transformedMatches = useMemo(() => {
    if (!user) return [];

    return conversations
      .filter((conversation) => !deletedConversations.has(conversation.id))
      .map((conversation) => {
        const otherUserId = conversation.participants.find((id) => id !== user.uid);
        if (!otherUserId) return null;

        const profile = profilesMap.get(otherUserId);
        if (!profile) return null; // Skip if profile not loaded yet

        const presence = presenceMap.get(otherUserId);

        // Calculate match quality (simple algorithm based on rating)
        // Note: Distance would require user's current location
        const matchQuality = Math.min(100, Math.round(85 + (profile.rating || 0) * 3));

        return {
          id: conversation.id, // Use conversationId for navigation
          userId: otherUserId, // Separate userId for profile viewing
          name: profile.name || 'Unknown User',
          photo: profile.photoURL || '',
          lastMessage: conversation.lastMessage?.text,
          lastMessageTime: conversation.lastMessage?.timestamp
            ? formatRelativeTime(conversation.lastMessage.timestamp)
            : undefined,
          unread: conversation.unreadCount?.[user.uid] || 0,
          matchedAt: conversation.createdAt
            ? new Date(conversation.createdAt).toISOString()
            : new Date().toISOString(),
          skills: profile.skills || [],
          rating: profile.rating,
          distance: undefined, // TODO: Calculate from user's location
          availability: { availableNow: presence?.online || false },
          verified: profile.verificationTier || 0,
          isPinned: pinnedMatches.has(otherUserId),
          isArchived: archivedConversations.has(conversation.id),
          matchQuality: matchQuality >= 80 ? matchQuality : undefined,
          hourlyRate: profile.hourlyRate,
          portfolioUpdatedAt: undefined, // TODO: Track portfolio updates
        };
      })
      .filter((match): match is NonNullable<typeof match> => match !== null);
  }, [
    conversations,
    presenceMap,
    profilesMap,
    pinnedMatches,
    archivedConversations,
    deletedConversations,
    user,
  ]);

  if (authLoading || loading || !initialProfilesLoaded) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-bg">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-d60 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="font-body text-base text-i2">Loading messages...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-bg px-6">
        <div className="text-center">
          <p className="font-body text-base text-neg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-d60 text-wh rounded-xl px-6 py-3 font-body font-bold text-base"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <MatchesListV2
      matches={transformedMatches}
      onMatchClick={onMatchClick}
      onProfileClick={onProfileClick}
      onPinToggle={handlePinToggle}
      onArchive={handleArchiveToggle}
      onDelete={handleDeleteConversation}
    />
  );
};

// Helper to format relative time
function formatRelativeTime(timestamp: Date | string): string {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
