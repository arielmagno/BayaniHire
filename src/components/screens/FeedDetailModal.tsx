import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  MapPin,
  Star,
  Briefcase,
  DollarSign,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import React from 'react';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, VerificationBadge } from '../ui';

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
}

export const FeedDetailModal: React.FC<FeedDetailModalProps> = ({
  isOpen,
  onClose,
  item,
  hasExpressedInterest,
  onAction,
  isActionLoading,
  isGuest = false,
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

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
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
          className="relative max-w-md w-full bg-bg rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[85vh] z-10 border border-line"
        >
          {/* Header */}
          <div className="sticky top-0 bg-wh px-6 py-5 border-b border-line flex items-center justify-between z-10 flex-shrink-0">
            <div>
              <span className="font-brand font-black text-xs uppercase tracking-wider text-d60 bg-d10/60 px-2.5 py-1 rounded-full">
                {isClientView ? 'Service Offering' : 'Job Posting'}
              </span>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="w-9 h-9 rounded-full bg-d5 hover:bg-d10 text-i1 flex items-center justify-center transition-colors active:scale-90"
              aria-label="Close details"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Poster Card Section */}
            <div className="flex items-center gap-3.5 bg-wh border border-line rounded-3xl p-4 shadow-sm">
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
          <div className="sticky bottom-0 bg-wh border-t border-line px-6 py-4 flex items-center justify-between z-10 flex-shrink-0">
            {hasExpressedInterest ? (
              <div className="w-full flex items-center justify-center gap-2 bg-pos/15 border border-pos/30 text-pos rounded-2xl py-3.5 font-body font-bold text-base shadow-inner">
                <CheckCircle2 className="w-5 h-5 fill-pos text-white" />
                <span>{isClientView ? 'Interest Sent' : 'Applied'}</span>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onAction}
                disabled={isActionLoading}
                className={cn(
                  'w-full py-4 rounded-2xl font-brand font-extrabold text-base text-wh transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer',
                  isClientView
                    ? 'bg-gradient-to-r from-a50 to-a60 shadow-a50/20'
                    : 'bg-gradient-to-r from-d60 to-d50 shadow-d60/20'
                )}
              >
                {isActionLoading ? (
                  <div className="w-5 h-5 border-2 border-wh border-t-transparent rounded-full animate-spin" />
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
