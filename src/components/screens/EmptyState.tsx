import React from 'react';
import { motion } from 'framer-motion';
import { SearchX, MapPin, RefreshCw, TrendingUp } from 'lucide-react';
import { Button } from '../ui';
import { useMatch } from '../../context/MatchContext';

export const EmptyState: React.FC = () => {
  const { loadCardStack, maxDistance, expandSearchRadius } = useMatch();
  
  const isAtMaxRadius = maxDistance >= 100;
  
  const handleExpandDistance = () => {
    expandSearchRadius();
  };
  
  const handleRefresh = () => {
    loadCardStack(true);
  };
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6">
      <motion.div
        className="text-center max-w-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Illustration */}
        <motion.div
          className="mb-6 flex justify-center"
          animate={{
            y: [0, -10, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center">
            <SearchX className="w-16 h-16 text-gray-400" />
          </div>
        </motion.div>
        
        {/* Heading */}
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          {isAtMaxRadius ? 'No matching profiles found' : 'No more profiles nearby'}
        </h2>
        
        {/* Description */}
        <p className="text-gray-600 mb-8">
          {isAtMaxRadius 
            ? 'We\'ve searched the maximum distance. Try adjusting your preferences or check back later for new profiles'
            : 'Expand your search distance to find more matching profiles nearby'}
        </p>
        
        {/* Current Distance Info */}
        <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
          <MapPin className="w-4 h-4" />
          <span>Currently searching within {maxDistance} km</span>
          {!isAtMaxRadius && (
            <span className="text-[#16A696] font-medium">
              • Can expand to {maxDistance === 25 ? '50' : '100'} km
            </span>
          )}
        </div>
        
        {/* Actions */}
        <div className="space-y-3">
          {!isAtMaxRadius && (
            <Button
              size="lg"
              fullWidth
              onClick={handleExpandDistance}
              icon={<TrendingUp className="w-5 h-5" />}
            >
              Expand to {maxDistance === 25 ? '50' : '100'} km
            </Button>
          )}
          
          <button
            onClick={handleRefresh}
            className="w-full flex items-center justify-center gap-2 text-[#16A696] hover:text-[#0E7A6F] py-3 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="font-medium">Refresh Cards</span>
          </button>
        </div>
        
        {/* Help text */}
        <motion.p 
          className="mt-6 text-sm text-gray-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          💡 Tip: {isAtMaxRadius 
            ? 'New profiles are added daily. Check back soon!' 
            : 'Expanding your search helps you find more matching professionals'}
        </motion.p>
      </motion.div>
    </div>
  );
};