import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  Clock,
  MapPin,
  MessageSquare,
  RefreshCw,
  Send,
  User,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getSentInvitations } from '../../lib/invitationAPI';
import { getUserProfile } from '../../lib/userAPI';
import { formatPHP, formatRelativeTime } from '../../lib/utils';
import type { JobInvitation, UserProfile } from '../../types/matching';
import { Badge, Button } from '../ui';

interface SentInvitationsScreenProps {
  hirerId: string;
  onBack: () => void;
  onViewJob?: (jobId: string) => void;
  onMessageFreelancer?: (freelancerId: string) => void;
  onViewFreelancerProfile?: (freelancerId: string) => void;
  onPostJob?: () => void;
  highlightInvitationId?: string | null;
}

type InvitationFilter = 'all' | 'pending' | 'accepted' | 'declined' | 'expired';

function statusBadge(status: JobInvitation['status']) {
  switch (status) {
    case 'pending':
      return (
        <Badge variant="warning" size="sm">
          Pending
        </Badge>
      );
    case 'accepted':
      return (
        <Badge variant="success" size="sm">
          Accepted
        </Badge>
      );
    case 'declined':
      return (
        <Badge variant="error" size="sm">
          Declined
        </Badge>
      );
    case 'expired':
      return <Badge size="sm">Expired</Badge>;
  }
}

