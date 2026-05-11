import React from 'react';
import { motion } from 'framer-motion';
import { Users, Wrench } from 'lucide-react';

interface ModeSelectorProps {
  onSelectMode: (mode: 'workers' | 'rentals') => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ onSelectMode }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#16A696] to-[#0E7A6F] flex items-center justify-center p-6">
      <motion.div
        className="max-w-md w-full"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-3">
            What are you looking for?
          </h1>
          <p className="text-white/80 text-lg">
            Choose your primary interest
          </p>
        </div>
        
        <div className="space-y-4">
          <motion.button
            onClick={() => onSelectMode('workers')}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-shadow"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-[#16A696]/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Users className="w-8 h-8 text-[#16A696]" />
              </div>
              <div className="text-left flex-1">
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Skilled Workers</h2>
                <p className="text-gray-600 text-sm">
                  Find carpenters, plumbers, electricians, and more
                </p>
              </div>
            </div>
          </motion.button>
          
          <motion.button
            onClick={() => onSelectMode('rentals')}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-shadow"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-[#FDB913]/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Wrench className="w-8 h-8 text-[#FDB913]" />
              </div>
              <div className="text-left flex-1">
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Equipment Rentals</h2>
                <p className="text-gray-600 text-sm">
                  Rent tools, machinery, and equipment
                </p>
              </div>
            </div>
          </motion.button>
        </div>
        
        <p className="text-center text-white/60 text-sm mt-8">
          You can switch modes anytime in settings
        </p>
      </motion.div>
    </div>
  );
};
