import React from 'react';
import { motion } from 'framer-motion';
import { Users, Wrench } from 'lucide-react';
import { Logo } from '../ui/Logo';

interface ModeSelectorProps {
  onSelectMode: (mode: 'workers' | 'rentals') => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ onSelectMode }) => {
  return (
    <div
      data-presence="immersive"
      className="min-h-screen bg-d90 flex items-center justify-center p-6 font-body"
    >
      <motion.div
        className="max-w-md w-full"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center mb-10">
          <Logo size={20} variant="white" className="mb-8 justify-center" />
          <h1 className="font-brand text-[34px] font-extrabold tracking-[-0.04em] text-wh mb-3">
            What are you looking for?
          </h1>
          <p className="font-body text-wh/70 text-[17px]">
            Choose your primary interest
          </p>
        </div>
        
        <div className="space-y-4">
          <motion.button
            onClick={() => onSelectMode('workers')}
            className="min-h-[120px] w-full bg-a40 rounded-[28px] p-6 shadow-apoy transition-colors hover:bg-a50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-wh/15 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Users className="w-8 h-8 text-wh" />
              </div>
              <div className="text-left flex-1">
                <h2 className="font-brand text-xl font-bold tracking-[-0.02em] text-wh mb-1">Skilled Workers</h2>
                <p className="font-body text-wh/75 text-sm">
                  Find carpenters, plumbers, electricians, and more
                </p>
              </div>
            </div>
          </motion.button>
          
          <motion.button
            onClick={() => onSelectMode('rentals')}
            className="min-h-[120px] w-full bg-[var(--presence-surface)] rounded-[28px] border border-wh/15 p-6 shadow-card transition-colors hover:border-d30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-g50/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Wrench className="w-8 h-8 text-g50" />
              </div>
              <div className="text-left flex-1">
                <h2 className="font-brand text-xl font-bold tracking-[-0.02em] text-wh mb-1">Equipment Rentals</h2>
                <p className="font-body text-wh/65 text-sm">
                  Rent tools, machinery, and equipment
                </p>
              </div>
            </div>
          </motion.button>
        </div>
        
        <p className="text-center font-body text-wh/60 text-sm mt-8">
          You can switch modes anytime in settings
        </p>
      </motion.div>
    </div>
  );
};
