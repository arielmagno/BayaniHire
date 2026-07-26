/**
 * MatchesList V2 — 2026 Flat Conversational List
 *
 * Anti-pattern removed: Accordion expansion inside a message list.
 * Correct pattern applied: Flat, fully-tappable rows → navigate to chat.
 *
 * Secondary actions (View Profile, Pin) → swipe-to-reveal (drag gesture).
 * Discovery metadata (match %, skills, rate) → single sub-line under name.
 * Job status → inline left-edge color ribbon on the row itself.
 */

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  MessageCircle,
  Pin,
  Search,
  Sparkles,
  Star,
  X,
  Zap,
  Archive,
  Trash2,
} from 'lucide-react';
import React, { useRef, useState, useEffect } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, BrandScreenHeader } from '../ui';

interface Match {
  id: string;
  userId: string;
  name: string;
  photo: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unread: number;
  skills: string[];
  rating?: number;
  availability?: { availableNow: boolean };
  verified?: number;
  isPinned?: boolean;
  jobStatus?: 'urgent' | 'ongoing' | 'completed';
  reviewCount?: number;
  hourlyRate?: number;
  isArchived?: boolean;
}

interface MatchesListV2Props {
  matches: Match[];
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onPinToggle?: (matchId: string) => void;
  onArchive?: (matchId: string) => void;
  onDelete?: (matchId: string) => void;
}

type FilterTab = 'active' | 'archived';

// ─── Job status left-edge ribbon ─────────────────────────────────────────────
const JOB_STATUS_RIBBON: Record<string, string> = {
  urgent: 'bg-neg',
  ongoing: 'bg-d60',
  completed: 'bg-pos',
};

const JOB_STATUS_LABEL: Record<string, string> = {
  urgent: 'Urgent',
  ongoing: 'Ongoing',
  completed: 'Done',
};

// ─── Swipeable row ────────────────────────────────────────────────────────────
interface SwipeableRowProps {
  match: Match;
  onChat: () => void;
  onProfile: () => void;
  onPin?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
}

const SWIPE_THRESHOLD = -156;

