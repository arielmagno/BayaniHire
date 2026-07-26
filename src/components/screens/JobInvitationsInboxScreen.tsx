import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getJobInvitations, respondToInvitation } from '../../lib/invitationAPI';
import type { JobInvitation } from '../../types/matching';
import { useErrorToast, useSuccessToast } from '../ui';
import { JobInvitations } from './JobInvitations';

interface JobInvitationsInboxScreenProps {
  freelancerId: string;
  onBack: () => void;
  onViewJob?: (jobId: string) => void;
  highlightInvitationId?: string | null;
}

export const JobInvitationsInboxScreen: React.FC<JobInvitationsInboxScreenProps> = ({
  freelancerId,
  onBack,
  onViewJob,
  highlightInvitationId,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [invitations, setInvitations] = useState<JobInvitation[]>([]);

  const invitationById = useMemo(
    () => Object.fromEntries(invitations.map((invitation) => [invitation.id, invitation] as const)),
    [invitations],
  );

  const load = useCallback(async () => {
    try {
      const rows = await getJobInvitations(freelancerId);
      setInvitations(rows);
    } catch (error) {
      console.error('Failed to load job invitations:', error);
      errorToast('Hindi ma-load ang invitations', 'Subukan muli.');
      setInvitations([]);
    }
  }, [errorToast, freelancerId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div data-presence="operational" className="min-h-screen bg-bg font-body text-i0">
      <JobInvitations
        invitations={invitations}
        highlightInvitationId={highlightInvitationId}
        onBack={onBack}
        onAccept={async (invitationId) => {
        try {
          await respondToInvitation(invitationId, 'accepted');
          await load();
          successToast('Invitation accepted', 'Makikita na ito ng client sa sent invitations.');
        } catch (error) {
          console.error('Failed to accept invitation:', error);
          errorToast(
            'Hindi ma-accept',
            error instanceof Error ? error.message : 'Subukan muli.',
          );
        }
      }}
        onDecline={async (invitationId) => {
        try {
          await respondToInvitation(invitationId, 'declined');
          await load();
          successToast('Invitation declined', 'Naabisuhan na ang client.');
        } catch (error) {
          console.error('Failed to decline invitation:', error);
          errorToast(
            'Hindi ma-decline',
            error instanceof Error ? error.message : 'Subukan muli.',
          );
        }
      }}
        onViewDetails={(invitationId) => {
        const invitation = invitationById[invitationId];
        if (invitation?.jobId) {
          onViewJob?.(invitation.jobId);
        }
        }}
      />
    </div>
  );
};

export default JobInvitationsInboxScreen;
