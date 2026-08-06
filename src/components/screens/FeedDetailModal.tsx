import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  MapPin,
  Star,
  Briefcase,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import React from 'react';
import { formatPHP } from '../../lib/utils';
import type { JobPosting, UserProfile } from '../../types/matching';
import { Avatar, SaveButton, VerificationBadge } from '../ui';
import { LogoBadge } from '../ui/Logo';

export interface FeedItemData {
  id: string;
  type: 'offering' | 'job';
  title: string;
  description: string;
  skills: string[];
  distance: number;
  
  // Offering specifics
  rate?: number;
  rateMax?: number;
  rateType?: 'fixed' | 'hourly' | 'daily' | 'negotiable';
  isNegotiable?: boolean;
  
  // Job specifics
  budgetMin?: number;
  budgetMax?: number;
  budgetType?: 'hourly' | 'daily' | 'fixed' | 'negotiable';
  
  // Poster specifics
  posterId: string;
  posterName: string;
  posterPhoto?: string;
  posterRating?: number;
  posterVerified?: boolean;
}

interface FeedDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: FeedItemData | null;
  hasExpressedInterest: boolean;
  onAction: () => Promise<void>;
  isActionLoading: boolean;
  isGuest?: boolean;
  /** Current user posted this job — never show Apply. */
  isOwnPost?: boolean;
  onViewOwnPost?: () => void;
}

