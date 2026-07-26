/**
 * Active Work Banner Component
 * Displays banner at top of relationship chat when active work exists
 * Provides navigation to dedicated work thread
 */

import { formatDistance } from 'date-fns';
import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, Clock } from 'lucide-react';
import { type FC } from 'react';
import type { ActiveWorkSummary } from '../../types/workThread';

interface ActiveWorkBannerProps {
  summary: ActiveWorkSummary;
  onClick: () => void;
}

export const ActiveWorkBanner: FC<ActiveWorkBannerProps> = ({ summary, onClick }) => {
  const formatLastActivity = (date: Date): string => {
    return formatDistance(date, new Date(), { addSuffix: true });
  };

  return (
    <motion.button
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -20, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className="w-full min-h-11 bg-d60 px-4 py-3 font-body
                 flex items-center gap-3 hover:bg-d70 transition-colors duration-150
                 border-b border-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
    >
      <div
        className="w-10 h-10 rounded-full bg-wh/20 border border-wh/30
                      flex items-center justify-center flex-shrink-0"
      >
        <Briefcase size={18} className="text-wh" />
      </div>

      <div className="flex-1 text-left min-w-0">
        <p className="font-brand font-bold text-wh text-[14px] leading-tight">
          {summary.status === 'active' ? 'Active Work in Progress' : 'Work Thread'}
        </p>
        <p className="font-body text-wh/70 text-[12px] mt-0.5 truncate">
          {summary.jobTitle || 'View work thread'} • Updated{' '}
          {formatLastActivity(summary.lastActivity)}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {summary.status === 'active' && (
          <div className="flex items-center gap-1.5 bg-pos px-2.5 py-1 rounded-full">
            <Clock size={12} className="text-wh" />
            <span className="font-body font-bold text-wh text-xs">ACTIVE</span>
          </div>
        )}
        <ArrowRight size={18} className="text-wh" />
      </div>
    </motion.button>
  );
};
