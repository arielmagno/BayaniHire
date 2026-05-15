/**
 * JobPostSuccess Modal
 *
 * Celebration modal shown after successfully posting a job
 * Encourages users to keep swiping to increase match probability
 */

import { motion } from 'framer-motion';
import { Heart, Sparkles, TrendingUp, X, Zap } from 'lucide-react';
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
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0, y: 20 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/80 hover:bg-white transition-colors"
        >
          <X className="w-5 h-5 text-i1" />
        </button>

        {/* Success Header */}
        <div className="bg-gradient-to-br from-pos via-pos/90 to-pos/80 px-6 pt-12 pb-8 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg"
          >
            <Sparkles className="w-10 h-10 text-pos" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="font-brand text-3xl font-extrabold text-white mb-2"
          >
            Congrats! 🎉
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="font-body text-white/90 text-sm"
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
          <div className="bg-gradient-to-br from-a50 to-a60 rounded-2xl p-5 text-white">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-brand font-bold text-base mb-1">Pro Tip! ⚡</h3>
                <p className="font-body text-sm text-white/90 leading-relaxed">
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
          <p className="font-body text-sm text-i2 text-center leading-relaxed">
            Swipe on 10+ workers today to <span className="font-bold text-d60">maximize</span> your
            chances of finding the perfect match! 🎯
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 pb-6 space-y-3">
          <button
            onClick={onSwipe}
            className="w-full py-4 bg-gradient-to-r from-d60 to-d50 hover:from-d70 hover:to-d60 text-white rounded-2xl font-body font-bold text-base shadow-lg hover:shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Zap className="w-5 h-5 fill-white" />
            Start Swiping Workers
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 text-i2 font-body font-semibold text-sm hover:text-i0 transition-colors"
          >
            I'll do it later
          </button>
        </div>
      </motion.div>
    </div>
  );
};
