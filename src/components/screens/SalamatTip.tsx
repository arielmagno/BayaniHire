/**
 * Salamat Tip Component
 *
 * In-app tipping system to show appreciation for excellent service
 * "Salamat" = Filipino for "Thank you"
 */

import { type FC, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Star, Sparkles, Send, CheckCircle2, ArrowLeft, MessageSquare } from 'lucide-react';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { VerificationBadge } from '../ui/VerificationBadge';
import type { UserProfile } from '../../types/matching';

interface SalamatTipProps {
  worker: UserProfile;
  jobId: string;
  onClose: () => void;
  onTipComplete?: (amount: number, message: string) => void;
}

const TIP_PRESETS = [
  { amount: 20, label: 'Small', emoji: '☕', desc: 'Coffee money' },
  { amount: 50, label: 'Nice', emoji: '🍔', desc: 'Lunch money' },
  { amount: 100, label: 'Great', emoji: '🎉', desc: 'Well deserved' },
  { amount: 200, label: 'Excellent', emoji: '🌟', desc: 'Outstanding!' },
];

const QUICK_MESSAGES = [
  'Salamat! Excellent work!',
  'Thank you for the great service!',
  "Galing mo! (You're amazing!)",
  'Will hire again! 5 stars!',
  'Professional and fast. Salamat!',
];

