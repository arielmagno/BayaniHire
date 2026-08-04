/**
 * MatchesList V2 — Kapít conversational list
 *
 * Flat, fully-tappable rows → navigate to chat.
 * Secondary actions (Pin / Archive / Delete) → swipe-to-reveal.
 */

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import {
  MessageCircle,
  Pin,
  Search,
  Sparkles,
  X,
  Archive,
  Trash2,
} from 'lucide-react';
import React, { useRef, useState, useEffect } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SNAPPY } from '../../lib/motion';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, BrandScreenHeader, EmptyPanel } from '../ui';

interface Match {
  id: string;
  userId: string;
  name: string;
  photo: string;
  lastMessage?: string;
  lastMessageTime?: string;
  lastMessageFromMe?: boolean;
  unread: number;
  skills: string[];
  /** Short professional cue: worker skill or client hiring context */
  roleDetail?: string;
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
  activeMode?: 'freelancer' | 'hiring-manager';
  otherModeCount?: number;
  otherModeUnread?: number;
  otherModeLabel?: string;
  showOtherMode?: boolean;
  onToggleOtherMode?: () => void;
  onMatchClick: (matchId: string) => void;
  onProfileClick: (matchId: string) => void;
  onPinToggle?: (matchId: string) => void;
  onArchive?: (matchId: string) => void;
  onDelete?: (matchId: string) => void;
  onStartSwiping?: () => void;
}

type FilterTab = 'active' | 'archived';

/** Unified-inbox category chips (Lahat / Mensahe / Aplikasyon / Booking). */
type CategoryFilter = 'all' | 'message' | 'application' | 'booking';

/**
 * Lightweight classification from the last-message preview (the app writes these
 * system strings itself). Good enough for the fast unified-inbox chips without a
 * schema change; booking/application events already land inside conversations.
 */
function classifyMatch(m: Match): Exclude<CategoryFilter, 'all'> {
  const text = (m.lastMessage || '').toLowerCase();
  if (/booking|check-?in|checked in|booked|scheduled|reschedul/.test(text)) return 'booking';
  if (/applic|applied|invit/.test(text)) return 'application';
  return 'message';
}

const SWIPE_HINT_KEY = 'hh-matches-swipe-hint-dismissed';

