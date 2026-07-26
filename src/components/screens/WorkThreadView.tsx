/**
 * Work Thread View Component
 * Displays operational work thread timeline with check-in evidence and progress updates
 */

import { formatDistance } from 'date-fns';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Shield,
} from 'lucide-react';
import { type FC, useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { subscribeToWorkThread, subscribeToWorkThreadEvents } from '../../lib/workThreadAPI';
import type { UserProfile } from '../../types/matching';
import type { WorkThread, WorkThreadEvent } from '../../types/workThread';
import { Avatar } from '../ui/Avatar';
import { LogoBadge } from '../ui/Logo';

interface WorkThreadViewProps {
  workThreadId: string;
  currentUserId: string;
  clientProfile: UserProfile;
  workerProfile: UserProfile;
  onBack: () => void;
  onAddUpdate?: () => void;
}

export const WorkThreadView: FC<WorkThreadViewProps> = ({
  workThreadId,
  currentUserId,
  clientProfile,
  workerProfile,
  onBack,
  onAddUpdate,
}) => {
  const [workThread, setWorkThread] = useState<WorkThread | null>(null);
  const [events, setEvents] = useState<WorkThreadEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const isClient = currentUserId === clientProfile.id;
  const otherProfile = isClient ? workerProfile : clientProfile;

  useEffect(() => {
    setLoading(true);

    // Subscribe to work thread
    const unsubThread = subscribeToWorkThread(workThreadId, (thread) => {
      setWorkThread(thread);
      setLoading(false);
    });

    // Subscribe to work thread events
    const unsubEvents = subscribeToWorkThreadEvents(workThreadId, (eventList) => {
      setEvents(eventList);
    });

    return () => {
      unsubThread();
      unsubEvents();
    };
  }, [workThreadId]);

  const formatEventTime = (timestamp: any): string => {
    const date = timestamp?.toDate?.() || new Date(timestamp);
    return formatDistance(date, new Date(), { addSuffix: true });
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'thread_created':
        return <MessageSquare size={16} className="text-d60" />;
      case 'check_in_verified':
        return <Shield size={16} className="text-pos" />;
      case 'work_started':
        return <CheckCircle2 size={16} className="text-pos" />;
      case 'progress_update':
        return <Clock size={16} className="text-d60" />;
      case 'work_completed':
        return <CheckCircle2 size={16} className="text-pos" />;
      default:
        return <Clock size={16} className="text-i2" />;
    }
  };

  const getEventColor = (eventType: string): string => {
    switch (eventType) {
      case 'check_in_verified':
      case 'work_started':
      case 'work_completed':
        return 'bg-pos/10 border-pos/20';
      case 'issue_reported':
      case 'check_in_failed':
        return 'bg-neg/10 border-neg/20';
      default:
        return 'bg-d60/10 border-d60/20';
    }
  };

  if (loading) {
    return (
      <div data-presence="focused" className="flex-1 flex items-center justify-center bg-wh">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-d60" />
      </div>
    );
  }

  if (!workThread) {
    return (
      <div data-presence="focused" className="flex-1 flex items-center justify-center bg-wh">
        <p className="font-body text-i2">Work thread not found</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      data-presence="focused"
      className="absolute inset-0 bg-wh flex flex-col font-body text-i0"
    >
      {/* Header */}
      <div className="bg-d60 px-4 pt-14 pb-4">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={onBack}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-wh/25 bg-wh/15 transition-colors hover:bg-wh/20 focus-visible:ring-2 focus-visible:ring-wh focus-visible:ring-offset-2 focus-visible:ring-offset-d60"
            aria-label="Back"
          >
            <ArrowLeft size={18} className="text-wh" strokeWidth={2} />
          </button>
          <LogoBadge size={28} variant="white" />
          <div className="flex-1">
            <h1 className="font-brand font-bold text-wh text-[18px] leading-tight">
              Work Thread
            </h1>
            <p className="font-body text-wh/70 text-xs mt-0.5">
              {workThread.status === 'active' ? 'Active work' : 'Completed'}
            </p>
          </div>
          <div
            className={cn(
              'px-3 py-1 rounded-full font-body font-bold text-[11px]',
              workThread.status === 'active' ? 'bg-pos text-wh' : 'bg-wh/20 text-wh',
            )}
          >
            {workThread.status.toUpperCase()}
          </div>
        </div>

        {/* Participants */}
        <div className="bg-wh/10 border border-wh/15 rounded-modal px-4 py-3 flex items-center gap-3">
          <Avatar
            src={otherProfile.photoURL}
            initials={otherProfile.initials}
            accentColor={otherProfile.accentColor || 'var(--color-d60)'}
            size={44}
          />
          <div className="flex-1">
            <p className="font-brand font-bold text-wh text-[15px]">{otherProfile.name}</p>
            <p className="font-body text-d30 text-[12px] mt-0.5">
              {workThread.jobTitle || 'Work in progress'}
            </p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="space-y-4">
          {events.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn('rounded-card border p-4', getEventColor(event.type))}
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-wh border border-line flex items-center justify-center flex-shrink-0">
                  {getEventIcon(event.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="font-brand font-bold text-i0 text-[14px]">
                      {event.text || event.type.replace(/_/g, ' ')}
                    </p>
                    <span className="font-body text-[11px] text-i2 whitespace-nowrap">
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>

                  {/* Check-in Evidence */}
                  {event.metadata?.checkInEvidence && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center gap-2 text-[12px] text-i2">
                        <Shield size={14} />
                        <span className="font-body">
                          Verified via {event.metadata.checkInEvidence.method.toUpperCase()}
                        </span>
                      </div>
                      {event.metadata.checkInEvidence.location && (
                        <div className="flex items-center gap-2 text-[12px] text-i2">
                          <MapPin size={14} />
                          <span className="font-body">
                            Location: {event.metadata.checkInEvidence.location.lat.toFixed(4)},
                            {event.metadata.checkInEvidence.location.lng.toFixed(4)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Progress Update */}
                  {event.metadata?.progressUpdate && (
                    <div className="mt-2 space-y-2">
                      {event.metadata.progressUpdate.text && (
                        <p className="font-body text-[13px] text-i1">
                          {event.metadata.progressUpdate.text}
                        </p>
                      )}
                      {event.metadata.progressUpdate.photoURLs &&
                        event.metadata.progressUpdate.photoURLs.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {event.metadata.progressUpdate.photoURLs.map((url, i) => (
                              <img
                                key={i}
                                src={url}
                                alt="Progress"
                                className="w-20 h-20 object-cover rounded-lg"
                              />
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {events.length === 0 && (
          <div className="text-center py-12">
            <Clock size={48} className="text-i3 mx-auto mb-3" />
            <p className="font-body text-i2 text-[14px]">No events yet</p>
          </div>
        )}
      </div>

      {/* Action Bar (if work is active) */}
      {workThread.status === 'active' && onAddUpdate && (
        <div className="border-t border-line p-4 bg-wh">
          <button
            onClick={onAddUpdate}
            className="w-full min-h-[44px] bg-a50 text-wh font-brand font-bold text-[15px]
                       py-3 rounded-2xl hover:bg-a60 transition-colors active:scale-[0.98]
                       flex items-center justify-center gap-2 shadow-apoy"
          >
            <ImageIcon size={18} />
            Add Progress Update
          </button>
        </div>
      )}
    </motion.div>
  );
};
