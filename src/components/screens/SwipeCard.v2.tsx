/**
 * SwipeCard Component (V2) - Tinder-Style Revamp 2026
 *
 * - Full-screen image carousel (profile photo first, then portfolio)
 * - Instant swipe recognition: low offset/velocity thresholds
 * - Snappy spring exit, no rubber-band resistance
 * - Overlay action buttons with dark gradient scrim
 * - LIKE / PASS stamps visible immediately on drag
 */

import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Briefcase, Handshake, MapPin, Star, X } from 'lucide-react';
import { memo, useCallback, useRef, useState, type FC } from 'react';
import { browseRoleLabel, resolveBrowseRole } from '../../lib/browseProfileRole';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { cn, formatPHP, getInitials } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { VerificationBadge } from '../ui/VerificationBadge';

// ── Swipe thresholds ─────────────────────────────────────────────────────────
// Lower = snappier / more responsive (Tinder uses ~80px offset or 300 px/s velocity)
const SWIPE_OFFSET_THRESHOLD = 60; // px — was 72, lowered for instant feel
const SWIPE_VELOCITY_THRESHOLD = 280; // px/s — was 350, lowered for faster recognition

// ── Exit spring ──────────────────────────────────────────────────────────────
// High stiffness + low damping = card flies off screen instantly
const EXIT_SPRING = { type: 'spring' as const, stiffness: 450, damping: 28, restDelta: 0.5 };

interface SwipeCardProps {
  profile: UserProfile;
  stackIndex: number;
  isMutuallyMatched?: boolean;
  matchReason?: string;
  onSwipe: (profileId: string, direction: 'like' | 'pass') => void;
  onTap: (profile: UserProfile) => void;
}

/** Build the ordered image array: profile photo first, then portfolio images */
function buildImageArray(profile: UserProfile): string[] {
  const images: string[] = [];
  if (profile.photoURL) images.push(profile.photoURL);
  for (const item of profile.portfolioItems ?? []) {
    for (const img of item.images ?? []) {
      if (img && !images.includes(img)) images.push(img);
    }
  }
  return images;
}

