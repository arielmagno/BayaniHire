/**
 * MatchesListWrapper V2
 *
 * Conversations filtered by active mode (client ↔ workers, worker ↔ clients).
 * Soft toggle reveals cross-mode chats so nothing is permanently lost.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { subscribeToConversations, getEffectiveUnreadCount } from '../../lib/messagingAPI';
import { subscribeToMultipleUsersPresence } from '../../lib/presenceAPI';
import { getUserProfile } from '../../lib/userAPI';
import type { AccountType, UserProfile } from '../../types/matching';
import type { Conversation, UserPresence } from '../../types/messaging';
import { DeleteConversationModal } from '../modals/DeleteConversationModal';
import { ErrorPanel, ScreenSkeleton } from '../ui';
import { MatchesListV2 } from './MatchesList.v2';

type CounterpartRole = AccountType | 'unknown';

interface MatchesListWrapperV2Props {
  /** App mode toggle — drives which counterpart chats are primary */
  activeMode?: AccountType;
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onStartSwiping?: () => void;
  /** Escape hatch when Messages stays stuck loading after resume */
  onGoHome?: () => void;
}

function resolveCounterpartRole(profile: UserProfile): CounterpartRole {
  if (profile.accountType === 'hiring-manager' || profile.type === 'client') {
    return 'hiring-manager';
  }
  if (profile.accountType === 'freelancer' || profile.type === 'worker') {
    return 'freelancer';
  }
  if (profile.companyInfo?.companyName || (profile.totalJobsPosted ?? 0) > 0) {
    return 'hiring-manager';
  }
  if ((profile.skills?.length ?? 0) > 0 || profile.skill) {
    return 'freelancer';
  }
  return 'unknown';
}

/** Short professional cue for the row preview (skill / hiring context). */
function buildRoleDetail(profile: UserProfile, role: CounterpartRole): string {
  if (role === 'freelancer') {
    const skill =
      profile.skill?.trim() ||
      profile.skillsWithRates?.[0]?.name?.trim() ||
      profile.skills?.[0]?.trim() ||
      profile.tagline?.trim();
    return skill || 'Worker';
  }
  if (role === 'hiring-manager') {
    const company = profile.companyInfo?.companyName?.trim();
    if (company) return company;
    const lookingFor =
      profile.skills?.[0]?.trim() || profile.skillsWithRates?.[0]?.name?.trim();
    if (lookingFor) return `Looking for ${lookingFor}`;
    return 'Client';
  }
  return (
    profile.skill?.trim() ||
    profile.skills?.[0]?.trim() ||
    profile.companyInfo?.companyName?.trim() ||
    ''
  );
}

function matchesActiveMode(role: CounterpartRole, activeMode: AccountType): boolean {
  if (role === 'unknown') return true;
  // Client mode → workers you hire; worker mode → clients hiring you
  if (activeMode === 'hiring-manager') return role === 'freelancer';
  return role === 'hiring-manager';
}

