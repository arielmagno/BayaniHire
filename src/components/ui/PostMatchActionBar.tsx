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
        className="border-t border-gray-200 bg-white px-4 py-3"
      >
        {/* Dismiss button */}
        <button
          onClick={() => setIsDismissed(true)}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200
                     flex items-center justify-center transition-colors"
          aria-label="Dismiss"
        >
          <X size={14} className="text-gray-600" />
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-d60/10 flex items-center justify-center">
            <Briefcase size={16} className="text-d60" />
          </div>
          <div className="flex-1">
            <p className="font-brand font-bold text-gray-900 text-[14px] leading-tight">
              Quick Actions
            </p>
            <p className="font-body text-gray-500 text-[12px]">
              Start working together
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {hasActiveJobPosts ? (
            <>
              <button
                onClick={onInviteJobPost}
                className={cn(
                  'flex-1 bg-d60 text-white font-brand font-bold text-[14px]',
                  'py-2.5 rounded-xl hover:bg-d60/90 transition-colors',
                  'flex items-center justify-center gap-2',
                )}
              >
                <Briefcase size={16} />
                Invite to Job Post
                {jobPostCount > 0 && (
                  <span className="bg-white/20 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                    {jobPostCount}
                  </span>
                )}
              </button>
              <button
                onClick={onBookNow}
                className={cn(
                  'flex-1 bg-white border-2 border-d60 text-d60 font-brand font-bold text-[14px]',
                  'py-2.5 rounded-xl hover:bg-d60/5 transition-colors',
                  'flex items-center justify-center gap-2',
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
                'w-full bg-d60 text-white font-brand font-bold text-[14px]',
                'py-2.5 rounded-xl hover:bg-d60/90 transition-colors',
                'flex items-center justify-center gap-2',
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
