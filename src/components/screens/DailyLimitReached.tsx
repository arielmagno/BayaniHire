import React from 'react';
import { motion } from 'framer-motion';
import { Handshake, Lock, Clock, Zap, Users, Sparkles } from 'lucide-react';
import { Button } from '../ui';
import { LogoBadge } from '../ui/Logo';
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
        data-presence="focused"
        className="fixed inset-0 z-50 flex items-center justify-center bg-d90/90 p-6 font-body"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="w-full max-w-md rounded-[20px] border border-line bg-wh p-8 shadow-toast"
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', damping: 20 }}
        >
          <LogoBadge size={36} className="mx-auto mb-4" />
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-d60">
              <Sparkles className="h-12 w-12 text-wh" />
              <div className="absolute -right-2 -top-2 rounded-full bg-g50 px-3 py-1 text-xs font-bold text-wh shadow-lg">
                EARLY ACCESS
              </div>
            </div>
          </div>
          
          {/* Heading */}
          <h2 className="mb-3 text-center font-brand text-3xl font-bold text-i0">
            Keep Swiping!
          </h2>
          
          {/* Message */}
          <p className="mb-6 text-center leading-relaxed text-i2">
            You're one of our <strong>first {progress.target} users</strong>! Enjoy <strong className="text-d60">unlimited likes</strong> as our thank you for being an early supporter.
          </p>
          
          {/* Progress Bar */}
          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between text-sm text-i2">
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                Current Users
              </span>
              <span className="font-semibold">{progress.current} / {progress.target}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-line">
              <motion.div
                className="h-full bg-d60"
                initial={{ width: 0 }}
                animate={{ width: `${progress.percentage}%` }}
                transition={{ duration: 1, delay: 0.3 }}
              />
            </div>
            <p className="mt-2 text-center text-xs text-i2">
              {progress.remaining} users until Premium features launch
            </p>
          </div>
          
          {/* Early Access Perks */}
          <div className="mb-6 rounded-[28px] border border-d10 bg-d5 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-brand font-semibold text-i0">
              <span className="text-xl">{EARLY_ACCESS_PERKS.title}</span>
            </h3>
            <div className="space-y-2">
              {EARLY_ACCESS_PERKS.benefits.slice(0, 4).map((benefit) => (
                <div key={benefit} className="flex items-start gap-2 text-sm">
                  <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-pos">
                    <span className="text-xs text-wh">✓</span>
                  </div>
                  <span className="text-i1">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Premium Coming Soon Note */}
          <div className="p-3 bg-g10 border border-g30 rounded-xl mb-6">
            <p className="text-sm text-g60 text-center">
              <strong>Premium subscriptions coming soon!</strong><br/>
              <span className="text-xs">At 1,000 users, we'll introduce paid tiers at ₱129-219/month.<br/>
              But you'll <strong>always</strong> have unlimited access! </span>
            </p>
          </div>
          
          {/* CTA Button */}
          <Button
            onClick={onKeepSwiping}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-a50 py-4 text-lg font-bold text-wh shadow-apoy transition-colors hover:bg-a60"
          >
            <Handshake className="w-6 h-6" />
            Continue Swiping
          </Button>
          
          <p className="mt-4 text-center text-xs text-i2">
            Help us grow! Share HireHero with your friends.
          </p>
        </motion.div>
      </motion.div>
    );
  }
  
  // 💰 PAID MODE (After 1000 users): Show upgrade paywall
  return (
    <motion.div
      data-presence="focused"
      className="fixed inset-0 z-50 flex items-center justify-center bg-d90/90 p-6 font-body"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="w-full max-w-sm rounded-[20px] border border-line bg-wh p-6 shadow-toast"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20 }}
      >
        <LogoBadge size={36} className="mx-auto mb-4" />
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-neg-bg rounded-full flex items-center justify-center">
            <div className="relative">
              <Handshake className="w-10 h-10 text-d60" />
              <Lock className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-wh text-neg" />
            </div>
          </div>
        </div>
        
        {/* Heading */}
        <h2 className="mb-2 text-center font-brand text-2xl font-bold text-i0">
          Daily Limit Reached
        </h2>
        
        {/* Message */}
        <p className="mb-4 text-center text-i2">
          You've used {count} of {limit} free likes today
        </p>
        
        {/* Timer */}
        <div className="mb-6 flex items-center justify-center gap-2 rounded-xl bg-bg p-3 text-sm text-i2">
          <Clock className="w-4 h-4" />
          <span>Resets in {hoursUntilReset} hours</span>
        </div>
        
        {/* Feature Comparison */}
        <div className="mb-6 rounded-[28px] border border-d10 bg-d5 p-4">
          <h3 className="mb-3 font-brand font-semibold text-i0">Upgrade Benefits</h3>
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs text-wh">✓</span>
              </div>
              <span className="text-i1"><strong>Unlimited</strong> likes per day</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs text-wh">✓</span>
              </div>
              <span className="text-i1">See <strong>who liked you</strong></span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs text-wh">✓</span>
              </div>
              <span className="text-i1"><strong>Undo</strong> swipes</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <div className="w-5 h-5 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs text-wh">✓</span>
              </div>
              <span className="text-i1"><strong>Priority</strong> in search results</span>
            </div>
          </div>
          
          <div className="mt-3 border-t border-line pt-3">
            <p className="text-center">
              <span className="font-brand text-2xl font-bold text-g60">₱199</span>
              <span className="text-i2">/month</span>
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