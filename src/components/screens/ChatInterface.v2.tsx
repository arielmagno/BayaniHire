/**
 * ChatInterface V2 - Community Job Board Edition
 *
 * Features:
 * - Sticky worker preview header
 * - Quick action bar (Portfolio, Schedule, Location, Tip)
 * - Rate negotiation widget
 * - Project brief sharing
 * - Photo gallery
 * - Payment CTA
 * - Safety reminders
 * - Quick reply templates
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  DollarSign,
  Eye,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  MoreVertical,
  Paperclip,
  Pin,
  Plus,
  Send,
  Shield,
  Star,
  Trash2,
  UserMinus,
} from 'lucide-react';
import { Map, Marker } from 'pigeon-maps';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { cn, formatChatTimestamp, formatPHP } from '../../lib/utils';
import type { JobPosting } from '../../types/matching';
import type { Message as CoreMessage, MessageUI } from '../../types/messaging';
import { JobApplicationModal } from '../modals/JobApplicationModal';
import { JobPostSelectionModal } from '../modals/JobPostSelectionModal';
import { UnmatchConfirmationModal } from '../modals/UnmatchConfirmationModal';
import { Avatar } from '../ui/Avatar';
import { JobApplicationCard } from '../ui/JobApplicationCard';
import { JobInvitationCard } from '../ui/JobInvitationCard';
import { JobPostCarousel } from '../ui/JobPostCarousel';
import { PendingApplicationsBanner } from '../ui/PendingApplicationsBanner';
import { PortfolioShareChatCard } from '../ui/PortfolioShareChatCard';
import { RateOfferChatCard } from '../ui/RateOfferChatCard';
import { ApplicationPreviewModal } from '../modals/ApplicationPreviewModal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  ScrollArea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/radix-primitives';
import { BookingChatRequestCard } from './BookingChatRequestCard';

function chatAvatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

interface ChatInterfaceV2Props {
  matchName: string;
  matchPhoto: string;
  matchSkill?: string;
  matchRating?: number;
  matchYearsExp?: number;
  matchHourlyRate?: number;
  matchPortfolioCount?: number;
  messages: MessageUI[];
  /** Open for new work (synced from profile / Firestore) */
  workAvailable?: boolean;
  /** App session presence (separate from work availability) */
  presenceOnline?: boolean;
  verified?: number;
  /** Enables interactive booking requests in-thread (Firestore booking card). */
  currentUserId?: string;
  /** Current user's account type for message presets */
  currentUserAccountType?: 'worker' | 'client' | 'hiring-manager' | 'freelancer';
  onOpenVerifiedStartFromBooking?: (bookingId: string) => Promise<void> | void;
  onSendMessage: (
    text: string,
    type?: CoreMessage['type'],
    metadata?: CoreMessage['metadata'],
  ) => void;
  /** Persist accept/decline on a rate-offer message (Phase 0 honesty). */
  onRespondToRateOffer?: (
    messageId: string,
    decision: 'accepted' | 'declined',
  ) => Promise<void> | void;
  onBack: () => void;
  onViewProfile: () => void;
  onViewPortfolio?: () => void;
  onSchedule?: () => void;
  onShareLocation?: () => void;
  onCall?: () => void;
  /** When false, hides rate negotiation (e.g. worker-to-worker chat). */
  showNegotiate?: boolean;
  /** Sender's portfolio (when non-empty, quick-share is available). */
  myPortfolioItems?: Array<{
    id: string;
    title: string;
    description?: string;
    images?: string[];
    skills?: string[];
  }>;
  onSharePortfolioItem?: (item: {
    id: string;
    title: string;
    description?: string;
    images?: string[];
    skills?: string[];
  }) => void;
  /**
   * True when this conversation was created before a mutual match.
   * Shows a 1-message ice-breaker notice.
   */
  isPreMatch?: boolean;
  /**
   * True when isPreMatch=true AND the current user has already sent 1 message.
   * Locks the input and shows a "match first" prompt.
   */
  preMatchLocked?: boolean;
  preMatchLockReason?: 'match_required' | 'waiting_for_client';
  /** Subtle banner when chat is open via job application (not swipe match). */
  applicationConnectionBanner?: boolean;
  otherUserTyping?: boolean;
  onUploadImage?: (file: File) => Promise<void> | void;
  isUploadingImage?: boolean;
  onInputChange?: (value: string) => void;
  isPinned?: boolean;
  isArchived?: boolean;
  onPinToggle?: () => void;
  onArchiveToggle?: () => void;
  onDeleteConversation?: () => void;
  /** Post-match action bar props */
  clientJobPosts?: JobPosting[];
  workerJobPosts?: JobPosting[];
  appliedJobIds?: string[];
  /** When false, hide Available Jobs until applied status is confirmed */
  workerApplyReady?: boolean;
  pendingApplications?: Array<{
    id: string;
    jobId: string;
    jobTitle: string;
    appliedAt: Date;
    status: string;
    freelancerId?: string;
  }>;
  onInviteWorkerToJobs?: (jobPostIds: string[]) => Promise<void> | void;
  onApplyToJob?: (jobId: string, negotiationMessage?: string) => Promise<void> | void;
  onViewJob?: (
    jobId: string,
    options?: { applicantId?: string; applicationId?: string },
  ) => void;
  onAcceptApplication?: (applicationId: string, jobId: string) => Promise<void> | void;
  onDeclineApplication?: (applicationId: string, jobId: string) => Promise<void> | void;
  onBookNow?: (prefill?: { amount: number; rateUnit?: string }) => void;
  onUnmatch?: () => Promise<void> | void;
  isUnmatched?: boolean;
  unmatchedByMe?: boolean;
}