export const SalamatTip: FC<SalamatTipProps> = ({ worker, jobId, onClose, onTipComplete }) => {
  const [phase, setPhase] = useState<'select' | 'message' | 'sending' | 'complete'>('select');
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [showConfetti, setShowConfetti] = useState(false);

  const handleSendTip = useCallback(() => {
    setPhase('sending');

    // Simulate payment processing
    setTimeout(() => {
      setPhase('complete');
      setShowConfetti(true);

      // Callback after animation
      setTimeout(() => {
        onTipComplete?.(customAmount ? parseInt(customAmount) : selectedAmount, message);
      }, 3000);
    }, 1500);
  }, [selectedAmount, customAmount, message, onTipComplete]);

  const finalAmount = customAmount ? parseInt(customAmount) : selectedAmount;

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      className="fixed inset-0 bg-gradient-to-br from-[#F0A500] to-[#C88600] z-50 overflow-y-auto"
    >
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {Array.from({ length: 50 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{
                x: Math.random() * window.innerWidth,
                y: -20,
                rotate: 0,
                opacity: 1,
              }}
              animate={{
                y: window.innerHeight + 20,
                rotate: Math.random() * 720,
                opacity: 0,
              }}
              transition={{
                duration: Math.random() * 2 + 2,
                delay: Math.random() * 0.5,
                ease: 'linear',
              }}
              className="absolute w-3 h-3 rounded-full"
              style={{
                backgroundColor: ['#F0A500', '#FF5F1F', '#22BFB0', '#16A057'][
                  Math.floor(Math.random() * 4)
                ],
              }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 bg-[#C88600]/80 backdrop-blur-md border-b border-white/10 z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 border border-white/25
                       flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft size={18} color="white" strokeWidth={2} />
          </button>
          <div className="flex-1">
            <h1 className="font-brand font-bold text-white text-[18px] leading-tight">
              Send a Salamat Tip
            </h1>
            <p className="font-body text-white/80 text-xs mt-0.5">Show your appreciation</p>
          </div>
          <Heart size={24} color="white" fill="white" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-6 pb-24">
        {/* Worker Card */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
          <div className="flex items-center gap-3 mb-3">
            <Avatar
              src={worker.photoURL}
              initials={worker.initials}
              accentColor={worker.accentColor || '#F0A500'}
              size={56}
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-brand font-bold text-white text-lg">{worker.name}</h3>
                {worker.verificationTier && (
                  <VerificationBadge tier={worker.verificationTier as 1 | 2 | 3 | 4} size="sm" />
                )}
              </div>
              <p className="font-body text-white/80 text-sm">
                {worker.skill || (worker.skills && worker.skills[0]) || 'Skilled Worker'}
              </p>
            </div>
          </div>
          {worker.rating && (
            <div className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg">
              <Star size={16} fill="#F0A500" color="#F0A500" />
              <span className="font-body font-semibold text-white text-sm">
                {worker.rating.toFixed(1)} rating • {worker.reviewCount || 0} reviews
              </span>
            </div>
          )}
        </div>

        {/* Amount Selection Phase */}
        {phase === 'select' && (
          <>
            <div>
              <h2 className="font-brand font-bold text-white text-lg mb-3 flex items-center gap-2">
                <Sparkles size={20} />
                Choose Tip Amount
              </h2>

              {/* Preset Amounts */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                {TIP_PRESETS.map((preset) => (
                  <button
                    key={preset.amount}
                    onClick={() => {
                      setSelectedAmount(preset.amount);
                      setCustomAmount('');
                    }}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all text-left',
                      selectedAmount === preset.amount && !customAmount
                        ? 'bg-white text-[#C88600] border-white shadow-lg scale-105'
                        : 'bg-white/10 text-white border-white/20',
                    )}
                  >
                    <div className="text-3xl mb-2">{preset.emoji}</div>
                    <div className="font-brand font-bold text-xl mb-1">
                      {formatPHP(preset.amount)}
                    </div>
                    <div className="font-body text-xs opacity-80">
                      {preset.label} • {preset.desc}
                    </div>
                  </button>
                ))}
              </div>

              {/* Custom Amount */}
              <div className="relative">
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Or enter custom amount..."
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20
                             text-white placeholder-white/40 font-brand text-lg
                             focus:outline-none focus:ring-2 focus:ring-white"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 font-body">
                  PHP
                </span>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setPhase('message')}
              disabled={!selectedAmount && !customAmount}
              className={cn(
                'w-full py-4 rounded-[18px] font-brand font-bold text-[#C88600] text-[17px]',
                'bg-white shadow-lg',
                'flex items-center justify-center gap-2',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              Continue to Message
              <ArrowLeft size={20} className="rotate-180" />
            </motion.button>
          </>
        )}

        {/* Message Phase */}
        {phase === 'message' && (
          <>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
              <div className="flex items-center justify-between mb-2">
                <span className="font-body text-white/80 text-sm">Tip Amount:</span>
                <span className="font-brand font-bold text-white text-2xl">
                  {formatPHP(finalAmount)}
                </span>
              </div>
            </div>

            <div>
              <h2 className="font-brand font-bold text-white text-lg mb-3 flex items-center gap-2">
                <MessageSquare size={20} />
                Add a Message (Optional)
              </h2>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a personal message..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20
                           text-white placeholder-white/40 font-body resize-none mb-3
                           focus:outline-none focus:ring-2 focus:ring-white"
              />

              <p className="font-body text-white/60 text-xs mb-3">Quick messages:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_MESSAGES.map((quickMsg) => (
                  <button
                    key={quickMsg}
                    onClick={() => setMessage(quickMsg)}
                    className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20
                               text-white font-body text-xs hover:bg-white/20 transition-colors"
                  >
                    {quickMsg}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleSendTip}
                className={cn(
                  'w-full py-4 rounded-[18px] font-brand font-bold text-[#C88600] text-[17px]',
                  'bg-white shadow-lg',
                  'flex items-center justify-center gap-2',
                )}
              >
                <Send size={20} strokeWidth={2.5} />
                Send {formatPHP(finalAmount)} Tip
              </motion.button>

              <button
                onClick={() => setPhase('select')}
                className="w-full py-3 rounded-xl font-body font-semibold text-white text-sm
                           bg-white/10 hover:bg-white/20 transition-colors"
              >
                Back to Amount
              </button>
            </div>
          </>
        )}

        {/* Sending Phase */}
        {phase === 'sending' && (
          <div className="text-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-white/20 
                         flex items-center justify-center border-4 border-white"
            >
              <Sparkles size={40} color="white" />
            </motion.div>

            <h2 className="font-brand font-bold text-white text-2xl mb-2">Sending Tip...</h2>
            <p className="font-body text-white/80 text-sm">Processing payment</p>
          </div>
        )}

        {/* Complete Phase */}
        {phase === 'complete' && (
          <div className="text-center py-12">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-white 
                         flex items-center justify-center relative"
            >
              <CheckCircle2 size={48} color="#16A057" strokeWidth={2} />
              <motion.div
                animate={{ scale: [1, 1.5, 0] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="absolute inset-0 rounded-full border-4 border-white"
              />
            </motion.div>

            <h2 className="font-brand font-bold text-white text-3xl mb-2">Salamat Sent! 🎉</h2>
            <p className="font-body text-white/80 text-sm mb-6">
              {worker.name} will receive {formatPHP(finalAmount)}
            </p>

            <div className="bg-white/10 rounded-2xl p-6 backdrop-blur-sm border border-white/20">
              <p className="font-body text-white text-sm leading-relaxed">
                Your tip helps support skilled Filipino workers. Thank you for showing appreciation!
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
