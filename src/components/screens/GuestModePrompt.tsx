/**
 * GuestModePrompt Component
 * Conversion modal shown when guests try to access protected features
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Chrome, Mail, MessageSquare, ShieldCheck, Star, X, Zap } from 'lucide-react';
import React from 'react';
import { LogoBadge } from '../ui/Logo';

interface GuestModePromptProps {
  isOpen: boolean;
  trigger: 'swipe-limit' | 'view-profile' | 'message' | 'booking' | 'post-job';
  remainingSwipes?: number;
  onSignUp: () => void;
  onLogin: () => void;
  onClose: () => void;
}

export const GuestModePrompt: React.FC<GuestModePromptProps> = ({
  isOpen,
  trigger,
  remainingSwipes = 0,
  onSignUp,
  onLogin,
  onClose,
}) => {
  const content = getContentByTrigger(trigger, remainingSwipes);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-end justify-center font-body">
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close sign-up prompt"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-i0/70 backdrop-blur-sm"
          />

          {/* Sheet — content-sized, clamped so it never covers the status bar */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={content.title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className="relative z-[1001] flex max-h-[calc(100dvh-env(safe-area-inset-top)-12px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-wh shadow-toast"
          >
            {/* ── Branded hero (Dagat) ── */}
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-b from-d60 to-d80 px-6 pb-7 pt-3 text-center text-wh">
              {/* Soft brand glows */}
              <div
                aria-hidden
                className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-wh/10 blur-3xl"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full bg-a50/20 blur-3xl"
              />

              {/* Grab handle */}
              <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-wh/30" aria-hidden />

              {/* Close */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign-up prompt"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-wh/15 text-wh transition-colors hover:bg-wh/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wh/70"
              >
                <X size={18} aria-hidden />
              </button>

              {/* Logo */}
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 18 }}
                className="relative mx-auto mb-3.5 inline-flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-wh shadow-premium"
              >
                <LogoBadge size={44} />
              </motion.div>

              <h2 className="relative font-brand text-[26px] font-extrabold leading-tight tracking-tight">
                {content.title}
              </h2>
              <p className="relative mt-1.5 font-body text-sm leading-snug text-wh/80">
                {content.subtitle}
              </p>
            </div>

            {/* ── Body ── */}
            <div
              className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-5"
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
            >
              {/* Feature highlights */}
              <ul className="space-y-3.5">
                {content.features.map((feature, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + index * 0.06, ease: 'easeOut' }}
                    className="flex items-start gap-3.5"
                  >
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                      <feature.icon size={18} strokeWidth={2.4} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-brand text-[15px] font-bold leading-tight text-i0">
                        {feature.title}
                      </p>
                      <p className="mt-0.5 font-body text-[13px] leading-snug text-i2">
                        {feature.description}
                      </p>
                    </div>
                  </motion.li>
                ))}
              </ul>

              {/* CTAs */}
              <div className="mt-6 space-y-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onSignUp}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-a50 px-6 font-brand text-base font-bold text-wh shadow-apoy transition-colors hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-a50 focus-visible:ring-offset-2"
                >
                  <Mail size={18} strokeWidth={2.5} aria-hidden />
                  <span>Sign Up with Email</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onSignUp}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-wh px-6 font-brand text-base font-bold text-i0 transition-colors hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                >
                  <Chrome className="h-5 w-5 text-d60" aria-hidden />
                  <span>Continue with Google</span>
                </motion.button>
              </div>

              {/* Log in */}
              <button
                type="button"
                onClick={onLogin}
                className="mt-3 min-h-11 w-full rounded-xl text-center font-body text-sm text-i2 transition-colors hover:text-i0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                Already have an account?{' '}
                <span className="font-bold text-d60 underline underline-offset-2">Log in</span>
              </button>

              {/* Trust */}
              <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-line/70 pt-4 font-body text-xs text-i3">
                <ShieldCheck className="h-3.5 w-3.5 text-d60" aria-hidden />
                <span>Join 50,000+ Filipinos using HireHero</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// Content variations based on trigger
function getContentByTrigger(trigger: GuestModePromptProps['trigger'], remainingSwipes: number) {
  switch (trigger) {
    case 'swipe-limit':
      return {
        title: 'Love what you see?',
        subtitle: `You've browsed ${remainingSwipes <= 0 ? '10' : 'many'} profiles. Sign up to see more!`,
        features: [
          {
            icon: Zap,
            title: 'Unlimited browsing',
            description: 'Swipe through thousands of verified workers',
          },
          {
            icon: MessageSquare,
            title: 'Direct messaging',
            description: 'Chat with workers instantly',
          },
          {
            icon: Star,
            title: 'Save favorites',
            description: 'Bookmark workers you want to hire later',
          },
        ],
      };

    case 'view-profile':
      return {
        title: 'Want to see more?',
        subtitle: 'Sign up to view full profiles and contact details',
        features: [
          {
            icon: Star,
            title: 'See full portfolios',
            description: 'View past work, certifications, and reviews',
          },
          {
            icon: MessageSquare,
            title: 'Contact directly',
            description: 'Message workers without intermediaries',
          },
          {
            icon: Zap,
            title: 'Book instantly',
            description: 'Schedule and hire workers same-day',
          },
        ],
      };

    case 'message':
      return {
        title: 'Ready to connect?',
        subtitle: 'Sign up to start messaging workers',
        features: [
          {
            icon: MessageSquare,
            title: 'Direct chat',
            description: 'Talk to workers in real-time',
          },
          {
            icon: Zap,
            title: 'Quick responses',
            description: 'Get replies within minutes',
          },
          {
            icon: Star,
            title: 'Zero commission',
            description: 'No fees on communication or hiring',
          },
        ],
      };

    case 'booking':
      return {
        title: 'Ready to hire?',
        subtitle: 'Create an account to book this worker',
        features: [
          {
            icon: Zap,
            title: 'Instant booking',
            description: 'Schedule workers same-day',
          },
          {
            icon: Star,
            title: 'Verified workers',
            description: 'All workers are ID-verified',
          },
          {
            icon: MessageSquare,
            title: 'Secure platform',
            description: 'Payment protection and support',
          },
        ],
      };

    case 'post-job':
      return {
        title: 'Post your job',
        subtitle: 'Sign up to reach thousands of qualified workers',
        features: [
          {
            icon: Zap,
            title: 'Get matched fast',
            description: 'Receive applications within hours',
          },
          {
            icon: Star,
            title: 'Zero commission',
            description: 'No fees to post jobs or hire',
          },
          {
            icon: MessageSquare,
            title: 'Direct communication',
            description: 'Chat with applicants directly',
          },
        ],
      };

    default:
      return {
        title: 'Join HireHero',
        subtitle: 'Sign up to unlock all features',
        features: [
          {
            icon: Zap,
            title: 'Full access',
            description: 'Use all features without limits',
          },
          {
            icon: MessageSquare,
            title: 'Connect directly',
            description: 'Message and hire workers',
          },
          {
            icon: Star,
            title: 'Zero fees',
            description: 'No commission on any transaction',
          },
        ],
      };
  }
}

export default GuestModePrompt;
