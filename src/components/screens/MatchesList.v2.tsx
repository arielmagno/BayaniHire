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
                Start swiping to match with skilled workers in your area!
              </p>
            </motion.div>
          ) : (
            <div className="px-5 py-3 space-y-3">
              {filteredMatches.map((match, index) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className={cn(
                    'bg-wh rounded-2xl border-2 p-4 transition-all',
                    match.unread > 0
                      ? 'border-d30 shadow-lg'
                      : 'border-line shadow-sm hover:border-d20',
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <button
                      onClick={() => onProfileClick(match.userId)}
                      className="relative flex-shrink-0"
                    >
                      <Avatar src={match.photo} name={match.name} size={56} />
                      {match.availability?.availableNow && (
                        <div className="absolute bottom-0 right-0 w-4 h-4 bg-pos rounded-full border-2 border-wh flex items-center justify-center">
                          <Zap className="w-2.5 h-2.5 text-wh" strokeWidth={3} />
                        </div>
                      )}
                      {match.verified && match.verified >= 2 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-d60 rounded-full border-2 border-wh flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3 text-wh" strokeWidth={3} />
                        </div>
                      )}
                    </button>

                    {/* Content */}
                    <button
                      onClick={() => onMatchClick(match.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      {/* Top row: Name + Time + Pin */}
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <h3 className="font-brand font-bold text-lg text-i0 truncate">
                            {match.name}
                          </h3>
                          {match.isPinned && (
                            <Pin className="w-4 h-4 text-a50 fill-a50 flex-shrink-0" />
                          )}
                        </div>
                        <span className="font-body text-xs text-i3 font-medium flex-shrink-0">
                          {match.lastMessageTime || 'Just now'}
                        </span>
                      </div>

                      {/* Match Quality + Skills */}
                      <div className="flex items-center gap-2 mb-2">
                        {match.matchQuality && match.matchQuality >= 80 && (
                          <div className="bg-g10 border border-g30 rounded-full px-2 py-0.5 flex items-center gap-1">
                            <Star className="w-3 h-3 text-g50 fill-g50" />
                            <span className="font-body font-bold text-xs text-g50">
                              {match.matchQuality}% match
                            </span>
                          </div>
                        )}
                        <span className="font-body font-semibold text-sm text-i2 truncate">
                          {match.skills[0]}
                        </span>
                      </div>

                      {/* Last message */}
                      {match.lastMessage && (
                        <p className="font-body text-base text-i2 line-clamp-1 mb-2">
                          {match.lastMessage}
                        </p>
                      )}

                      {/* Bottom row: Quick info */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {match.rating && (
                          <div className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-g50 fill-g50" />
                            <span className="font-body font-bold text-sm text-i0">
                              {match.rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                        {match.distance && (
                          <div className="flex items-center gap-1 text-i3">
                            <MapPin className="w-3.5 h-3.5" />
                            <span className="font-body text-sm font-medium">{match.distance}</span>
                          </div>
                        )}
                        {match.hourlyRate && (
                          <div className="flex items-center gap-1">
                            <span className="font-brand font-extrabold text-sm text-g50">
                              ₱{match.hourlyRate}
                            </span>
                            <span className="font-body text-xs text-i3">/hr</span>
                          </div>
                        )}
                        {match.availability?.availableNow && (
                          <div className="bg-pos/10 border border-pos/20 rounded-full px-2 py-0.5">
                            <span className="font-body font-bold text-xs text-pos">
                              Available now
                            </span>
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Unread badge */}
                    {match.unread > 0 && (
                      <div className="flex-shrink-0 w-6 h-6 bg-neg rounded-full flex items-center justify-center">
                        <span className="font-body font-bold text-xs text-wh">
                          {match.unread > 9 ? '9+' : match.unread}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions Bar */}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMatchClick(match.id);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 bg-d10 hover:bg-d20 border border-d30 rounded-xl py-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-d60" />
                      <span className="font-body font-bold text-sm text-d60">Chat</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onProfileClick(match.userId);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 bg-i0/5 hover:bg-i0/10 border border-line rounded-xl py-2 transition-colors"
                    >
                      <Eye className="w-4 h-4 text-i1" />
                      <span className="font-body font-bold text-sm text-i1">Portfolio</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // TODO: Open scheduling
                      }}
                      className="flex items-center justify-center gap-2 bg-i0/5 hover:bg-i0/10 border border-line rounded-xl p-2 transition-colors"
                    >
                      <Calendar className="w-4 h-4 text-i1" />
                    </button>
                    {onPinToggle && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPinToggle(match.userId);
                        }}
                        className={cn(
                          'flex items-center justify-center gap-2 border rounded-xl p-2 transition-colors',
                          match.isPinned
                            ? 'bg-a50/10 border-a50/30 hover:bg-a50/20'
                            : 'bg-i0/5 border-line hover:bg-i0/10',
                        )}
                      >
                        <Pin
                          className={cn(
                            'w-4 h-4',
                            match.isPinned ? 'text-a50 fill-a50' : 'text-i1',
                          )}
                        />
                      </button>
                    )}
                  </div>

                  {/* Job Status Badge */}
                  {match.jobStatus && (
                    <div className="mt-3">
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
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
