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
import { Briefcase, Crown, Handshake, Lock, MapPin, Star, X } from 'lucide-react';
import { isFeaturedProfile } from '../../lib/boosts';
import { hapticMedium, hapticTap } from '../../lib/haptics';
import { memo, useCallback, useRef, useState, type FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';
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
  /**
   * Free-tier "nearby paywall" lock (Grindr model): the card stays in the deck
   * but is blurred. Passing (swipe-left) is free; liking, tapping to open, or
   * swiping up routes to `onLockedInteract` instead of connecting.
   */
  locked?: boolean;
  onLockedInteract?: () => void;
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
  ({
    profile,
    stackIndex,
    isMutuallyMatched = false,
    matchReason,
    locked = false,
    onLockedInteract,
    onSwipe,
    onTap,
  }) => {
    const { t } = useTranslation();
    const isTop = stackIndex === 0;

    const x = useMotionValue(0);
    const y = useMotionValue(0);

    // Rotation: subtle, like Tinder
    const rotate = useTransform(x, [-220, 0, 220], [-18, 0, 18]);

    // Stamps visible from the very first pixel of drag
    const likeOpacity = useTransform(x, [10, 80], [0, 1]);
    const passOpacity = useTransform(x, [-80, -10], [1, 0]);

    // Card tint to reinforce direction
    const likeTint = useTransform(x, [0, 80], [
      'color-mix(in srgb, var(--color-pos) 0%, transparent)',
      'color-mix(in srgb, var(--color-pos) 18%, transparent)',
    ]);
    const passTint = useTransform(x, [-80, 0], [
      'color-mix(in srgb, var(--color-neg) 18%, transparent)',
      'color-mix(in srgb, var(--color-neg) 0%, transparent)',
    ]);

    const dragDistanceRef = useRef(0);
    const [isAnimatingOut, setIsAnimatingOut] = useState(false);

    // Image carousel state uses profile to get latest portfolio items
    const images = buildImageArray(profile);
    const [photoIndex, setPhotoIndex] = useState(0);

    const scale = [1, 0.965, 0.93][stackIndex] ?? 0.93;
    const yOffset = stackIndex * 10;

    const commitSwipe = useCallback(
      (direction: 'like' | 'pass') => {
        if (isAnimatingOut) return;
        // Locked (paywalled) card: passing is free, but liking requires upgrade.
        if (locked && direction === 'like') {
          onLockedInteract?.();
          void animate(x, 0, { type: 'spring', stiffness: 500, damping: 30, mass: 0.8 });
          return;
        }
        setIsAnimatingOut(true);
        // Native swipe-commit feedback: a satisfying medium tap on like, light on pass.
        if (direction === 'like') void hapticMedium();
        else void hapticTap();
        const exitX = direction === 'like' ? window.innerWidth + 100 : -(window.innerWidth + 100);
        void animate(x, exitX, {
          ...EXIT_SPRING,
          onComplete: () => onSwipe(profile.id, direction),
        });
      },
      [isAnimatingOut, x, onSwipe, profile.id, locked, onLockedInteract],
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
      // Swipe Up: Open details (or upgrade gate when locked)
      if (offset.y < -SWIPE_OFFSET_THRESHOLD || velocity.y < -SWIPE_VELOCITY_THRESHOLD) {
        if (locked) onLockedInteract?.();
        else onTap(profile);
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
          if (dragDistanceRef.current < 8) {
            if (locked) onLockedInteract?.();
            else onTap(profile);
          }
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
          'absolute inset-0 rounded-[28px] overflow-hidden touch-none select-none font-body',
          hasPhotos
            ? 'bg-d90 premium-shadow border border-wh/15'
            : 'bg-wh premium-shadow border-2 border-line',
          isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
        )}
      >
        {!locked && isFeaturedProfile(profile) && (
          /* Featured (Premier perk): highlighted placement badge. */
          <div className="pointer-events-none absolute left-3 top-3 z-30 flex items-center gap-1 rounded-full bg-g50 px-2.5 py-1 shadow-md">
            <Crown className="h-3.5 w-3.5 text-wh" aria-hidden />
            <span className="font-body text-[11px] font-bold text-wh">Featured</span>
          </div>
        )}
        {locked && (
          /* Nearby-paywall lock: blur the whole card face + connect gate. */
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-i0/25 px-8 text-center backdrop-blur-2xl">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-wh/15 ring-1 ring-wh/30">
              <Lock className="h-7 w-7 text-wh" aria-hidden />
            </div>
            <div>
              <p className="font-brand text-lg font-extrabold text-wh">
                {t('paywall.swipeLockTitle')}
              </p>
              <p className="mt-1 font-body text-sm leading-snug text-wh/80">
                {t('paywall.swipeLockDesc')}
              </p>
            </div>
          </div>
        )}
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
                <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-10 bg-d90/80" />
                <div className="absolute top-4 inset-x-4 flex gap-1 z-30 pointer-events-none">
                  {images.map((_, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex-1 h-[3px] rounded-full transition-all duration-200',
                        idx === photoIndex
                          ? 'bg-wh shadow-sm'
                          : 'bg-d70',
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
              <div className="pointer-events-none absolute right-3 top-10 z-30 flex items-center gap-1.5 rounded-full bg-d60 px-3 py-1.5 font-body text-xs font-extrabold text-wh shadow-lg">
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
                  CONNECT 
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

            {/* Bottom identity — soft scrim; text sits above action-button overlap */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-d90 via-d90/80 to-transparent pt-24">
              <div className="space-y-1.5 px-4 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const r = resolveBrowseRole(profile);
                    return (
                      <span className="rounded-full bg-d60 px-2.5 py-1 font-body text-[10px] font-bold uppercase tracking-wide text-wh">
                        {browseRoleLabel(r)}
                      </span>
                    );
                  })()}
                  {((profile.dailyRate != null && profile.dailyRate > 0) || profile.hourlyRate) && (
                    <span className="rounded-full border border-g40/40 bg-g10/95 px-2.5 py-1 font-brand text-xs font-extrabold text-g60">
                      {profile.dailyRate != null && profile.dailyRate > 0
                        ? `${formatPHP(profile.dailyRate)}/day`
                        : `${formatPHP(profile.hourlyRate!)}/hr`}
                    </span>
                  )}
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-brand text-[24px] font-extrabold leading-tight tracking-tight text-wh">
                      {cardDisplayName}
                      {profile.age ? (
                        <span className="font-bold text-wh/85">, {profile.age}</span>
                      ) : null}
                    </h2>
                    <p className="mt-1 truncate font-body text-sm font-semibold text-wh/90">
                      {profile.skill || profile.skills[0] || 'Skilled Worker'}
                      {profile.yearsOfExperience
                        ? ` · ${profile.yearsOfExperience} yrs`
                        : ''}
                      {profile.distance !== undefined
                        ? ` · ${profile.distance.toFixed(1)} km`
                        : ''}
                      {profile.rating
                        ? ` · ★ ${profile.rating.toFixed(1)}`
                        : ''}
                    </p>
                  </div>
                  <span className="mb-0.5 shrink-0 font-body text-[11px] font-semibold text-wh/75">
                    Details →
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
                  <div className="flex items-center gap-1.5 rounded-full bg-d60 px-3 py-1.5 font-body text-xs font-extrabold text-wh shadow-md">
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
                  CONNECT 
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
              <div className="relative mb-6 flex h-32 w-32 shrink-0 items-center justify-center rounded-full border-4 border-wh bg-d70 shadow-card">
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
                  <div className="mb-3 rounded-full border border-d30/55 bg-d10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-d80 select-none">
                    {browseRoleLabel(r)}
                  </div>
                );
              })()}

              {/* Name & Age */}
              <h2 className="font-brand text-3xl font-extrabold leading-tight tracking-tighter text-i0">
                {cardDisplayName}
                {profile.age ? (
                  <span className="text-2xl font-bold text-i2">, {profile.age}</span>
                ) : null}
              </h2>

              {/* Primary Skill & Exp */}
              <p className="mt-1 font-body text-base font-bold text-i1">
                {profile.skill || profile.skills[0] || 'Skilled Worker'}
                {profile.yearsOfExperience ? (
                  <span className="font-semibold text-i2">
                    {' '}
                    · {profile.yearsOfExperience} yrs exp
                  </span>
                ) : null}
              </p>

              {/* Rating, distance, projects row */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm font-semibold text-i2">
                {profile.rating ? (
                  <div className="flex items-center gap-1">
                    <Star size={15} className="fill-g50 text-g50" />
                    <span className="font-bold text-i0">{profile.rating.toFixed(1)}</span>
                    {profile.reviewCount ? (
                      <span className="text-xs font-normal text-i2">
                        ({profile.reviewCount})
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {profile.distance !== undefined && (
                  <>
                    {profile.rating ? (
                      <span className="font-normal text-i3">•</span>
                    ) : null}
                    <div className="flex items-center gap-1">
                      <MapPin size={14} className="text-i2" />
                      <span className="text-i1">{profile.distance.toFixed(1)} km</span>
                    </div>
                  </>
                )}

                {profile.portfolioItems && profile.portfolioItems.length > 0 ? (
                  <>
                    <span className="font-normal text-i3">•</span>
                    <div className="flex items-center gap-1">
                      <Briefcase size={14} className="text-i2" />
                      <span className="text-i1">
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
                    className="rounded-full border border-line bg-bg px-3 py-1.5 font-body text-xs font-bold text-i1"
                  >
                    {skill}
                  </span>
                ))}
                {profile.skills.length > 3 ? (
                  <span className="rounded-full bg-bg px-3 py-1.5 font-body text-xs font-bold text-i2">
                    +{profile.skills.length - 3}
                  </span>
                ) : null}
              </div>

              {/* Budget/Rate */}
              {((profile.dailyRate != null && profile.dailyRate > 0) || profile.hourlyRate) && (
                <div className="mt-5 inline-flex items-baseline gap-1 rounded-2xl border border-g30 bg-g10 px-4 py-2 shadow-sm">
                  <span className="font-brand text-xl font-extrabold text-g60">
                    {profile.dailyRate != null && profile.dailyRate > 0
                      ? formatPHP(profile.dailyRate)
                      : formatPHP(profile.hourlyRate!)}
                  </span>
                  <span className="font-body text-xs font-medium text-i2">
                    {profile.dailyRate != null && profile.dailyRate > 0 ? '/day' : '/hr'}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom tap hint */}
            <div className="mt-4 text-center font-body text-xs text-i2 select-none">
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
    prev.isMutuallyMatched === next.isMutuallyMatched &&
    prev.locked === next.locked,
);
