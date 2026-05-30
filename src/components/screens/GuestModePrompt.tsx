/**
 * GuestModePrompt Component
 * Conversion modal shown when guests try to access protected features
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Mail, MessageSquare, Star, X, Zap } from 'lucide-react';
import React from 'react';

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
            className="fixed inset-0 bg-i0/60 backdrop-blur-sm z-[1000]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
          >
            <div className="bg-wh rounded-3xl shadow-2xl overflow-hidden">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-i0/10 hover:bg-i0/20 flex items-center justify-center transition-colors"
              >
                <X size={18} className="text-i0" />
              </button>

              {/* Header with gradient */}
              <div className="bg-gradient-to-br from-neg to-neg/80 px-6 pt-12 pb-8 text-center relative overflow-hidden">
                {/* Decorative circles */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-wh/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-wh/10 rounded-full blur-2xl" />

                {/* Icon */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="relative inline-flex items-center justify-center w-20 h-20 bg-wh rounded-2xl shadow-lg mb-4"
                >
                  <Lock size={36} strokeWidth={2} className="text-neg" />
                </motion.div>

                {/* Title */}
                <h2 className="font-brand font-bold text-2xl text-wh mb-2 relative">
                  {content.title}
                </h2>
                <p className="font-body text-sm text-wh/80 relative">{content.subtitle}</p>
              </div>

              {/* Content */}
              <div className="px-6 py-6 bg-white">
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
                      <div className="mt-0.5 w-8 h-8 rounded-lg bg-neg-bg flex items-center justify-center flex-shrink-0">
                        <feature.icon size={16} strokeWidth={2.5} className="text-neg" />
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
                    className="w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-3.5 px-6 flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <Mail size={18} strokeWidth={2.5} />
                    <span>Sign Up with Email</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={onSignUp}
                    className="w-full bg-wh hover:bg-d5 text-i0 font-body font-bold text-base rounded-2xl py-3.5 px-6 flex items-center justify-center gap-2 border-2 border-line transition-colors"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </motion.button>

                  <button
                    onClick={onLogin}
                    className="w-full text-center font-body text-sm text-neg hover:text-neg/80 font-semibold transition-colors py-2"
                  >
                    Already have an account? <span className="underline">Log in</span>
                  </button>
                </div>

                {/* Footer text */}
                <p className="text-center font-body text-xs text-i3 mt-4 leading-relaxed">
                  Join 50,000+ Filipinos using BayaniHire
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
        title: 'Join BayaniHire',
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
