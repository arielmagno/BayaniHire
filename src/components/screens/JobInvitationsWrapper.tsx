/**
 * JobInvitationsWrapper - Fetches real job invitations from backend
 * Wraps the JobInvitations component with data fetching logic
 */

import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getJobInvitations,
  getPendingInvitationsCount,
  respondToInvitation,
} from '../../lib/invitationAPI';
import { updateUserProfile } from '../../lib/userAPI';
import type { JobInvitation } from '../../types/matching';
import { useErrorToast, useSuccessToast } from '../ui';
import { JobInvitations } from './JobInvitations';

interface JobInvitationsWrapperProps {
  onBack: () => void;
  onViewDetails: (invitationId: string) => void;
}

export const JobInvitationsWrapper: React.FC<JobInvitationsWrapperProps> = ({
  onBack,
  onViewDetails,
}) => {
  const { profile } = useAuth();
  const [invitations, setInvitations] = useState<JobInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const fetchInvitations = async () => {
    if (!profile?.id) return;

    try {
      const data = await getJobInvitations(profile.id);
      setInvitations(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching invitations:', err);
      setError('Failed to load invitations. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, [profile?.id]);

  // Polling for real-time updates (every 30 seconds)
  useEffect(() => {
    if (!profile?.id) return;

    const interval = setInterval(fetchInvitations, 30000);
    return () => clearInterval(interval);
  }, [profile?.id]);

  const handleAccept = async (invitationId: string) => {
    if (processingIds.has(invitationId)) return;

    setProcessingIds((prev) => new Set(prev).add(invitationId));

    try {
      await respondToInvitation(invitationId, 'accepted');

      // Optimistically update local state
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === invitationId ? { ...inv, status: 'accepted', respondedAt: new Date() } : inv,
        ),
      );

      // Update pending count in user profile
      const pendingCount = await getPendingInvitationsCount(profile!.id);
      await updateUserProfile(profile!.id, { pendingInvitations: pendingCount });

      successToast(
        'Invitation Accepted!',
        'The hiring manager will be notified. Check your messages for next steps.',
      );
    } catch (err) {
      console.error('Error accepting invitation:', err);
      errorToast('Failed to accept invitation', 'Please check your connection and try again.');
    } finally {
      setProcessingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(invitationId);
        return newSet;
      });
    }
  };

  const handleDecline = async (invitationId: string) => {
    if (processingIds.has(invitationId)) return;

    setProcessingIds((prev) => new Set(prev).add(invitationId));

    try {
      await respondToInvitation(invitationId, 'declined');

      // Optimistically update local state
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === invitationId ? { ...inv, status: 'declined', respondedAt: new Date() } : inv,
        ),
      );

      // Update pending count in user profile
      const pendingCount = await getPendingInvitationsCount(profile!.id);
      await updateUserProfile(profile!.id, { pendingInvitations: pendingCount });

      successToast('Invitation Declined', 'The invitation has been declined.');
    } catch (err) {
      console.error('Error declining invitation:', err);
      errorToast('Failed to decline invitation', 'Please check your connection and try again.');
    } finally {
      setProcessingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(invitationId);
        return newSet;
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-4" />
          <p className="text-i2 font-medium">Loading invitations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-neg/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-bold text-i0 mb-2">Unable to load invitations</h3>
          <p className="text-i2 mb-4">{error}</p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-d60 text-wh rounded-xl font-semibold hover:bg-d70 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <JobInvitations
      invitations={invitations}
      onBack={onBack}
      onAccept={handleAccept}
      onDecline={handleDecline}
      onViewDetails={onViewDetails}
    />
  );
};

export default JobInvitationsWrapper;
