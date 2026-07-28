/**
 * Swipe Actions Component (V2) — Overlay Edition
 *
 * Positioned as a fixed overlay above the bottom nav.
 * Dark gradient scrim ensures buttons are readable on any image.
 *
 * \u2728 RADIX UI INTEGRATION 2026:
 * - Radix Tooltip for action button hints
 * - Improved accessibility with ARIA labels
 */

import * as Tooltip from '@radix-ui/react-tooltip';
import { motion } from 'framer-motion';
import { Handshake, RotateCcw, X, Zap } from 'lucide-react';
import type { FC } from 'react';
import { SPRING_SNAPPY } from '../../lib/motion';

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
  <Tooltip.Provider delayDuration={200}>
    <div
      data-tour="swipe-actions"
      className="flex w-full flex-col items-center bg-transparent"
      style={{
        paddingBottom: 'calc(78px + env(safe-area-inset-bottom, 0px))',
        paddingTop: '12px',
      }}
    >
      <motion.div
        className="flex items-center justify-center gap-5"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_SNAPPY, delay: 0.05 }}
      >
        {/* Rewind */}
        {onRewind && (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={onRewind}
                aria-label="Bawi last pass"
                className="w-[50px] h-[50px] rounded-full flex items-center justify-center
                           bg-d80 border border-d30 shadow-lg"
              >
                <RotateCcw size={20} className="text-wh" strokeWidth={2} />
              </motion.button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="bg-i0 text-wh font-body font-semibold text-xs px-3 py-2 rounded-lg shadow-xl z-[100]"
                sideOffset={8}
              >
                Undo last pass
                <Tooltip.Arrow className="fill-i0" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )}

        {/* Pass — large, solid red */}
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              whileHover={{ scale: 1.06 }}
              transition={SPRING_SNAPPY}
              onClick={onPass}
              disabled={disabled}
              aria-label="Pass"
              className="w-[64px] h-[64px] rounded-full flex items-center justify-center
                         bg-neg border-[2.5px] border-neg/60 shadow-toast
                         disabled:opacity-40 transition-opacity"
            >
              <X size={28} className="text-wh" strokeWidth={2.5} />
            </motion.button>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              className="bg-i0 text-wh font-body font-semibold text-xs px-3 py-2 rounded-lg shadow-xl z-[100]"
              sideOffset={8}
            >
              Skip (swipe left)
              <Tooltip.Arrow className="fill-i0" />
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>

        {/* SOS Pasabog Broadcast */}
        {onSuperLike && (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={onSuperLike}
                aria-label="SOS Pasabog Broadcast"
                className="w-[50px] h-[50px] rounded-full flex items-center justify-center
                           bg-d80 border border-neg/60 shadow-toast"
              >
                <Zap size={22} strokeWidth={2.5} className="fill-neg text-neg" />
              </motion.button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="bg-i0 text-wh font-body font-semibold text-xs px-3 py-2 rounded-lg shadow-xl z-[100]"
                sideOffset={8}
              >
                SOS Broadcast – urgent job
                <Tooltip.Arrow className="fill-i0" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )}

        {/* Like — Apoy gradient */}
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              whileHover={{ scale: 1.06 }}
              transition={SPRING_SNAPPY}
              onClick={onLike}
              disabled={disabled}
              aria-label="Interested — job match"
              className="w-[64px] h-[64px] rounded-full flex items-center justify-center
                         bg-a50 border-[2.5px] border-a30/60
                         shadow-apoy
                         disabled:opacity-40 transition-opacity"
            >
              <Handshake size={28} className="text-wh" strokeWidth={2.5} />
            </motion.button>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              className="bg-i0 text-wh font-body font-semibold text-xs px-3 py-2 rounded-lg shadow-xl z-[100]"
              sideOffset={8}
            >
              Interested (swipe right)
              <Tooltip.Arrow className="fill-i0" />
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </motion.div>
    </div>
  </Tooltip.Provider>
);
