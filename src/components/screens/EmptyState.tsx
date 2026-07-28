import React from 'react';
import { motion } from 'framer-motion';
import { SearchX, MapPin, RefreshCw, TrendingUp, UserPlus } from 'lucide-react';
import { Button } from '../ui';
import { Logo } from '../ui/Logo';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';

interface EmptyStateProps {
  /** Guest visitors get a sign-up call to action instead of filter advice */
  isGuest?: boolean;
  onSignUp?: () => void;
  onRecommendSomeone?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  isGuest = false,
  onSignUp,
  onRecommendSomeone,
}) => {
  const { loadCardStack, maxDistance, expandSearchRadius } = useMatch();
  const { t } = useTranslation();

  const isAtMaxRadius = maxDistance >= 100;

  const handleExpandDistance = () => {
    expandSearchRadius();
  };

  const handleRefresh = () => {
    loadCardStack(true);
  };

  if (isGuest) {
    return (
      <div data-presence="immersive" className="flex min-h-screen flex-col items-center justify-center bg-d90 p-6 font-body text-wh">
        <motion.div
          className="text-center max-w-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="mb-5 flex justify-center">
            <Logo size={22} showWordmark variant="white" />
          </div>
          <div className="mb-6 flex justify-center">
            <div className="w-32 h-32 bg-wh/10 rounded-full flex items-center justify-center border border-wh/10 shadow-inner">
              <UserPlus className="w-16 h-16 text-wh/80" />
            </div>
          </div>
          <h2 className="text-3xl font-brand font-extrabold text-wh mb-3 drop-shadow-md">
            {t('guest.signInToBrowse')}
          </h2>
          <p className="text-wh/75 font-body text-base mb-8 leading-relaxed">
            {t('guest.signInToBrowseDesc')}
          </p>
          {onSignUp && (
            <Button size="lg" fullWidth onClick={onSignUp} icon={<UserPlus className="w-5 h-5" />}>
              {t('common.signUp')}
            </Button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div data-presence="immersive" className="flex min-h-screen flex-col items-center justify-center bg-d90 p-6 font-body text-wh">
      <motion.div
        className="text-center max-w-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-5 flex justify-center">
          <Logo size={22} showWordmark variant="white" />
        </div>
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
          <div className="w-32 h-32 bg-wh/10 rounded-full flex items-center justify-center border border-wh/10 shadow-inner">
            <SearchX className="w-16 h-16 text-wh/80" />
          </div>
        </motion.div>
        
        {/* Heading */}
        <h2 className="text-3xl font-brand font-extrabold text-wh mb-3 drop-shadow-md">
          {isAtMaxRadius ? 'No matching profiles found' : 'No more profiles nearby'}
        </h2>
        
        {/* Description */}
        <p className="text-wh/75 font-body text-base mb-8 leading-relaxed">
          {isAtMaxRadius 
            ? 'We\'ve searched the maximum distance. Try adjusting your preferences or check back later for new profiles'
            : 'Expand your search distance to find more matching profiles nearby'}
        </p>
        
        {/* Current Distance Info */}
        <div className="flex items-center justify-center gap-2 text-sm text-wh/60 mb-6 font-medium">
          <MapPin className="w-4 h-4 text-d30" />
          <span>Currently searching within {maxDistance} km</span>
          {!isAtMaxRadius && (
            <span className="text-d30 font-bold">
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
            className="flex min-h-11 w-full items-center justify-center gap-2 py-3 text-d30 transition-colors duration-150 hover:text-d10 active:scale-95"
          >
            <RefreshCw className="w-4 h-4 animate-spin-slow" />
            <span className="font-semibold text-sm">Refresh Cards</span>
          </button>

          {onRecommendSomeone ? (
            <Button
              size="md"
              fullWidth
              variant="outline"
              onClick={onRecommendSomeone}
              icon={<UserPlus className="w-5 h-5" />}
            >
              {t('empty.recommendCta')}
            </Button>
          ) : null}
        </div>
        
        {/* Help text */}
        <motion.p 
          className="mt-6 text-sm text-wh/50 font-body"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
           Tip: {isAtMaxRadius 
            ? 'New profiles are added daily. Check back soon!' 
            : 'Expanding your search helps you find more matching professionals'}
        </motion.p>
      </motion.div>
    </div>
  );
};