export const SwipeCard: FC<SwipeCardProps> = memo(
  ({ profile, stackIndex, isMutuallyMatched = false, matchReason, onSwipe, onTap }) => {
    const isTop = stackIndex === 0;

    const x = useMotionValue(0);
    const y = useMotionValue(0);

    // Rotation: subtle, like Tinder
    const rotate = useTransform(x, [-220, 0, 220], [-18, 0, 18]);

    // Stamps visible from the very first pixel of drag
    const likeOpacity = useTransform(x, [10, 80], [0, 1]);
    const passOpacity = useTransform(x, [-80, -10], [1, 0]);

    // Card tint to reinforce direction
    const likeTint = useTransform(x, [0, 80], ['rgba(22,160,87,0)', 'rgba(22,160,87,0.18)']);
    const passTint = useTransform(x, [-80, 0], ['rgba(217,48,37,0.18)', 'rgba(217,48,37,0)']);

    const dragDistanceRef = useRef(0);
    const [isAnimatingOut, setIsAnimatingOut] = useState(false);

    // Image carousel state uses profile to get latest portfolio items
    const images = buildImageArray(profile);
    const [photoIndex, setPhotoIndex] = useState(0);

    const scale = [1, 0.958, 0.916][stackIndex] ?? 0.916;
    const yOffset = stackIndex * 14;

    const commitSwipe = useCallback(
      (direction: 'like' | 'pass') => {
        if (isAnimatingOut) return;
        setIsAnimatingOut(true);
        const exitX = direction === 'like' ? window.innerWidth + 100 : -(window.innerWidth + 100);
        void animate(x, exitX, {
          ...EXIT_SPRING,
          onComplete: () => onSwipe(profile.id, direction),
        });
      },
      [isAnimatingOut, x, onSwipe, profile.id],
    );

    function handleDragEnd(_: unknown, { offset, velocity }: PanInfo) {
      if (!isTop || isAnimatingOut) return;

      if (offset.x > SWIPE_OFFSET_THRESHOLD || velocity.x > SWIPE_VELOCITY_THRESHOLD) {
        commitSwipe('like');
        return;
      }
      if (offset.x < -SWIPE_OFFSET_THRESHOLD || velocity.x < -SWIPE_VELOCITY_THRESHOLD) {
        commitSwipe('pass');
        return;
      }
      // Swipe Up: Open details
      if (offset.y < -SWIPE_OFFSET_THRESHOLD || velocity.y < -SWIPE_VELOCITY_THRESHOLD) {
        onTap(profile);
        void animate(y, 0, { type: 'spring', stiffness: 500, damping: 30 });
        void animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 });
        return;
      }

      // Snap back — fast spring so card doesn't feel sticky
      void animate(x, 0, { type: 'spring', stiffness: 500, damping: 30, mass: 0.8 });
      void animate(y, 0, { type: 'spring', stiffness: 500, damping: 30, mass: 0.8 });
    }

    const cardDisplayName = isMutuallyMatched
      ? profile.name
      : formatPublicDisplayName(profile.name);

    const goNextPhoto = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setPhotoIndex((i) => Math.min(i + 1, images.length - 1));
      },
      [images.length],
    );

    const goPrevPhoto = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setPhotoIndex((i) => Math.max(i - 1, 0));
    }, []);

    const hasPhotos = images.length > 0;

    return (
      <motion.div
        drag={isTop && !isAnimatingOut ? true : false}
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.9} // near-1 = direct 1:1 with finger, zero rubber-band lag
        dragMomentum={false} // don't add momentum after release — we handle it ourselves
        onDrag={(_, info) => {
          dragDistanceRef.current = Math.max(
            dragDistanceRef.current,
            Math.abs(info.offset.x),
            Math.abs(info.offset.y),
          );
        }}
        onDragEnd={handleDragEnd}
        onClick={() => {
          if (!isTop || isAnimatingOut) return;
          if (dragDistanceRef.current < 8) onTap(profile);
          dragDistanceRef.current = 0;
        }}
        style={{
          x: isTop ? x : 0,
          y: isTop ? y : -yOffset,
          rotate: isTop ? rotate : 0,
          scale,
          zIndex: 10 - stackIndex,
        }}
        className={cn(
          'absolute inset-x-3 top-36 bottom-[140px] rounded-[28px] overflow-hidden touch-none select-none',
          hasPhotos
            ? 'shadow-[0_16px_48px_rgba(0,0,0,0.28),_0_4px_12px_rgba(0,0,0,0.12)] bg-neutral-900 border border-wh/5'
            : 'shadow-[0_12px_32px_rgba(0,0,0,0.1),_0_4px_8px_rgba(0,0,0,0.04)] bg-gradient-to-tr from-[#FAFAFA] to-[#EAEFF2] border border-neutral-200/80',
          isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
        )}
      >
        {hasPhotos ? (
          /* ── CASE A: Profile has Photos (Tinder Carousel style with blurred backdrops) ── */
          <>
            {/* Blurred image background layer to fill contains */}
            <img
              src={images[photoIndex]}
              alt=""
              className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110 pointer-events-none z-0"
              draggable={false}
            />

            {/* Main foreground image */}
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden z-10">
              <img
                key={images[photoIndex]}
                src={images[photoIndex]}
                alt={cardDisplayName}
                className={cn(
                  'relative w-full h-full transition-all duration-300',
                  photoIndex === 0 ? 'object-cover' : 'object-contain',
                )}
                draggable={false}
              />

              {/* Colour tint overlays that appear as you drag */}
              {isTop && (
                <>
                  <motion.div
                    style={{ backgroundColor: likeTint }}
                    className="absolute inset-0 pointer-events-none z-10"
                  />
                  <motion.div
                    style={{ backgroundColor: passTint }}
                    className="absolute inset-0 pointer-events-none z-10"
                  />
                </>
              )}
            </div>

            {/* Photo strip indicators (Tinder-style top dots) */}
            {images.length > 1 && (
              <>
                <div
                  className="absolute inset-x-0 top-0 h-10 pointer-events-none z-20"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 100%)',
                  }}
                />
                <div className="absolute top-4 inset-x-4 flex gap-1 z-30 pointer-events-none">
                  {images.map((_, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex-1 h-[3px] rounded-full transition-all duration-200',
                        idx === photoIndex
                          ? 'bg-wh shadow-[0_1px_4px_rgba(0,0,0,0.5)]'
                          : 'bg-wh/45',
                      )}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Invisible tap zones for carousel navigation — smaller as requested */}
            {images.length > 1 && isTop && (
              <div className="absolute inset-0 z-20 flex pointer-events-auto">
                <button
                  type="button"
                  aria-label="Previous photo"
                  className="w-1/4 h-full"
                  onClick={goPrevPhoto}
                />
                <button
                  type="button"
                  aria-label="Next photo"
                  className="w-3/4 h-full"
                  onClick={goNextPhoto}
                />
              </div>
            )}

            {/* Verification badge */}
            {profile.verificationTier && profile.verificationTier >= 2 && (
              <div className="absolute top-10 left-3 z-30 pointer-events-none">
                <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} size="md" />
              </div>
            )}

            {/* Available badge */}
            {profile.isAvailable && (
              <div className="absolute top-10 right-3 z-30 bg-pos text-wh font-body font-extrabold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-wh animate-pulse" />
                AVAILABLE
              </div>
            )}

            {/* LIKE / PASS stamps */}
            {isTop && (
              <>
                <motion.div
                  style={{ opacity: likeOpacity }}
                  className="stamp-like pointer-events-none z-40"
                >
                  <Handshake size={18} strokeWidth={3} className="inline mr-1" />
                  CONNECT ✋
                </motion.div>
                <motion.div
                  style={{ opacity: passOpacity }}
                  className="stamp-pass pointer-events-none z-40"
                >
                  <X size={18} strokeWidth={3} className="inline mr-1" />
                  SKIP
                </motion.div>
              </>
            )}

            {/* Bottom metadata overlay with dark gradient scrim */}
            <div
              className="absolute inset-x-0 bottom-0 z-30 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)',
              }}
            >
              <div className="px-4 pb-6 pt-20">
                {/* Role label */}
                {(() => {
                  const r = resolveBrowseRole(profile);
                  return (
                    <div className="mb-2 inline-block px-2.5 py-1 rounded-full bg-wh/20 backdrop-blur-sm text-wh text-[11px] font-bold uppercase tracking-wide border border-wh/10">
                      {browseRoleLabel(r)}
                    </div>
                  );
                })()}

                {/* Name + age */}
                <h2 className="font-brand font-extrabold text-3xl text-wh leading-tight tracking-tighter drop-shadow-md">
                  {cardDisplayName}
                  {profile.age ? (
                    <span className="text-2xl font-bold text-wh/90">, {profile.age}</span>
                  ) : null}
                </h2>

                {/* Skill + experience */}
                <p className="font-body font-semibold text-base text-wh drop-shadow-sm">
                  {profile.skill || profile.skills[0] || 'Skilled Worker'}
                  {profile.yearsOfExperience ? (
                    <span className="text-wh/80"> · {profile.yearsOfExperience} yrs exp</span>
                  ) : null}
                </p>

                {/* Meta row: rating · distance · portfolio count */}
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {profile.rating ? (
                    <div className="flex items-center gap-1">
                      <Star size={14} fill="#F0A500" color="#F0A500" />
                      <span className="font-body font-bold text-sm text-wh">
                        {profile.rating.toFixed(1)}
                      </span>
                      {profile.reviewCount ? (
                        <span className="font-body text-xs text-wh/80">
                          ({profile.reviewCount})
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {profile.distance !== undefined && (
                    <>
                      {profile.rating ? <span className="text-wh/50 text-xs">·</span> : null}
                      <div className="flex items-center gap-1">
                        <MapPin size={13} className="text-wh/80" strokeWidth={2.5} />
                        <span className="font-body text-sm text-wh font-semibold">
                          {profile.distance.toFixed(1)} km
                        </span>
                      </div>
                    </>
                  )}

                  {profile.portfolioItems && profile.portfolioItems.length > 0 ? (
                    <>
                      <span className="text-wh/50 text-xs">·</span>
                      <div className="flex items-center gap-1">
                        <Briefcase size={13} className="text-wh/80" strokeWidth={2.5} />
                        <span className="font-body text-sm text-wh font-bold">
                          {profile.portfolioItems.length} projects
                        </span>
                      </div>
                    </>
                  ) : null}
                </div>

                {/* Skills chips */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {profile.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="bg-wh/20 backdrop-blur-sm text-wh font-body font-bold text-xs px-3 py-1 rounded-full border border-wh/30 shadow-sm"
                    >
                      {skill}
                    </span>
                  ))}
                  {profile.skills.length > 3 ? (
                    <span className="bg-wh/15 text-wh/80 font-body font-bold text-xs px-3 py-1 rounded-full">
                      +{profile.skills.length - 3}
                    </span>
                  ) : null}
                </div>

                {/* Rate + tap hint row */}
                <div className="flex items-center justify-between mt-3">
                  {(profile.dailyRate != null && profile.dailyRate > 0) || profile.hourlyRate ? (
                    <div className="flex items-baseline gap-1 bg-wh/20 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-wh/30 shadow-sm">
                      <span className="font-brand font-extrabold text-lg text-wh">
                        {profile.dailyRate != null && profile.dailyRate > 0
                          ? formatPHP(profile.dailyRate)
                          : formatPHP(profile.hourlyRate!)}
                      </span>
                      <span className="font-body text-xs text-wh/80 font-medium">
                        {profile.dailyRate != null && profile.dailyRate > 0 ? '/day' : '/hr'}
                      </span>
                    </div>
                  ) : (
                    <span />
                  )}
                  <span className="font-body text-xs text-wh/75 drop-shadow">
                    Tap for details →
                  </span>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ── CASE B: Profile has NO Photos (Premium light-themed digital business card style) ── */
          <div className="relative w-full h-full flex flex-col justify-between p-6 pt-12 pb-8">
            {/* Top row: Status indicators */}
            <div className="flex items-center justify-between pointer-events-none z-20">
              <div>
                {profile.verificationTier && profile.verificationTier >= 2 && (
                  <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} size="md" />
                )}
              </div>
              <div>
                {profile.isAvailable && (
                  <div className="bg-pos text-wh font-body font-extrabold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-wh animate-pulse" />
                    AVAILABLE
                  </div>
                )}
              </div>
            </div>

            {/* Drag stamps */}
            {isTop && (
              <>
                <motion.div
                  style={{ opacity: likeOpacity }}
                  className="stamp-like pointer-events-none z-40"
                >
                  <Handshake size={18} strokeWidth={3} className="inline mr-1" />
                  CONNECT ✋
                </motion.div>
                <motion.div
                  style={{ opacity: passOpacity }}
                  className="stamp-pass pointer-events-none z-40"
                >
                  <X size={18} strokeWidth={3} className="inline mr-1" />
                  SKIP
                </motion.div>
              </>
            )}

            {/* Centralized card content */}
            <div className="flex-1 flex flex-col items-center justify-center text-center mt-4">
              {/* Initials badge */}
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-d50 to-d80 flex items-center justify-center shadow-xl border-4 border-white mb-6 relative shrink-0">
                <span className="font-brand font-extrabold text-5xl text-wh tracking-tight drop-shadow-sm select-none">
                  {profile.initials && isMutuallyMatched
                    ? profile.initials
                    : getInitials(cardDisplayName)}
                </span>
              </div>

              {/* Role badge */}
              {(() => {
                const r = resolveBrowseRole(profile);
                return (
                  <div className="mb-3 px-3 py-1 rounded-full bg-d10 text-d80 text-[10px] font-extrabold uppercase tracking-widest border border-d20/55 select-none">
                    {browseRoleLabel(r)}
                  </div>
                );
              })()}

              {/* Name & Age */}
              <h2 className="font-brand font-extrabold text-3xl text-neutral-800 leading-tight tracking-tighter">
                {cardDisplayName}
                {profile.age ? (
                  <span className="text-2xl font-bold text-neutral-500">, {profile.age}</span>
                ) : null}
              </h2>

              {/* Primary Skill & Exp */}
              <p className="font-body font-bold text-base text-neutral-600 mt-1">
                {profile.skill || profile.skills[0] || 'Skilled Worker'}
                {profile.yearsOfExperience ? (
                  <span className="text-neutral-400 font-semibold">
                    {' '}
                    · {profile.yearsOfExperience} yrs exp
                  </span>
                ) : null}
              </p>

              {/* Rating, distance, projects row */}
              <div className="flex items-center justify-center gap-3 mt-3 flex-wrap text-sm font-semibold text-neutral-500">
                {profile.rating ? (
                  <div className="flex items-center gap-1">
                    <Star size={15} fill="#F0A500" color="#F0A500" />
                    <span className="text-neutral-700 font-bold">{profile.rating.toFixed(1)}</span>
                    {profile.reviewCount ? (
                      <span className="text-xs text-neutral-400 font-normal">
                        ({profile.reviewCount})
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {profile.distance !== undefined && (
                  <>
                    {profile.rating ? (
                      <span className="text-neutral-300 font-normal">•</span>
                    ) : null}
                    <div className="flex items-center gap-1">
                      <MapPin size={14} className="text-neutral-400" />
                      <span className="text-neutral-600">{profile.distance.toFixed(1)} km</span>
                    </div>
                  </>
                )}

                {profile.portfolioItems && profile.portfolioItems.length > 0 ? (
                  <>
                    <span className="text-neutral-300 font-normal">•</span>
                    <div className="flex items-center gap-1">
                      <Briefcase size={14} className="text-neutral-400" />
                      <span className="text-neutral-600">
                        {profile.portfolioItems.length} projects
                      </span>
                    </div>
                  </>
                ) : null}
              </div>

              {/* Skills chips */}
              <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                {profile.skills.slice(0, 3).map((skill) => (
                  <span
                    key={skill}
                    className="bg-neutral-100 text-neutral-700 font-body font-bold text-xs px-3 py-1.5 rounded-full border border-neutral-200/50"
                  >
                    {skill}
                  </span>
                ))}
                {profile.skills.length > 3 ? (
                  <span className="bg-neutral-100 text-neutral-500 font-body font-bold text-xs px-3 py-1.5 rounded-full">
                    +{profile.skills.length - 3}
                  </span>
                ) : null}
              </div>

              {/* Budget/Rate */}
              {((profile.dailyRate != null && profile.dailyRate > 0) || profile.hourlyRate) && (
                <div className="mt-5 inline-flex items-baseline gap-1 bg-neutral-100/90 px-4 py-2 rounded-2xl border border-neutral-200/50 shadow-sm">
                  <span className="font-brand font-extrabold text-xl text-neutral-800">
                    {profile.dailyRate != null && profile.dailyRate > 0
                      ? formatPHP(profile.dailyRate)
                      : formatPHP(profile.hourlyRate!)}
                  </span>
                  <span className="font-body text-xs text-neutral-500 font-medium">
                    {profile.dailyRate != null && profile.dailyRate > 0 ? '/day' : '/hr'}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom tap hint */}
            <div className="text-center font-body text-xs text-neutral-400/90 mt-4 select-none">
              Tap or swipe up for details →
            </div>
          </div>
        )}
      </motion.div>
    );
  },
  (prev, next) =>
    prev.profile.id === next.profile.id &&
    prev.stackIndex === next.stackIndex &&
    prev.isMutuallyMatched === next.isMutuallyMatched,
);
