/**
 * GuestModePrompt Component
 * Conversion modal shown when guests try to access protected features
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Chrome, Mail, MessageSquare, Star, X, Zap } from 'lucide-react';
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
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-d90 z-[1000]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
          >
            <div data-presence="focused" className="bg-wh rounded-[20px] shadow-toast overflow-hidden font-body">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-d90/10 hover:bg-d90/20 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                aria-label="Close sign-up prompt"
              >
                <X size={18} className="text-i0" />
              </button>

              {/* Header with gradient */}
              <div className="bg-d70 px-6 pt-12 pb-8 text-center relative overflow-hidden">
                {/* Decorative circles */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-wh/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-wh/10 rounded-full blur-2xl" />

                {/* Icon */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="relative inline-flex items-center justify-center w-20 h-20 bg-wh rounded-2xl shadow-premium mb-4"
                >
                  <LogoBadge size={48} />
                </motion.div>

                {/* Title */}
                <h2 className="font-brand font-bold text-2xl text-wh mb-2 relative">
                  {content.title}
                </h2>
                <p className="font-body text-sm text-wh/80 relative">{content.subtitle}</p>
              </div>

              {/* Content */}
              <div className="px-6 py-6 bg-wh">
                {/* Features preview */}
                <div className="space-y-3 mb-6">
                  {content.features.map((feature, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="flex items-start gap-3"
                    >
                      <div className="mt-0.5 w-8 h-8 rounded-xl bg-d5 flex items-center justify-center flex-shrink-0">
                        <feature.icon size={16} strokeWidth={2.5} className="text-d60" />
                      </div>
                      <div className="flex-1">
                        <p className="font-body font-semibold text-sm text-i0 leading-tight mb-0.5">
                          {feature.title}
                        </p>
                        <p className="font-body text-xs text-i2 leading-snug">
                          {feature.description}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* CTA buttons */}
                <div className="space-y-3">
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={onSignUp}
                    className="min-h-12 w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-3.5 px-6 flex items-center justify-center gap-2 shadow-apoy transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                  >
                    <Mail size={18} strokeWidth={2.5} />
                    <span>Sign Up with Email</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={onSignUp}
                    className="min-h-12 w-full bg-wh hover:bg-d5 text-i0 font-body font-bold text-base rounded-2xl py-3.5 px-6 flex items-center justify-center gap-2 border border-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    <Chrome className="h-5 w-5 text-d60" />
                    <span>Continue with Google</span>
                  </motion.button>

                  <button
                    onClick={onLogin}
                    className="min-h-11 w-full text-center font-body text-sm text-d60 hover:text-d80 font-semibold transition-colors py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    Already have an account? <span className="underline">Log in</span>
                  </button>
                </div>

                {/* Footer text */}
                <p className="text-center font-body text-xs text-i3 mt-4 leading-relaxed">
                  Join 50,000+ Filipinos using HireHero
                </p>
              </div>
            </div>
          </motion.div>
        </>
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
