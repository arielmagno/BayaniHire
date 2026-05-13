/**
 * SwipeCard Component (V2)
 *
 * Tinder-style swipeable card with Framer Motion
 */

import { type FC, useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Heart, X, Star, MapPin } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { VerificationBadge } from '../ui/VerificationBadge';
import { formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';

interface SwipeCardProps {
  profile: UserProfile;
  stackIndex: number; // 0 = top card, 1 = second, etc.
  onSwipe: (profileId: string, direction: 'like' | 'pass') => void;
  onTap: (profile: UserProfile) => void;
}

export const SwipeCard: FC<SwipeCardProps> = ({ profile, stackIndex, onSwipe, onTap }) => {
  const isTop = stackIndex === 0;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-25, 0, 25]);
  const likeOpacity = useTransform(x, [10, 100], [0, 1]);
  const passOpacity = useTransform(x, [-100, -10], [1, 0]);
  const cardOpacity = useTransform(x, [-300, 0, 300], [0, 1, 0]);

  const scale = [1, 0.956, 0.912][stackIndex] ?? 0.912;
  const yOffset = stackIndex * 12;

  function handleDragEnd(
    _: unknown,
    { offset, velocity }: { offset: { x: number }; velocity: { x: number } },
  ) {
    const swipePower = Math.abs(offset.x) * velocity.x;
    if (swipePower > 10_000) onSwipe(profile.id, 'like');
    else if (swipePower < -10_000) onSwipe(profile.id, 'pass');
  }

  return (
    <motion.div
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      onClick={isTop ? () => onTap(profile) : undefined}
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        opacity: isTop ? cardOpacity : 1,
        scale,
        y: -yOffset,
        zIndex: 10 - stackIndex,
      }}
      className={cn(
        'absolute inset-3.5 rounded-[28px] bg-white overflow-hidden',
        'shadow-[0_12px_40px_rgba(8,87,77,.16),_0_2px_8px_rgba(0,0,0,.08)] select-none',
        isTop ? 'card-grab' : 'pointer-events-none',
      )}
    >
      {/* Hero area — worker photo or gradient avatar */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 65% 28%, ${profile.accentColor || '#12A898'}16, transparent 62%)`,
        }}
      />

      <div className="absolute top-[22%] left-0 right-0 flex justify-center">
        <Avatar
          src={profile.photoURL}
          initials={profile.initials}
          accentColor={profile.accentColor || '#12A898'}
          size={130}
        />
      </div>

      {/* Skills chips — top left */}
      <div className="absolute top-4 left-3.5 flex flex-wrap gap-1.5">
        {profile.skills.slice(0, 2).map((skill) => (
          <span
            key={skill}
            className="bg-white/90 text-[#0D8073] border border-[#C4EDE9] font-body font-semibold
                       text-[10.5px] px-2.5 py-0.5 rounded-full"
          >
            {skill}
          </span>
        ))}
      </div>

      {/* Available badge — top right */}
      {profile.isAvailable && (
        <div
          className="absolute top-4 right-3.5 bg-[#16A057] text-white font-body font-bold
                      text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          Available
        </div>
      )}

      {/* LIKE stamp */}
      {isTop && (
        <motion.div style={{ opacity: likeOpacity }} className="stamp-like pointer-events-none">
          <Heart size={18} strokeWidth={3} className="inline mr-1" fill="currentColor" /> LIKE
        </motion.div>
      )}

      {/* PASS stamp */}
      {isTop && (
        <motion.div style={{ opacity: passOpacity }} className="stamp-pass pointer-events-none">
          <X size={18} strokeWidth={3} className="inline mr-1" /> PASS
        </motion.div>
      )}

      {/* Info gradient overlay */}
      <div
        className="absolute bottom-0 left-0 right-0 card-gradient
                    pt-14 pb-5 px-4.5 rounded-b-[28px]"
      >
        {/* Name + Skill */}
        <div className="flex justify-between items-end mb-2">
          <div>
            <h2 className="font-brand font-bold text-[23px] text-white leading-tight">
              {profile.name.split(' ')[0]}
              {profile.age ? `, ${profile.age}` : ''}
            </h2>
            <p className="font-body font-medium text-[13px] text-[#6DD4C9] mt-0.5">
              {profile.skill || profile.skills[0] || 'Skilled Worker'}
            </p>
          </div>
          {profile.verificationTier && (
            <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} />
          )}
        </div>

        {/* Rating + Distance */}
        <div className="flex items-center gap-2.5 mb-2.5">
          {profile.rating && (
            <>
              <div className="flex items-center gap-1">
                <Star size={11} fill="#F0A500" color="#F0A500" />
                <span className="font-body font-semibold text-[12px] text-white">
                  {profile.rating.toFixed(1)}
                </span>
                {profile.reviewCount && (
                  <span className="font-body text-[11px] text-white/50">
                    ({profile.reviewCount})
                  </span>
                )}
              </div>
              <span className="text-white/30 text-xs">·</span>
            </>
          )}
          {profile.distance !== undefined && (
            <div className="flex items-center gap-1">
              <MapPin size={11} color="rgba(255,255,255,.65)" strokeWidth={2} />
              <span className="font-body text-[12px] text-white/65">
                {profile.distance.toFixed(1)} km
              </span>
            </div>
          )}
        </div>

        {/* Rate pill + Match score */}
        <div className="flex gap-2">
          {profile.hourlyRate && (
            <span
              className="font-body font-semibold text-[12px] text-[#F0A500]
                         bg-[#F0A500]/20 border border-[#F0A500]/50 px-3 py-1 rounded-full"
            >
              {formatPHP(profile.hourlyRate, 'hr')}
            </span>
          )}
          {profile.matchScore && (
            <span
              className="font-body text-[11px] text-white/70
                         bg-white/10 px-2.5 py-1 rounded-full"
            >
              Match {profile.matchScore}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
