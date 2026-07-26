import React from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, Zap } from 'lucide-react';
import { Button } from '../ui';
import { LogoBadge } from '../ui/Logo';

interface SeeWhoLikedYouProps {
  likeCount: number;
  blurredPhotos: string[];
  onUpgrade: () => void;
}

export const SeeWhoLikedYou: React.FC<SeeWhoLikedYouProps> = ({
  likeCount,
  blurredPhotos,
  onUpgrade,
}) => {
  return (
    <div data-presence="value" className="min-h-screen bg-g10 p-6 font-body text-i0">
      <motion.div
        className="max-w-md mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center mb-8 mt-12">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <motion.div
            className="w-20 h-20 bg-g50 rounded-full flex items-center justify-center mx-auto mb-4 shadow-premium"
            animate={{
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 1,
            }}
          >
            <Lock className="w-10 h-10 text-wh" />
          </motion.div>
          
          <h1 className="text-[34px] font-brand font-extrabold tracking-[-0.04em] text-i0 mb-2">
            {likeCount} {likeCount === 1 ? 'Like' : 'Likes'}
          </h1>
          <p className="text-i2 text-[17px]">
            See who's interested in working with you
          </p>
        </div>
        
        <div className="mb-8">
          <div className="grid grid-cols-3 gap-3">
            {blurredPhotos.slice(0, 9).map((photo, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="aspect-[3/4] rounded-[28px] overflow-hidden relative bg-bg border border-line shadow-sm"
              >
                <img
                  src={photo}
                  alt={`Like ${index + 1}`}
                  className="w-full h-full object-cover"
                  style={{ filter: 'blur(20px)' }}
                />
                
                <div className="absolute inset-0 flex items-center justify-center bg-i0/35">
                  <Lock className="w-8 h-8 text-wh" />
                </div>
              </motion.div>
            ))}
          </div>
          
          {likeCount > 9 && (
            <p className="text-center text-i2 text-sm mt-3">
              + {likeCount - 9} more
            </p>
          )}
        </div>
        
        <div className="bg-wh rounded-[28px] border border-line shadow-sm p-6 mb-6">
          <h3 className="font-brand font-bold text-i0 text-[17px] mb-4">With HireHero Pro:</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="h-4 w-4 text-wh" strokeWidth={3} />
              </div>
              <p className="text-i1 text-sm">
                See everyone who liked you
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="h-4 w-4 text-wh" strokeWidth={3} />
              </div>
              <p className="text-i1 text-sm">
                Match faster with priority placement
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-pos-light rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="h-4 w-4 text-wh" strokeWidth={3} />
              </div>
              <p className="text-i1 text-sm">
                Unlimited likes and no daily restrictions
              </p>
            </div>
          </div>
        </div>
        
        <Button
          size="lg"
          fullWidth
          onClick={onUpgrade}
          icon={<Zap className="w-5 h-5" />}
          className="min-h-11 bg-a50 text-wh hover:bg-a60 shadow-apoy text-[17px] font-bold rounded-2xl"
        >
          Upgrade for ₱199/month
        </Button>
        
        <p className="text-center text-i2 text-xs mt-4">
          Cancel anytime • No commitments
        </p>
      </motion.div>
    </div>
  );
};
