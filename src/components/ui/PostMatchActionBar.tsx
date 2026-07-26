/**
 * Post-Match Action Bar (Client POV)
 * Shows "Book Now" or "Invite Job Post" buttons after matching with worker
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Calendar, X } from 'lucide-react';
import { type FC, useState } from 'react';
import { cn } from '../../lib/utils';

interface PostMatchActionBarProps {
  hasActiveJobPosts: boolean;
  jobPostCount?: number;
  onBookNow: () => void;
  onInviteJobPost: () => void;
  isPreMatch?: boolean; // Hide during ice-breaker phase
}

export const PostMatchActionBar: FC<PostMatchActionBarProps> = ({
  hasActiveJobPosts,
  jobPostCount = 0,
  onBookNow,
  onInviteJobPost,
  isPreMatch = false,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);

  // Don't show during pre-match ice-breaker phase
  if (isPreMatch || isDismissed) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative border-t border-line bg-wh px-4 py-3 font-body"
      >
        {/* Dismiss button */}
        <button
          onClick={() => setIsDismissed(true)}
          className="absolute top-1 right-1 min-h-11 min-w-11 rounded-full bg-bg hover:bg-d5
                     flex items-center justify-center transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
          aria-label="Dismiss"
        >
          <X size={16} className="text-i2" />
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-d60/10 flex items-center justify-center">
            <Briefcase size={16} className="text-d60" />
          </div>
          <div className="flex-1">
            <p className="font-brand font-bold text-i0 text-[14px] leading-tight">
              Quick Actions
            </p>
            <p className="font-body text-i2 text-[12px]">Start working together</p>
          </div>
        </div>

        <div className="flex gap-2">
          {hasActiveJobPosts ? (
            <>
              <button
                onClick={onInviteJobPost}
                className={cn(
                  'flex-1 min-h-11 bg-a50 border-2 border-a50 text-wh font-brand font-bold text-[14px]',
                  'py-2.5 rounded-xl hover:bg-a60 hover:border-a60 transition-colors duration-150 active:scale-[0.97]',
                  'flex items-center justify-center gap-2',
                  'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                )}
              >
                <Briefcase size={16} />
                Invite to Job Post
                {jobPostCount > 0 && (
                  <span className="bg-wh/20 text-wh text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                    {jobPostCount}
                  </span>
                )}
              </button>
              <button
                onClick={onBookNow}
                className={cn(
                  'flex-1 min-h-11 bg-wh border-2 border-d60 text-d60 font-brand font-bold text-[14px]',
                  'py-2.5 rounded-xl hover:bg-d5 transition-colors duration-150 active:scale-[0.97]',
                  'flex items-center justify-center gap-2',
                  'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                )}
              >
                <Calendar size={16} />
                Book Now
              </button>
            </>
          ) : (
            <button
              onClick={onBookNow}
              className={cn(
                'w-full min-h-11 bg-a50 border-2 border-a50 text-wh font-brand font-bold text-[14px]',
                'py-2.5 rounded-xl hover:bg-a60 hover:border-a60 transition-colors duration-150 active:scale-[0.97]',
                'flex items-center justify-center gap-2',
                'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              )}
            >
              <Calendar size={16} />
              Book Now
            </button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
