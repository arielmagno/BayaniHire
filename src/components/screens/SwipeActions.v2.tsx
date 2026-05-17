/**
 * Swipe Actions Component (V2)
 *
 * Tinder-style action buttons for swiping
 */

import { motion } from 'framer-motion';
import { Handshake, RotateCcw, Star, X } from 'lucide-react';
import type { FC } from 'react';

interface SwipeActionsProps {
  onLike: () => void;
  onPass: () => void;
  onRewind?: () => void;
  onSuperLike?: () => void;
  disabled?: boolean;
}

export const SwipeActions: FC<SwipeActionsProps> = ({
  onLike,
  onPass,
  onRewind,
  onSuperLike,
  disabled,
}) => (
  <div className="flex items-center justify-center gap-5 pb-[82px] pt-3.5">
    {/* Pass */}
    <motion.button
      whileTap={{ scale: 0.88 }}
      onClick={onPass}
      disabled={disabled}
      aria-label="Pass"
      className="w-[58px] h-[58px] rounded-full bg-wh border-[1.5px] border-neg
                 flex items-center justify-center shadow-[0_4px_18px_rgba(217,48,37,.26)]
                 disabled:opacity-40 transition-opacity"
    >
      <X size={24} color="#D93025" strokeWidth={2.5} />
    </motion.button>

    {/* Rewind */}
    {onRewind && (
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={onRewind}
        aria-label="Rewind"
        className="w-[46px] h-[46px] rounded-full bg-wh border-[1.5px] border-i3
                   flex items-center justify-center shadow-sm"
      >
        <RotateCcw size={18} color="#B5AFA8" strokeWidth={2} />
      </motion.button>
    )}

    {/* Super Like */}
    {onSuperLike && (
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={onSuperLike}
        aria-label="Super Like"
        className="w-[46px] h-[46px] rounded-full bg-wh border-[1.5px] border-g50
                   flex items-center justify-center shadow-[0_4px_14px_rgba(240,165,0,.28)]"
      >
        <Star size={20} color="#F0A500" strokeWidth={2} />
      </motion.button>
    )}

    {/* Like */}
    <motion.button
      whileTap={{ scale: 0.88 }}
      onClick={onLike}
      disabled={disabled}
      aria-label="Interested — job match"
      className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-d50 to-d60
                 flex items-center justify-center shadow-[0_6px_22px_rgba(12,168,152,.40)]
                 disabled:opacity-40 transition-opacity"
    >
      <Handshake size={24} color="white" strokeWidth={2.5} />
    </motion.button>
  </div>
);
