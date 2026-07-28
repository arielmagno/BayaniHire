/**
 * FilterBottomSheet — Discover filters (grid + map).
 * Portaled above map overlays; scrollable; distance presets (no 9999-km slider).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Award, Lock, MapPin, X, Zap } from 'lucide-react';
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SOFT } from '../../lib/motion';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { LogoBadge } from '../ui/Logo';

interface FilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  maxDistance: number;
  setMaxDistance: (value: number) => void;
  verifiedOnly: boolean;
  setVerifiedOnly: (value: boolean) => void;
  availableOnly: boolean;
  setAvailableOnly: (value: boolean) => void;
  minRating: number | undefined;
  setMinRating: (value: number | undefined) => void;
  onReset: () => void;
  onApply: () => void;
  /** Free tier only gets basic (skill + distance). Quality filters are paid. */
  canUseAdvanced?: boolean;
  onAdvancedLocked?: () => void;
}

const DISTANCE_OPTIONS = [
  { km: 10, labelKey: 'filters.distance10' as const },
  { km: 25, labelKey: 'filters.distance25' as const },
  { km: 50, labelKey: 'filters.distance50' as const },
  { km: 100, labelKey: 'filters.distance100' as const },
  { km: 9999, labelKey: 'filters.distanceAnywhere' as const },
];