export const ChatInterfaceV2: React.FC<ChatInterfaceV2Props> = ({
  matchName,
  matchPhoto,
  matchSkill = 'Worker',
  matchRating,
  matchYearsExp,
  matchHourlyRate,
  matchPortfolioCount,
  messages,
  workAvailable = false,
  presenceOnline = false,
  verified = 0,
  currentUserId = '',
  currentUserAccountType,
  onOpenVerifiedStartFromBooking,
  onSendMessage,
  onRespondToRateOffer,
  onBack,
  onViewProfile,
  onViewPortfolio,
  onSchedule,
  onShareLocation,
  showNegotiate = true,
  myPortfolioItems = [],
  onSharePortfolioItem,
  isPreMatch = false,
  preMatchLocked = false,
  preMatchLockReason = 'match_required',
  applicationConnectionBanner = false,
  otherUserTyping = false,
  onUploadImage,
  isUploadingImage = false,
  onInputChange,
  isPinned = false,
  isArchived = false,
  onPinToggle,
  onArchiveToggle,
  onDeleteConversation,
  clientJobPosts = [],
  workerJobPosts = [],
  appliedJobIds = [],
  workerApplyReady = false,
  pendingApplications = [],
  onInviteWorkerToJobs,
  onApplyToJob,
  onViewJob,
  onAcceptApplication,
  onDeclineApplication,
  onBookNow,
  onUnmatch,
  isUnmatched = false,
  unmatchedByMe = false,
}) => {
  const { capabilities } = useMatch();
  const [inputText, setInputText] = useState('');
  const [showRateNegotiation, setShowRateNegotiation] = useState(false);
  // Secondary chat actions collapse by default so the conversation gets the space.
  const [actionsExpanded, setActionsExpanded] = useState(false);
  const [rateAmount, setRateAmount] = useState('');
  const [rateUnit, setRateUnit] = useState<'hour' | 'day' | 'milestone'>('hour');
  const [showJobInviteModal, setShowJobInviteModal] = useState(false);
  const [selectedJobForApplication, setSelectedJobForApplication] = useState<JobPosting | null>(
    null,
  );
  const [showUnmatchModal, setShowUnmatchModal] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSafetyReminder, setShowSafetyReminder] = useState(messages.length === 0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const latestBookingCardMessageIndex: globalThis.Map<string, number> = useMemo(() => {
    const latestByBookingId = new globalThis.Map<string, number>();
    messages.forEach((msg, index) => {
      if (
        (msg.sender === 'system' || msg.type === 'system') &&
        msg.metadata?.bookingId &&
        msg.metadata?.bookingEvent
      ) {
        latestByBookingId.set(msg.metadata.bookingId, index);
      }
    });
    return latestByBookingId;
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUploadImage) {
      void onUploadImage(file);
    }
  };

  // Quick replies customized by user type
  // For workers: Ask about client needs, availability, rates
  // For clients: Ask about worker availability, rates, portfolio
  const isWorker = currentUserId ? true : false; // TODO: Get actual user type from context/props

  const workerQuickReplies = [
    'Can you tell me more about your project?',
    'When do you need the work done?',
    'Where is the location?',
    'Do you have any specific requirements?',
    'I can start as early as tomorrow!',
    'Let me know your budget and timeline',
  ];

  const clientQuickReplies = [
    'What is your rate?',
    'When are you available?',
    'Do you have a portfolio?',
    'Can we meet up to discuss?',
    'Can you help me with my project?',
    'Where are you based?',
  ];

  // Determine which quick replies to show based on account type
  const isWorkerType =
    currentUserAccountType === 'worker' || currentUserAccountType === 'freelancer';
  const isClientViewer =
    currentUserAccountType === 'hiring-manager' || currentUserAccountType === 'client';
  const quickReplies = isWorkerType ? workerQuickReplies : clientQuickReplies;

  const latestAgreedRate = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg.type !== 'rate-offer') continue;
      if (msg.metadata?.status !== 'accepted') continue;
      const amount = msg.metadata?.amount;
      if (typeof amount !== 'number' || !(amount > 0)) continue;
      return {
        amount,
        rateUnit: typeof msg.metadata?.rateUnit === 'string' ? msg.metadata.rateUnit : undefined,
      };
    }
    return null;
  }, [messages]);

  return (
    <TooltipProvider>
    <div data-presence="focused" className="absolute inset-0 flex flex-col bg-bg font-body">
      {/* Sticky Worker Preview Header */}
      {/* Premium sticky header */}
      <div className="flex-shrink-0 shadow-sm">
        {/* Back button + profile info row */}
        <div
          className="px-4 py-3 bg-wh border-b border-line flex items-center gap-3"
          style={{ paddingTop: 'max(52px, env(safe-area-inset-top))' }}
        >
          <button
            onClick={onBack}
            aria-label="Back"
            type="button"
            className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-full bg-d5 hover:bg-d10 active:scale-95 transition-all"
          >
            <ArrowLeft size={20} strokeWidth={2.5} className="text-d60" />
          </button>

          <button onClick={onViewProfile} className="flex items-center gap-3 flex-1 min-w-0">
            <div className="relative flex-shrink-0">
              <Avatar
                src={matchPhoto || undefined}
                name={matchName}
                size={44}
                alt={matchName}
                verified={verified >= 2}
                online={workAvailable}
              />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <div className="font-brand font-bold text-base text-i0 truncate leading-tight">
                {matchName}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {workAvailable ? (
                  <>
                    <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-d60" />
                    <span className="truncate font-body text-xs font-semibold text-d60">
                      Available for work
                    </span>
                  </>
                ) : (
                  <span className="font-body text-xs text-i3 truncate">
                    {presenceOnline ? 'Active on app' : 'Offline'}
                  </span>
                )}
              </div>
            </div>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="More options"
                className="w-10 h-10 rounded-full bg-d5 hover:bg-d10 border border-line flex items-center justify-center transition-all active:scale-95"
              >
                <MoreVertical className="w-5 h-5 text-i1" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onViewProfile}>
                <Eye className="w-4 h-4 text-i2" />
                View Profile
              </DropdownMenuItem>

              {onPinToggle && (
                <DropdownMenuItem onClick={onPinToggle}>
                  <Pin className={cn('w-4 h-4 text-i2', isPinned ? 'fill-d60 text-d60' : '')} />
                  {isPinned ? 'Unpin Chat' : 'Pin Chat'}
                </DropdownMenuItem>
              )}

              {onArchiveToggle && (
                <DropdownMenuItem onClick={onArchiveToggle}>
                  <Archive className="w-4 h-4 text-i2" />
                  {isArchived ? 'Unarchive Chat' : 'Archive Chat'}
                </DropdownMenuItem>
              )}

              {onUnmatch && !isUnmatched && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="danger"
                    onClick={() => setShowUnmatchModal(true)}
                  >
                    <UserMinus className="h-4 w-4" />
                    Unmatch
                  </DropdownMenuItem>
                </>
              )}

              {onDeleteConversation && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="danger" onClick={onDeleteConversation}>
                    <Trash2 className="w-4 h-4" />
                    Delete Chat
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="px-5 py-3 bg-d10 border-b border-d30">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-d60" />
              <span className="font-body font-bold text-sm text-d60">{matchSkill}</span>
            </div>
            {matchRating != null && matchRating > 0 ? (
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-g50 fill-g50" />
                <span className="font-body font-bold text-sm text-i0">
                  {matchRating.toFixed(1)}
                </span>
              </div>
            ) : null}
            {matchYearsExp != null && matchYearsExp > 0 ? (
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-i2" />
                <span className="font-body font-semibold text-sm text-i1">{matchYearsExp} yrs</span>
              </div>
            ) : null}
            {matchHourlyRate != null && matchHourlyRate > 0 ? (
              <div className="flex items-center gap-1">
                <span className="font-brand font-extrabold text-sm text-g50">
                  {formatPHP(matchHourlyRate)}
                </span>
                <span className="font-body text-xs text-i3">/hr</span>
              </div>
            ) : null}
            {(matchPortfolioCount ?? 0) > 0 && (
              <button
                onClick={onViewPortfolio}
                className="flex items-center gap-1 bg-wh hover:bg-i0/5 border border-line rounded-lg px-2 py-1 transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5 text-d60" />
                <span className="font-body font-bold text-xs text-d60">
                  {matchPortfolioCount} projects
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Connected via job application — work chat unlocked without swipe match */}
        {applicationConnectionBanner && !isUnmatched && (
          <div className="border-b border-d10 bg-d5 px-4 py-2.5">
            <p className="font-body text-xs font-semibold leading-snug text-d70">
              Connected via job application — you can chat about this hire freely.
            </p>
          </div>
        )}

        {/* Workflow actions — compact by default so the chat gets the room.
            Primary path stays visible; secondary tools collapse behind a toggle. */}
        {!isUnmatched && !isPreMatch && (
          <div className="border-b border-line bg-wh px-4 py-2.5">
            {isClientViewer && onBookNow ? (
              <>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onBookNow(
                        latestAgreedRate
                          ? { amount: latestAgreedRate.amount, rateUnit: latestAgreedRate.rateUnit }
                          : undefined,
                      )
                    }
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-a50 px-4 font-body text-sm font-bold text-wh shadow-apoy transition-transform active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                  >
                    <Calendar className="h-4 w-4" aria-hidden />
                    {latestAgreedRate
                      ? `Book at ${formatPHP(latestAgreedRate.amount)}`
                      : `Book ${matchName.split(' ')[0] || 'this worker'}`}
                  </button>
                  {(showNegotiate || onShareLocation || clientJobPosts.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setActionsExpanded((v) => !v)}
                      aria-expanded={actionsExpanded}
                      aria-label={actionsExpanded ? 'Hide more actions' : 'More actions'}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-bg text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                    >
                      <Plus
                        className={cn('h-5 w-5 transition-transform', actionsExpanded && 'rotate-45')}
                        aria-hidden
                      />
                    </button>
                  )}
                </div>
                <AnimatePresence initial={false}>
                  {actionsExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-2 pt-2.5">
                        {showNegotiate ? (
                          <button
                            type="button"
                            onClick={() => setShowRateNegotiation(!showRateNegotiation)}
                            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-g30 bg-g10 px-3 font-body text-xs font-bold text-g60 transition-colors hover:bg-g30/25 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          >
                            <DollarSign className="h-3.5 w-3.5" aria-hidden />
                            Propose rate
                          </button>
                        ) : null}
                        {onShareLocation ? (
                          <button
                            type="button"
                            onClick={onShareLocation}
                            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3 font-body text-xs font-bold text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden />
                            Send location
                          </button>
                        ) : null}
                        {clientJobPosts.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setShowJobInviteModal(true)}
                            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-d30 bg-d5 px-3 font-body text-xs font-bold text-d70 transition-colors hover:bg-d10 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          >
                            <Briefcase className="h-3.5 w-3.5" aria-hidden />
                            Invite to job
                          </button>
                        ) : null}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActionsExpanded((v) => !v)}
                  aria-expanded={actionsExpanded}
                  className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-bg px-4 font-body text-sm font-bold text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-4 w-4" aria-hidden />
                    Quick actions
                  </span>
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform', actionsExpanded && 'rotate-180')}
                    aria-hidden
                  />
                </button>
                <AnimatePresence initial={false}>
                  {actionsExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-2 overflow-x-auto pt-2.5 pb-0.5">
                        {onViewPortfolio || (myPortfolioItems.length > 0 && onSharePortfolioItem) ? (
                          <button
                            type="button"
                            onClick={() => onViewPortfolio?.()}
                            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-d30 bg-d10 px-4 font-body text-sm font-bold text-d60 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          >
                            <Eye className="h-4 w-4" aria-hidden />
                            Portfolio
                          </button>
                        ) : null}
                        {onShareLocation ? (
                          <button
                            type="button"
                            onClick={onShareLocation}
                            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line bg-bg px-4 font-body text-sm font-bold text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          >
                            <MapPin className="h-4 w-4" aria-hidden />
                            Send location
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setShowRateNegotiation(!showRateNegotiation)}
                          className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-g30 bg-g10 px-4 font-body text-sm font-bold text-g60 transition-colors hover:bg-g30/25 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                        >
                          <DollarSign className="h-4 w-4" aria-hidden />
                          Propose rate
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        )}
      </div>

      {/* Messages + floating available-jobs overlay */}
      <div className="relative min-h-0 flex-1">
      <ScrollArea className="h-full">
        <div
          className={cn(
            'px-5 py-5',
            workerApplyReady &&
              workerJobPosts.length > 0 &&
              onApplyToJob &&
              workerJobPosts.some((j) => !appliedJobIds.includes(j.id)) &&
              !isUnmatched &&
              !isPreMatch &&
              'pb-28',
          )}
        >
        {/* Safety Reminder */}
        <AnimatePresence>
          {showSafetyReminder && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 rounded-[20px] border border-neg/30 bg-neg-bg p-4"
            >
              <div className="flex items-start gap-3">
                <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-neg" />
                <div className="flex-1">
                  <h4 className="mb-1 font-brand text-base font-bold text-neg">Stay Safe</h4>
                  <p className="font-body text-sm text-i1 leading-relaxed mb-2">
                    Always meet in public places, verify credentials before starting work, and never share banking information through chat.
                  </p>
                  <button
                    onClick={() => setShowSafetyReminder(false)}
                    className="min-h-11 font-body text-sm font-bold text-neg underline"
                  >
                    Got it
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pending Applications Banner - for worker view */}
        {pendingApplications.length > 0 && (
          <PendingApplicationsBanner
            applications={pendingApplications}
            onViewApplication={(app) => {
              setSelectedApplicationId(app.id);
            }}
          />
        )}

        {/* Date divider */}
        <div className="font-body text-sm font-bold text-i3 text-center mb-6">Today</div>

        {/* Messages */}
        {messages.map((msg, index) => {
          const isSystem = msg.sender === 'system' || msg.type === 'system';
          const shouldRenderBookingCard =
            isSystem &&
            !!msg.metadata?.bookingId &&
            !!msg.metadata?.bookingEvent &&
            currentUserId &&
            latestBookingCardMessageIndex.get(msg.metadata.bookingId) === index &&
            !['booking_declined', 'booking_changes_requested', 'booking_completed'].includes(
              msg.metadata.bookingEvent,
            );
          if (shouldRenderBookingCard) {
            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <BookingChatRequestCard
                  bookingId={msg.metadata.bookingId}
                  currentUserId={currentUserId}
                  summaryLine={msg.text}
                  onOpenVerifiedStart={
                    onOpenVerifiedStartFromBooking
                      ? async (booking) =>
                          onOpenVerifiedStartFromBooking(
                            booking.id ?? msg.metadata?.bookingId ?? '',
                          )
                      : undefined
                  }
                />
              </div>
            );
          }

          // Job invitation system message
          if (msg.type === 'system' && msg.metadata?.jobInvitationEvent === 'job_invitation_sent') {
            const invitation = {
              jobPostIds: msg.metadata.jobPostIds || [],
              status: 'pending' as const,
            };
            // Sender of invite is the hirer; system msgs use sender:'system'
            const viewerIsSender =
              currentUserAccountType === 'hiring-manager' ||
              currentUserAccountType === 'client';

            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <JobInvitationCard
                  invitation={invitation}
                  jobPosts={viewerIsSender ? clientJobPosts : workerJobPosts}
                  onViewJobPost={(jobPostId) => {
                    onViewJob?.(jobPostId);
                  }}
                  viewerIsSender={viewerIsSender}
                />
              </div>
            );
          }

          // Job application system message
          if (msg.type === 'system' && msg.metadata?.jobInvitationEvent === 'job_application_received') {
            const jobId = msg.metadata.jobId;
            if (!jobId) {
              return (
                <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                  <div className="max-w-[94%] rounded-[20px] border border-line bg-d5 px-4 py-3 shadow-sm">
                    <p className="text-left font-body text-sm leading-relaxed text-i0">{msg.text}</p>
                  </div>
                </div>
              );
            }

            const metaAppId = msg.metadata?.applicationId;
            const liveApp =
              pendingApplications.find((a) => a.id === metaAppId) ||
              pendingApplications.find((a) => a.jobId === jobId);
            const applicationId = liveApp?.id || metaAppId;
            const applicationStatus = liveApp?.status || 'pending';
            const applicantId = liveApp?.freelancerId;

            // Role must NOT use msg.sender — system messages are always sender:'system'
            const iOwnThisJob = clientJobPosts.some((j) => j.id === jobId);
            const iAmApplicant =
              Boolean(currentUserId) &&
              (applicantId === currentUserId ||
                (!iOwnThisJob &&
                  (currentUserAccountType === 'worker' ||
                    currentUserAccountType === 'freelancer' ||
                    workerJobPosts.some((j) => j.id === jobId))));
            const viewerRole: 'hirer' | 'applicant' = iAmApplicant
              ? 'applicant'
              : iOwnThisJob ||
                  currentUserAccountType === 'hiring-manager' ||
                  currentUserAccountType === 'client'
                ? 'hirer'
                : 'applicant';

            const jobPost =
              viewerRole === 'hirer'
                ? clientJobPosts.find((jp) => jp.id === jobId) ||
                  workerJobPosts.find((jp) => jp.id === jobId)
                : workerJobPosts.find((jp) => jp.id === jobId) ||
                  clientJobPosts.find((jp) => jp.id === jobId);

            const hirerCanDecide = viewerRole === 'hirer';

            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <JobApplicationCard
                  jobPostId={jobId}
                  applicationId={applicationId}
                  applicantId={applicantId}
                  status={applicationStatus}
                  negotiationMessage={msg.metadata.negotiationMessage}
                  jobPost={jobPost}
                  viewerRole={viewerRole}
                  onViewJobPost={(jobPostId, options) => {
                    onViewJob?.(jobPostId, options);
                  }}
                  onAccept={
                    hirerCanDecide && onAcceptApplication && applicationId
                      ? (appId) => onAcceptApplication(appId, jobId)
                      : undefined
                  }
                  onDecline={
                    hirerCanDecide && onDeclineApplication && applicationId
                      ? (appId) => onDeclineApplication(appId, jobId)
                      : undefined
                  }
                />
              </div>
            );
          }

          if (isSystem) {
            const ev = msg.metadata?.bookingEvent;
            const rateEv = msg.metadata?.rateOfferEvent;
            const ribbonClass =
              msg.metadata?.hireEvent === 'hired' || rateEv === 'accepted' || ev === 'booking_confirmed'
                ? 'border-pos/35 bg-pos/5'
                : rateEv === 'declined' || ev === 'booking_declined'
                  ? 'border-neg/30 bg-neg/5'
                  : ev === 'booking_changes_requested'
                    ? 'border-a50/35 bg-a50/10'
                    : ev === 'booking_check_in_pending'
                      ? 'border-a50/40 bg-a50/10'
                      : ev === 'booking_started'
                        ? 'border-d30 bg-d5'
                        : ev === 'booking_completed'
                          ? 'border-pos/40 bg-pos-bg'
                          : 'border-line bg-bg';

            const systemText = (() => {
              const hireEv = msg.metadata?.hireEvent;
              if (hireEv === 'hired') {
                const title = msg.metadata?.jobTitle || 'the job';
                const workerId = msg.metadata?.workerId;
                const hirerId = msg.metadata?.hirerId;
                const iAmWorker = Boolean(currentUserId) && workerId === currentUserId;
                const iAmHirer = Boolean(currentUserId) && hirerId === currentUserId;
                if (iAmWorker) {
                  return `You’re hired for “${title}”. Chat here to align details — the client starts work with QR check-in when it’s time.`;
                }
                if (iAmHirer) {
                  return `You hired ${matchName} for “${title}”. Keep chatting here, then use QR check-in when work begins.`;
                }
                return `Hired for “${title}”. Continue in this chat.`;
              }
              if (
                msg.text.includes('Congratulations! You were hired') ||
                msg.text.startsWith('HireHero: Congratulations! You were hired')
              ) {
                const titleMatch = msg.text.match(/hired for "([^"]+)"/i);
                const title = titleMatch?.[1] || 'the job';
                // Legacy: only the worker was congratulated; clients saw the wrong line
                const likelyWorker =
                  currentUserAccountType === 'worker' ||
                  currentUserAccountType === 'freelancer';
                return likelyWorker
                  ? `You’re hired for “${title}”. Chat here to align details — QR check-in starts the work.`
                  : `You hired ${matchName} for “${title}”. Continue in chat, then QR check-in when work begins.`;
              }
              if (rateEv === 'accepted' || rateEv === 'declined') {
                const actorId = msg.metadata?.actorId;
                const actorName = msg.metadata?.actorName?.trim() || matchName || 'Someone';
                const amount = msg.metadata?.amount;
                const amountLabel =
                  typeof amount === 'number' && amount > 0 ? ` of ${formatPHP(amount)}` : '';
                const iAmActor = Boolean(currentUserId) && actorId === currentUserId;
                if (rateEv === 'declined') {
                  return iAmActor
                    ? `You declined the rate offer${amountLabel}.`
                    : `${actorName} declined your rate offer${amountLabel}.`;
                }
                return iAmActor
                  ? `You accepted the rate offer${amountLabel}.`
                  : `${actorName} accepted your rate offer${amountLabel}.`;
              }
              // Legacy generic copy → name the other person when we can
              if (
                msg.text === 'HireHero: Rate offer declined.' ||
                msg.text.startsWith('HireHero: Rate offer declined')
              ) {
                return `${matchName} declined your rate offer.`;
              }
              if (msg.text.startsWith('HireHero: Rate offer accepted')) {
                const amountMatch = msg.text.match(/₱[\d,]+/);
                const amountBit = amountMatch ? ` of ${amountMatch[0]}` : '';
                return `${matchName} accepted your rate offer${amountBit}.`;
              }
              return msg.text;
            })();

            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <div
                  className={cn(
                    'max-w-[94%] rounded-[20px] border px-4 py-3 shadow-sm',
                    ribbonClass,
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
                    <p className="text-left font-body text-sm leading-relaxed text-i0">
                      {systemText}
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className={cn(
                'flex mb-5 gap-2 items-end',
                msg.sender === 'me' ? 'justify-end' : 'justify-start',
              )}
            >
              {msg.sender === 'them' && (
                <button
                  type="button"
                  onClick={onViewProfile}
                  aria-label={`View ${matchName}'s profile`}
                  className="flex-shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                >
                  <Avatar src={matchPhoto} name={matchName} size={32} />
                </button>
              )}

              <div className="max-w-[74%]">
                {msg.metadata?.portfolioShare && (
                  <PortfolioShareChatCard
                    title={msg.metadata.portfolioShare.title}
                    description={msg.metadata.portfolioShare.description}
                    skills={msg.metadata.portfolioShare.skills}
                    imageUrl={msg.metadata.portfolioShare.imageUrls?.[0]}
                    isMine={msg.sender === 'me'}
                  />
                )}

                {msg.type === 'rate-offer' && (
                  <RateOfferChatCard
                    amount={msg.metadata?.amount || 0}
                    text={msg.text}
                    status={msg.metadata?.status}
                    isMine={msg.sender === 'me'}
                    onAccept={
                      onRespondToRateOffer
                        ? () => void onRespondToRateOffer(msg.id, 'accepted')
                        : undefined
                    }
                    onDecline={
                      onRespondToRateOffer
                        ? () => void onRespondToRateOffer(msg.id, 'declined')
                        : undefined
                    }
                    onCounter={() => {
                      const amount = msg.metadata?.amount;
                      if (typeof amount === 'number' && amount > 0) {
                        setRateAmount(String(amount));
                      }
                      setShowRateNegotiation(true);
                    }}
                    onBookAtAgreedRate={
                      isClientViewer && onBookNow && msg.metadata?.status === 'accepted'
                        ? () =>
                            onBookNow({
                              amount: msg.metadata?.amount || 0,
                              rateUnit:
                                typeof msg.metadata?.rateUnit === 'string'
                                  ? msg.metadata.rateUnit
                                  : undefined,
                            })
                        : undefined
                    }
                    bookAtAgreedLabel={
                      msg.metadata?.amount
                        ? `Book at ${formatPHP(msg.metadata.amount)}`
                        : undefined
                    }
                  />
                )}

                {/* Regular text message */}
                {msg.type === 'text' && !msg.metadata?.portfolioShare && (
                  <div
                    className={cn(
                      'px-4 py-3 rounded-2xl',
                      msg.sender === 'me'
                        ? 'bg-d60 text-wh rounded-br-md'
                        : 'bg-wh text-i0 border border-line rounded-bl-md shadow-sm',
                    )}
                  >
                    <p className="font-body text-base leading-relaxed">{msg.text}</p>
                  </div>
                )}

                {/* Image attachment message bubble */}
                {msg.type === 'photo' && msg.metadata?.imageUrl && (
                  <div
                    className={cn(
                      'rounded-2xl overflow-hidden border max-w-sm',
                      msg.sender === 'me'
                        ? 'bg-d10 border-d30 rounded-br-md'
                        : 'bg-wh border-line rounded-bl-md shadow-sm',
                    )}
                  >
                    <img
                      src={msg.metadata.imageUrl}
                      alt="Chat attachment"
                      className="max-w-full max-h-60 object-cover w-full"
                      style={{ pointerEvents: 'auto' }}
                    />
                    {msg.text && msg.text !== 'Sent an image attachment' && (
                      <div className="border-t border-line bg-wh px-4 py-2">
                        <p className="font-body text-sm text-i0 leading-relaxed">{msg.text}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Location message with map preview */}
                {msg.type === 'location' && msg.metadata?.location && (
                  <div
                    className={cn(
                      'rounded-2xl overflow-hidden border-2',
                      msg.sender === 'me'
                        ? 'bg-d10 border-d30 rounded-br-md'
                        : 'bg-wh border-line rounded-bl-md shadow-sm',
                    )}
                  >
                    {/* Map preview */}
                    <div className="relative h-40 w-full bg-i0/5">
                      <Map
                        height={160}
                        center={[msg.metadata.location.lat, msg.metadata.location.lng]}
                        zoom={15}
                        dprs={[1, 2]}
                      >
                        <Marker
                          key={`marker-${msg.id}`}
                          width={40}
                          anchor={[msg.metadata.location.lat, msg.metadata.location.lng]}
                          color="var(--color-d60)"
                        />
                      </Map>
                    </div>
                    {/* Location details */}
                    <div className="px-4 py-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <MapPin
                          className={cn(
                            'w-4 h-4 flex-shrink-0 mt-0.5',
                            msg.sender === 'me' ? 'text-d60' : 'text-d60',
                          )}
                        />
                        <p className="font-body text-sm text-i1 leading-relaxed flex-1">
                          {msg.metadata.location.address}
                        </p>
                      </div>
                      <a
                        href={`https://maps.google.com/?q=${msg.metadata.location.lat},${msg.metadata.location.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-body font-bold text-d60 hover:underline"
                      >
                        Open in Maps →
                      </a>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-1">
                  <span className="font-body text-xs text-i3">
                    {formatChatTimestamp(msg.timestamp)}
                  </span>
                  {/* Read receipts are a Premier perk. Without it, own messages
                      always show a single "delivered" check (no seen reveal). */}
                  {msg.sender === 'me' &&
                    (capabilities.readReceipts && msg.read ? (
                      <span className="flex items-center gap-0.5 text-pos">
                        <CheckCheck className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span className="font-body text-[10px] font-semibold">Seen</span>
                      </span>
                    ) : (
                      <Check className="w-3.5 h-3.5 text-i3" strokeWidth={2.5} />
                    ))}
                </div>
              </div>
            </motion.div>
          );
        })}

        {/* Typing indicator bubble */}
        {otherUserTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex items-end gap-2 mb-5 justify-start"
          >
            <button
              type="button"
              onClick={onViewProfile}
              aria-label={`View ${matchName}'s profile`}
              className="flex-shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              <Avatar src={matchPhoto} name={matchName} size={32} />
            </button>
            <div className="flex min-h-11 items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-wh px-4 py-2 shadow-sm">
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-d60"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-d60"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-d60"
                style={{ animationDelay: '300ms' }}
              />
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {!isUnmatched &&
        !isPreMatch &&
        workerApplyReady &&
        workerJobPosts.length > 0 &&
        onApplyToJob &&
        workerJobPosts.some((j) => !appliedJobIds.includes(j.id)) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-2">
            <div className="pointer-events-auto">
              <JobPostCarousel
                jobPosts={workerJobPosts}
                appliedJobIds={appliedJobIds}
                eligibilityReady={workerApplyReady}
                currentUserId={currentUserId}
                onApply={(job) => {
                  setSelectedJobForApplication(job);
                }}
                onViewDetails={(job) => {
                  setSelectedJobForApplication(job);
                }}
                isPreMatch={isPreMatch}
              />
            </div>
          </div>
        )}
      </div>

      {/* Rate Negotiation Widget */}
      <AnimatePresence>
        {showRateNegotiation && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="px-5 py-4 bg-g10 border-t-2 border-g30"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-brand font-bold text-base text-i0">Negotiate Rate</h4>
              <button
                onClick={() => {
                  setShowRateNegotiation(false);
                  setRateAmount('');
                }}
                className="font-body font-bold text-sm text-i2"
              >
                Cancel
              </button>
            </div>

            {/* Rate Unit Selector */}
            <div className="flex gap-2 mb-3">
              {(['hour', 'day', 'milestone'] as const).map((unit) => (
                <button
                  key={unit}
                  onClick={() => setRateUnit(unit)}
                  className={cn(
                    'flex-1 py-2 rounded-lg font-body font-bold text-sm transition-all',
                    rateUnit === unit
                      ? 'bg-g50 text-wh shadow-md'
                      : 'bg-wh border border-g30 text-g50 hover:bg-g10',
                  )}
                >
                  Per {unit.charAt(0).toUpperCase() + unit.slice(1)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-3">
              <div className="flex-1">
                <input
                  type="number"
                  inputMode="numeric"
                  enterKeyHint="done"
                  placeholder="Enter your offer"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  className="w-full bg-wh border-2 border-g30 rounded-xl px-4 py-3 font-brand font-bold text-lg text-i0 outline-none focus:border-g50"
                />
              </div>
              <span className="font-body text-sm text-i2">per {rateUnit}</span>
            </div>

            {/* Quick Adjustment Presets */}
            <div className="flex gap-2 mb-3">
              {[-50, -20, 20, 50].map((adj) => {
                const label = adj > 0 ? `+₱${adj}` : `-₱${Math.abs(adj)}`;
                return (
                  <button
                    key={adj}
                    type="button"
                    onClick={() => {
                      const current = parseFloat(rateAmount) || 0;
                      const next = Math.max(0, current + adj);
                      setRateAmount(next.toString());
                    }}
                    className="min-h-11 flex-1 rounded-xl border border-g30 bg-wh py-2 font-body text-xs font-bold text-g50 transition-all hover:bg-g10 active:scale-95"
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                if (rateAmount && parseFloat(rateAmount) > 0) {
                  const offerText = `Rate Offer: ${formatPHP(parseFloat(rateAmount))} per ${rateUnit}`;
                  onSendMessage(offerText, 'rate-offer', {
                    amount: parseFloat(rateAmount),
                    status: 'pending',
                    rateUnit,
                  });
                  setShowRateNegotiation(false);
                  setRateAmount('');
                }
              }}
              disabled={!rateAmount || parseFloat(rateAmount) <= 0}
              className={cn(
                'w-full rounded-xl py-3 font-body font-bold text-base transition-colors',
                rateAmount && parseFloat(rateAmount) > 0
                  ? 'bg-g50 hover:bg-g50/90 text-wh'
                  : 'bg-i0/10 text-i3 cursor-not-allowed',
              )}
            >
              Send Offer
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Input bar ─────────────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 border-t border-line bg-wh px-4 py-3"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        {/* Horizontal scrollable quick replies above input */}
        {!preMatchLocked && (
          <div className="flex gap-2 overflow-x-auto pb-2.5 mb-2 scrollbar-none">
            {quickReplies.map((reply, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  onSendMessage(reply);
                }}
                className="min-h-11 flex-shrink-0 whitespace-nowrap rounded-xl border border-d30 bg-d10 px-4 py-2 font-body text-sm font-semibold text-d60 transition-colors hover:bg-d5 active:scale-95"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* ── Pre-match ice-breaker notice (sent 0 messages) ── */}
        {isPreMatch && !preMatchLocked && (
          <div className="flex items-center gap-2 mb-2 px-1">
            <MessageCircle className="w-3.5 h-3.5 text-d60 flex-shrink-0" />
            <p className="font-body text-xs text-d60 font-semibold">
              Only one message before matching — make it memorable!
            </p>
          </div>
        )}

        {/* ── Pre-match LOCKED state (already sent 1 ice-breaker) ── */}
        {preMatchLocked ? (
          <div className="rounded-2xl bg-neg-bg border-2 border-neg/20 px-4 py-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-neg/10 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5 text-neg" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-body font-bold text-sm text-i0 leading-snug">
                {preMatchLockReason === 'waiting_for_client'
                  ? 'Waiting for client message'
                  : 'Waiting for match'}
              </p>
              <p className="font-body text-xs text-i2 mt-0.5">
                {preMatchLockReason === 'waiting_for_client'
                  ? 'The client needs to send the first message before you can reply.'
                  : 'They need to match with you to continue messaging.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-bg border-2 border-line rounded-2xl px-4 py-2.5 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10 transition-all">
              <input
                type="text"
                placeholder="Type a message..."
                value={inputText}
                autoCapitalize="sentences"
                autoCorrect="on"
                autoComplete="off"
                enterKeyHint="send"
                onChange={(e) => {
                  setInputText(e.target.value);
                  onInputChange?.(e.target.value);
                }}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
              />
              {isUploadingImage ? (
                <div className="w-5 h-5 border-2 border-d60 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-shrink-0 text-i3 hover:text-i1 active:scale-90 transition-all"
                  aria-label="Attach"
                >
                  <Paperclip size={18} strokeWidth={2} />
                </button>
              )}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                style={{ display: 'none' }}
              />
            </div>

            {/* Send — Apoy when active, muted when empty */}
            <motion.button
              onClick={handleSend}
              disabled={!inputText.trim()}
              whileTap={inputText.trim() ? { scale: 0.93 } : {}}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              style={inputText.trim() ? { boxShadow: 'var(--shadow-apoy)' } : {}}
              className={cn(
                'flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-all',
                inputText.trim() ? 'bg-a50' : 'bg-i0/10 cursor-not-allowed',
              )}
              aria-label="Send"
            >
              <Send
                size={18}
                strokeWidth={2.5}
                className={inputText.trim() ? 'text-wh' : 'text-i3'}
              />
            </motion.button>
          </div>
        )}
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      <JobPostSelectionModal
        isOpen={showJobInviteModal}
        jobPosts={clientJobPosts || []}
        workerName={matchName}
        onConfirm={(jobPostIds) => {
          onInviteWorkerToJobs?.(jobPostIds);
          setShowJobInviteModal(false);
        }}
        onClose={() => setShowJobInviteModal(false)}
      />

      <JobApplicationModal
        isOpen={!!selectedJobForApplication}
        job={selectedJobForApplication}
        clientName={matchName}
        onConfirm={(jobId, negotiationMessage) => {
          onApplyToJob?.(jobId, negotiationMessage);
          setSelectedJobForApplication(null);
        }}
        onClose={() => setSelectedJobForApplication(null)}
      />

      <UnmatchConfirmationModal
        isOpen={showUnmatchModal}
        otherUserName={matchName}
        currentUserId={currentUserId}
        otherUserId="" // Will be passed from wrapper
        onConfirm={() => {
          onUnmatch?.();
          setShowUnmatchModal(false);
        }}
        onClose={() => setShowUnmatchModal(false)}
      />

      <ApplicationPreviewModal
        isOpen={!!selectedApplicationId}
        applicationId={selectedApplicationId || ''}
        onClose={() => setSelectedApplicationId(null)}
      />
    </div>
    </TooltipProvider>
  );
};
