/**
 * Home nearby-match card — discovery preview rail.
 * Standard card width (~2 + peek of 3rd). Tap opens on-page sheet.
 */

import { motion } from 'framer-motion';
import { MapPin, Star } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { EASE_OUT } from '../../lib/motion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { resolvePrimaryWorkerSkill } from '../../lib/profileSkills';
import { resolveWorkerTagline } from '../../lib/roleProfileIntro';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { ImageLightbox } from '../ui/ImageLightbox';
import { SaveButton } from '../ui/SaveButton';
import { VerificationBadge } from '../ui/VerificationBadge';

/** ~2.2 cards + peek — readable without feeling oversized. */
export const NEARBY_CARD_WIDTH_CLASS =
  'w-[min(44vw,168px)] min-w-[148px] max-w-[176px]';

interface HomeNearbyMatchCardProps {
  profile: UserProfile;
  distanceKm?: number;
  index?: number;
  /** Soft Apoy tint when viewer is hiring; Dagat when offering. */
  tone?: 'client' | 'worker';
  onOpen: () => void;
}

function collectPortfolioThumbs(profile: UserProfile, max = 2): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of profile.portfolioItems ?? []) {
    for (const img of item.images ?? []) {
      if (!img || seen.has(img)) continue;
      seen.add(img);
      out.push(img);
      if (out.length >= max) return out;
    }
  }
  return out;
}

export const HomeNearbyMatchCard: React.FC<HomeNearbyMatchCardProps> = ({
  profile,
  distanceKm,
  index = 0,
  tone = 'worker',
  onOpen,
}) => {
  const { t } = useTranslation();
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const name = formatPublicDisplayName(profile.name);
  const skill = resolvePrimaryWorkerSkill(profile) ?? t('home.matchSkillFallback');
  const tagline = resolveWorkerTagline(profile);
  const verified = (profile.verificationTier ?? 0) >= 2;
  const rating = profile.rating;
  const thumbs = useMemo(() => collectPortfolioThumbs(profile, 2), [profile]);
  const hero = profile.photoURL || thumbs[0] || undefined;
  const rate =
    profile.dailyRate && profile.dailyRate > 0
      ? formatPHP(profile.dailyRate, 'day')
      : profile.hourlyRate && profile.hourlyRate > 0
        ? formatPHP(profile.hourlyRate, 'hr')
        : null;

  const openLightbox = (src: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setLightboxSrc(src);
  };

  return (
    <>
      <motion.article
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: 0.12 + index * 0.04, ease: EASE_OUT }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          NEARBY_CARD_WIDTH_CLASS,
          'flex shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border bg-wh text-left shadow-sm transition-shadow hover:shadow-md',
          tone === 'client' ? 'border-a20' : 'border-d30/35',
        )}
      >
        <div
          className={cn(
            'relative h-[112px] w-full overflow-hidden',
            tone === 'client' ? 'bg-a10' : 'bg-d5',
          )}
        >
          {hero ? (
            <button
              type="button"
              onClick={(e) => openLightbox(hero, e)}
              aria-label={t('home.previewViewPhoto')}
              className="absolute inset-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-d60"
            >
              <img src={hero} alt="" className="h-full w-full object-cover" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpen}
              aria-label={`${name}, ${skill}. ${t('home.matchPreviewCta')}`}
              className={cn(
                'flex h-full w-full items-center justify-center font-brand text-3xl font-extrabold focus:outline-none focus:ring-2 focus:ring-inset focus:ring-d60',
                tone === 'client' ? 'text-a60/50' : 'text-d60/45',
              )}
            >
              {name.charAt(0)}
            </button>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-i0/40 to-transparent" />

          {verified ? (
            <span className="pointer-events-none absolute left-1.5 top-1.5">
              <VerificationBadge tier={2} size="sm" />
            </span>
          ) : null}

          <span className="absolute right-1.5 top-1.5">
            <SaveButton target={{ kind: 'worker', worker: profile }} size="sm" />
          </span>

          {rate ? (
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-full bg-wh/95 px-1.5 py-0.5 font-brand text-[10px] font-extrabold text-d70 shadow-sm">
              {rate}
            </span>
          ) : null}

          {thumbs.length > 0 ? (
            <div className="absolute bottom-1.5 left-1.5 flex gap-0.5">
              {thumbs.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={(e) => openLightbox(src, e)}
                  aria-label={t('home.previewViewPhoto')}
                  className="h-7 w-7 overflow-hidden rounded-lg border border-wh shadow-sm focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onOpen}
          aria-label={`${name}, ${skill}. ${t('home.matchPreviewCta')}`}
          className="flex min-h-0 flex-1 flex-col gap-1.5 p-2.5 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-d60"
        >
          <div className="min-w-0">
            <p className="truncate font-brand text-[13px] font-extrabold leading-tight text-d90">
              {name}
            </p>
            <p
              className={cn(
                'mt-0.5 truncate font-body text-[11px] font-semibold',
                tone === 'client' ? 'text-a60' : 'text-d70',
              )}
            >
              {skill}
            </p>
          </div>

          {tagline ? (
            <p className="line-clamp-1 font-body text-[10px] leading-snug text-i2">{tagline}</p>
          ) : null}

          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 font-body text-[10px] text-i2">
            {rating != null && rating > 0 ? (
              <span className="inline-flex items-center gap-0.5 font-bold text-i0">
                <Star className="h-3 w-3 fill-g50 text-g50" aria-hidden />
                {rating.toFixed(1)}
              </span>
            ) : (
              <span className="truncate">{t('home.reviewsNew')}</span>
            )}
            {distanceKm != null ? (
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3 text-d60" aria-hidden />
                {distanceKm < 0.1 ? '<0.1 km' : `${distanceKm.toFixed(1)} km`}
              </span>
            ) : null}
          </div>

          <span
            className={cn(
              'mt-auto flex min-h-9 w-full items-center justify-center rounded-2xl font-body text-[11px] font-bold',
              tone === 'client' ? 'bg-a10 text-a60' : 'bg-d5 text-d70',
            )}
          >
            {t('home.matchPreviewCta')}
          </span>
        </button>
      </motion.article>

      <ImageLightbox
        src={lightboxSrc}
        alt={name}
        onClose={() => setLightboxSrc(null)}
      />
    </>
  );
};