/** Strip leading emoji / symbols from system previews (brand: no emoji chrome). */
function sanitizePreview(text: string): string {
  return text
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')
    .replace(/\s+/g, ' ')
    .trim();
}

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
  const isUnread = match.unread > 0;

  const roleDetail = match.roleDetail?.trim() || match.skills[0] || '';
  const messagePreview = match.lastMessage ? sanitizePreview(match.lastMessage) : '';
  const previewText = messagePreview
    ? match.lastMessageFromMe
      ? `You: ${messagePreview}`
      : messagePreview
    : '';
  const fallbackContext = [roleDetail, match.hourlyRate ? formatPHP(match.hourlyRate) + '/hr' : null]
    .filter(Boolean)
    .join(' · ');
  const subLine = previewText || fallbackContext;

  const handleDragEnd = (_event: unknown, info: { offset: { x: number } }) => {
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    const swipeThreshold = SWIPE_THRESHOLD / 2;
    if (info.offset.x < swipeThreshold || x.get() < swipeThreshold) {
      animate(x, SWIPE_THRESHOLD, SPRING_SNAPPY);
    } else {
      animate(x, 0, SPRING_SNAPPY);
    }
  };

  return (
    <div
      ref={constraintsRef}
      className={cn(
        'relative overflow-hidden rounded-[20px] border shadow-sm',
        isUnread ? 'border-d30 bg-d5/50' : 'border-line bg-wh',
      )}
    >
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
            animate(x, 0, SPRING_SNAPPY);
          } else {
            onChat();
          }
        }}
        onDragEnd={handleDragEnd}
        aria-label={
          isUnread
            ? `${match.name}, ${match.unread} unread`
            : `${match.name}, read`
        }
        className={cn(
          'relative z-0 flex w-full items-center gap-3 px-3.5 py-3 text-left',
          'transition-colors active:bg-d5',
          isUnread ? 'bg-d5/40' : 'bg-wh',
        )}
      >
        {/* Status accent — Dagat for unread, job status color otherwise */}
        <div
          className={cn(
            'absolute bottom-3 left-0 top-3 w-1 rounded-r-full',
            isUnread ? 'bg-d60' : jobRibbon || 'bg-transparent',
          )}
          aria-hidden
        />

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
            size={46}
            online={match.availability?.availableNow}
            verified={(match.verified ?? 0) >= 2}
          />
          {isUnread ? (
            <span
              className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-wh bg-d60"
              aria-hidden
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  'truncate font-brand text-[16px] tracking-tight',
                  isUnread ? 'font-extrabold text-d90' : 'font-bold text-i0',
                )}
              >
                {match.name}
              </span>
              {match.isPinned && (
                <Pin className="h-3 w-3 flex-shrink-0 fill-d60 text-d60" aria-hidden />
              )}
              {match.jobStatus && (
                <span
                  className={cn(
                    'flex-shrink-0 rounded-full px-1.5 py-0.5 font-body text-[10px] font-bold text-wh',
                    JOB_STATUS_RIBBON[match.jobStatus],
                  )}
                >
                  {JOB_STATUS_LABEL[match.jobStatus]}
                </span>
              )}
            </div>
            <span
              className={cn(
                'flex-shrink-0 font-body text-xs tabular-nums',
                isUnread ? 'font-bold text-d60' : 'text-i3',
              )}
            >
              {match.lastMessageTime || ''}
            </span>
          </div>

          {roleDetail ? (
            <p
              className={cn(
                'mt-0.5 truncate font-body text-[12px] font-semibold',
                isUnread ? 'text-d70' : 'text-d60',
              )}
            >
              {roleDetail}
            </p>
          ) : null}

          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p
              className={cn(
                'min-w-0 flex-1 truncate font-body text-sm',
                isUnread ? 'font-bold text-i0' : 'font-normal text-i3',
              )}
            >
              {subLine || (isUnread ? 'New message' : 'No messages yet')}
            </p>

            {isUnread ? (
              <span className="flex h-5 min-w-[20px] flex-shrink-0 items-center justify-center gap-1 rounded-full bg-d60 px-1.5">
                <span className="font-body text-[10px] font-extrabold leading-none text-wh">
                  {match.unread > 9 ? '9+' : match.unread}
                </span>
              </span>
            ) : (
              <span className="flex-shrink-0 rounded-full border border-line bg-bg px-1.5 py-0.5 font-body text-[10px] font-semibold text-i3">
                Read
              </span>
            )}
          </div>
        </div>
      </motion.button>

      <motion.div
        style={{ opacity: actionOpacity }}
        className={cn(
          'absolute inset-y-0 right-0 z-10 flex w-[156px] items-center justify-end gap-1.5 pr-3',
          isRevealed ? 'pointer-events-auto' : 'pointer-events-none',
        )}
      >
        {onPin && (
          <button
            type="button"
            aria-label={match.isPinned ? 'Unpin' : 'Pin'}
            onClick={(e) => {
              e.stopPropagation();
              onPin();
              animate(x, 0, SPRING_SNAPPY);
            }}
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-xl border transition-colors active:scale-95',
              match.isPinned ? 'border-d30 bg-d10' : 'border-line bg-bg',
            )}
          >
            <Pin
              className={cn('h-5 w-5', match.isPinned ? 'fill-d60 text-d60' : 'text-i1')}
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
              animate(x, 0, SPRING_SNAPPY);
            }}
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-xl border transition-colors active:scale-95',
              match.isArchived
                ? 'border-d30 bg-d10 text-d60'
                : 'border-line bg-bg text-i1',
            )}
          >
            <Archive className="h-5 w-5" />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            aria-label="Delete"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
              animate(x, 0, SPRING_SNAPPY);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-neg/30 bg-neg-bg transition-colors active:scale-95 hover:bg-neg/10"
          >
            <Trash2 className="h-5 w-5 text-neg" />
          </button>
        )}
      </motion.div>
    </div>
  );
};

