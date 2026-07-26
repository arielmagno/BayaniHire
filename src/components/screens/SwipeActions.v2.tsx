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
      className="w-full flex flex-col items-center"
      style={{
        /* Dark gradient scrim rising from bottom — keeps buttons visible on any photo colour */
        background:
          'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.38) 55%, transparent 100%)',
        paddingBottom: 'calc(82px + env(safe-area-inset-bottom, 0px))',
        paddingTop: '24px',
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
                           bg-wh/15 backdrop-blur-md border border-wh/25 shadow-lg"
              >
                <RotateCcw size={20} color="white" strokeWidth={2} />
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
                         bg-neg border-[2.5px] border-neg/60 shadow-[0_8px_28px_rgba(217,48,37,.55)]
                         disabled:opacity-40 transition-opacity"
            >
              <X size={28} color="white" strokeWidth={2.5} />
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
                           bg-wh/15 backdrop-blur-md border border-neg/60 shadow-[0_4px_16px_rgba(217,48,37,.35)]"
              >
                <Zap size={22} color="#D93025" strokeWidth={2.5} className="fill-[#D93025]" />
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
                         shadow-[0_8px_28px_rgba(255,95,31,.55)]
                         disabled:opacity-40 transition-opacity"
            >
              <Handshake size={28} color="white" strokeWidth={2.5} />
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
