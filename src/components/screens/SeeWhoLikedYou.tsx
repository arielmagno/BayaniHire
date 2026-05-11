import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Zap } from 'lucide-react';
import { Button } from '../ui';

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
    <div className="min-h-screen bg-gradient-to-br from-[#16A696] to-[#0E7A6F] p-6">
      <motion.div
        className="max-w-md mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center mb-8 mt-12">
          <motion.div
            className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center mx-auto mb-4"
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
            <Lock className="w-10 h-10 text-white" />
          </motion.div>
          
          <h1 className="text-4xl font-bold text-white mb-2">
            {likeCount} {likeCount === 1 ? 'Like' : 'Likes'}
          </h1>
          <p className="text-white/80 text-lg">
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
                className="aspect-[3/4] rounded-2xl overflow-hidden relative bg-gray-200"
              >
                <img
                  src={photo}
                  alt={`Like ${index + 1}`}
                  className="w-full h-full object-cover"
                  style={{ filter: 'blur(20px)' }}
                />
                
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <Lock className="w-8 h-8 text-white" />
                </div>
              </motion.div>
            ))}
          </div>
          
          {likeCount > 9 && (
            <p className="text-center text-white/80 text-sm mt-3">
              + {likeCount - 9} more
            </p>
          )}
        </div>
        
        <div className="bg-white/10 backdrop-blur rounded-2xl p-6 mb-6">
          <h3 className="font-semibold text-white text-lg mb-4">With BayaniPro:</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-sm font-bold">✓</span>
              </div>
              <p className="text-white/90 text-sm">
                See everyone who liked you
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-sm font-bold">✓</span>
              </div>
              <p className="text-white/90 text-sm">
                Match faster with priority placement
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-green-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-sm font-bold">✓</span>
              </div>
              <p className="text-white/90 text-sm">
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
          className="bg-yellow-400 text-gray-900 hover:bg-yellow-500 shadow-xl text-lg font-bold"
        >
          Upgrade for ₱199/month
        </Button>
        
        <p className="text-center text-white/60 text-xs mt-4">
          Cancel anytime • No commitments
        </p>
      </motion.div>
    </div>
  );
};
