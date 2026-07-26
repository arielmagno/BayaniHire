import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  RefreshCw,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { formatPHP, formatRelativeTime } from '../../lib/utils';
import { JobInvitation } from '../../types/matching';
import { Badge, Button, EmptyPanel, ErrorPanel } from '../ui';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';

interface JobInvitationsProps {
  invitations: JobInvitation[];
  onBack: () => void;
  onAccept: (invitationId: string) => void;
  onDecline: (invitationId: string) => void;
  onViewDetails: (invitationId: string) => void;
  highlightInvitationId?: string | null;
  loading?: boolean;
  loadError?: boolean;
  onRetry?: () => void;
}

export const JobInvitations: React.FC<JobInvitationsProps> = ({
  invitations,
  onBack,
  onAccept,
  onDecline,
  onViewDetails,
  highlightInvitationId,
  loading = false,
  loadError = false,
  onRetry,
}) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'declined'>('all');

  const filteredInvitations = invitations.filter((inv) => {
    if (filter === 'all') return true;
    return inv.status === filter;
  });

  const pendingCount = invitations.filter((inv) => inv.status === 'pending').length;

  const getStatusBadge = (status: JobInvitation['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'accepted':
        return <Badge variant="success">Accepted</Badge>;
      case 'declined':
        return <Badge>Declined</Badge>;
      case 'expired':
        return <Badge>Expired</Badge>;
    }
  };

  // Use utility function for consistent time formatting

  return (
    <div data-presence="operational" className="min-h-screen bg-bg pb-32 font-body">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-wh border-b border-line">
        <BrandScreenHeader
          onBack={onBack}
          subtitle={
            pendingCount > 0
              ? `${pendingCount} pending invitation${pendingCount > 1 ? 's' : ''}`
              : 'Job Invitations'
          }
        />
        <div className="px-5 pb-4">
          {/* Filter Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 bg-bg rounded-2xl p-1">
            {[
              { label: 'All', value: 'all' as const },
              { label: 'Pending', value: 'pending' as const, count: pendingCount },
              { label: 'Accepted', value: 'accepted' as const },
              { label: 'Declined', value: 'declined' as const },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilter(tab.value)}
                className={`flex-1 min-h-11 px-4 py-2.5 rounded-xl text-sm font-semibold font-body whitespace-nowrap transition-all ${
                  filter === tab.value ? 'bg-d60 text-wh shadow-sm' : 'text-i2 hover:bg-wh/50'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && ` (${tab.count})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-5">
        {loading ? (
          <div className="py-16 text-center">
            <RefreshCw className="mx-auto mb-4 h-10 w-10 animate-spin text-d60" aria-hidden />
            <p className="font-body font-medium text-i2">{t('inv.loadingLabel')}</p>
          </div>
        ) : loadError ? (
          <ErrorPanel
            title={t('inv.emptyLoadTitle')}
            description={t('inv.emptyLoadDesc')}
            retryLabel={t('inv.retry')}
            onRetry={onRetry}
            compact
          />
        ) : filteredInvitations.length === 0 ? (
          <EmptyPanel
            icon={Briefcase}
            title={t('empty.invitationsTitle')}
            description={t('empty.invitationsDesc')}
            compact
          />
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredInvitations.map((invitation) => (
                <motion.div
                  key={invitation.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className={`rounded-[28px] p-5 shadow-sm transition-shadow border ${
                    highlightInvitationId === invitation.id
                      ? 'bg-a10/40 border-a50/35'
                      : 'bg-wh border-line'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-bg overflow-hidden flex-shrink-0">
                      {invitation.hirerPhoto ? (
                        <img
                          src={invitation.hirerPhoto}
                          alt={invitation.hirerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-i2 font-semibold font-brand">
                          {invitation.hirerName.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-brand font-semibold text-i0 mb-1">{invitation.hirerName}</h3>
                      <p className="text-sm text-i2 mb-2 font-body">invited you to a job</p>
                      <p className="text-xs text-i3 font-body">{formatRelativeTime(invitation.invitedAt)}</p>
                    </div>
                    {getStatusBadge(invitation.status)}
                  </div>

                  {/* Job Details */}
                  <div className="mb-4">
                    <h4 className="font-brand font-bold text-lg text-i0 mb-2">
                      {invitation.jobTitle}
                    </h4>
                    <p className="text-sm text-i2 line-clamp-2 mb-3">{invitation.jobDescription}</p>

                    {/* Skills */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {invitation.skillsRequired.map((skill) => (
                        <Badge key={skill} size="sm" variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    {/* Job Info */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-i2">
                        <MapPin className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">
                          {invitation.location.address ||
                            invitation.location.city ||
                            'Location TBD'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-i2">
                        <Briefcase className="w-4 h-4 flex-shrink-0" />
                        <span className="font-semibold text-d60">
                          {formatPHP(invitation.budget.min)} - {formatPHP(invitation.budget.max)}
                        </span>
                        <span className="text-i3">/ {invitation.budget.type}</span>
                      </div>

                      {invitation.duration && (
                        <div className="flex items-center gap-2 text-sm text-i2">
                          <Clock className="w-4 h-4 flex-shrink-0" />
                          <span>{invitation.duration}</span>
                        </div>
                      )}

                      {invitation.startDate && (
                        <div className="flex items-center gap-2 text-sm text-i2">
                          <Calendar className="w-4 h-4 flex-shrink-0" />
                          <span>
                            Starts{' '}
                            {new Date(invitation.startDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Personal Message */}
                    {invitation.message && (
                      <div className="mt-3 p-3 bg-d5 rounded-xl">
                        <p className="text-sm text-i1 italic">"{invitation.message}"</p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {invitation.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-12"
                        onClick={() => onDecline(invitation.id)}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Decline
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 h-12"
                        onClick={() => onAccept(invitation.id)}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Accept
                      </Button>
                    </div>
                  )}

                  {invitation.status === 'accepted' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => onViewDetails(invitation.id)}
                    >
                      View Job Details
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobInvitations;