const SwipeableRow: React.FC<SwipeableRowProps> = ({
  match,
  onChat,
  onProfile,
  onPin,
  onArchive,
  onDelete,
}) => {
  const x = useMotionValue(0);
  const actionOpacity = useTransform(x, [-120, -60], [1, 0]);
  const [isRevealed, setIsRevealed] = useState(false);
  const constraintsRef = useRef(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    return x.on('change', (latest) => {
      setIsRevealed(latest < -20);
    });
  }, [x]);

  const jobRibbon = match.jobStatus ? JOB_STATUS_RIBBON[match.jobStatus] : null;

  // Sub-line: contextual snippet — skill + rate, shown only when no last message
  const subLine = match.lastMessage
    ? match.lastMessage
    : [match.skills[0], match.hourlyRate ? formatPHP(match.hourlyRate) + '/hr' : null]
        .filter(Boolean)
        .join(' · ');

  const handleDragEnd = (event: any, info: any) => {
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    const swipeThreshold = SWIPE_THRESHOLD / 2; // -78
    if (info.offset.x < swipeThreshold || x.get() < swipeThreshold) {
      animate(x, SWIPE_THRESHOLD, { type: 'spring', stiffness: 300, damping: 30 });
    } else {
      animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
    }
  };

  return (
    <div ref={constraintsRef} className="relative overflow-hidden rounded-[28px]">
      {/* The row itself — drags left to reveal actions */}
      <motion.button
        type="button"
        drag="x"
        dragConstraints={{ left: SWIPE_THRESHOLD, right: 0 }}
        dragElastic={0.1}
        style={{ x }}
        onDragStart={() => {
          isDraggingRef.current = true;
        }}
        onTap={() => {
          if (isDraggingRef.current) return;
          if (x.get() < -10) {
            animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
          } else {
            onChat();
          }
        }}
        onDragEnd={handleDragEnd}
        className={cn(
          'relative w-full flex items-center gap-3 px-4 py-3.5 bg-wh text-left',
          'border-b border-line active:bg-d5 transition-colors z-0',
        )}
      >
        {/* Left-edge job status ribbon */}
        {jobRibbon && (
          <div
            className={cn(
              'absolute left-0 top-3 bottom-3 w-1 rounded-r-full',
              jobRibbon,
            )}
          />
        )}

        {/* Avatar — tap goes to profile */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`View profile of ${match.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onProfile();
          }}
          onKeyDown={(e) => e.key === 'Enter' && onProfile()}
          className="relative flex-shrink-0 cursor-pointer"
        >
          <Avatar
            src={match.photo}
            name={match.name}
            size={48}
            online={match.availability?.availableNow}
            verified={(match.verified ?? 0) >= 2}
          />
        </div>

        {/* Text content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={cn(
                  'font-brand font-bold text-base truncate',
                  match.unread > 0 ? 'text-i0' : 'text-i0',
                )}
              >
                {match.name}
              </span>
              {match.isPinned && (
                <Pin className="h-3 w-3 flex-shrink-0 fill-d60 text-d60" />
              )}
              {match.jobStatus && (
                <span
                  className={cn(
                    'font-body text-xs font-bold px-1.5 py-0.5 rounded-full text-wh flex-shrink-0',
                    JOB_STATUS_RIBBON[match.jobStatus],
                  )}
                >
                  {JOB_STATUS_LABEL[match.jobStatus]}
                </span>
              )}
            </div>
            <span className="font-body text-xs text-i3 flex-shrink-0 tabular-nums">
              {match.lastMessageTime || 'Now'}
            </span>
          </div>

          {/* Sub-line: last message OR skill context */}
          <div className="flex items-center justify-between mt-0.5 gap-2">
            <p
              className={cn(
                'font-body text-sm truncate flex-1',
                match.unread > 0 ? 'text-i1 font-semibold' : 'text-i3',
              )}
            >
              {subLine || '\u00a0'}
            </p>

            {/* Unread badge */}
            {match.unread > 0 && (
              <span className="flex-shrink-0 min-w-[20px] h-5 bg-d60 rounded-full flex items-center justify-center px-1.5">
                <span className="font-body font-bold text-xs text-wh leading-none">
                  {match.unread > 9 ? '9+' : match.unread}
                </span>
              </span>
            )}

            {/* Real worker rating — only when they actually have reviews */}
            {match.unread === 0 &&
              match.rating != null &&
              match.rating > 0 &&
              (match.reviewCount ?? 0) > 0 && (
                <span className="flex-shrink-0 flex items-center gap-0.5 font-body text-xs font-bold text-g60">
                  <Star className="w-3 h-3 fill-g50 text-g50" />
                  {match.rating.toFixed(1)}
                </span>
              )}
          </div>
        </div>
      </motion.button>

      {/* Swipe-reveal action tray — placed on top (z-10) with pointer-events selection */}
      <motion.div
        style={{ opacity: actionOpacity }}
        className={cn(
          'absolute inset-y-0 right-0 flex items-center gap-1 pr-3 z-10 w-[156px] justify-end',
          isRevealed ? 'pointer-events-auto' : 'pointer-events-none'
        )}
      >
        {onPin && (
          <button
            type="button"
            aria-label={match.isPinned ? 'Unpin' : 'Pin'}
            onClick={(e) => {
              e.stopPropagation();
              onPin();
              animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
            }}
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center transition-colors active:scale-95',
              match.isPinned
                ? 'bg-d10 border border-d30'
                : 'bg-i0/10 border border-line',
            )}
          >
            <Pin
              className={cn('w-5 h-5', match.isPinned ? 'fill-d60 text-d60' : 'text-i1')}
            />
          </button>
        )}
        {onArchive && (
          <button
            type="button"
            aria-label={match.isArchived ? 'Unarchive' : 'Archive'}
            onClick={(e) => {
              e.stopPropagation();
              onArchive();
              animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
            }}
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center transition-colors active:scale-95 border',
              match.isArchived
                ? 'bg-d10 border-d30 text-d60'
                : 'bg-i0/5 border-line text-i1 hover:bg-i0/10'
            )}
          >
            <Archive className="w-5 h-5" />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            aria-label="Delete"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
              animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
            }}
            className="w-12 h-12 rounded-xl bg-neg-bg border border-neg/30 flex items-center justify-center hover:bg-neg/10 transition-colors active:scale-95"
          >
            <Trash2 className="w-5 h-5 text-neg" />
          </button>
        )}
      </motion.div>
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
export const MatchesListV2: React.FC<MatchesListV2Props> = ({
  matches,
  onMatchClick,
  onProfileClick,
  onPinToggle,
  onArchive,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('active');

  const filteredMatches = matches
    .filter((m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())),
    )
    .filter((m) => {
      if (activeTab === 'archived') return m.isArchived;
      return !m.isArchived;
    })
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return 0;
    });

  const activeCount = matches.filter((m) => !m.isArchived && (m.unread > 0 || m.isPinned)).length;
  const totalCount = matches.filter((m) => !m.isArchived).length;

  return (
    <div data-presence="operational" className="absolute inset-0 flex min-h-0 flex-col bg-bg font-body">
      <BrandScreenHeader
        subtitle={`${totalCount} connection${totalCount === 1 ? '' : 's'} · Chat and schedule here`}
        right={
          activeCount > 0 ? (
            <div className="flex items-center gap-1.5 rounded-full border border-d10 bg-d5 px-3 py-1">
              <Sparkles className="h-4 w-4 text-d60" />
              <span className="font-body text-sm font-bold text-d60">{activeCount}</span>
            </div>
          ) : undefined
        }
      />

      {/* Filter tabs */}
      <div className="px-5 py-3 bg-wh border-b border-line flex-shrink-0">
        <div className="flex items-center gap-2">
          {(['active', 'archived'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-1 py-2.5 rounded-xl font-body font-bold text-sm transition-all active:scale-[0.98]',
                activeTab === tab
                  ? 'bg-d60 text-wh shadow-md'
                  : 'bg-i0/5 text-i2 hover:bg-i0/10',
              )}
            >
              {tab === 'active' ? `Active` : 'Archived'}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="px-4 py-2.5 bg-wh border-b border-line flex-shrink-0">
        <div className="flex items-center gap-2.5 bg-bg border border-line rounded-2xl px-4 py-2.5 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10 transition-all">
          <Search size={16} strokeWidth={2.5} className="text-i3 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by name or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent font-body text-sm text-i0 outline-none placeholder:text-i3"
            style={{ fontSize: '16px' }}
          />
          <AnimatePresence>
            {searchQuery && (
              <motion.button
                type="button"
                aria-label="Clear"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.12 }}
                onClick={() => setSearchQuery('')}
                className="w-5 h-5 rounded-full bg-i3/30 flex items-center justify-center flex-shrink-0"
              >
                <X className="w-3 h-3 text-i1" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Swipe hint — shown once */}
      <div className="px-4 pt-2 pb-0 flex-shrink-0">
        <p className="font-body text-[11px] text-i3 text-right">
          ← Swipe left for actions
        </p>
      </div>

      {/* Conversation list */}
      <div className="flex-1 min-h-0 overflow-y-auto pb-nav">
        <AnimatePresence mode="popLayout">
          {filteredMatches.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center h-full px-6 text-center pt-16 pb-12"
            >
              <div className="w-20 h-20 bg-d10 rounded-full flex items-center justify-center mb-4">
                <MessageCircle className="w-10 h-10 text-d60" />
              </div>
              <h3 className="font-brand font-bold text-xl text-i0 mb-2">
                No conversations yet
              </h3>
              <p className="font-body text-base text-i2 leading-relaxed max-w-sm mb-6">
                Once you connect with another member in the community on the Swipe tab, your conversation will start here.
              </p>
              <div className="w-full max-w-xs space-y-3 rounded-[28px] border border-line bg-wh p-5 text-left shadow-sm">
                <h4 className="font-brand font-bold text-sm text-i0 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-d60" />
                  How to match:
                </h4>
                <ol className="font-body text-xs text-i2 space-y-2 list-decimal list-inside">
                  <li>
                    Go to the <strong className="text-i0">Swipe tab</strong> below.
                  </li>
                  <li>
                    Drag right (<strong className="text-pos">CONNECT</strong>) on members you would like to work with.
                  </li>
                  <li>
                    When you both swipe right on each other, it's an instant match! Your conversation opens here.
                  </li>
                </ol>
              </div>
            </motion.div>
          ) : (
            <motion.div key="list" className="divide-y divide-line">
              {filteredMatches.map((match, i) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ delay: i * 0.03, duration: 0.18, ease: 'easeOut' }}
                >
                  <SwipeableRow
                    match={match}
                    onChat={() => onMatchClick(match.id)}
                    onProfile={() => onProfileClick(match.userId)}
                    onPin={onPinToggle ? () => onPinToggle(match.userId) : undefined}
                    onArchive={onArchive ? () => onArchive(match.id) : undefined}
                    onDelete={onDelete ? () => onDelete(match.id) : undefined}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MatchesListV2;
