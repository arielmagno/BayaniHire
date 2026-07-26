/**
 * JobPostSuccess Modal
 *
 * Celebration modal shown after successfully posting a job
 * Encourages users to keep swiping to increase match probability
 */

import { motion } from 'framer-motion';
import { Heart, Sparkles, Target, TrendingUp, X, Zap } from 'lucide-react';
import React from 'react';

interface JobPostSuccessModalProps {
  isOpen: boolean;
  jobTitle: string;
  onClose: () => void;
  onSwipe: () => void;
}

export const JobPostSuccessModal: React.FC<JobPostSuccessModalProps> = ({
  isOpen,
  jobTitle,
  onClose,
  onSwipe,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 font-body">
      {/* Backdrop — dark scrim */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-d90/80"
        onClick={onClose}
      />

      {/* Modal — opaque bg-wh, radius 20 */}
      <motion.div
        data-presence="focused"
        initial={{ scale: 0.8, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0, y: 20 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="relative bg-wh rounded-[20px] shadow-toast max-w-md w-full overflow-hidden"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 min-w-11 min-h-11 flex items-center justify-center rounded-full bg-wh hover:bg-bg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
          aria-label="Close success message"
        >
          <X className="w-5 h-5 text-i1" />
        </button>

        {/* Success Header */}
        <div className="bg-pos px-6 pt-12 pb-8 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-wh rounded-full flex items-center justify-center mx-auto mb-4 shadow-premium"
          >
            <Sparkles className="w-10 h-10 text-pos" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="font-brand text-[34px] font-extrabold tracking-[-0.04em] text-wh mb-2"
          >
            Job posted!
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="font-body text-wh/90 text-sm"
          >
            Your job is now live!
          </motion.p>
        </div>

        {/* Job Title */}
        <div className="px-6 py-4 bg-pos-bg border-b border-pos/20">
          <p className="font-body text-xs text-pos font-bold uppercase tracking-wide mb-1">
            Posted Job
          </p>
          <p className="font-brand text-lg font-bold text-i0 truncate">{jobTitle}</p>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-4">
          {/* Pro Tip Section */}
          <div className="bg-d5 rounded-xl p-5 text-i0">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 bg-d10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-d60" />
              </div>
              <div className="flex-1">
                <h3 className="font-brand font-bold text-base mb-1">Pro tip</h3>
                <p className="font-body text-sm text-i1 leading-relaxed">
                  Keep swiping on workers to{' '}
                  <span className="font-bold">boost your visibility</span> and get faster responses!
                </p>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-d5 rounded-xl p-4 border border-d60/20">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-d60" />
                <span className="font-body text-xs font-bold text-d60 uppercase">Match Rate</span>
              </div>
              <p className="font-brand text-2xl font-extrabold text-i0">+40%</p>
              <p className="font-body text-xs text-i2 mt-1">Active users get more matches</p>
            </div>

            <div className="bg-g10 rounded-xl p-4 border border-g50/20">
              <div className="flex items-center gap-2 mb-2">
                <Heart className="w-4 h-4 text-g50" />
                <span className="font-body text-xs font-bold text-g50 uppercase">Hire Speed</span>
              </div>
              <p className="font-brand text-2xl font-extrabold text-i0">2-3x</p>
              <p className="font-body text-xs text-i2 mt-1">Faster when you engage</p>
            </div>
          </div>

          {/* CTA */}
          <p className="flex items-center justify-center gap-2 font-body text-sm text-i2 text-center leading-relaxed">
            <Target className="h-4 w-4 shrink-0 text-d60" />
            <span>Swipe on 10+ workers today to <span className="font-bold text-d60">maximize</span> your
            chances of finding the perfect match.</span>
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 pb-6 space-y-3">
          <button
            onClick={onSwipe}
            className="w-full min-h-14 py-4 bg-a50 border-2 border-a50 hover:bg-a60 hover:border-a60 text-wh rounded-2xl font-body font-bold text-[16px] shadow-apoy transition-colors duration-150 active:scale-[0.97] flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            <Zap className="w-5 h-5" />
            Start Swiping Workers
          </button>
          <button
            onClick={onClose}
            className="w-full min-h-11 py-3 text-i2 font-body font-semibold text-sm hover:text-i0 transition-colors duration-150 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 rounded-xl"
          >
            I'll do it later
          </button>
        </div>
      </motion.div>
    </div>
  );
};
