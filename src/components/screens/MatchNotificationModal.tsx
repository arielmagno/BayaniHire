/**
 * MatchNotificationModal — Tinder-style "It's a Match!" celebration
 *
 * Flow:
 *  1. Both users swipe right → mutual match detected
 *  2. This modal fires with confetti + photo reveal animation
 *  3. User can type a first message inline (no navigation needed)
 *  4. Tapping Send → creates conversation, navigates to Mensahe
 *  5. "Mag-swipe pa" → dismiss and continue swiping
 *
 * Brand: Dagat gradient background, Apoy send button, V2 typography
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { UserProfile } from '../../types/matching';
import { cn } from '../../lib/utils';
import { Confetti } from '../ui/Confetti';

interface MatchNotificationModalProps {
  yourPhoto: string | null;
  yourName: string;
  matchedUserPhoto: string | null;
  matchedUserName: string;
  matchedProfile: UserProfile | null;
  matchedUserSkills?: string[];
  onSendMessage: (text: string) => void;
  onViewProfile?: () => void;
  onKeepSwiping: () => void;
}

export const MatchNotificationModal: React.FC<MatchNotificationModalProps> = ({
  yourPhoto,
  yourName,
  matchedUserPhoto,
  matchedUserName,
  matchedProfile,
  matchedUserSkills = [],
  onSendMessage,
  onViewProfile,
  onKeepSwiping,
}) => {
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus message input and trigger haptic feedback after mount
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 1200);
    
    const triggerMatchHaptics = async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (Capacitor.isPluginAvailable('Haptics')) {
          const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
          await Haptics.impact({ style: ImpactStyle.Heavy });
        } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([100, 50, 100]);
        }
      } catch (e) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([100, 50, 100]);
        }
      }
    };
    void triggerMatchHaptics();

    return () => clearTimeout(t);
  }, []);

  const skills = matchedProfile?.skills ?? matchedUserSkills;
  const sharedSkills = skills.slice(0, 3);

  const handleSend = () => {
    const text = messageText.trim();
    if (!text || sending) return;
    setSending(true);
    onSendMessage(text);
  };

  const quickMessages = [
    `Kumusta ${matchedUserName.split(' ')[0]}! Interesado akong makipag-usap sa iyo.`,
    'Hi! Gusto ko sanang malaman ang tungkol sa iyong serbisyo.',
    'Magandang araw! Tuklasin natin kung paano tayo makakatulong sa isa\'t isa.',
  ];

  return (
    <motion.div
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-between overflow-hidden"
      style={{ background: 'linear-gradient(160deg, #08574d 0%, #12a898 45%, #0d8073 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35 }}
    >
      <Confetti active={true} />

      {/* Close button */}
      <div className="relative z-10 w-full flex justify-end p-5 pt-[max(20px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onKeepSwiping}
          aria-label="Isara"
          className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/25 active:scale-95 transition-all"
        >
          <X className="w-5 h-5 text-white" strokeWidth={2.5} />
        </button>
      </div>

      {/* Center content */}
      <div className="relative z-10 flex flex-col items-center px-6 flex-1 justify-center">
        {/* Sparkles badge */}
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 400, damping: 22 }}
          className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/30 rounded-full px-4 py-1.5 mb-6"
        >
          <Sparkles className="w-4 h-4 text-g50" strokeWidth={2} />
          <span className="font-body font-bold text-sm text-white tracking-wide">
            Magkatugma kayo!
          </span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          className="font-brand font-extrabold text-[clamp(2.5rem,12vw,4rem)] text-white leading-none tracking-tight mb-2 text-center"
          initial={{ y: -20, opacity: 0, scale: 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ delay: 0.25, type: 'spring', stiffness: 350, damping: 20 }}
        >
          It's a Match!
        </motion.h1>

        <motion.p
          className="font-body text-base text-white/85 text-center mb-8 leading-snug max-w-[26ch]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          Ikaw at si{' '}
          <span className="font-bold text-white">{matchedUserName.split(' ')[0]}</span>{' '}
          ay parehong interesado sa isa't isa!
        </motion.p>

        {/* Profile photos — overlapping circles */}
        <motion.div
          className="relative flex items-center justify-center mb-8"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.35, type: 'spring', stiffness: 300, damping: 18 }}
        >
          {/* Your photo */}
          <div className="relative z-10 -mr-5">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-2xl">
              {yourPhoto ? (
                <img src={yourPhoto} alt={yourName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-d10 flex items-center justify-center">
                  <span className="font-brand font-bold text-3xl text-d60">
                    {yourName?.[0]?.toUpperCase() ?? '?'}
                  </span>
                </div>
              )}
            </div>
            {/* Online ring */}
            <div className="absolute bottom-1 right-1 w-5 h-5 bg-pos rounded-full border-2 border-white" />
          </div>

          {/* Matched user photo */}
          <div className="relative z-20 -ml-5">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-2xl">
              {matchedUserPhoto ? (
                <img
                  src={matchedUserPhoto}
                  alt={matchedUserName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-a10 flex items-center justify-center">
                  <span className="font-brand font-bold text-3xl text-a50">
                    {matchedUserName?.[0]?.toUpperCase() ?? '?'}
                  </span>
                </div>
              )}
            </div>
            {/* Online ring */}
            <div className="absolute bottom-1 right-1 w-5 h-5 bg-pos rounded-full border-2 border-white" />
          </div>
        </motion.div>

        {/* Shared skills */}
        {sharedSkills.length > 0 && (
          <motion.div
            className="flex flex-wrap gap-2 justify-center mb-6"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            {sharedSkills.map((skill) => (
              <span
                key={skill}
                className="font-body font-semibold text-xs px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white"
              >
                {skill}
              </span>
            ))}
          </motion.div>
        )}
      </div>

      {/* Bottom panel — message input */}
      <motion.div
        className="relative z-10 w-full px-5 pb-[max(24px,env(safe-area-inset-bottom))] space-y-3"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.65, type: 'spring', stiffness: 280, damping: 24 }}
      >
        {/* Quick message suggestions */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {quickMessages.map((msg, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setMessageText(msg)}
              className={cn(
                'flex-shrink-0 px-4 py-2 rounded-2xl font-body text-sm font-semibold whitespace-nowrap border transition-all active:scale-95',
                messageText === msg
                  ? 'bg-white text-d60 border-white shadow-md'
                  : 'bg-white/15 text-white border-white/30 backdrop-blur-sm',
              )}
            >
              {i === 0 ? '👋 Kumusta' : i === 1 ? '💬 Tanong' : '🤝 Makipagtulungan'}
            </button>
          ))}
        </div>

        {/* Message input row */}
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-lg border border-white/50">
            <MessageCircle className="w-5 h-5 text-d60 flex-shrink-0" strokeWidth={2} />
            <input
              ref={inputRef}
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`Mag-message kay ${matchedUserName.split(' ')[0]}...`}
              className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3 min-w-0"
            />
          </div>

          {/* Send — Apoy when active */}
          <motion.button
            type="button"
            onClick={handleSend}
            disabled={!messageText.trim() || sending}
            whileTap={messageText.trim() ? { scale: 0.9 } : {}}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            style={messageText.trim() ? { boxShadow: '0 6px 20px rgba(255,95,31,0.45)' } : {}}
            className={cn(
              'flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center transition-all',
              messageText.trim() && !sending
                ? 'bg-a50 active:scale-95'
                : 'bg-white/20 cursor-not-allowed',
            )}
          >
            {sending ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-5 h-5 text-white" strokeWidth={2.5} />
            )}
          </motion.button>
        </div>

        {/* Secondary actions */}
        <div className="flex gap-3 pt-1">
          {onViewProfile && (
            <button
              type="button"
              onClick={onViewProfile}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 font-body font-bold text-sm text-white active:scale-[0.98] transition-all"
            >
              <span>Tingnan ang Profile</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </button>
          )}

          <button
            type="button"
            onClick={onKeepSwiping}
            className="flex-1 py-3.5 rounded-2xl font-body font-semibold text-sm text-white/70 active:text-white transition-all text-center"
          >
            Mag-swipe pa
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default MatchNotificationModal;
