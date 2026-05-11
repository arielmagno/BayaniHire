import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { X, Handshake, Info, MapPin, Star, CheckCircle, Clock, Zap, TrendingUp, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Badge } from '../ui';
import { useMatch } from '../../context/MatchContext';
import { UserProfile } from '../../types/matching';
import { calculateDistance, generateMatchReason, calculateMatchScore } from '../../lib/matchingAlgorithm';
import { MatchNotificationModal } from './MatchNotificationModal';
import { DailyLimitReached } from './DailyLimitReached';
import { EmptyState } from './EmptyState';
import { useAccessibility } from '../../context/AccessibilityContext';

interface CardStackViewProps {
  currentUser: UserProfile;
  profiles: Record<string, UserProfile>; // Map of profileId -> UserProfile
  onViewProfile: (profileId: string) => void;
  onUpgrade?: () => void;
  onMatchFound?: (matchedProfile: UserProfile) => void;
}

const ProfileCard: React.FC<{
  profile: UserProfile;
  currentUser: UserProfile;
  onLike: () => void;
  onPass: () => void;
  onTap: () => void;
  isTop: boolean;
  index: number;
  matchReason?: string;
}> = ({ profile, currentUser, onLike, onPass, onTap, isTop, index, matchReason }) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);
  
  // Call these hooks unconditionally (even if not used) to satisfy Rules of Hooks
  const passIndicatorOpacity = useTransform(x, [-100, 0], [1, 0]);
  const likeIndicatorOpacity = useTransform(x, [0, 100], [0, 1]);
  
  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 100) {
      if (info.offset.x > 0) {
        onLike();
      } else {
        onPass();
      }
    }
  };
  
  // Calculate distance from current user (with safety check)
  const distance = (currentUser?.location?.lat && profile?.location?.lat)
    ? calculateDistance(
        currentUser.location.lat,
        currentUser.location.lng,
        profile.location.lat,
        profile.location.lng
      )
    : 0; // Default to 0 if location data is missing
  
  return (
    <motion.div
      className="absolute inset-0"
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        opacity: isTop ? opacity : 1,
        zIndex: 10 - index,
        scale: isTop ? 1 : 1 - index * 0.05,
        y: index * 10,
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={isTop ? handleDragEnd : undefined}
      onClick={isTop ? onTap : undefined}
      whileTap={isTop ? { scale: 0.95 } : undefined}
    >
      <div className="relative w-full h-full overflow-hidden shadow-2xl cursor-pointer">
        {/* Profile Image with Gradient Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url(${profile.photoURL || 'https://via.placeholder.com/400x600?text=No+Photo'})`,
            filter: 'brightness(0.9)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/90" />
        
        {/* Content Overlay */}
        <div className="absolute inset-0 flex flex-col justify-end p-6 text-white">
          {/* Top Badges */}
          <div className="absolute top-4 right-4 flex flex-col gap-2 items-end">
            {profile.verificationTier && profile.verificationTier >= 2 && (
              <Badge variant="success" className="bg-[#51CF66] shadow-lg">
                <CheckCircle className="w-3 h-3 mr-1" />
                Verified Tier {profile.verificationTier}
              </Badge>
            )}
            {profile.availability?.availableNow && (
              <Badge variant="success" className="bg-green-500 shadow-lg">
                <Clock className="w-3 h-3 mr-1" />
                Available Now
              </Badge>
            )}
          </div>
          
          {/* Profile Info */}
          <div className="space-y-2">
            {/* Match Reason Badge */}
            {matchReason && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16A696] backdrop-blur-sm rounded-full text-white text-xs font-semibold mb-2 shadow-lg">
                <TrendingUp className="w-3.5 h-3.5" />
                {matchReason}
              </div>
            )}
            
            {/* Profile Name with Enhanced Visibility */}
            <div className="bg-black/50 backdrop-blur-md inline-block px-4 py-2 rounded-xl mb-1">
              <h2 className="text-3xl font-bold text-white" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 2px rgba(0,0,0,1)' }}>
                {profile.name}
              </h2>
            </div>
            
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{distance.toFixed(1)} km away</span>
              </div>
              {profile.rating && (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span>{profile.rating.toFixed(1)}</span>
                </div>
              )}
            </div>
            
            {/* Skills - Redesigned with Better Contrast */}
            <div className="flex flex-wrap gap-2 mt-3">
              {profile.skills.slice(0, 3).map((skill, idx) => {
                // Alternate between brand colors for better visual hierarchy
                const bgColors = ['bg-[#FDB913]', 'bg-[#16A696]', 'bg-[#51CF66]'];
                const textColors = ['text-gray-900', 'text-white', 'text-gray-900'];
                return (
                  <span
                    key={skill}
                    className={`px-4 py-1.5 ${bgColors[idx % 3]} ${textColors[idx % 3]} backdrop-blur-sm rounded-lg text-sm font-semibold shadow-md`}
                  >
                    {skill}
                  </span>
                );
              })}
              {profile.skills.length > 3 && (
                <span className="px-4 py-1.5 bg-gray-100 text-gray-900 backdrop-blur-sm rounded-lg text-sm font-semibold shadow-md">
                  +{profile.skills.length - 3} more
                </span>
              )}
            </div>
          </div>
        </div>
        
        {/* Swipe Indicators */}
        {isTop && (
          <>
            <motion.div
              className="absolute top-1/4 left-8 text-6xl font-bold text-red-500 rotate-[-25deg] pointer-events-none border-4 border-red-500 px-4 py-2 rounded-lg"
              style={{ opacity: passIndicatorOpacity }}
            >
              PASS
            </motion.div>
            <motion.div
              className="absolute top-1/4 right-8 text-5xl font-bold text-[#16A696] rotate-[25deg] pointer-events-none border-4 border-[#16A696] px-4 py-2 rounded-lg bg-white/90 backdrop-blur-sm shadow-2xl"
              style={{ opacity: likeIndicatorOpacity }}
            >
              🤝 MATCH
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export const CardStackView: React.FC<CardStackViewProps> = ({
  currentUser,
  profiles,
  onMatchFound,
  onUpgrade,
  onViewProfile,
}) => {
  const {
    cardStack,
    currentCardIndex,
    isLoadingStack,
    newMatchId,
    swipe,
    dismissMatch,
    mode,
    switchMode,
    getRemainingCards,
    canLikeMore,
    matches,
    preferences,
  } = useMatch();
  
  const { swipeMode, textSize } = useAccessibility();
  
  const [showDailyLimit, setShowDailyLimit] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  
  // Get visible profiles (current + next 2)
  const visibleCardIds = cardStack.slice(currentCardIndex, currentCardIndex + 3);
  
  console.log('🃏 CardStackView Debug:', {
    cardStackLength: cardStack.length,
    currentCardIndex,
    visibleCardIds,
    profilesKeys: Object.keys(profiles).slice(0, 10),
    hasProfiles: visibleCardIds.map(id => ({ id, exists: !!profiles[id] }))
  });
  
  const visibleProfiles = visibleCardIds
    .map(id => profiles[id])
    .filter(Boolean);
  
  console.log('👥 Visible Profiles:', {
    count: visibleProfiles.length,
    profileNames: visibleProfiles.map(p => p.name)
  });
  
  const currentProfile = visibleProfiles[0];
  
  // Calculate match reason for current profile
  let matchReason: string | undefined;
  if (currentProfile && preferences) {
    const matchScore = calculateMatchScore(currentUser, currentProfile, preferences);
    const reason = generateMatchReason(currentUser, currentProfile, preferences, matchScore);
    matchReason = reason.primaryReason;
  }
  
  // Handle match notification
  useEffect(() => {
    if (newMatchId && currentProfile) {
      setMatchedProfile(currentProfile);
    }
  }, [newMatchId, currentProfile]);
  
  const handleLike = async () => {
    if (!currentProfile) return;
    
    if (!canLikeMore()) {
      setShowDailyLimit(true);
      return;
    }
    
    try {
      const result = await swipe(currentProfile.id, 'like');
      
      // Check if it's a match and show notification
      if (result.isMatch && onMatchFound && currentProfile) {
        onMatchFound(currentProfile);
      }
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') {
        setShowDailyLimit(true);
      }
      console.error('Like error:', error);
    }
  };
  
  const handlePass = async () => {
    if (!currentProfile) return;
    
    try {
      await swipe(currentProfile.id, 'pass');
    } catch (error) {
      console.error('Pass error:', error);
    }
  };
  
  const handleSuperLike = async () => {
    if (!currentProfile) return;
    
    if (!canLikeMore()) {
      setShowDailyLimit(true);
      return;
    }
    
    try {
      await swipe(currentProfile.id, 'superlike');
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') {
        setShowDailyLimit(true);
      }
      console.error('Super like error:', error);
    }
  };
  
  const handleViewProfile = () => {
    if (currentProfile) {
      onViewProfile(currentProfile.id);
    }
  };
  
  const handleModeToggle = () => {
    switchMode(mode === 'worker' ? 'rental' : 'worker');
  };
  
  const handleMatchDismiss = () => {
    dismissMatch();
    setMatchedProfile(null);
  };
  
  const handleSendMessage = () => {
    dismissMatch();
    setMatchedProfile(null);
    // Navigate to messages - implement based on your routing
    console.log('Navigate to messages');
  };
  
  // Show daily limit modal
  if (showDailyLimit) {
    return (
      <DailyLimitReached
        onUpgrade={() => {
          setShowDailyLimit(false);
          onUpgrade?.();
        }}
        onKeepSwiping={() => setShowDailyLimit(false)}
      />
    );
  }
  
  // Show match notification
  if (newMatchId && matchedProfile) {
    return (
      <MatchNotificationModal
        yourPhoto={currentUser.photoURL || ''}
        matchedUserPhoto={matchedProfile.photoURL || ''}
        matchedUserName={matchedProfile.name}
        onSendMessage={handleSendMessage}
        onKeepSwiping={handleMatchDismiss}
      />
    );
  }
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 bg-white shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={handleModeToggle}
            className="px-4 py-2 bg-[#16A696] text-white rounded-full text-sm font-medium flex items-center gap-2"
          >
            {mode === 'worker' ? '👷 Workers' : '🛠️ Rentals'}
          </button>
          <span className="text-sm text-gray-600">
            {getRemainingCards()} cards
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {matches.length} matches
          </span>
          <button 
            className="p-2 hover:bg-gray-100 rounded-full"
            onClick={onUpgrade}
          >
            <Zap className="w-5 h-5 text-[#FDB913]" />
          </button>
        </div>
      </div>
      
      {/* Loading State */}
      {isLoadingStack && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#16A696] mx-auto mb-4"></div>
            <p className="text-gray-600">Loading profiles...</p>
          </div>
        </div>
      )}
      
      {/* Empty State */}
      {!isLoadingStack && visibleProfiles.length === 0 && (
        <EmptyState />
      )}
      
      {/* Card Stack Area - FULL WIDTH for better mobile UX */}
      {!isLoadingStack && visibleProfiles.length > 0 && (
        <>
          <div className="flex-1 relative w-full">
            <div className="relative w-full h-full min-h-[500px] px-2">
              {visibleProfiles.map((profile, index) => {
                // Calculate match reason only for the top card
                let cardMatchReason: string | undefined;
                if (index === 0 && preferences) {
                  const matchScore = calculateMatchScore(currentUser, profile, preferences);
                  const reason = generateMatchReason(currentUser, profile, preferences, matchScore);
                  cardMatchReason = reason.primaryReason;
                }
                
                return (
                  <ProfileCard
                    key={profile.id}
                    profile={profile}
                    currentUser={currentUser}
                    onLike={handleLike}
                    onPass={handlePass}
                    onTap={handleViewProfile}
                    isTop={index === 0}
                    index={index}
                    matchReason={cardMatchReason}
                  />
                );
              })}
            </div>
          </div>
          
          {/* Action Buttons */}
          {swipeMode === 'buttons' ? (
            /* Large Button Mode for Accessibility */
            <div className="p-6 bg-white space-y-3">
              <div className="max-w-md mx-auto">
                <button
                  onClick={handleLike}
                  disabled={!canLikeMore()}
                  className={`w-full py-6 rounded-2xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg transition-all ${
                    textSize === 'xlarge' ? 'text-2xl py-8' : textSize === 'large' ? 'text-xl py-7' : ''
                  } ${
                    !canLikeMore()
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-[#16A696] hover:bg-[#0E7A6F] text-white active:scale-95'
                  }`}
                >
                  <Handshake className="w-10 h-10" />
                  🤝 GUSTO / INTERESTED
                </button>
                
                <button
                  onClick={handlePass}
                  className={`w-full py-6 rounded-2xl bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-xl flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-all ${
                    textSize === 'xlarge' ? 'text-2xl py-8' : textSize === 'large' ? 'text-xl py-7' : ''
                  }`}
                >
                  <ThumbsDown className="w-10 h-10" />
                  ❌ SKIP / PASS
                </button>
                
                <button
                  onClick={handleViewProfile}
                  className={`w-full py-4 rounded-xl bg-white border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all ${
                    textSize === 'xlarge' ? 'text-lg' : textSize === 'large' ? 'text-base' : 'text-sm'
                  }`}
                >
                  <Info className="w-5 h-5" />
                  👁️ TIGNAN ANG PROFILE / VIEW PROFILE
                </button>
              </div>
              
              {!canLikeMore() && (
                <p className={`text-center text-red-600 mt-3 ${
                  textSize === 'xlarge' ? 'text-lg' : textSize === 'large' ? 'text-base' : 'text-sm'
                }`}>
                  Daily limit reached. <button onClick={onUpgrade} className="underline font-medium">Upgrade to Pro</button>
                </p>
              )}
            </div>
          ) : (
            /* Original Gesture Mode */
            <div className="p-6 bg-white">
              <div className="flex items-center justify-center gap-6 max-w-md mx-auto">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handlePass}
                  className="w-16 h-16 rounded-full bg-white border-2 border-gray-400 flex items-center justify-center shadow-lg hover:bg-gray-50"
                  title="Pass"
                >
                  <X className="w-8 h-8 text-gray-600" />
                </motion.button>
                
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSuperLike}
                  disabled={!canLikeMore()}
                  className="w-14 h-14 rounded-full bg-white border-2 border-[#FF6B6B] flex items-center justify-center shadow-md hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Super Like"
                >
                  <Star className="w-6 h-6 text-[#FF6B6B]" />
                </motion.button>
                
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleViewProfile}
                  className="w-14 h-14 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center shadow-md hover:bg-gray-50"
                  title="View Profile"
                >
                  <Info className="w-6 h-6 text-gray-600" />
                </motion.button>
                
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleLike}
                  disabled={!canLikeMore()}
                  className="w-16 h-16 rounded-full bg-[#16A696] flex items-center justify-center shadow-lg hover:bg-[#0E7A6F] disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Interested / Match"
                >
                  <Handshake className="w-8 h-8 text-white" />
                </motion.button>
              </div>
              
              {!canLikeMore() && (
                <p className="text-center text-sm text-red-600 mt-3">
                  Daily limit reached. <button onClick={onUpgrade} className="underline font-medium">Upgrade to Pro</button>
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
