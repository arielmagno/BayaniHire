/**
 * MatchesListWrapper
 *
 * Wrapper component that fetches real matches with real-time messaging
 * - Uses MatchContext for match data
 * - Uses real-time messaging and presence APIs
 * - Transforms data to MatchesList format
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getUserMatches } from '../../lib/matchingAPI';
import { subscribeToConversations } from '../../lib/messagingAPI';
import { subscribeToMultipleUsersPresence } from '../../lib/presenceAPI';
import { getUserProfile } from '../../lib/userAPI';
import { migrateMatchesToConversations } from '../../lib/migrateMatches';
import type { Match, UserProfile } from '../../types/matching';
import type { Conversation, UserPresence } from '../../types/messaging';
import { MatchesList } from './MatchesList';

interface MatchesListWrapperProps {
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onNewMessage?: () => void;
}

export const MatchesListWrapper: React.FC<MatchesListWrapperProps> = ({
  onMatchClick,
  onProfileClick,
  onNewMessage,
}) => {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [presenceMap, setPresenceMap] = useState<Map<string, UserPresence>>(new Map());
  const [profilesMap, setProfilesMap] = useState<Map<string, UserProfile>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch real matches from Firestore
  useEffect(() => {
    if (!user) {
      setMatches([]);
      return;
    }

    const fetchMatches = async () => {
      try {
        console.log('📊 Fetching matches for user:', user.uid);
        const userMatches = await getUserMatches(user.uid);
        console.log('✅ Fetched matches:', userMatches.length);
        setMatches(userMatches);
      } catch (err) {
        console.error('❌ Error fetching matches:', err);
        // Don't set error state, just log it
      }
    };

    fetchMatches();
  }, [user]);

  // Subscribe to conversations
  useEffect(() => {
    console.log('🔄 MatchesListWrapper: Setting up conversations subscription', { user: user?.uid });
    
    if (!user) {
      // If no user, stop loading after auth finishes
      if (!authLoading) {
        console.log('⚠️ No user authenticated');
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const unsubscribe = subscribeToConversations(user.uid, (convs) => {
        console.log('📨 Received conversations:', {
          count: convs.length,
          conversations: convs.map(c => ({
            id: c.id,
            participants: c.participants,
            lastMessage: c.lastMessage?.text?.substring(0, 30),
            updatedAt: c.updatedAt,
          })),
        });
        setConversations(convs);
        setLoading(false);
      });

      // Set a timeout to prevent infinite loading
      const timeout = setTimeout(() => {
        console.log('⏱️ Conversations loading timeout - setting loading to false');
        setLoading(false);
      }, 3000);

      return () => {
        clearTimeout(timeout);
        unsubscribe();
      };
    } catch (err) {
      console.error('❌ Error subscribing to conversations:', err);
      setError('Failed to load messages. Please try again.');
      setLoading(false);
    }
  }, [user, authLoading]);

  // Auto-migrate matches to conversations when both are loaded
  useEffect(() => {
    // Wait until we have both matches and conversations data loaded
    if (!user || loading || matches.length === 0) {
      return;
    }

    // Check if we have matches but fewer conversations than matches
    // This means some matches don't have conversations yet
    if (conversations.length < matches.length) {
      console.log('🔄 Detected matches without conversations:', {
        matches: matches.length,
        conversations: conversations.length,
      });
      
      // Run migration asynchronously
      const runMigration = async () => {
        try {
          const migratedCount = await migrateMatchesToConversations(user.uid);
          if (migratedCount > 0) {
            console.log(`✅ Created ${migratedCount} new conversations from matches`);
          }
        } catch (error) {
          console.error('❌ Migration failed:', error);
        }
      };

      runMigration();
    }
  }, [user, matches.length, conversations.length, loading]);

  // Get all other user IDs from conversations
  const otherUserIds = useMemo(() => {
    if (!user) return [];
    return conversations
      .map((conv) => conv.participants.find((id) => id !== user.uid))
      .filter((id): id is string => !!id);
  }, [conversations, user]);

  // Subscribe to presence for all users
  useEffect(() => {
    if (otherUserIds.length === 0) return;

    const unsubscribe = subscribeToMultipleUsersPresence(otherUserIds, (presMap) => {
      setPresenceMap(presMap);
    });

    return () => unsubscribe();
  }, [otherUserIds]);

  // Fetch user profiles for all conversations
  useEffect(() => {
    async function fetchProfiles() {
      if (otherUserIds.length === 0) return;

      const profiles = new Map<string, UserProfile>();

      await Promise.all(
        otherUserIds.map(async (userId) => {
          try {
            const profile = await getUserProfile(userId);
            if (profile) {
              profiles.set(userId, profile);
            }
          } catch (error) {
            console.error(`Error fetching profile for ${userId}:`, error);
          }
        }),
      );

      setProfilesMap(profiles);
    }

    fetchProfiles();
  }, [otherUserIds]);

  // Transform conversations to MatchesList format
  const transformedMatches = useMemo(() => {
    if (!user) return [];

    return conversations.map((conv) => {
      const otherUserId = conv.participants.find((id) => id !== user.uid) || '';
      const profile = profilesMap.get(otherUserId);
      const presence = presenceMap.get(otherUserId);

      // Format last message time
      let lastMessageTime = 'Just now';
      if (conv.lastMessage) {
        const diffMs = Date.now() - conv.lastMessage.timestamp.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 1) {
          lastMessageTime = 'Just now';
        } else if (diffMins < 60) {
          lastMessageTime = `${diffMins}m ago`;
        } else if (diffHours < 24) {
          lastMessageTime = `${diffHours}h ago`;
        } else if (diffDays < 7) {
          lastMessageTime = `${diffDays}d ago`;
        } else {
          lastMessageTime = conv.lastMessage.timestamp.toLocaleDateString();
        }
      }

      return {
        id: conv.id,
        name: profile?.name || conv.participantDetails[otherUserId]?.name || 'Unknown',
        photo:
          profile?.photoURL ||
          conv.participantDetails[otherUserId]?.photoURL ||
          'https://via.placeholder.com/400',
        lastMessage: conv.lastMessage?.text,
        lastMessageTime,
        unread: conv.unreadCount[user.uid] || 0,
        matchedAt: conv.createdAt.toLocaleDateString(),
        skills: profile?.skills || conv.participantDetails[otherUserId]?.skills || [],
        rating: profile?.rating,
        distance: undefined, // TODO: Calculate distance
        availability: {
          availableNow: presence?.online || false,
        },
        verified: profile ? (profile as any).verified : undefined, // Verified is optional
      };
    });
  }, [conversations, profilesMap, presenceMap, user]);

  // Show loading state
  if (loading || authLoading) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#12A898] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[#7A6E63] font-body">Loading messages...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
        <div className="text-center px-4">
          <div className="text-4xl mb-4">⚠️</div>
          <p className="text-[#1A1209] font-body font-semibold mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-d60 text-white rounded-lg font-body font-semibold mt-4"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Show empty state if no user
  if (!user) {
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
        <div className="text-center px-4">
          <div className="text-4xl mb-4">👤</div>
          <p className="text-[#1A1209] font-body font-semibold mb-2">Please sign in</p>
          <p className="text-[#7A6E63] font-body text-sm">
            Sign in to view your messages and conversations
          </p>
        </div>
      </div>
    );
  }

  // Show empty state if no conversations
  if (transformedMatches.length === 0) {
    // Check if we have matches but no conversations (need migration)
    const hasMatchesWithoutConversations = matches && matches.length > 0;
    
    console.log('📭 Empty state:', {
      hasMatches: hasMatchesWithoutConversations,
      matchCount: matches?.length || 0,
      conversationCount: conversations.length,
    });
    
    const handleManualMigration = async () => {
      if (!user) return;
      
      setLoading(true);
      setError(null);
      
      try {
        console.log('🔄 Manual migration triggered...');
        const migratedCount = await migrateMatchesToConversations(user.uid);
        console.log(`✅ Migrated ${migratedCount} matches to conversations`);
        
        // Refresh the page or show success message
        if (migratedCount > 0) {
          alert(`Successfully created ${migratedCount} conversation(s)! Refreshing...`);
          // Wait a moment for Firestore to propagate the changes
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          alert('No new conversations were created. You may need to create a match first by swiping right on profiles.');
        }
      } catch (error) {
        console.error('❌ Migration failed:', error);
        setError('Failed to create conversations. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    return (
      <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col">
        {/* Header */}
        <div
          className="px-4 py-3 bg-white border-b border-[#E2DDD8] flex items-center justify-between flex-shrink-0"
          style={{ paddingTop: '52px' }}
        >
          <div>
            <h1 className="font-brand font-bold text-[20px] text-[#1A1209]">Messages</h1>
            <p className="font-body text-[12px] text-[#7A6E63]">Your active connections</p>
          </div>
        </div>

        {/* Empty state */}
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">💬</div>
            <p className="text-[#1A1209] font-brand font-bold text-[18px] mb-2">
              {hasMatchesWithoutConversations ? 'Setting up your matches...' : 'No messages yet'}
            </p>
            <p className="text-[#7A6E63] font-body text-[14px] mb-6">
              {hasMatchesWithoutConversations
                ? `You have ${matches.length} match${matches.length > 1 ? 'es' : ''}! Creating conversations now...`
                : 'Start swiping to match with workers and hiring managers. Once you match, you can start chatting here!'}
            </p>
            
            {hasMatchesWithoutConversations && (
              <button
                onClick={handleManualMigration}
                disabled={loading}
                className="px-6 py-3 bg-d60 text-white rounded-xl font-body font-semibold shadow-sm hover:bg-d60/90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Setting up...' : 'Set Up Conversations'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <MatchesList
      matches={transformedMatches}
      onMatchClick={onMatchClick}
      onProfileClick={onProfileClick}
      onNewMessage={onNewMessage}
    />
  );
};
