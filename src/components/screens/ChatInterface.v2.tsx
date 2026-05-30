/**
 * ChatInterface V2 - Community Job Board Edition
 *
 * Features:
 * - Sticky worker preview header
 * - Quick action bar (Portfolio, Schedule, Location, Tip)
 * - Rate negotiation widget
 * - Project brief sharing
 * - Photo gallery
 * - Job status tracker
 * - Payment CTA
 * - Safety reminders
 * - Quick reply templates
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Paperclip,
  Send,
  Shield,
  Star,
  Zap,
} from 'lucide-react';
import { Map, Marker } from 'pigeon-maps';
import React, { useEffect, useRef, useState } from 'react';
import type { BookingMessageEvent, Message as CoreMessage, MessageUI } from '../../types/messaging';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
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
  jobStatus?: 'not-started' | 'in-progress' | 'completed';
  /** Hide localStorage/demo job bar when Firestore booking lifecycle is active or viewer is worker. */
  suppressLegacyJobControls?: boolean;
  /** Enables interactive booking requests in-thread (Firestore booking card). */
  currentUserId?: string;
  onSendMessage: (
    text: string,
    type?: CoreMessage['type'],
    metadata?: CoreMessage['metadata'],
  ) => void;
  onBack: () => void;
  onViewProfile: () => void;
  onViewPortfolio?: () => void;
  onSchedule?: () => void;
  onShareLocation?: () => void;
  onStartJob?: () => void;
  onCompleteJob?: () => void;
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
  jobStatus = 'not-started',
  suppressLegacyJobControls = false,
  currentUserId = '',
  onSendMessage,
  onBack,
  onViewProfile,
  onViewPortfolio,
  onSchedule,
  onShareLocation,
  onStartJob,
  onCompleteJob,
  showNegotiate = true,
  myPortfolioItems = [],
  onSharePortfolioItem,
}) => {
  const [inputText, setInputText] = useState('');
  const [showPortfolioPicker, setShowPortfolioPicker] = useState(false);
  const [showRateNegotiation, setShowRateNegotiation] = useState(false);
  const [rateAmount, setRateAmount] = useState('');
  const [rateUnit, setRateUnit] = useState<'hour' | 'day' | 'milestone'>('hour');
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [showSafetyReminder, setShowSafetyReminder] = useState(messages.length === 0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
      setShowQuickReplies(false);
    }
  };

  const quickReplies = [
    "What's your rate?",
    'Are you available tomorrow?',
    'Can you send your location?',
    'Do you have examples of your work?',
    "Let's discuss the project details",
  ];

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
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
              aria-label="Bumalik"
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
                <div className="font-brand font-bold text-base text-i0 truncate leading-tight">{matchName}</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {workAvailable ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-pos flex-shrink-0" />
                      <span className="font-body font-semibold text-xs text-pos truncate">
                        Available para sa trabaho
                      </span>
                    </>
                  ) : (
                    <span className="font-body text-xs text-i3 truncate">
                      {presenceOnline ? 'Aktibo sa app' : 'Offline'}
                    </span>
                  )}
                </div>
              </div>
            </button>

            <button
              onClick={onViewProfile}
              className="flex-shrink-0 w-11 h-11 rounded-full bg-d10 border border-d30 flex items-center justify-center hover:bg-d20 active:scale-95 transition-all"
            >
              <Eye className="w-5 h-5 text-d60" />
            </button>
          </div>
        <div className="px-5 py-3 bg-d10 border-b border-d30">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-d60" />
              <span className="font-body font-bold text-sm text-d60">{matchSkill}</span>
            </div>
            {matchRating && (
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-g50 fill-g50" />
                <span className="font-body font-bold text-sm text-i0">
                  {matchRating.toFixed(1)}
                </span>
              </div>
            )}
            {matchYearsExp && (
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-i2" />
                <span className="font-body font-semibold text-sm text-i1">{matchYearsExp} yrs</span>
              </div>
            )}
            {matchHourlyRate && (
              <div className="flex items-center gap-1">
                <span className="font-brand font-extrabold text-sm text-g50">
                  {formatPHP(matchHourlyRate)}
                </span>
                <span className="font-body text-xs text-i3">/hr</span>
              </div>
            )}
            {matchPortfolioCount && matchPortfolioCount > 0 && (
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

        {/* Quick Action Bar */}
        <div className="px-5 py-3 bg-wh border-b border-line">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {onViewPortfolio && (
              <button
                onClick={onViewPortfolio}
                className="flex items-center gap-2 bg-d10 hover:bg-d20 border border-d30 rounded-xl px-4 py-2 transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4 text-d60" />
                <span className="font-body font-bold text-sm text-d60">Portfolio</span>
              </button>
            )}
            {onSchedule && (
              <button
                onClick={onSchedule}
                className="flex items-center gap-2 bg-i0/5 hover:bg-i0/10 border border-line rounded-xl px-4 py-2 transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-i1" />
                <span className="font-body font-bold text-sm text-i1">Schedule</span>
              </button>
            )}
            {onShareLocation && (
              <button
                onClick={onShareLocation}
                className="flex items-center gap-2 bg-i0/5 hover:bg-i0/10 border border-line rounded-xl px-4 py-2 transition-colors whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-i1" />
                <span className="font-body font-bold text-sm text-i1">Location</span>
              </button>
            )}
            {onSharePortfolioItem && myPortfolioItems.length > 0 && (
              <button
                onClick={() => setShowPortfolioPicker(true)}
                className="flex items-center gap-2 bg-d10 hover:bg-d20 border border-d30 rounded-xl px-4 py-2 transition-colors whitespace-nowrap"
                type="button"
              >
                <ImageIcon className="w-4 h-4 text-d60" />
                <span className="font-body font-bold text-sm text-d60">I-share ang portfolio</span>
              </button>
            )}
            {showNegotiate && (
            <button
              onClick={() => setShowRateNegotiation(!showRateNegotiation)}
              className="flex items-center gap-2 bg-a50/10 hover:bg-a50/20 border border-a50/30 rounded-xl px-4 py-2 transition-colors whitespace-nowrap"
            >
              <DollarSign className="w-4 h-4 text-a50" />
              <span className="font-body font-bold text-sm text-a50">Negotiate</span>
            </button>
            )}
          </div>
        </div>

        {/* Job Status Tracker (offline demo — hidden when booking card / worker session owns lifecycle) */}
        {!suppressLegacyJobControls && jobStatus !== 'not-started' && (
          <div className="px-5 py-3 bg-wh border-b border-line">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {jobStatus === 'in-progress' && (
                  <>
                    <div className="w-10 h-10 bg-a50/10 rounded-full flex items-center justify-center">
                      <Clock className="w-5 h-5 text-a50 animate-pulse" />
                    </div>
                    <div>
                      <div className="font-brand font-bold text-base text-i0">Job in Progress</div>
                      <div className="font-body text-sm text-i2">
                        Stay safe and communicate openly
                      </div>
                    </div>
                  </>
                )}
                {jobStatus === 'completed' && (
                  <>
                    <div className="w-10 h-10 bg-pos/10 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-pos" />
                    </div>
                    <div>
                      <div className="font-brand font-bold text-base text-i0">Job Completed</div>
                      <div className="font-body text-sm text-i2">
                        Leave a review for {matchName}
                      </div>
                    </div>
                  </>
                )}
              </div>
              {jobStatus === 'in-progress' && onCompleteJob && (
                <button
                  onClick={onCompleteJob}
                  className="bg-pos hover:bg-pos/90 text-wh rounded-xl px-4 py-2 font-body font-bold text-sm transition-colors"
                >
                  Mark Complete
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {/* Safety Reminder */}
        <AnimatePresence>
          {showSafetyReminder && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 bg-a50/10 border border-a50/30 rounded-2xl p-4"
            >
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-a50 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-brand font-bold text-base text-a50 mb-1">Safety First</h4>
                  <p className="font-body text-sm text-i1 leading-relaxed mb-2">
                    Always meet in public places, verify credentials, and never share personal
                    banking information.
                  </p>
                  <button
                    onClick={() => setShowSafetyReminder(false)}
                    className="font-body font-bold text-sm text-a50 underline"
                  >
                    Got it
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Date divider */}
        <div className="font-body text-sm font-bold text-i3 text-center mb-6">Today</div>

        {/* Messages */}
        {messages.map((msg) => {
          const isSystem = msg.sender === 'system' || msg.type === 'system';
          if (
            isSystem &&
            msg.metadata?.bookingEvent === 'booking_created' &&
            msg.metadata?.bookingId &&
            currentUserId
          ) {
            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <BookingChatRequestCard
                  bookingId={msg.metadata.bookingId}
                  currentUserId={currentUserId}
                  summaryLine={msg.text}
                />
              </div>
            );
          }

          if (isSystem) {
            const ev = msg.metadata?.bookingEvent;
            const ribbonClass =
              ev === 'booking_confirmed'
                ? 'border-pos/40 bg-pos/5'
                : ev === 'booking_declined'
                  ? 'border-neg/35 bg-neg/5'
                  : ev === 'booking_changes_requested'
                    ? 'border-a50/40 bg-a50/10'
                    : ev === 'booking_started'
                      ? 'border-d60/45 bg-d10/80'
                      : ev === 'booking_completed'
                        ? 'border-pos/50 bg-pos-bg'
                        : 'border-d60/35 bg-gradient-to-br from-d5 via-wh to-d10';
            return (
              <div key={msg.id} className="mb-5 flex w-full justify-center px-1">
                <div
                  className={cn(
                    'max-w-[94%] rounded-2xl border px-4 py-3 shadow-sm',
                    ribbonClass,
                  )}
                >
                  <div className="flex items-start gap-2">
                    <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-d70" aria-hidden />
                    <p className="text-left font-body text-sm leading-relaxed text-i0">{msg.text}</p>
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
              {msg.sender === 'them' && <Avatar src={matchPhoto} name={matchName} size={32} />}

            <div className="max-w-[74%]">
              {msg.metadata?.portfolioShare && (
                <div
                  className={cn(
                    'px-4 py-3 rounded-2xl border-2',
                    msg.sender === 'me'
                      ? 'bg-d10 border-d30 rounded-br-md'
                      : 'bg-wh border-line rounded-bl-md shadow-sm',
                  )}
                >
                  <p className="font-body text-xs font-bold uppercase text-d60 tracking-wide">
                    Portfolio
                  </p>
                  <p className="font-brand font-bold text-base text-i0 mt-1">
                    {msg.metadata.portfolioShare.title}
                  </p>
                  {msg.metadata.portfolioShare.description ? (
                    <p className="font-body text-sm text-i2 mt-2 whitespace-pre-wrap leading-relaxed">
                      {msg.metadata.portfolioShare.description}
                    </p>
                  ) : null}
                  {msg.metadata.portfolioShare.skills && msg.metadata.portfolioShare.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {msg.metadata.portfolioShare.skills.map((s) => (
                        <span
                          key={s}
                          className="text-xs font-body font-semibold px-2 py-1 rounded-full bg-d5 text-d70"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {msg.metadata.portfolioShare.imageUrls && msg.metadata.portfolioShare.imageUrls[0] ? (
                    <img
                      src={msg.metadata.portfolioShare.imageUrls[0]}
                      alt=""
                      className="mt-3 rounded-xl w-full max-h-48 object-cover border border-line"
                    />
                  ) : null}
                </div>
              )}

              {/* Rate offer message */}
              {msg.type === 'rate-offer' && (
                <div
                  className={cn(
                    'px-4 py-3 rounded-2xl border-2',
                    msg.sender === 'me'
                      ? 'bg-g10 border-g30 rounded-br-md'
                      : 'bg-wh border-line rounded-bl-md shadow-sm',
                  )}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign
                      className={msg.sender === 'me' ? 'text-g50' : 'text-d60'}
                      size={16}
                    />
                    <span className="font-brand font-bold text-sm text-i0">Rate Offer</span>
                  </div>
                  <div className="font-brand font-extrabold text-2xl text-g50 mb-2">
                    {formatPHP(msg.metadata?.amount || 0)}
                  </div>
                  <p className="font-body text-sm text-i1 mb-3">{msg.text}</p>
                  {msg.metadata?.status === 'pending' && msg.sender === 'them' && (
                    <div className="flex gap-2">
                      <button className="flex-1 bg-pos hover:bg-pos/90 text-wh rounded-xl py-2 font-body font-bold text-sm transition-colors">
                        Accept
                      </button>
                      <button className="flex-1 bg-i0/10 hover:bg-i0/20 text-i0 border border-line rounded-xl py-2 font-body font-bold text-sm transition-colors">
                        Counter
                      </button>
                    </div>
                  )}
                  {msg.metadata?.status === 'accepted' && (
                    <div className="bg-pos/10 border border-pos/30 rounded-lg px-3 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-pos" />
                      <span className="font-body font-bold text-sm text-pos">Offer Accepted</span>
                    </div>
                  )}
                </div>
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
                        color="#12A898"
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
                <span className="font-body text-xs text-i3">{msg.timestamp}</span>
                {msg.sender === 'me' && (
                  <CheckCircle2
                    className={cn('w-3 h-3', msg.read ? 'text-d60' : 'text-i3')}
                    strokeWidth={2.5}
                  />
                )}
              </div>
            </div>
          </motion.div>
          );
        })}

        <div ref={messagesEndRef} />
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
                  placeholder="Enter your offer"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  className="w-full bg-wh border-2 border-g30 rounded-xl px-4 py-3 font-brand font-bold text-lg text-i0 outline-none focus:border-g50"
                />
              </div>
              <span className="font-body text-sm text-i2">per {rateUnit}</span>
            </div>
            <button
              onClick={() => {
                if (rateAmount && parseFloat(rateAmount) > 0) {
                  const offerText = `💰 Rate Offer: ${formatPHP(parseFloat(rateAmount))} per ${rateUnit}`;
                  onSendMessage(offerText, 'rate-offer', {
                    amount: parseFloat(rateAmount),
                    status: 'pending',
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

      {/* Quick Replies */}
      <AnimatePresence>
        {showQuickReplies && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="px-5 py-3 bg-wh border-t border-line"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-body font-bold text-sm text-i2">Quick Replies</span>
              <button
                onClick={() => setShowQuickReplies(false)}
                className="font-body font-bold text-xs text-i3"
              >
                Close
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => {
                    onSendMessage(reply);
                    setShowQuickReplies(false);
                  }}
                  className="bg-d10 hover:bg-d20 border border-d30 rounded-xl px-4 py-2 font-body font-semibold text-sm text-d60 whitespace-nowrap transition-colors"
                >
                  {reply}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Premium Input bar — glass effect, Apoy send button */}
      <div
        className="px-4 py-3 bg-wh/95 backdrop-blur-md border-t border-line/60 flex-shrink-0"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        {!suppressLegacyJobControls && jobStatus === 'not-started' && onStartJob && (
          <button
            onClick={onStartJob}
            className="w-full bg-pos hover:bg-pos/90 text-wh rounded-2xl py-3.5 font-body font-bold text-base mb-3 transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-md"
          >
            <Zap className="w-5 h-5" />
            Simulan ang trabaho kay {matchName}
          </button>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowQuickReplies(!showQuickReplies)}
            className="flex-shrink-0 w-11 h-11 rounded-full bg-d5 hover:bg-d10 border border-line flex items-center justify-center transition-all active:scale-95"
          >
            <MessageCircle className="w-5 h-5 text-d60" />
          </button>

          <div className="flex-1 flex items-center gap-2 bg-bg border-2 border-line rounded-2xl px-4 py-2.5 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10 transition-all">
            <input
              type="text"
              placeholder="Mag-type ng mensahe..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
            />
            <button className="flex-shrink-0 text-i3 hover:text-i1 active:scale-90 transition-all">
              <Paperclip size={18} strokeWidth={2} />
            </button>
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
          >
            <Send
              size={18}
              strokeWidth={2.5}
              className={inputText.trim() ? 'text-wh' : 'text-i3'}
            />
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {showPortfolioPicker && onSharePortfolioItem && myPortfolioItems.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
            role="dialog"
            aria-modal
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 24 }}
              className="w-full max-w-lg bg-wh rounded-t-3xl shadow-2xl max-h-[72vh] overflow-hidden flex flex-col"
            >
              <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                <span className="font-brand font-bold text-lg text-i0">Pumili ng portfolio</span>
                <button
                  type="button"
                  className="font-body font-bold text-d60 text-sm"
                  onClick={() => setShowPortfolioPicker(false)}
                >
                  Sarado
                </button>
              </div>
              <div className="overflow-y-auto p-4 space-y-3">
                {myPortfolioItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSharePortfolioItem(item);
                      setShowPortfolioPicker(false);
                    }}
                    className="w-full text-left rounded-2xl border-2 border-line p-4 hover:border-d60 transition-colors"
                  >
                    <p className="font-brand font-bold text-i0">{item.title}</p>
                    {item.description ? (
                      <p className="font-body text-sm text-i2 mt-1 line-clamp-3">{item.description}</p>
                    ) : null}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
