import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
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
  const { t, language } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [invitations, setInvitations] = useState<JobInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const requestIdRef = useRef(0);

  const invitationById = useMemo(
    () => Object.fromEntries(invitations.map((invitation) => [invitation.id, invitation] as const)),
    [invitations],
  );

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!freelancerId) {
        setInvitations([]);
        setLoading(false);
        setLoadError(false);
        return;
      }

      const requestId = ++requestIdRef.current;
      if (!opts?.silent) setLoading(true);
      setLoadError(false);

      try {
        const rows = await getJobInvitations(freelancerId);
        if (requestId !== requestIdRef.current) return;
        setInvitations(rows);
        setLoadError(false);
      } catch (error) {
        console.error('Failed to load job invitations:', error);
        if (requestId !== requestIdRef.current) return;
        setInvitations([]);
        setLoadError(true);
        errorToast(t('inv.loadFailTitle'), t('inv.loadFailDesc'));
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    // `language` keeps copy in sync without depending on unstable `t` identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t reads from language
    [errorToast, freelancerId, language],
  );

  useEffect(() => {
    void load();
    return () => {
      requestIdRef.current += 1;
    };
  }, [load]);

  return (
    <div data-presence="operational" className="min-h-screen bg-bg font-body text-i0">
      <JobInvitations
        invitations={invitations}
        loading={loading}
        loadError={loadError}
        onRetry={() => void load()}
        highlightInvitationId={highlightInvitationId}
        onBack={onBack}
        onAccept={async (invitationId) => {
          try {
            await respondToInvitation(invitationId, 'accepted');
            await load({ silent: true });
            successToast(t('inv.acceptedTitle'), t('inv.acceptedDesc'));
          } catch (error) {
            console.error('Failed to accept invitation:', error);
            errorToast(
              t('inv.acceptFailTitle'),
              error instanceof Error ? error.message : t('inv.loadFailDesc'),
            );
          }
        }}
        onDecline={async (invitationId) => {
          try {
            await respondToInvitation(invitationId, 'declined');
            await load({ silent: true });
            successToast(t('inv.declinedTitle'), t('inv.declinedDesc'));
          } catch (error) {
            console.error('Failed to decline invitation:', error);
            errorToast(
              t('inv.declineFailTitle'),
              error instanceof Error ? error.message : t('inv.loadFailDesc'),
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
