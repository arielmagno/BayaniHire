/**
 * MatchesList (Grab-style)
 * Message-centric list with recent conversations
 */

import React, { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { GrabTopBar } from '../ui/GrabUI';
import { cn } from '../../lib/utils';

interface Match {
  id: string;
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
}

interface MatchesListProps {
  matches: Match[];
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onNewMessage?: () => void;
}

export const MatchesList: React.FC<MatchesListProps> = ({
  matches,
  onMatchClick,
  onProfileClick,
  onNewMessage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMatches = matches.filter((match) =>
    match.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Separate recent and all matches
  const recentMatches = matches.slice(0, 5);

  return (
    <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col">
      {/* Header */}
      <GrabTopBar
        title="Messages"
        sub="Your active connections"
        right={
          onNewMessage && (
            <button
              onClick={onNewMessage}
              className="w-[38px] h-[38px] rounded-full bg-white border border-[#E2DDD8] flex items-center justify-center"
            >
              <Plus size={18} strokeWidth={2.5} className="text-[#12A898]" />
            </button>
          )
        }
      />

      {/* Search bar */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E2DDD8] flex-shrink-0">
        <div className="flex items-center gap-2 bg-[#F5F2EE] border border-[#E2DDD8] rounded-[12px] px-3.5 py-2.5">
          <Search size={16} strokeWidth={2} className="text-[#7A6E63]" />
          <input
            type="text"
            placeholder="Search messages…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent font-body text-[14px] text-[#1A1209] outline-none placeholder:text-[#B5AFA8]"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        {/* Recent carousel */}
        <div className="px-4 py-3">
          <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2">
            RECENT
          </div>
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {recentMatches.map((match) => (
              <button
                key={match.id}
                onClick={() => onMatchClick(match.id)}
                className="flex flex-col items-center gap-1.5 flex-shrink-0"
              >
                <div className="relative">
                  <Avatar src={match.photo} name={match.name} size={56} />
                  {match.availability?.availableNow && (
                    <div
                      className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border-[2.5px] border-white"
                      style={{ background: '#16A057' }}
                    />
                  )}
                  {match.unread > 0 && (
                    <div
                      className="absolute -top-0.5 -right-1 min-w-[18px] h-[18px] rounded-full border-2 border-white flex items-center justify-center px-1"
                      style={{ background: '#D93025' }}
                    >
                      <span className="font-body font-bold text-[9px] text-white">
                        {match.unread}
                      </span>
                    </div>
                  )}
                </div>
                <span className="font-body font-semibold text-[10.5px] text-[#36291A] max-w-[60px] text-center truncate leading-tight">
                  {match.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* All messages list */}
        <div className="px-4 pb-3">
          <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2">
            ALL MESSAGES
          </div>

          {filteredMatches.map((match) => (
            <div
              key={match.id}
              className={cn(
                'w-full bg-white border-t border-[#E2DDD8] px-4 py-3.5',
                'flex items-center gap-3',
              )}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onProfileClick(match.id);
                }}
                className="relative flex-shrink-0"
              >
                <Avatar src={match.photo} name={match.name} size={50} />
                {match.availability?.availableNow && (
                  <div
                    className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border-[2.5px] border-white"
                    style={{ background: '#16A057' }}
                  />
                )}
              </button>

              <button onClick={() => onMatchClick(match.id)} className="flex-1 min-w-0 text-left">
                <div className="flex justify-between items-start mb-0.5">
                  <span className="font-brand font-bold text-[14.5px] text-[#1A1209] truncate">
                    {match.name}
                  </span>
                  <span className="font-body text-[11.5px] text-[#7A6E63] flex-shrink-0 ml-2">
                    {match.lastMessageTime || 'Just now'}
                  </span>
                </div>

                <div className="font-body font-medium text-[11.5px] text-[#12A898] mb-0.5">
                  {match.skills[0] || 'Worker'}
                </div>

                <div
                  className={cn(
                    'font-body text-[13px] truncate',
                    match.unread > 0
                      ? 'font-semibold text-[#36291A]'
                      : 'font-normal text-[#7A6E63]',
                  )}
                >
                  {match.lastMessage || 'Matched!'}
                </div>
              </button>

              {match.unread > 0 && (
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: '#12A898' }}
                >
                  <span className="font-body font-bold text-[10px] text-white">{match.unread}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