export const MatchesListV2: React.FC<MatchesListV2Props> = ({
  matches,
  activeMode = 'freelancer',
  otherModeCount = 0,
  otherModeUnread = 0,
  otherModeLabel = 'Other chats',
  showOtherMode = false,
  onToggleOtherMode,
  onMatchClick,
  onProfileClick,
  onPinToggle,
  onArchive,
  onDelete,
  onStartSwiping,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('active');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [showSwipeHint, setShowSwipeHint] = useState(false);

  useEffect(() => {
    try {
      setShowSwipeHint(localStorage.getItem(SWIPE_HINT_KEY) !== '1');
    } catch {
      setShowSwipeHint(true);
    }
  }, []);

  const dismissSwipeHint = () => {
    setShowSwipeHint(false);
    try {
      localStorage.setItem(SWIPE_HINT_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const filteredMatches = matches
    .filter((m) => {
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q)) ||
        (m.roleDetail?.toLowerCase().includes(q) ?? false)
      );
    })
    .filter((m) => {
      if (activeTab === 'archived') return m.isArchived;
      return !m.isArchived;
    })
    .filter((m) => categoryFilter === 'all' || classifyMatch(m) === categoryFilter)
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return 0;
    });

  const activeCount = matches.filter(
    (m) => !m.isArchived && (m.unread > 0 || m.isPinned),
  ).length;
  const totalCount = matches.filter((m) => !m.isArchived).length;

  // Category counts within the current Active/Archived tab (for the chips).
  const categoryCounts = matches
    .filter((m) => (activeTab === 'archived' ? m.isArchived : !m.isArchived))
    .reduce(
      (acc, m) => {
        acc[classifyMatch(m)] += 1;
        return acc;
      },
      { message: 0, application: 0, booking: 0 } as Record<
        Exclude<CategoryFilter, 'all'>,
        number
      >,
    );

  const categoryChips: { id: CategoryFilter; label: string; count: number }[] = [
    { id: 'all', label: t('inbox.filterAll'), count: totalCount },
    { id: 'message', label: t('inbox.filterMessages'), count: categoryCounts.message },
    { id: 'application', label: t('inbox.filterApplications'), count: categoryCounts.application },
    { id: 'booking', label: t('inbox.filterBookings'), count: categoryCounts.booking },
  ];

  return (
    <div
      data-presence="operational"
      data-tour="messages-list"
      className="absolute inset-0 flex min-h-0 flex-col bg-bg font-body"
    >
      <BrandScreenHeader
        subtitle={
          activeMode === 'hiring-manager'
            ? `${totalCount} worker chat${totalCount === 1 ? '' : 's'} · Hire and schedule here`
            : `${totalCount} client chat${totalCount === 1 ? '' : 's'} · Chat and schedule here`
        }
        right={
          activeCount > 0 ? (
            <div className="flex items-center gap-1.5 rounded-full border border-d10 bg-d5 px-3 py-1">
              <Sparkles className="h-4 w-4 text-d60" aria-hidden />
              <span className="font-body text-sm font-bold text-d60">{activeCount}</span>
            </div>
          ) : undefined
        }
      />

      <div className="flex-shrink-0 border-b border-line bg-wh px-5 py-3">
        <div
          className="flex gap-1 rounded-2xl bg-bg p-1"
          role="tablist"
          aria-label="Conversation filters"
        >
          {(['active', 'archived'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'min-h-11 flex-1 rounded-xl font-body text-sm font-bold transition-all duration-150 active:scale-[0.98]',
                activeTab === tab
                  ? 'bg-d60 text-wh shadow-sm'
                  : 'bg-transparent text-i2 hover:text-i0',
              )}
            >
              {tab === 'active' ? 'Active' : 'Archived'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-shrink-0 border-b border-line bg-wh px-4 py-2.5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-bg px-4 py-2.5 transition-all focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10">
          <Search size={16} strokeWidth={2.5} className="flex-shrink-0 text-i3" aria-hidden />
          <input
            type="search"
            placeholder="Search by name or skill..."
            value={searchQuery}
            autoCorrect="off"
            autoCapitalize="none"
            enterKeyHint="search"
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent font-body text-i0 outline-none placeholder:text-i3"
            style={{ fontSize: '16px' }}
            aria-label="Search conversations"
          />
          <AnimatePresence>
            {searchQuery && (
              <motion.button
                type="button"
                aria-label="Clear search"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.12 }}
                onClick={() => setSearchQuery('')}
                className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-i3/30"
              >
                <X className="h-3 w-3 text-i1" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Unified-inbox category chips */}
      <div className="flex-shrink-0 border-b border-line bg-wh px-4 py-2">
        <div
          className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Inbox category filters"
        >
          {categoryChips.map((chip) => {
            const active = categoryFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(chip.id)}
                className={cn(
                  'flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-body text-[13px] font-bold transition-colors active:scale-[0.97]',
                  active
                    ? 'border-d60 bg-d60 text-wh'
                    : 'border-line bg-bg text-i1 hover:bg-d5',
                )}
              >
                {chip.label}
                {chip.count > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 text-[11px] font-extrabold',
                      active ? 'bg-wh/25 text-wh' : 'bg-d5 text-d70',
                    )}
                  >
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {showSwipeHint && filteredMatches.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex-shrink-0 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-5 pb-0.5 pt-2">
              <p className="font-body text-[11px] text-i3">Swipe left for pin, archive, or delete</p>
              <button
                type="button"
                onClick={dismissSwipeHint}
                className="min-h-8 rounded-lg px-2 font-body text-[11px] font-semibold text-d60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                Got it
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {otherModeCount > 0 && onToggleOtherMode ? (
        <div className="flex-shrink-0 px-4 pb-1 pt-2">
          <button
            type="button"
            onClick={onToggleOtherMode}
            className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-line bg-wh px-3.5 py-2 text-left transition-colors active:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
          >
            <span className="font-body text-sm text-i1">
              {showOtherMode ? 'Hide' : 'Show'} {otherModeCount} {otherModeLabel.toLowerCase()}
            </span>
            {otherModeUnread > 0 && !showOtherMode ? (
              <span className="rounded-full bg-a50 px-2 py-0.5 font-body text-[11px] font-bold text-wh">
                {otherModeUnread > 9 ? '9+' : otherModeUnread} new
              </span>
            ) : (
              <span className="font-body text-xs font-semibold text-d60">
                {showOtherMode ? 'Hide' : 'View'}
              </span>
            )}
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto pb-nav">
        <AnimatePresence mode="popLayout">
          {filteredMatches.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex h-full flex-col items-center justify-center px-5 pb-12 pt-10"
            >
              <EmptyPanel
                icon={MessageCircle}
                title={t('empty.matchesTitle')}
                description={t('empty.matchesDesc')}
                actionLabel={onStartSwiping ? t('empty.matchesCta') : undefined}
                onAction={onStartSwiping}
                actionVariant="secondary"
                tip={
                  <div className="w-full rounded-[20px] border border-line bg-bg p-4">
                    <h4 className="mb-2 flex items-center gap-1.5 font-brand text-sm font-bold text-i0">
                      <Sparkles className="h-4 w-4 text-d60" aria-hidden />
                      {t('empty.matchesTipTitle')}
                    </h4>
                    <ol className="list-inside list-decimal space-y-2 font-body text-xs text-i2">
                      <li>{t('empty.matchesTip1')}</li>
                      <li>{t('empty.matchesTip2')}</li>
                      <li>{t('empty.matchesTip3')}</li>
                    </ol>
                  </div>
                }
              />
            </motion.div>
          ) : (
            <motion.div key="list" className="space-y-1 px-4 py-2">
              {(() => {
                const unreadRows = filteredMatches.filter((m) => m.unread > 0);
                const readRows = filteredMatches.filter((m) => m.unread === 0);
                const sections: Array<{ key: string; label: string; rows: typeof filteredMatches }> =
                  [];
                if (unreadRows.length > 0) {
                  sections.push({ key: 'unread', label: 'Unread', rows: unreadRows });
                }
                if (readRows.length > 0) {
                  sections.push({
                    key: 'read',
                    label: unreadRows.length > 0 ? 'Earlier' : 'Messages',
                    rows: readRows,
                  });
                }
                let rowIndex = 0;
                return sections.map((section) => (
                  <div key={section.key} className="space-y-1">
                    <p className="px-1 pb-1 pt-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                      {section.label}
                      {section.key === 'unread' ? ` · ${section.rows.length}` : ''}
                    </p>
                    {section.rows.map((match) => {
                      const i = rowIndex++;
                      return (
                        <motion.div
                          key={match.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -40 }}
                          transition={{
                            delay: Math.min(i, 8) * 0.03,
                            duration: 0.2,
                            ease: 'easeOut',
                          }}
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
                      );
                    })}
                  </div>
                ));
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MatchesListV2;
