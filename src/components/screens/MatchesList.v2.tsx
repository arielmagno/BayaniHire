/**
 * MatchesList V2 - Community Job Board Edition
 *
 * Features:
 * - Active/All/Archived filters
 * - Match quality scores
 * - Quick actions on cards
 * - Smart status indicators
 * - Portfolio update notifications
 * - Pin functionality
 * - Availability badges
 * - Job-specific badges (Urgent, Ongoing, Completed)
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  MapPin,
  MessageCircle,
  Pin,
  Search,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { GrabTopBar } from '../ui/GrabUI';

interface Match {
  id: string; // conversationId for navigation
  userId: string; // otherUserId for profile viewing
  name: string;
  photo: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unread: number;
  matchedAt: string;
  skills: string[];
  rating?: number;
  distance?: string;
  availability?: { availableNow: boolean };
  verified?: number;
  isPinned?: boolean;
  jobStatus?: 'urgent' | 'ongoing' | 'completed';
  matchQuality?: number; // 0-100
  portfolioUpdatedAt?: string;
  hourlyRate?: number;
}

interface MatchesListV2Props {
  matches: Match[];
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onPinToggle?: (matchId: string) => void;
  onArchive?: (matchId: string) => void;
}

type FilterTab = 'active' | 'all' | 'archived';

export const MatchesListV2: React.FC<MatchesListV2Props> = ({
  matches,
  onMatchClick,
  onProfileClick,
  onPinToggle,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter matches
  const filteredMatches = matches
    .filter((match) => match.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((match) => {
      if (activeTab === 'active') return match.unread > 0 || match.isPinned;
      if (activeTab === 'archived') return false; // TODO: Add archived flag
      return true;
    })
    .sort((a, b) => {
      // Pinned first
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      // Then by unread
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return 0;
    });

  const activeCount = matches.filter((m) => m.unread > 0 || m.isPinned).length;

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
      {/* Header */}
      <GrabTopBar
        title="Mensahe"
        sub={`${matches.length} active connections`}
        right={
          <div className="flex items-center gap-2">
            {/* New match indicator */}
            {activeCount > 0 && (
              <div className="bg-pos/10 border border-pos/20 rounded-full px-3 py-1 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-pos" />
                <span className="font-body font-bold text-sm text-pos">{activeCount}</span>
              </div>
            )}
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="px-5 py-3 bg-wh border-b border-line flex-shrink-0">
        <div className="flex items-center gap-2">
          {(['active', 'all', 'archived'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-1 py-2.5 rounded-xl font-body font-bold text-sm transition-all',
                activeTab === tab
                  ? 'bg-d60 text-wh shadow-md scale-105'
                  : 'bg-i0/5 text-i2 hover:bg-i0/10',
              )}
            >
              {tab === 'active' && `Active ${activeCount > 0 ? `(${activeCount})` : ''}`}
              {tab === 'all' && 'All'}
              {tab === 'archived' && 'Archived'}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar */}
      <div className="px-5 py-3 bg-wh border-b border-line flex-shrink-0">
        <div className="flex items-center gap-2.5 bg-bg border border-line rounded-2xl px-4 py-3 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10 transition-all">
          <Search size={18} strokeWidth={2.5} className="text-i2" />
          <input
            type="text"
            placeholder="Search by name or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent font-body text-base text-i0 outline-none placeholder:text-i3"
          />
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto pb-20">
        <AnimatePresence>
          {filteredMatches.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center h-full px-6 text-center"
            >
              <div className="w-24 h-24 bg-d10 rounded-full flex items-center justify-center mb-4">
                <MessageCircle className="w-12 h-12 text-d60" />
              </div>
              <h3 className="font-brand font-bold text-xl text-i0 mb-2">No messages yet</h3>
              <p className="font-body text-base text-i2">
                Mag-swipe para humanap ng match — makikita ang usapan dito pag nagkatugma na.
              </p>
            </motion.div>
          ) : (
            <div className="px-3 py-1 space-y-1">
              {filteredMatches.map((match, index) => {
                const expanded = expandedId === match.id;
                return (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className={cn(
                    'bg-wh rounded-xl border transition-all',
                    match.unread > 0
                      ? 'border-d30 shadow-md'
                      : 'border-line shadow-sm hover:border-d20',
                  )}
                >
                  <div className="flex items-center gap-2 py-2 px-3">
                    <button
                      type="button"
                      onClick={() => onProfileClick(match.userId)}
                      className="relative flex-shrink-0"
                    >
                      <Avatar src={match.photo} name={match.name} size={44} />
                      {match.availability?.availableNow && (
                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-pos rounded-full border-2 border-wh flex items-center justify-center">
                          <Zap className="w-2 h-2 text-wh" strokeWidth={3} />
                        </div>
                      )}
                      {match.verified && match.verified >= 2 && (
                        <div className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-d60 rounded-full border border-wh flex items-center justify-center">
                          <CheckCircle2 className="w-2.5 h-2.5 text-wh" strokeWidth={3} />
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onMatchClick(match.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <h3 className="font-brand font-bold text-base text-i0 truncate">
                            {match.name}
                          </h3>
                          {match.isPinned && (
                            <Pin className="w-3.5 h-3.5 text-a50 fill-a50 flex-shrink-0" />
                          )}
                        </div>
                        <span className="font-body text-[11px] text-i3 font-medium flex-shrink-0 tabular-nums">
                          {match.lastMessageTime || 'Just now'}
                        </span>
                      </div>
                      {match.lastMessage ? (
                        <p className="font-body text-[13px] text-i2 line-clamp-1 mt-0.5">
                          {match.lastMessage}
                        </p>
                      ) : null}
                    </button>

                    {match.unread > 0 ? (
                      <div className="flex-shrink-0 min-w-[22px] h-[22px] bg-neg rounded-full flex items-center justify-center px-1">
                        <span className="font-body font-bold text-[10px] text-wh">
                          {match.unread > 9 ? '9+' : match.unread}
                        </span>
                      </div>
                    ) : null}

                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={expanded ? 'Itago ang detalye' : 'Palawakin ang detalye'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedId((cur) => (cur === match.id ? null : match.id));
                      }}
                      className="flex-shrink-0 p-1 rounded-lg hover:bg-d10 text-i2"
                    >
                      {expanded ? (
                        <ChevronUp className="w-5 h-5" strokeWidth={2} />
                      ) : (
                        <ChevronDown className="w-5 h-5" strokeWidth={2} />
                      )}
                    </button>
                  </div>

                  {expanded ? (
                    <>
                      <div className="px-3 pb-2 flex flex-wrap gap-2 text-[11px] text-i2 border-t border-line pt-2">
                        {match.matchQuality != null && match.matchQuality >= 80 ? (
                          <span className="inline-flex items-center gap-0.5 bg-g10 border border-g30 rounded-full px-2 py-0.5 font-bold text-g50">
                            <Star className="w-3 h-3 fill-g50 text-g50" />
                            {match.matchQuality}% fit
                          </span>
                        ) : null}
                        {match.skills[0] ? (
                          <span className="font-semibold text-i1">{match.skills[0]}</span>
                        ) : null}
                        {match.rating != null ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-g50 text-g50" />
                            {match.rating.toFixed(1)}
                          </span>
                        ) : null}
                        {match.distance ? (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3" />
                            {match.distance}
                          </span>
                        ) : null}
                        {match.hourlyRate != null ? (
                          <span className="font-brand font-extrabold text-g50">₱{match.hourlyRate}/hr</span>
                        ) : null}
                        {match.availability?.availableNow ? (
                          <span className="bg-pos/10 text-pos font-bold rounded-full px-2 py-0.5">
                            Available now
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2 px-3 pb-2.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMatchClick(match.id);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-d10 hover:bg-d20 border border-d30 rounded-lg py-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-d60" />
                      <span className="font-body font-bold text-xs text-d60">Chat</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onProfileClick(match.userId);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-i0/5 hover:bg-i0/10 border border-line rounded-lg py-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-i1" />
                      <span className="font-body font-bold text-xs text-i1">Tingnan</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // TODO: Open scheduling
                      }}
                      className="flex items-center justify-center border border-line rounded-lg p-1.5 transition-colors bg-i0/5 hover:bg-i0/10"
                    >
                      <Calendar className="w-3.5 h-3.5 text-i1" />
                    </button>
                    {onPinToggle && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPinToggle(match.userId);
                        }}
                        className={cn(
                          'flex items-center justify-center border rounded-lg p-1.5 transition-colors',
                          match.isPinned
                            ? 'bg-a50/10 border-a50/30 hover:bg-a50/20'
                            : 'bg-i0/5 border-line hover:bg-i0/10',
                        )}
                      >
                        <Pin
                          className={cn(
                            'w-3.5 h-3.5',
                            match.isPinned ? 'text-a50 fill-a50' : 'text-i1',
                          )}
                        />
                      </button>
                    )}
                      </div>
                    </>
                  ) : null}

                  {/* Job Status Badge */}
                  {match.jobStatus && (
                    <div className="px-3 pb-2">
                      {match.jobStatus === 'urgent' && (
                        <div className="bg-neg/10 border border-neg/30 rounded-lg px-3 py-2 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-neg" />
                          <span className="font-body font-bold text-sm text-neg">Urgent Job</span>
                        </div>
                      )}
                      {match.jobStatus === 'ongoing' && (
                        <div className="bg-a50/10 border border-a50/30 rounded-lg px-3 py-2 flex items-center gap-2">
                          <Clock className="w-4 h-4 text-a50" />
                          <span className="font-body font-bold text-sm text-a50">Job Ongoing</span>
                        </div>
                      )}
                      {match.jobStatus === 'completed' && (
                        <div className="bg-pos/10 border border-pos/30 rounded-lg px-3 py-2 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-pos" />
                          <span className="font-body font-bold text-sm text-pos">
                            Job Completed - Leave a review!
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Portfolio Update Notification */}
                  {match.portfolioUpdatedAt && (
                    <div className="mt-3 bg-d10 border border-d30 rounded-lg px-3 py-2 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-d60" />
                      <span className="font-body font-semibold text-sm text-d60">
                        Updated portfolio {match.portfolioUpdatedAt}
                      </span>
                    </div>
                  )}
                </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