export const SentInvitationsScreen: React.FC<SentInvitationsScreenProps> = ({
  hirerId,
  onBack,
  onViewJob,
  onMessageFreelancer,
  onViewFreelancerProfile,
  onPostJob,
  highlightInvitationId,
}) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<InvitationFilter>('all');
  const [invitations, setInvitations] = useState<JobInvitation[]>([]);
  const [freelancerProfiles, setFreelancerProfiles] = useState<Record<string, UserProfile | null>>({});

  const loadInvitations = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);

    try {
      const rows = await getSentInvitations(hirerId);
      setInvitations(rows);

      const uniqueFreelancerIds = [...new Set(rows.map((row) => row.freelancerId))];
      const profiles = await Promise.all(
        uniqueFreelancerIds.map(async (freelancerId) => [freelancerId, await getUserProfile(freelancerId)] as const),
      );
      setFreelancerProfiles(Object.fromEntries(profiles));
    } catch (error) {
      console.error('Failed to load sent invitations:', error);
      setInvitations([]);
      setFreelancerProfiles({});
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadInvitations();
  }, [hirerId]);

  const filteredInvitations = useMemo(() => {
    if (filter === 'all') return invitations;
    return invitations.filter((invitation) => invitation.status === filter);
  }, [filter, invitations]);

  const counts = useMemo(
    () => ({
      total: invitations.length,
      pending: invitations.filter((invitation) => invitation.status === 'pending').length,
      accepted: invitations.filter((invitation) => invitation.status === 'accepted').length,
      declined: invitations.filter((invitation) => invitation.status === 'declined').length,
      expired: invitations.filter((invitation) => invitation.status === 'expired').length,
    }),
    [invitations],
  );

  return (
    <div className="min-h-screen bg-bg pb-24">
      <div className="sticky top-0 z-20 border-b border-line bg-wh/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-bg"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="font-brand text-xl font-extrabold text-i0">Sent Invitations</h1>
            <p className="font-body text-sm text-i2">
              Track which workers are reviewing, accepting, or declining your invites.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadInvitations('refresh')}
            className="flex items-center gap-2 rounded-full border border-line bg-wh px-3 py-2 font-body text-xs font-bold text-i1 transition-colors hover:bg-bg"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 px-5 py-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'Total', value: counts.total, tone: 'from-d60 to-d50 text-wh' },
            { label: 'Pending', value: counts.pending, tone: 'bg-a10 text-a60 border border-a50/20' },
            { label: 'Accepted', value: counts.accepted, tone: 'bg-pos-bg text-pos border border-pos/20' },
            { label: 'Declined', value: counts.declined, tone: 'bg-neg-bg text-neg border border-neg/20' },
          ].map((card) => (
            <div
              key={card.label}
              className={`rounded-3xl px-4 py-4 shadow-sm ${card.tone}`}
            >
              <p className="font-body text-xs font-bold uppercase tracking-[0.18em] opacity-80">
                {card.label}
              </p>
              <p className="mt-2 font-brand text-3xl font-extrabold">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { label: 'All', value: 'all' as const, count: counts.total },
            { label: 'Pending', value: 'pending' as const, count: counts.pending },
            { label: 'Accepted', value: 'accepted' as const, count: counts.accepted },
            { label: 'Declined', value: 'declined' as const, count: counts.declined },
            { label: 'Expired', value: 'expired' as const, count: counts.expired },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`shrink-0 rounded-full px-4 py-2 font-body text-sm font-bold transition-colors ${
                filter === tab.value
                  ? 'bg-d60 text-wh'
                  : 'border border-line bg-wh text-i2 hover:bg-bg'
              }`}
            >
              {tab.label} {tab.count > 0 ? `(${tab.count})` : ''}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-line bg-wh px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-b-2 border-d60" />
            <p className="font-body text-sm font-semibold text-i2">Loading sent invitations...</p>
          </div>
        ) : filteredInvitations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-wh px-6 py-16 text-center shadow-sm">
            <Send className="mx-auto mb-4 h-14 w-14 text-i3" />
            <h2 className="font-brand text-2xl font-extrabold text-i0">
              {counts.total === 0 ? 'No invitations sent yet' : `No ${filter} invitations`}
            </h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-i2">
              {counts.total === 0
                ? 'Invite workers directly from their profile to keep your hiring process structured.'
                : 'Try another filter to review a different set of invitations.'}
            </p>
            {counts.total === 0 && onPostJob ? (
              <div className="mt-5">
                <Button onClick={onPostJob}>Post a Job</Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredInvitations.map((invitation, index) => {
              const freelancer = freelancerProfiles[invitation.freelancerId] ?? null;
              const freelancerName = freelancer?.name || 'Worker';
              const freelancerPhoto = freelancer?.photoURL;

              return (
                <motion.div
                  key={invitation.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={`rounded-3xl p-5 shadow-sm ${
                    highlightInvitationId === invitation.id
                      ? 'border-2 border-a50/35 bg-a10/35'
                      : 'border border-line bg-wh'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      {freelancerPhoto ? (
                        <img
                          src={freelancerPhoto}
                          alt={freelancerName}
                          className="h-12 w-12 rounded-full border border-line object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-bg text-i2">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewFreelancerProfile?.(invitation.freelancerId)}
                          className="font-brand text-lg font-extrabold text-i0 transition-colors hover:text-d60"
                        >
                          {freelancerName}
                        </button>
                        <p className="font-body text-sm text-i2">
                          Invited to <span className="font-semibold text-i1">{invitation.jobTitle}</span>
                        </p>
                        <p className="mt-1 font-body text-xs text-i3">
                          Sent {formatRelativeTime(invitation.invitedAt)}
                          {invitation.respondedAt
                            ? ` • Responded ${formatRelativeTime(invitation.respondedAt)}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    {statusBadge(invitation.status)}
                  </div>

                  <div className="mt-4 grid gap-3 rounded-2xl bg-bg p-4 md:grid-cols-3">
                    <div className="flex items-start gap-2">
                      <Briefcase className="mt-0.5 h-4 w-4 text-d60" />
                      <div>
                        <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">Budget</p>
                        <p className="font-body text-sm font-semibold text-i1">
                          {formatPHP(invitation.budget.min)}
                          {invitation.budget.max !== invitation.budget.min
                            ? ` - ${formatPHP(invitation.budget.max)}`
                            : ''}
                          <span className="ml-1 text-i3">/ {invitation.budget.type}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 text-d60" />
                      <div>
                        <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">Location</p>
                        <p className="font-body text-sm font-semibold text-i1">
                          {invitation.location.city || invitation.location.address || 'To be confirmed'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-4 w-4 text-d60" />
                      <div>
                        <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">Timing</p>
                        <p className="font-body text-sm font-semibold text-i1">
                          {invitation.startDate
                            ? new Date(invitation.startDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : invitation.duration || 'Open schedule'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {invitation.message ? (
                    <div className="mt-4 rounded-2xl border border-line bg-wh px-4 py-3">
                      <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                        Your note
                      </p>
                      <p className="mt-1 font-body text-sm italic text-i1">"{invitation.message}"</p>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {onViewJob ? (
                      <Button size="sm" variant="outline" onClick={() => onViewJob(invitation.jobId)}>
                        View Job
                      </Button>
                    ) : null}

                    {onViewFreelancerProfile ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onViewFreelancerProfile(invitation.freelancerId)}
                      >
                        View Worker
                      </Button>
                    ) : null}

                    {invitation.status === 'accepted' && onMessageFreelancer ? (
                      <Button
                        size="sm"
                        onClick={() => onMessageFreelancer(invitation.freelancerId)}
                        icon={<MessageSquare className="h-4 w-4" />}
                      >
                        Message Worker
                      </Button>
                    ) : null}

                    {invitation.status === 'pending' ? (
                      <div className="inline-flex items-center gap-2 rounded-full bg-a10 px-3 py-2 font-body text-xs font-bold text-a60">
                        <Clock className="h-3.5 w-3.5" />
                        Awaiting worker response
                      </div>
                    ) : null}

                    {invitation.status === 'accepted' ? (
                      <div className="inline-flex items-center gap-2 rounded-full bg-pos-bg px-3 py-2 font-body text-xs font-bold text-pos">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Ready to coordinate
                      </div>
                    ) : null}

                    {invitation.status === 'declined' ? (
                      <div className="inline-flex items-center gap-2 rounded-full bg-neg-bg px-3 py-2 font-body text-xs font-bold text-neg">
                        <XCircle className="h-3.5 w-3.5" />
                        Worker declined
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SentInvitationsScreen;
