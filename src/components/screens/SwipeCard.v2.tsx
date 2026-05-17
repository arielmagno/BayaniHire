/**
 * SwipeCard Component (V2) - Revamp 2026
 *
 * Tinder-style swipeable card with solid backgrounds and full profile images
 * ✅ Top 60%: Full profile photo
 * ✅ Bottom 40%: Info overlay with portfolio, skills, bio
 */

import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Briefcase, Handshake, MapPin, Star, X } from 'lucide-react';
import { browseRoleLabel, resolveBrowseRole } from '../../lib/browseProfileRole';
import { type FC } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { VerificationBadge } from '../ui/VerificationBadge';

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

  // Get first portfolio image or use placeholder
  const portfolioImage = profile.portfolioItems?.[0]?.images?.[0];
  const displayImage = profile.photoURL || portfolioImage;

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
        'absolute inset-3.5 rounded-[28px] bg-wh overflow-hidden',
        'shadow-[0_12px_40px_rgba(8,87,77,.16),_0_2px_8px_rgba(0,0,0,.08)] select-none',
        isTop ? 'card-grab' : 'pointer-events-none',
      )}
    >
      {/* ✅ TOP 60%: Full Profile Photo */}
      <div className="absolute top-0 left-0 right-0 h-[60%] bg-d5 overflow-hidden">
        {displayImage ? (
          <img src={displayImage} alt={profile.name} className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${profile.accentColor || '#12A898'}40, ${profile.accentColor || '#12A898'}60)`,
            }}
          >
            <span className="font-brand font-extrabold text-6xl text-wh/80">
              {profile.initials || profile.name[0]}
            </span>
          </div>
        )}

        {/* Available badge — top right */}
        {profile.isAvailable && (
          <div
            className="absolute top-4 right-4 bg-pos text-wh font-body font-extrabold
                        text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg"
          >
            <span className="w-2 h-2 rounded-full bg-wh animate-pulse" />
            AVAILABLE
          </div>
        )}

        {/* Verification badge - top left */}
        {profile.verificationTier && profile.verificationTier >= 2 && (
          <div className="absolute top-4 left-4">
            <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} size="md" />
          </div>
        )}

        {/* Gradient overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60" />

        {(() => {
          const r = resolveBrowseRole(profile);
          return (
            <div className="pointer-events-none absolute bottom-3 left-4 z-20 px-2.5 py-1 rounded-full bg-i0/80 text-wh text-[11px] font-bold uppercase tracking-wide">
              {browseRoleLabel(r)}
            </div>
          );
        })()}
      </div>

      {/* LIKE stamp */}
      {isTop && (
        <motion.div style={{ opacity: likeOpacity }} className="stamp-like pointer-events-none">
          <Handshake size={18} strokeWidth={3} className="inline mr-1" /> INTERESTED
        </motion.div>
      )}

      {/* PASS stamp */}
      {isTop && (
        <motion.div style={{ opacity: passOpacity }} className="stamp-pass pointer-events-none">
          <X size={18} strokeWidth={3} className="inline mr-1" /> PASS
        </motion.div>
      )}

      {/* ✅ BOTTOM 40%: Info Section with solid white background */}
      <div className="absolute bottom-0 left-0 right-0 bg-white h-[40%] bg-wh px-5 pt-4 pb-5 flex flex-col">
        {/* Name + Age Row */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0 pr-2">
            <h2 className="font-brand font-extrabold text-3xl text-i0 leading-tight tracking-tight truncate">
              {profile.name.split(' ')[0]}
              {profile.age ? `, ${profile.age}` : ''}
            </h2>
            <p className="font-body font-semibold text-base text-i2 mt-0.5 truncate">
              {profile.skill || profile.skills[0] || 'Skilled Worker'}
              {profile.yearsOfExperience && ` • ${profile.yearsOfExperience} yrs exp`}
            </p>
          </div>
        </div>

        {/* Trust signals: Rating + Distance + Portfolio count */}
        <div className="flex items-center gap-3 mb-3">
          {profile.rating && (
            <div className="flex items-center gap-1.5">
              <Star size={15} fill="#F0A500" color="#F0A500" />
              <span className="font-body font-bold text-base text-i0">
                {profile.rating.toFixed(1)}
              </span>
              {profile.reviewCount && (
                <span className="font-body text-sm text-i3">({profile.reviewCount})</span>
              )}
            </div>
          )}

          {profile.distance !== undefined && (
            <>
              <span className="text-i3 text-sm">·</span>
              <div className="flex items-center gap-1">
                <MapPin size={14} className="text-i3" strokeWidth={2.5} />
                <span className="font-body text-sm text-i2 font-medium">
                  {profile.distance.toFixed(1)}km
                </span>
              </div>
            </>
          )}

          {profile.portfolioItems && profile.portfolioItems.length > 0 && (
            <>
              <span className="text-i3 text-sm">·</span>
              <div className="flex items-center gap-1">
                <Briefcase size={14} className="text-d60" strokeWidth={2.5} />
                <span className="font-body text-sm text-d60 font-bold">
                  {profile.portfolioItems.length} projects
                </span>
              </div>
            </>
          )}
        </div>

        {/* Skills chips - max 3 */}
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {profile.skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="bg-d10 text-d60 font-body font-semibold
                         text-xs px-3 py-1.5 rounded-full border border-d30"
            >
              {skill}
            </span>
          ))}
          {profile.skills.length > 3 && (
            <span className="bg-i1/10 text-i2 font-body font-semibold text-xs px-3 py-1.5 rounded-full">
              +{profile.skills.length - 3}
            </span>
          )}
        </div>

        {/* Bio snippet - 2 lines max */}
        {profile.bio && (
          <p className="font-body text-sm text-i2 leading-snug line-clamp-2 mb-2">{profile.bio}</p>
        )}

        {/* Rate + CTA hint */}
        <div className="flex items-center justify-between mt-auto">
          {(profile.dailyRate != null && profile.dailyRate > 0) || profile.hourlyRate ? (
            <div className="flex items-center gap-2">
              <span className="font-brand font-extrabold text-xl text-g50">
                {profile.dailyRate != null && profile.dailyRate > 0
                  ? formatPHP(profile.dailyRate)
                  : formatPHP(profile.hourlyRate!)}
              </span>
              <span className="font-body text-xs text-i3 font-medium">
                {profile.dailyRate != null && profile.dailyRate > 0 ? '/day' : '/hr'}
              </span>
            </div>
          ) : null}
          <span className="font-body text-sm text-d60 font-bold">Tap to view full profile →</span>
        </div>
      </div>
    </motion.div>
  );
};
