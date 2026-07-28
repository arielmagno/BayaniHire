/**
 * Locked profile preview (free tier).
 *
 * Opens when a free user taps a paywalled discovery card. Shows just enough to
 * be enticing — primary skill, redacted name, years of experience, distance —
 * with the photo and all other personal info blurred/hidden. There is no way to
 * contact or reveal the person here; the only action is Upgrade.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Lock, MapPin, X } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SOFT } from '../../lib/motion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';

export interface LockedPreviewProfile {
  id: string;
  name: string;
  photo?: string;
  photoURL?: string;
  skills?: string[];
  skill?: string;
  yearsOfExperience?: number;
  distance?: number;
}

interface LockedProfilePreviewProps {
  profile: LockedPreviewProfile;
  onClose: () => void;
  onUpgrade: () => void;
}

export const LockedProfilePreview: React.FC<LockedProfilePreviewProps> = ({
  profile,
  onClose,
  onUpgrade,
}) => {
  const { t } = useTranslation();
  const photo = profile.photo || profile.photoURL;
  const primarySkill = profile.skill || profile.skills?.[0] || 'Skilled worker';
  const redactedName = formatPublicDisplayName(profile.name);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[240] flex items-end justify-center font-body">
        <motion.button
          type="button"
          aria-label={t('common.close')}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-i0/65"
        />

        <motion.div
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={SPRING_SOFT}
          role="dialog"
          aria-modal="true"
          className="relative z-10 mx-3 mb-[max(12px,calc(env(safe-area-inset-bottom,0px)+12px))] w-full max-w-md overflow-hidden rounded-[28px] border border-line bg-wh shadow-toast"
        >
          {/* Blurred photo banner — identity hidden behind the paywall. */}
          <div className="relative h-44 w-full overflow-hidden bg-d10">
            {photo ? (
              <img
                src={photo}
                alt=""
                aria-hidden
                draggable={false}
                className="h-full w-full scale-110 object-cover blur-2xl"
              />
            ) : null}
            <div className="absolute inset-0 bg-i0/35" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-g50 text-wh shadow-md">
              <Lock className="h-7 w-7" aria-hidden />
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-wh/85 text-i1 shadow-sm transition-colors hover:bg-wh"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div className="px-4 pb-4 pt-4">
            {/* Primary skill — the one thing we surface prominently. */}
            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d60">
              {t('lockedPreview.skillLabel')}
            </p>
            <h2 className="mt-0.5 font-brand text-[22px] font-extrabold leading-tight text-i0">
              {primarySkill}
            </h2>

            {/* Redacted name + experience + distance. No contact, no photo. */}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-sm text-i1">
              <span className="font-semibold">{redactedName}</span>
              {typeof profile.yearsOfExperience === 'number' && profile.yearsOfExperience > 0 ? (
                <span className="text-i2">
                  {t('lockedPreview.experience', { years: String(profile.yearsOfExperience) })}
                </span>
              ) : null}
              {typeof profile.distance === 'number' ? (
                <span className="inline-flex items-center gap-1 text-i2">
                  <MapPin className="h-3.5 w-3.5 text-d60" aria-hidden />
                  {profile.distance.toFixed(1)} km
                </span>
              ) : null}
            </div>

            <div className="mt-3 rounded-[16px] border border-g30 bg-g10 px-3 py-3">
              <p className="font-body text-sm leading-relaxed text-i1">
                {t('lockedPreview.body')}
              </p>
            </div>

            <button
              type="button"
              onClick={onUpgrade}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-a50 py-3.5 font-brand text-[16px] font-extrabold text-wh shadow-apoy transition-colors hover:bg-a60 focus:outline-none focus:ring-2 focus:ring-a50 focus:ring-offset-2"
            >
              <Crown className="h-5 w-5" aria-hidden />
              {t('lockedPreview.cta')}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default LockedProfilePreview;
