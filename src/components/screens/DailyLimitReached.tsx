import React from 'react';
import { motion } from 'framer-motion';
import { Handshake, Lock, Clock, Zap, Users, Sparkles } from 'lucide-react';
import { Button } from '../ui';
import { useDailyLimitReached } from '../../context/MatchContext';
import { FEATURE_FLAGS, getMonetizationProgress, EARLY_ACCESS_PERKS } from '../../lib/featureFlags';

interface DailyLimitReachedProps {
  onUpgrade: () => void;
  onKeepSwiping: () => void;
}

export const DailyLimitReached: React.FC<DailyLimitReachedProps> = ({
  onUpgrade,
  onKeepSwiping,
}) => {
  const { count, limit, remaining } = useDailyLimitReached();
  const progress = getMonetizationProgress();
  
  // Calculate hours until reset (simplified - resets at midnight)
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const hoursUntilReset = Math.ceil((midnight.getTime() - now.getTime()) / (1000 * 60 * 60));
  
  // 🎉 EARLY ACCESS MODE: Show "Coming Soon" message instead of paywall
  if (!FEATURE_FLAGS.PAYMENTS_ENABLED) {
    return (
      <motion.div
        className="fixed inset-0 z-50 bg-gradient-to-br from-[#16A696]/20 via-white/95 to-[#FDB913]/20 backdrop-blur-sm flex items-center justify-center p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border-2 border-[#16A696]"
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', damping: 20 }}
        >
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-24 h-24 bg-gradient-to-br from-[#16A696] to-[#0E7A6F] rounded-full flex items-center justify-center relative">
              <Sparkles className="w-12 h-12 text-white" />
              <div className="absolute -top-2 -right-2 bg-[#FDB913] text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                EARLY ACCESS
              </div>
            </div>
          </div>
          
          {/* Heading */}
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-3">
            🎉 Keep Swiping!
          </h2>
          
          {/* Message */}
          <p className="text-gray-600 text-center mb-6 leading-relaxed">
            You're one of our <strong>first {progress.target} users</strong>! Enjoy <strong className="text-[#16A696]">unlimited likes</strong> as our thank you for being an early supporter.
          </p>
          
          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                Current Users
              </span>
              <span className="font-semibold">{progress.current} / {progress.target}</span>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#16A696] to-[#51CF66]"
                initial={{ width: 0 }}
                animate={{ width: `${progress.percentage}%` }}
                transition={{ duration: 1, delay: 0.3 }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              {progress.remaining} users until Premium features launch
            </p>
          </div>
          
          {/* Early Access Perks */}
          <div className="bg-gradient-to-br from-[#16A696]/10 to-[#51CF66]/10 rounded-2xl p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="text-xl">{EARLY_ACCESS_PERKS.title}</span>
            </h3>
            <div className="space-y-2">
              {EARLY_ACCESS_PERKS.benefits.slice(0, 4).map((benefit) => (
                <div key={benefit} className="flex items-start gap-2 text-sm">
                  <div className="w-5 h-5 bg-[#51CF66] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <span className="text-gray-700">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Premium Coming Soon Note */}
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl mb-6">
            <p className="text-sm text-yellow-800 text-center">
              <strong>Premium subscriptions coming soon!</strong><br/>
              <span className="text-xs">At 1,000 users, we'll introduce paid tiers at ₱129-219/month.<br/>
              But you'll <strong>always</strong> have unlimited access! 🎁</span>
            </p>
          </div>
          
          {/* CTA Button */}
          <Button
            onClick={onKeepSwiping}
            className="w-full py-4 bg-gradient-to-r from-[#16A696] to-[#0E7A6F] hover:from-[#0E7A6F] hover:to-[#16A696] text-white font-bold text-lg rounded-xl shadow-lg flex items-center justify-center gap-2"
          >
            <Handshake className="w-6 h-6" />
            Continue Swiping
          </Button>
          
          <p className="text-center text-xs text-gray-500 mt-4">
            Help us grow! Share BayaniHire with your friends.
          </p>
        </motion.div>
      </motion.div>
    );
  }
  
  // 💰 PAID MODE (After 1000 users): Show upgrade paywall
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20 }}
      >
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center">
            <div className="relative">
              <Handshake className="w-10 h-10 text-[#16A696]" />
              <Lock className="w-5 h-5 text-red-600 absolute -bottom-1 -right-1 bg-white rounded-full" />
            </div>
          </div>
        </div>
        
        {/* Heading */}
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
          Daily Limit Reached
        </h2>
        
        {/* Message */}
        <p className="text-gray-600 text-center mb-4">
          You've used {count} of {limit} free likes today
        </p>
        
        {/* Timer */}
        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6 p-3 bg-gray-50 rounded-xl">
          <Clock className="w-4 h-4" />
          <span>Resets in {hoursUntilReset} hours</span>
        </div>
        
        {/* Feature Comparison */}
        <div className="mb-6 p-4 bg-gradient-to-br from-[#16A696]/10 to-[#0E7A6F]/10 rounded-2xl">
          <h3 className="font-semibold text-gray-900 mb-3">Upgrade Benefits</h3>
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-[#51CF66] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs">✓</span>
              </div>
              <span className="text-gray-700"><strong>Unlimited</strong> likes per day</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-[#51CF66] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs">✓</span>
              </div>
              <span className="text-gray-700">See <strong>who liked you</strong></span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-[#51CF66] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs">✓</span>
              </div>
              <span className="text-gray-700"><strong>Undo</strong> swipes</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-[#51CF66] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs">✓</span>
              </div>
              <span className="text-gray-700"><strong>Priority</strong> in search results</span>
            </div>
          </div>
          
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-center">
              <span className="text-2xl font-bold text-[#16A696]">₱199</span>
              <span className="text-gray-600">/month</span>
            </p>
          </div>
        </div>
        
        {/* Actions */}
        <div className="space-y-3">
          <Button
            size="lg"
            fullWidth
            onClick={onUpgrade}
            icon={<Zap className="w-5 h-5" />}
          >
            Upgrade to BayaniPro
          </Button>
          
          <Button
            size="md"
            fullWidth
            variant="ghost"
            onClick={onKeepSwiping}
          >
            Keep Browsing
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};