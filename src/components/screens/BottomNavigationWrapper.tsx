/**
 * BottomNavigationWrapper
 *
 * Wrapper component that fetches real-time badge counts for bottom navigation
 * - Pending invitations count
 * - Unread matches count
 * - Polls every 30 seconds to keep data fresh
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getPendingInvitationsCount } from '../../lib/invitationAPI';
import { BottomNavV2 } from './BottomNavigation.v2';

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile';

interface BottomNavigationWrapperProps {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  className?: string;
}

export const BottomNavigationWrapper: React.FC<BottomNavigationWrapperProps> = ({
  active,
  onNavigate,
  className,
}) => {
  const { profile } = useAuth();
  const [matchCount, setMatchCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch badge counts
  const fetchCounts = async () => {
    if (!profile?.id) return;

    try {
      // Get pending invitations count
      const invitationsCount = await getPendingInvitationsCount(profile.id);

      // TODO: Add getUnreadMatchesCount() when matches are implemented
      // For now, use invitations count as placeholder
      const totalCount = invitationsCount;

      setMatchCount(totalCount);
    } catch (error) {
      console.error('Error fetching navigation counts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchCounts();
  }, [profile?.id]);

  // Poll every 30 seconds
  useEffect(() => {
    if (!profile?.id) return;

    const interval = setInterval(() => {
      fetchCounts();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [profile?.id]);

  return (
    <BottomNavV2
      active={active}
      onNavigate={onNavigate}
      matchCount={matchCount}
      className={className}
    />
  );
};
