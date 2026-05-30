/**
 * Swipe Actions Component (V2) — Overlay Edition
 *
 * Positioned as a fixed overlay above the bottom nav.
 * Dark gradient scrim ensures buttons are readable on any image.
 */

import { motion } from 'framer-motion';
import { Handshake, RotateCcw, Megaphone, X } from 'lucide-react';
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
  <div
    className="w-full flex flex-col items-center"
    style={{
      /* Dark gradient scrim rising from bottom — keeps buttons visible on any photo colour */
      background:
        'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.38) 55%, transparent 100%)',
      paddingBottom: 'calc(82px + env(safe-area-inset-bottom, 0px))',
      paddingTop: '24px',
    }}
  >
    <div className="flex items-center justify-center gap-5">
      {/* Rewind */}
      {onRewind && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onRewind}
          aria-label="Bawi last pass"
          className="w-[50px] h-[50px] rounded-full flex items-center justify-center
                     bg-wh/15 backdrop-blur-md border border-wh/25 shadow-lg"
        >
          <RotateCcw size={20} color="white" strokeWidth={2} />
        </motion.button>
      )}

      {/* Pass — large, red ring */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.86 }}
        onClick={onPass}
        disabled={disabled}
        aria-label="Pass"
        className="w-[64px] h-[64px] rounded-full flex items-center justify-center
                   bg-wh/15 backdrop-blur-md border-[2.5px] border-neg shadow-[0_6px_24px_rgba(217,48,37,.45)]
                   disabled:opacity-40 transition-opacity"
      >
        <X size={28} color="#FF4D4D" strokeWidth={2.5} />
      </motion.button>

      {/* SOS Pasabog Broadcast */}
      {onSuperLike && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onSuperLike}
          aria-label="SOS Pasabog Broadcast"
          className="w-[50px] h-[50px] rounded-full flex items-center justify-center
                     bg-wh/15 backdrop-blur-md border border-neg/60 shadow-[0_4px_16px_rgba(217,48,37,.35)]"
        >
          <Megaphone size={22} color="#D93025" strokeWidth={2.5} />
        </motion.button>
      )}

      {/* Like — Apoy gradient */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.86 }}
        onClick={onLike}
        disabled={disabled}
        aria-label="Interested — job match"
        className="w-[64px] h-[64px] rounded-full flex items-center justify-center
                   bg-gradient-to-br from-a50 to-a60 border-[2.5px] border-a30/60
                   shadow-[0_8px_28px_rgba(255,95,31,.55)]
                   disabled:opacity-40 transition-opacity"
      >
        <Handshake size={28} color="white" strokeWidth={2.5} />
      </motion.button>
    </div>
  </div>
);
