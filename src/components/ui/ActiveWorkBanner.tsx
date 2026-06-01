/**
 * Active Work Banner Component
 * Displays banner at top of relationship chat when active work exists
 * Provides navigation to dedicated work thread
 */

import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, Clock } from 'lucide-react';
import { type FC } from 'react';
import { cn } from '../../lib/utils';
import { formatDistance } from 'date-fns';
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
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      onClick={onClick}
      className="w-full bg-gradient-to-r from-d60 to-[#0D8073] px-4 py-3 
                 flex items-center gap-3 hover:opacity-90 transition-opacity
                 border-b border-white/10"
    >
      <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30
                      flex items-center justify-center flex-shrink-0">
        <Briefcase size={18} className="text-white" />
      </div>
      
      <div className="flex-1 text-left min-w-0">
        <p className="font-brand font-bold text-white text-[14px] leading-tight">
          {summary.status === 'active' ? 'Active Work in Progress' : 'Work Thread'}
        </p>
        <p className="font-body text-white/70 text-[12px] mt-0.5 truncate">
          {summary.jobTitle || 'View work thread'} • Updated {formatLastActivity(summary.lastActivity)}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {summary.status === 'active' && (
          <div className="flex items-center gap-1.5 bg-pos px-2.5 py-1 rounded-full">
            <Clock size={12} className="text-white" />
            <span className="font-body font-bold text-white text-[10px]">
              ACTIVE
            </span>
          </div>
        )}
        <ArrowRight size={18} className="text-white" />
      </div>
    </motion.button>
  );
};
