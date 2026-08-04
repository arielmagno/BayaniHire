/**
 * On-page quick preview for a nearby match — stays on Home.
 * Biography, experience, certifications, reviews + Swipe to Match CTA.
 *
 * Scrim is translucent only (no backdrop-filter): Home applies blur to the
 * page content itself so Android WebViews still show the live UI behind.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../context/TranslationContext';
import { SHEET_TRANSITION } from '../../lib/motion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import {
  resolvePrimaryWorkerSkill,
  resolveWorkerSkills,
} from '../../lib/profileSkills';
import {
  resolveClientBio,
  resolveClientTagline,
  resolveSeekingSkills,
  resolveWorkerBio,
  resolveWorkerTagline,
} from '../../lib/roleProfileIntro';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ImageLightbox } from '../ui/ImageLightbox';
import { SaveButton } from '../ui/SaveButton';
import { VerificationBadge } from '../ui/VerificationBadge';

interface HomeNearbyPreviewSheetProps {
  profile: UserProfile | null;
  distanceKm?: number;
  tone?: 'client' | 'worker';
  onClose: () => void;
  onSwipeToMatch: () => void;
}

function portfolioThumbs(profile: UserProfile, max = 6): string[] {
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

export const HomeNearbyPreviewSheet: React.FC<HomeNearbyPreviewSheetProps> = ({
  profile,
  distanceKm,
  tone = 'worker',
  onClose,
  onSwipeToMatch,
}) => {
  const { t } = useTranslation();
  const open = Boolean(profile);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setLightboxSrc(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxSrc) {
          setLightboxSrc(null);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, lightboxSrc]);

  const thumbs = useMemo(
    () => (profile ? portfolioThumbs(profile) : []),
    [profile],
  );

  if (typeof document === 'undefined') return null;

  // Hiring (tone=client) → worker previews. Offering → still prefer worker face when skills exist.
  const showAsWorker =
    tone === 'client' ||
    Boolean(profile && resolveWorkerSkills(profile).length > 0);

  return createPortal(
    <AnimatePresence>
      {open && profile ? (
        <motion.div
          key="nearby-preview"
          className="fixed inset-0 z-[220] flex items-end justify-center bg-transparent sm:items-center sm:p-4"
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SHEET_TRANSITION}
          role="dialog"
          aria-modal="true"
          aria-labelledby="nearby-preview-title"
        >
          {/* Translucent wash only — do NOT put data-presence here (opaque canvas). */}
          <button
            type="button"
            aria-label={t('common.close')}
            className="absolute inset-0 bg-i0/45"
            onClick={onClose}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_TRANSITION}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-line bg-wh shadow-xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={cn(
                'relative shrink-0 px-4 pb-4 pt-3',
                tone === 'client' ? 'bg-a10' : 'bg-d5',
              )}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-i3/40" aria-hidden />
              <span className="absolute right-14 top-3">
                <SaveButton target={{ kind: 'worker', worker: profile }} variant="overlay" />
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-wh text-i2 shadow-sm transition-colors hover:bg-bg hover:text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-start gap-3 pr-24">
                <button
                  type="button"
                  className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                  aria-label={t('home.previewViewPhoto')}
                  onClick={() => {
                    if (profile.photoURL) setLightboxSrc(profile.photoURL);
                  }}
                  disabled={!profile.photoURL}
                >
                  <Avatar
                    src={profile.photoURL}
                    name={formatPublicDisplayName(profile.name)}
                    size={64}
                    verified={(profile.verificationTier ?? 0) >= 2}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2
                      id="nearby-preview-title"
                      className="truncate font-brand text-xl font-extrabold tracking-tight text-d90"
                    >
                      {formatPublicDisplayName(profile.name)}
                    </h2>
                    {(profile.verificationTier ?? 0) >= 2 ? (
                      <VerificationBadge tier={2} size="sm" showLabel />
                    ) : null}
                  </div>
                  <p
                    className={cn(
                      'mt-0.5 font-body text-sm font-semibold',
                      tone === 'client' ? 'text-a60' : 'text-d70',
                    )}
                  >
                    {showAsWorker
                      ? resolvePrimaryWorkerSkill(profile) ||
                        resolveWorkerTagline(profile) ||
                        t('home.matchSkillFallback')
                      : resolveClientTagline(profile) || t('home.roleClient')}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profile.rating != null && profile.rating > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-wh px-2 py-0.5 font-brand text-[11px] font-bold text-d90 shadow-sm">
                        <Star className="h-3 w-3 fill-g50 text-g50" aria-hidden />
                        {profile.rating.toFixed(1)}
                        {(profile.reviewCount ?? 0) > 0
                          ? ` · ${t('home.reviewsCount', { count: profile.reviewCount })}`
                          : ''}
                      </span>
                    ) : null}
                    {distanceKm != null ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-wh px-2 py-0.5 font-body text-[11px] font-bold text-i1 shadow-sm">
                        <MapPin className="h-3 w-3 text-d60" aria-hidden />
                        {distanceKm < 0.1 ? '<0.1 km' : `${distanceKm.toFixed(1)} km`}
                      </span>
                    ) : null}
                    {showAsWorker &&
                    profile.yearsOfExperience != null &&
                    profile.yearsOfExperience > 0 ? (
                      <span className="rounded-full bg-wh px-2 py-0.5 font-body text-[11px] font-bold text-i1 shadow-sm">
                        {t('home.previewYears', { years: profile.yearsOfExperience })}
                      </span>
                    ) : null}
                    {showAsWorker &&
                    (profile.hourlyRate || profile.dailyRate) ? (
                      <span className="rounded-full bg-wh px-2 py-0.5 font-brand text-[11px] font-extrabold text-d70 shadow-sm">
                        {profile.dailyRate
                          ? formatPHP(profile.dailyRate, 'day')
                          : formatPHP(profile.hourlyRate!, 'hr')}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
              {/* Quick skills / seeking */}
              {showAsWorker ? (
                resolveWorkerSkills(profile).length > 0 ? (
                  <section>
                    <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                      {t('home.previewSkills')}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {resolveWorkerSkills(profile).slice(0, 8).map((skill) => (
                        <span
                          key={skill}
                          className={cn(
                            'rounded-full px-2.5 py-1 font-body text-xs font-bold',
                            tone === 'client' ? 'bg-a10 text-a60' : 'bg-d5 text-d70',
                          )}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                ) : null
              ) : resolveSeekingSkills(profile).length > 0 ? (
                <section>
                  <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                    {t('home.previewSeeking')}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {resolveSeekingSkills(profile).slice(0, 8).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-a10 px-2.5 py-1 font-body text-xs font-bold text-a60"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Biography */}
              <section>
                <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                  {t('home.previewBio')}
                </h3>
                <p className="whitespace-pre-line font-body text-sm leading-relaxed text-i1">
                  {(showAsWorker
                    ? resolveWorkerBio(profile) || resolveWorkerTagline(profile)
                    : resolveClientBio(profile) || resolveClientTagline(profile)) ||
                    t('home.matchOverviewFallback')}
                </p>
              </section>

              {/* Experience */}
              <section>
                <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                  {t('home.previewExperience')}
                </h3>
                {showAsWorker &&
                profile.yearsOfExperience != null &&
                profile.yearsOfExperience > 0 ? (
                  <p className="mb-2 font-body text-sm font-semibold text-d90">
                    {t('home.previewYears', { years: profile.yearsOfExperience })}
                  </p>
                ) : null}
                {(profile.workHistory ?? []).length > 0 ? (
                  <ul className="space-y-2">
                    {(profile.workHistory ?? []).slice(0, 3).map((job) => (
                      <li
                        key={job.id}
                        className="rounded-[20px] border border-line bg-bg px-3 py-2.5"
                      >
                        <p className="font-brand text-sm font-bold text-i0">{job.role}</p>
                        <p className="mt-0.5 font-body text-xs text-i2">
                          {[job.company, job.skillCategory].filter(Boolean).join(' · ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-sm text-i2">{t('home.previewExperienceEmpty')}</p>
                )}
              </section>

              {/* Certifications */}
              <section>
                <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                  {t('home.previewCerts')}
                </h3>
                {(profile.certifications ?? []).length > 0 ? (
                  <ul className="space-y-2">
                    {(profile.certifications ?? []).slice(0, 4).map((cert) => (
                      <li
                        key={cert.id}
                        className="flex items-start gap-2.5 rounded-[20px] border border-line bg-bg px-3 py-2.5"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                            tone === 'client' ? 'bg-a10 text-a60' : 'bg-d5 text-d70',
                          )}
                        >
                          <Award className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <p className="font-brand text-sm font-bold text-i0">{cert.name}</p>
                          <p className="mt-0.5 font-body text-xs text-i2">{cert.issuer}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-sm text-i2">{t('home.certsNone')}</p>
                )}
              </section>

              {/* Reviews */}
              <section>
                <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                  {t('home.previewReviews')}
                </h3>
                {(profile.testimonials ?? []).length > 0 ? (
                  <ul className="space-y-2">
                    {(profile.testimonials ?? []).slice(0, 3).map((rev) => (
                      <li
                        key={rev.id}
                        className="rounded-[20px] border border-line bg-bg px-3 py-2.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 fill-g50 text-g50" aria-hidden />
                          <span className="font-brand text-xs font-extrabold text-i0">
                            {rev.rating.toFixed(1)}
                          </span>
                          <span className="truncate font-body text-xs text-i2">
                            · {rev.clientName || rev.workType}
                          </span>
                        </div>
                        {rev.comment ? (
                          <p className="mt-1.5 line-clamp-3 font-body text-sm leading-snug text-i1">
                            {rev.comment}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (profile.reviewCount ?? 0) > 0 ? (
                  <p className="font-body text-sm text-i2">
                    {t('home.reviewsCount', { count: profile.reviewCount })}
                  </p>
                ) : (
                  <p className="font-body text-sm text-i2">{t('home.reviewsNew')}</p>
                )}
              </section>

              {/* Portfolio */}
              {thumbs.length > 0 ? (
                <section>
                  <h3 className="mb-2 font-brand text-xs font-extrabold uppercase tracking-wide text-i3">
                    {t('home.previewPortfolio')}
                  </h3>
                  <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {thumbs.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setLightboxSrc(src)}
                        aria-label={t('home.previewViewPhoto')}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-line bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                      >
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            <div className="shrink-0 border-t border-line bg-wh px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant={tone === 'client' ? 'primary' : 'secondary'}
                fullWidth
                icon={<Briefcase className="h-4 w-4" />}
                onClick={onSwipeToMatch}
              >
                {t('home.matchSwipeCta')}
              </Button>
            </div>
          </motion.div>

          <ImageLightbox
            src={lightboxSrc}
            alt={formatPublicDisplayName(profile.name)}
            onClose={() => setLightboxSrc(null)}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};