const RATING_OPTIONS: Array<{
  labelKey: 'filters.ratingAny' | 'filters.rating3' | 'filters.rating4' | 'filters.rating45';
  value: number | undefined;
}> = [
  { labelKey: 'filters.ratingAny', value: undefined },
  { labelKey: 'filters.rating3', value: 3.0 },
  { labelKey: 'filters.rating4', value: 4.0 },
  { labelKey: 'filters.rating45', value: 4.5 },
];

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  isOpen,
  onClose,
  maxDistance,
  setMaxDistance,
  verifiedOnly,
  setVerifiedOnly,
  availableOnly,
  setAvailableOnly,
  minRating,
  setMinRating,
  onReset,
  onApply,
  canUseAdvanced = false,
  onAdvancedLocked,
}) => {
  const { t } = useTranslation();
  const activeFilterCount = [
    maxDistance !== 25,
    verifiedOnly,
    availableOnly,
    minRating !== undefined,
  ].filter(Boolean).length;

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-[220]">
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-i0/70"
            aria-label={t('filters.close')}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SPRING_SOFT}
            role="dialog"
            aria-modal="true"
            aria-label={t('filters.title')}
            className="absolute inset-x-0 bottom-0 flex max-h-[min(78dvh,560px)] flex-col overflow-hidden rounded-t-[28px] border-t border-line bg-wh font-body shadow-toast"
          >
            <div className="flex shrink-0 justify-center pb-1.5 pt-2.5">
              <div className="h-1.5 w-12 rounded-full bg-line" />
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <LogoBadge size={32} />
                <div className="min-w-0">
                  <h2 className="font-brand text-lg font-extrabold tracking-tight text-i0">
                    {t('filters.title')}
                  </h2>
                  <p className="font-body text-[11px] text-i2">
                    {activeFilterCount > 0
                      ? t('filters.activeCount', { count: activeFilterCount })
                      : t('filters.subtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('filters.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
              <section className="mb-3">
                <div className="mb-2 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-d60" aria-hidden />
                  <div>
                    <h3 className="font-brand text-sm font-bold text-i0">
                      {t('filters.distanceTitle')}
                    </h3>
                    <p className="font-body text-[11px] text-i2">{t('filters.distanceHint')}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {DISTANCE_OPTIONS.map((option) => {
                    const active = maxDistance === option.km;
                    return (
                      <button
                        key={option.km}
                        type="button"
                        onClick={() => setMaxDistance(option.km)}
                        className={cn(
                          'min-h-10 rounded-full border px-3.5 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                          active
                            ? 'border-d60 bg-d60 text-wh'
                            : 'border-line bg-bg text-i1 hover:border-d60/40',
                        )}
                      >
                        {t(option.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="relative mb-1 border-t border-line pt-3">
                <div className="mb-2 flex items-center gap-2">
                  <Award className="h-4 w-4 text-g50" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-1.5 font-brand text-sm font-bold text-i0">
                      {t('filters.qualityTitle')}
                      {!canUseAdvanced ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-g50 px-2 py-0.5 font-body text-[10px] font-bold text-wh">
                          <Lock className="h-3 w-3" aria-hidden />
                          {t('filters.premium')}
                        </span>
                      ) : null}
                    </h3>
                    <p className="font-body text-[11px] text-i2">{t('filters.qualityHint')}</p>
                  </div>
                </div>

                {/* Free tier: quality filters are locked behind Premium. */}
                {!canUseAdvanced ? (
                  <button
                    type="button"
                    onClick={onAdvancedLocked}
                    aria-label={t('filters.premium')}
                    className="absolute inset-x-0 bottom-0 top-8 z-10 flex flex-col items-center justify-center gap-1 rounded-2xl bg-wh/70 backdrop-blur-[2px]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-g50 text-wh shadow-sm">
                      <Lock className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-body text-sm font-bold text-i0">
                      {t('filters.premiumUnlock')}
                    </span>
                  </button>
                ) : null}

                <div className={cn(!canUseAdvanced && 'pointer-events-none select-none opacity-40')}>
                <p className="mb-1.5 font-body text-xs font-bold text-i1">{t('filters.minRating')}</p>
                <div className="mb-3 grid grid-cols-4 gap-1.5">
                  {RATING_OPTIONS.map((option) => {
                    const active = minRating === option.value;
                    return (
                      <button
                        key={option.labelKey}
                        type="button"
                        onClick={() => setMinRating(option.value)}
                        className={cn(
                          'min-h-10 rounded-xl border font-body text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                          active
                            ? 'border-d60 bg-d60 text-wh'
                            : 'border-line bg-bg text-i1 hover:border-d60/30',
                        )}
                      >
                        {t(option.labelKey)}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh">
                        <Award className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-body text-sm font-bold text-i0">
                          {t('filters.verifiedOnly')}
                        </span>
                        <span className="block font-body text-[11px] text-i2">
                          {t('filters.verifiedOnlyDesc')}
                        </span>
                      </span>
                    </div>
                    <div className="relative shrink-0">
                      <input
                        type="checkbox"
                        checked={verifiedOnly}
                        onChange={(e) => setVerifiedOnly(e.target.checked)}
                        className="peer sr-only"
                      />
                      <div className="h-7 w-12 rounded-full bg-line transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-6 after:w-6 after:rounded-full after:bg-wh after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-d60 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-d60" />
                    </div>
                  </label>

                  <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pos text-wh">
                        <Zap className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-body text-sm font-bold text-i0">
                          {t('filters.availableNow')}
                        </span>
                        <span className="block font-body text-[11px] text-i2">
                          {t('filters.availableNowDesc')}
                        </span>
                      </span>
                    </div>
                    <div className="relative shrink-0">
                      <input
                        type="checkbox"
                        checked={availableOnly}
                        onChange={(e) => setAvailableOnly(e.target.checked)}
                        className="peer sr-only"
                      />
                      <div className="h-7 w-12 rounded-full bg-line transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-6 after:w-6 after:rounded-full after:bg-wh after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-pos peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-pos" />
                    </div>
                  </label>
                </div>
                </div>
              </section>
            </div>

            <div className="flex shrink-0 gap-2 border-t border-line bg-wh px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button type="button" variant="outline" size="md" fullWidth onClick={onReset}>
                {t('filters.reset')}
              </Button>
              <Button type="button" variant="primary" size="md" fullWidth onClick={onApply}>
                {t('filters.apply')}
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};