export const MatchesListWrapperV2: React.FC<MatchesListWrapperV2Props> = ({
  activeMode = 'freelancer',
  onMatchClick,
  onProfileClick,
  onStartSwiping,
  onGoHome,
}) => {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [presenceMap, setPresenceMap] = useState<Map<string, UserPresence>>(new Map());
  const [profilesMap, setProfilesMap] = useState<Map<string, UserProfile>>(new Map());
  const [pinnedMatches, setPinnedMatches] = useState<Set<string>>(new Set());
  const [archivedConversations, setArchivedConversations] = useState<Set<string>>(new Set());
  const [deletedConversations, setDeletedConversations] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [showOtherMode, setShowOtherMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [initialProfilesLoaded, setInitialProfilesLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [loadStalled, setLoadStalled] = useState(false);

  // Reset cross-mode expand when the user switches Client ↔ Worker
  useEffect(() => {
    setShowOtherMode(false);
  }, [activeMode]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setInitialProfilesLoaded(true);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToConversations(user.uid, (updatedConversations) => {
      setConversations(updatedConversations);
      setLoading(false);
      setError(null);
    });

    return unsubscribe;
  }, [user, retryKey]);

  const otherUserIds = useMemo(() => {
    if (!user) return [] as string[];
    const ids = conversations
      .map((conv) => conv.participants.find((id) => id !== user.uid))
      .filter((id): id is string => Boolean(id) && typeof id === 'string');
    // Stable order so reconnect snapshots with the same peers don't re-arm the gate.
    return [...new Set(ids)].sort();
  }, [conversations, user]);

  const otherUserIdsKey = otherUserIds.join('|');

  useEffect(() => {
    let cancelled = false;

    async function fetchProfiles() {
      if (otherUserIds.length === 0) {
        // Only "resolved" once the first conversations snapshot has arrived
        // (loading === false). On the initial mount conversations is still []
        // simply because nothing has loaded yet — opening the gate here would
        // render every thread with an unresolved role ('unknown' → shown), then
        // hide the ones that don't match the active mode once profiles load.
        if (!loading && !cancelled) setInitialProfilesLoaded(true);
        return;
      }

      // Soft refresh after first paint — don't flip back to skeleton on every snapshot.
      const profileResults = await Promise.all(
        otherUserIds.map(async (uid) => {
          try {
            const profile = await getUserProfile(uid);
            return profile ? ([uid, profile] as [string, UserProfile]) : null;
          } catch (err) {
            console.warn(`Failed to fetch profile for ${uid}:`, err);
            return null;
          }
        }),
      );

      if (cancelled) return;
      const validProfiles = profileResults.filter((p): p is [string, UserProfile] => p !== null);
      setProfilesMap(new Map(validProfiles));
      setInitialProfilesLoaded(true);
    }

    void fetchProfiles();
    return () => {
      cancelled = true;
    };
    // `loading` is included so the zero-conversations case flips the gate open
    // once the first snapshot lands (otherUserIds stays [] so its key won't).
  }, [otherUserIdsKey, otherUserIds, loading]);

  useEffect(() => {
    if (otherUserIds.length === 0) return;
    const unsubscribe = subscribeToMultipleUsersPresence(otherUserIds, (updatedMap) => {
      setPresenceMap(updatedMap);
    });
    return unsubscribe;
  }, [otherUserIdsKey, otherUserIds]);

  const isBootLoading = authLoading || loading || !initialProfilesLoaded;

  useEffect(() => {
    if (!isBootLoading) {
      setLoadStalled(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadStalled(true), 5000);
    return () => window.clearTimeout(timer);
  }, [isBootLoading, retryKey]);

  const handleRetryLoad = () => {
    setError(null);
    setLoadStalled(false);
    setLoading(true);
    setInitialProfilesLoaded(false);
    setRetryKey((k) => k + 1);
  };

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

  const allMatches = useMemo(() => {
    if (!user) return [];

    return conversations
      .filter((conversation) => !deletedConversations.has(conversation.id))
      .map((conversation) => {
        const otherUserId = conversation.participants.find((id) => id !== user.uid);
        if (!otherUserId) return null;

        const profile = profilesMap.get(otherUserId);
        const details = conversation.participantDetails?.[otherUserId];
        // Always show the thread — fall back to conversation snapshot if profile fetch lags/fails
        if (!profile && !details) return null;

        const presence = presenceMap.get(otherUserId);
        const counterpartRole = profile
          ? resolveCounterpartRole(profile)
          : ('unknown' as CounterpartRole);
        const roleDetail = profile
          ? buildRoleDetail(profile, counterpartRole)
          : details?.skills?.[0] || '';

        return {
          id: conversation.id,
          userId: otherUserId,
          name: profile?.name || details?.name || 'Unknown User',
          photo: profile?.photoURL || details?.photoURL || '',
          lastMessage: conversation.lastMessage?.text,
          lastMessageFromMe: conversation.lastMessage?.senderId === user.uid,
          lastMessageTime: conversation.lastMessage?.timestamp
            ? formatRelativeTime(conversation.lastMessage.timestamp)
            : undefined,
          unread: getEffectiveUnreadCount(conversation, user.uid),
          skills: profile?.skills || details?.skills || [],
          roleDetail,
          counterpartRole,
          rating: profile?.rating,
          availability: { availableNow: presence?.online || false },
          verified: profile?.verificationTier || 0,
          isPinned: pinnedMatches.has(otherUserId),
          isArchived: archivedConversations.has(conversation.id),
          reviewCount: profile?.reviewCount || 0,
          hourlyRate: profile?.hourlyRate,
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

  const { visibleMatches, otherModeCount, otherModeUnread } = useMemo(() => {
    const inMode: typeof allMatches = [];
    const otherMode: typeof allMatches = [];

    for (const match of allMatches) {
      const inActiveMode = matchesActiveMode(match.counterpartRole, activeMode);
      // Always surface unread threads so badge ↔ list never disagree
      if (inActiveMode || match.unread > 0) {
        inMode.push(match);
      } else {
        otherMode.push(match);
      }
    }

    return {
      visibleMatches: showOtherMode ? [...inMode, ...otherMode] : inMode,
      otherModeCount: otherMode.length,
      otherModeUnread: otherMode.reduce((sum, m) => sum + (m.unread || 0), 0),
    };
  }, [allMatches, activeMode, showOtherMode]);

  const requestDeleteConversation = (conversationId: string) => {
    const match = allMatches.find((m) => m.id === conversationId);
    setPendingDelete({
      id: conversationId,
      name: match?.name ?? 'this chat',
    });
  };

  const confirmDeleteConversation = () => {
    if (!pendingDelete) return;
    const conversationId = pendingDelete.id;
    setDeletedConversations((prev) => {
      const newSet = new Set(prev);
      newSet.add(conversationId);
      localStorage.setItem('deletedConversations', JSON.stringify([...newSet]));
      return newSet;
    });
    setPendingDelete(null);
  };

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

  if (isBootLoading && !loadStalled) {
    return <ScreenSkeleton variant="messages" />;
  }

  if (error || (isBootLoading && loadStalled)) {
    return (
      <div
        data-presence="operational"
        className="absolute inset-0 flex items-center justify-center bg-bg px-6 font-body"
      >
        <ErrorPanel
          showBrand
          title={t('empty.loadFailTitle')}
          description={error || t('messages.loadStalledDesc')}
          retryLabel={t('empty.retry')}
          onRetry={handleRetryLoad}
          onBack={
            onGoHome
              ? () => {
                  onGoHome();
                }
              : undefined
          }
          backLabel={t('messages.goHome')}
        />
      </div>
    );
  }

  const otherModeLabel =
    activeMode === 'hiring-manager' ? 'Worker chats' : 'Client chats';

  return (
    <>
      <MatchesListV2
        matches={visibleMatches}
        activeMode={activeMode}
        otherModeCount={otherModeCount}
        otherModeUnread={otherModeUnread}
        otherModeLabel={otherModeLabel}
        showOtherMode={showOtherMode}
        onToggleOtherMode={() => setShowOtherMode((v) => !v)}
        onMatchClick={onMatchClick}
        onProfileClick={onProfileClick}
        onPinToggle={handlePinToggle}
        onArchive={handleArchiveToggle}
        onDelete={requestDeleteConversation}
        onStartSwiping={onStartSwiping}
      />
      <DeleteConversationModal
        isOpen={pendingDelete !== null}
        otherUserName={pendingDelete?.name}
        onConfirm={confirmDeleteConversation}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
};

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
