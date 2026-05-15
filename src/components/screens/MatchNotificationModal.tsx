import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Handshake, MessageCircle, Sparkles, CheckCircle, MapPin, Briefcase, User, Calendar, Eye, Star } from 'lucide-react';
import { Button } from '../ui';
import type { UserProfile } from '../../types/matching';

interface MatchNotificationModalProps {
  yourPhoto: string;
  matchedUserPhoto: string;
  matchedUserName: string;
  matchedProfile?: UserProfile; // Full profile for better CTAs
  matchedUserSkills?: string[];
  matchedUserLocation?: string;
  onSendMessage: () => void;
  onViewProfile?: () => void;
  onKeepSwiping: () => void;
}

const Confetti: React.FC = () => {
  const confettiPieces = Array.from({ length: 50 }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    color: ['#16A696', '#FDB913', '#FF6B6B', '#51CF66'][Math.floor(Math.random() * 4)],
  }));
  
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {confettiPieces.map((piece) => (
        <motion.div
          key={piece.id}
          className="absolute w-2 h-2 rounded-full"
          style={{
            backgroundColor: piece.color,
            left: `${piece.x}%`,
            top: '-10%',
          }}
          animate={{
            y: ['0vh', '110vh'],
            x: [0, Math.random() * 100 - 50],
            rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)],
            opacity: [1, 0.5, 0],
          }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            ease: 'easeIn',
          }}
        />
      ))}
    </div>
  );
};

export const MatchNotificationModal: React.FC<MatchNotificationModalProps> = ({
  yourPhoto,
  matchedUserPhoto,
  matchedUserName,
  matchedProfile,
  matchedUserSkills = [],
  matchedUserLocation,
  onSendMessage,
  onViewProfile,
  onKeepSwiping,
}) => {
  // Auto-dismiss after 10 seconds if no action (increased from 5 to give more time)
  useEffect(() => {
    const timer = setTimeout(() => {
      onKeepSwiping();
    }, 10000);
    
    return () => clearTimeout(timer);
  }, [onKeepSwiping]);
  
  // Use matchedProfile data if available
  const skills = matchedProfile?.skills || matchedUserSkills;
  const location = matchedProfile?.location?.address || matchedUserLocation;
  const rating = matchedProfile?.rating;
  const portfolioCount = matchedProfile?.portfolioItems?.length || 0;
  const yearsExp = matchedProfile?.yearsOfExperience;
  
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-gradient-to-br from-[#16A696] to-[#0E7A6F] flex items-center justify-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <Confetti />
      
      <motion.div
        className="relative z-10 text-center max-w-sm w-full"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, type: 'spring', damping: 15 }}
      >
        {/* Big Check Icon */}
        <motion.div
          className="mb-6 flex justify-center"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', damping: 10 }}
        >
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl">
            <CheckCircle className="w-16 h-16 text-[#16A696]" strokeWidth={3} />
          </div>
        </motion.div>
        
        {/* Heading */}
        <motion.h1
          className="text-5xl font-bold text-white mb-4"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          It's a Match!
        </motion.h1>
        
        {/* Message */}
        <motion.p
          className="text-xl text-white/90 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          You and <span className="font-bold">{matchedUserName}</span> are both interested!
        </motion.p>
        
        {/* Photos */}
        <motion.div
          className="flex items-center justify-center gap-4 mb-6"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6, type: 'spring' }}
        >
          {/* Your Photo */}
          <div className="relative">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-2xl">
              <img src={yourPhoto} alt="You" className="w-full h-full object-cover" />
            </div>
          </div>
          
          {/* Handshake Icon */}
          <motion.div
            animate={{
              scale: [1, 1.3, 1],
              rotate: [0, 10, -10, 0],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              repeatDelay: 0.5,
            }}
          >
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl">
              <Handshake className="w-8 h-8 text-[#16A696]" />
            </div>
          </motion.div>
          
          {/* Matched User Photo */}
          <div className="relative">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-2xl">
              <img src={matchedUserPhoto} alt={matchedUserName} className="w-full h-full object-cover" />
            </div>
          </div>
        </motion.div>
        
        {/* Profile Preview Card */}
        {(skills.length > 0 || location || rating || portfolioCount > 0) && (
          <motion.div
            className="bg-white/10 backdrop-blur-md rounded-2xl p-5 mb-6 border border-white/20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <div className="space-y-3">
              {/* Rating & Experience */}
              {(rating || yearsExp) && (
                <div className="flex items-center gap-4 text-white/90">
                  {rating && (
                    <div className="flex items-center gap-1.5">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="font-bold text-lg">{rating.toFixed(1)}</span>
                    </div>
                  )}
                  {yearsExp && (
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4" />
                      <span className="text-sm font-medium">{yearsExp} yrs exp</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Location */}
              {location && (
                <div className="flex items-center gap-2 text-white/90">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">{location}</span>
                </div>
              )}
              
              {/* Skills */}
              {skills.length > 0 && (
                <div className="flex items-start gap-2">
                  <Briefcase className="w-4 h-4 text-white/90 mt-1 flex-shrink-0" />
                  <div className="flex flex-wrap gap-1.5">
                    {skills.slice(0, 3).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-white/20 text-white text-sm font-semibold rounded-lg"
                      >
                        {skill}
                      </span>
                    ))}
                    {skills.length > 3 && (
                      <span className="px-3 py-1 bg-white/20 text-white text-sm font-semibold rounded-lg">
                        +{skills.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}
              
              {/* Portfolio count */}
              {portfolioCount > 0 && (
                <div className="flex items-center gap-2 text-white/90">
                  <Eye className="w-4 h-4" />
                  <span className="text-sm font-medium">{portfolioCount} portfolio items</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
        
        {/* Actions - Simplified to 2 primary CTAs */}
        <motion.div
          className="space-y-3"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1 }}
        >
          {/* Primary CTA: Send Message */}
          <Button
            size="lg"
            fullWidth
            onClick={onSendMessage}
            icon={<MessageCircle className="w-5 h-5" />}
            className="bg-white text-d60 hover:bg-gray-50 shadow-xl font-brand font-bold text-base h-14"
          >
            Send Message
          </Button>
          
          {/* Secondary CTA: View Full Profile */}
          {onViewProfile && (
            <Button
              size="lg"
              fullWidth
              onClick={onViewProfile}
              icon={<User className="w-6 h-6" />}
              className="bg-white/10 backdrop-blur-sm hover:bg-white/20 text-white border-2 border-white/20 font-brand font-bold text-base h-14"
            >
              View Full Profile
            </Button>
          )}
          
          <button
            onClick={onKeepSwiping}
            className="w-full text-white/80 hover:text-white font-body text-base underline py-3"
          >
            Keep Swiping
          </button>
        </motion.div>
        
        {/* Auto-dismiss countdown */}
        <motion.p
          className="mt-6 text-white/60 text-sm font-body"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
        >
          Auto-closing in 10 seconds...
        </motion.p>
      </motion.div>
    </motion.div>
  );
};