export const FeedDetailModal: React.FC<FeedDetailModalProps> = ({
  isOpen,
  onClose,
  item,
  hasExpressedInterest,
  onAction,
  isActionLoading,
  isGuest = false,
  isOwnPost = false,
  onViewOwnPost,
}) => {
  if (!isOpen || !item) return null;

  const isClientView = item.type === 'offering'; // Client looking at worker offering
  const rating = item.posterRating ?? 0;
  const ratingText = rating > 0 ? rating.toFixed(1) : 'New';

  // Format pricing display
  let priceText = '';
  let rateSuffix = '';

  if (item.type === 'offering') {
    if (item.rateType === 'negotiable') {
      priceText = 'Negotiable';
    } else if (item.rate) {
      priceText = formatPHP(item.rate);
      rateSuffix = item.rateType === 'hourly' ? '/hr' : item.rateType === 'daily' ? '/day' : '/fixed';
      if (item.isNegotiable) {
        rateSuffix += ' (Negotiable)';
      }
    }
  } else {
    // Job Posting pricing
    if (item.budgetMin && item.budgetMax) {
      priceText = `${formatPHP(item.budgetMin)} - ${formatPHP(item.budgetMax)}`;
      rateSuffix = item.budgetType === 'hourly' ? '/hr' : item.budgetType === 'daily' ? '/day' : '/project';
    } else if (item.budgetMin) {
      priceText = formatPHP(item.budgetMin);
      rateSuffix = item.budgetType === 'hourly' ? '/hr' : item.budgetType === 'daily' ? '/day' : '/project';
    } else {
      priceText = 'Budget Negotiable';
    }
  }

  // Adapt the feed item to the shape SaveButton needs. A job saves as a job; a
  // worker offering saves the worker (by poster id). Only the snapshot fields are
  // read, so a partial object is safe here.
  const saveTarget =
    item.type === 'job'
      ? {
          kind: 'job' as const,
          job: {
            id: item.id,
            hirerId: item.posterId,
            hirerName: item.posterName,
            title: item.title,
            description: item.description,
            skillsRequired: item.skills,
            location: { lat: 0, lng: 0 },
            budget: {
              min: item.budgetMin ?? 0,
              max: item.budgetMax ?? 0,
              currency: 'PHP',
              type: item.budgetType ?? 'negotiable',
            },
            status: 'active',
            postedAt: new Date(),
          } as JobPosting,
        }
      : {
          kind: 'worker' as const,
          worker: {
            id: item.posterId,
            name: item.posterName,
            photoURL: item.posterPhoto,
            rating: item.posterRating,
            skills: item.skills,
          } as UserProfile,
        };

  return (
    <AnimatePresence>
      <div data-presence="focused" className="fixed inset-0 z-[150] flex items-center justify-center p-4 font-body">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-i0/60 backdrop-blur-sm"
        />

        {/* Modal Sheet Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', stiffness: 350, damping: 28 }}
          className="relative max-w-md w-full bg-wh rounded-[20px] overflow-hidden shadow-2xl flex flex-col max-h-[85vh] z-10 border border-line"
        >
          {/* Header */}
          <div className="sticky top-0 bg-wh px-6 py-5 border-b border-line flex items-center justify-between z-10 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <LogoBadge size={28} />
              <span className="font-brand font-black text-xs uppercase tracking-wider text-d60 bg-d10/60 px-2.5 py-1 rounded-full">
                {isClientView ? 'Skill Offering' : 'Job Posting'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {!isGuest && !isOwnPost ? (
                <SaveButton target={saveTarget} variant="plain" size="sm" />
              ) : null}
              <button
                onClick={onClose}
                type="button"
                className="w-11 h-11 rounded-full bg-d5 hover:bg-d10 text-i1 flex items-center justify-center transition-colors active:scale-90"
                aria-label="Close details"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Poster Card Section */}
            <div className="flex items-center gap-3.5 bg-wh border border-line rounded-[28px] p-4 shadow-sm">
              <Avatar
                src={item.posterPhoto}
                name={item.posterName}
                size={48}
                verified={item.posterVerified}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h4 className="font-brand font-bold text-base text-i0 truncate leading-snug">
                    {item.posterName}
                  </h4>
                  {item.posterVerified && <VerificationBadge tier={2} size="sm" />}
                </div>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <div className="flex items-center gap-0.5">
                    <Star className="w-3.5 h-3.5 fill-g50 text-g50" />
                    <span className="font-body font-bold text-xs text-i0">{ratingText}</span>
                  </div>
                  <div className="flex items-center gap-1 text-i2">
                    <MapPin className="w-3.5 h-3.5 text-d60 shrink-0" />
                    <span className="font-body font-semibold text-xs text-i1 truncate">
                      {item.distance.toFixed(1)} km away
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Receipt Ticket Details Card */}
            <div className="bg-wh border border-line rounded-[28px] p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-brand font-black text-xl text-i0 leading-tight">
                  {item.title}
                </h3>
              </div>

              <div className="border-t border-line/50 my-1" />

              <div className="space-y-1">
                <span className="font-brand font-bold text-xs text-i3 uppercase tracking-wider">
                  Description
                </span>
                <p className="font-body text-sm text-i1 leading-relaxed whitespace-pre-wrap">
                  {item.description}
                </p>
              </div>

              {item.skills && item.skills.length > 0 && (
                <div className="space-y-2">
                  <span className="font-brand font-bold text-xs text-i3 uppercase tracking-wider block">
                    {isClientView ? 'Service Category & Tags' : 'Required Skills'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-xs font-body font-bold px-3 py-1 rounded-full bg-d5 border border-line text-d70"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing receipt card */}
            <div className="bg-g10 border border-g30/40 rounded-[28px] p-5 shadow-sm flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <Briefcase size={14} className="text-g50" />
                <span className="font-brand font-bold text-xs uppercase tracking-wider text-g50">
                  {isClientView ? 'Worker Rate' : 'Estimated Budget'}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="font-brand font-black text-3xl text-g50 leading-tight">
                  {priceText}
                </span>
                {rateSuffix && (
                  <span className="font-body font-bold text-sm text-g50/80">
                    {rateSuffix}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Footer Call-To-Action */}
          <div className="sticky bottom-0 z-10 flex shrink-0 flex-col gap-2 border-t border-line bg-wh px-6 py-4">
            {isOwnPost ? (
              <>
                <p className="text-center font-body text-xs leading-snug text-i2">
                  You posted this job — you can&apos;t apply to your own listing.
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onViewOwnPost}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-d60 py-4 font-brand text-base font-extrabold text-wh shadow-sm transition-all hover:bg-d70"
                >
                  View applications &amp; status
                </motion.button>
              </>
            ) : hasExpressedInterest ? (
              <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-pos/30 bg-pos/15 py-3.5 font-body text-base font-bold text-pos shadow-inner">
                <CheckCircle2 className="h-5 w-5 fill-pos text-wh" />
                <span>{isClientView ? 'Interest Sent' : 'Applied'}</span>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onAction}
                disabled={isActionLoading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-a50 py-4 font-brand text-base font-extrabold text-wh shadow-apoy transition-all hover:bg-a60 disabled:opacity-60"
              >
                {isActionLoading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-wh border-t-transparent" />
                ) : (
                  <>
                    {isGuest && <Lock size={16} />}
                    {isClientView ? 'Send Interest' : 'Apply to Job'}
                  </>
                )}
              </motion.button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
