import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lightbulb, Sparkles, Star, X } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { EASE_OUT, SPRING_SNAPPY, fadeUp } from '../../lib/motion';
import type { TranslationKey } from '../../locales/translations';
import { Button } from '../ui/Button';
import type { HomeShortcutId } from './homeShortcuts';

export interface HomeEmptyFillersProps {
  isHirer: boolean;
  isGuest: boolean;
  onAction: (id: HomeShortcutId) => void;
}

interface TipDef {
  id: string;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  ctaKey: TranslationKey;
  action: HomeShortcutId;
  enabled?: boolean;
}

const HIRER_TIPS: TipDef[] = [
  {
    id: 'match',
    titleKey: 'home.tips.matchTitle',
    bodyKey: 'home.tips.matchBody',
    ctaKey: 'home.tips.matchCta',
    action: 'swipe',
  },
  {
    id: 'post',
    titleKey: 'home.tips.postTitle',
    bodyKey: 'home.tips.postBody',
    ctaKey: 'home.tips.postCta',
    action: 'post',
  },
  {
    id: 'verify',
    titleKey: 'home.tips.verifyTitle',
    bodyKey: 'home.tips.verifyBody',
    ctaKey: 'home.tips.verifyCta',
    action: 'verification',
  },
  {
    id: 'pasabog',
    titleKey: 'home.tips.pasabogTitle',
    bodyKey: 'home.tips.pasabogBody',
    ctaKey: 'home.tips.pasabogCta',
    action: 'pasabog',
    enabled: FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST,
  },
];

const WORKER_TIPS: TipDef[] = [
  {
    id: 'match',
    titleKey: 'home.tips.matchTitle',
    bodyKey: 'home.tips.matchBodyWorker',
    ctaKey: 'home.tips.matchCta',
    action: 'swipe',
  },
  {
    id: 'offer',
    titleKey: 'home.tips.offerTitle',
    bodyKey: 'home.tips.offerBody',
    ctaKey: 'home.tips.offerCta',
    action: 'post',
  },
  {
    id: 'avail',
    titleKey: 'home.tips.availTitle',
    bodyKey: 'home.tips.availBody',
    ctaKey: 'home.tips.availCta',
    action: 'availability',
  },
  {
    id: 'verify',
    titleKey: 'home.tips.verifyTitle',
    bodyKey: 'home.tips.verifyBody',
    ctaKey: 'home.tips.verifyCta',
    action: 'verification',
  },
];

const DEMO_SAMPLES = [
  { id: 'demo-1', name: 'Ana R.', skill: 'House Painting', rate: '₱800/day', rating: 4.9 },
  { id: 'demo-2', name: 'Carlo M.', skill: 'Plumbing', rate: '₱150/hr', rating: 4.8 },
  { id: 'demo-3', name: 'Liza S.', skill: 'Electrical', rate: '₱1,200/day', rating: 5.0 },
] as const;

export const HomeEmptyFillers: React.FC<HomeEmptyFillersProps> = ({
  isHirer,
  isGuest,
  onAction,
}) => {
  const { t } = useTranslation();
  const tips = (isHirer ? HIRER_TIPS : WORKER_TIPS).filter((tip) => tip.enabled !== false);
  const [activeTip, setActiveTip] = useState(0);
  const [demoOpen, setDemoOpen] = useState<string | null>(null);
  const tip = tips[activeTip] ?? tips[0];
  const showDemo = FEATURE_FLAGS.SHOW_HOME_DEMO_SAMPLES;

  if (!tip) return null;

  return (
    <motion.section variants={fadeUp} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-brand text-base font-bold text-i0">
          <Lightbulb className="h-4 w-4 text-d60" aria-hidden />
          {t('home.tips.heading')}
        </h2>
        {isGuest && (
          <span className="rounded-full bg-d5 px-2.5 py-1 font-body text-[11px] font-bold text-d60">
            {t('home.tips.guestBadge')}
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tip.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          className="rounded-[28px] border border-line bg-wh p-4 shadow-sm"
        >
          <p className="font-brand text-[17px] font-bold leading-snug text-i0">{t(tip.titleKey)}</p>
          <p className="mt-2 font-body text-sm leading-relaxed text-i2">{t(tip.bodyKey)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAction(tip.action)}
              icon={<ArrowRight className="h-4 w-4" />}
            >
              {t(tip.ctaKey)}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveTip((i) => (i + 1) % tips.length)}
            >
              {t('home.tips.next')}
            </Button>
          </div>
          <div className="mt-3 flex gap-1.5" role="tablist" aria-label={t('home.tips.heading')}>
            {tips.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={index === activeTip}
                aria-label={t(item.titleKey)}
                onClick={() => setActiveTip(index)}
                className={`h-2 min-h-0 rounded-full transition-all duration-200 ${
                  index === activeTip ? 'w-6 bg-d60' : 'w-2 bg-d10 hover:bg-d30'
                }`}
              />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {showDemo && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-brand text-sm font-bold text-i0">
              <Sparkles className="h-3.5 w-3.5 text-d60" aria-hidden />
              {t('home.demo.heading')}
            </h3>
            <span className="rounded-full border border-line bg-bg px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-i2">
              {t('home.demo.badge')}
            </span>
          </div>
          <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {DEMO_SAMPLES.map((sample, index) => (
              <motion.button
                key={sample.id}
                type="button"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...SPRING_SNAPPY, delay: 0.05 * index }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setDemoOpen(sample.id)}
                className="min-h-11 w-[140px] shrink-0 snap-start overflow-hidden rounded-[28px] border border-dashed border-d30 bg-d5 text-left"
              >
                <div className="flex aspect-square w-full items-center justify-center bg-d70 font-brand text-2xl font-extrabold text-wh">
                  {sample.name.charAt(0)}
                </div>
                <div className="p-2.5">
                  <p className="truncate font-brand text-[13px] font-bold text-i0">{sample.name}</p>
                  <p className="truncate font-body text-[11px] text-i2">{sample.skill}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="flex items-center gap-0.5 font-body text-[11px] font-bold text-i0">
                      <Star className="h-3 w-3 fill-g50 text-g50" aria-hidden />
                      {sample.rating.toFixed(1)}
                    </span>
                    <span className="font-brand text-[12px] font-extrabold text-g50">{sample.rate}</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {demoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-end justify-center bg-d90/50 p-4 sm:items-center"
            onClick={() => setDemoOpen(null)}
            role="presentation"
          >
            <motion.div
              data-presence="focused"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[20px] border border-line bg-wh p-5 shadow-toast font-body"
              role="dialog"
              aria-modal="true"
              aria-labelledby="home-demo-title"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p
                    id="home-demo-title"
                    className="font-brand text-lg font-bold text-i0"
                  >
                    {t('home.demo.modalTitle')}
                  </p>
                  <p className="mt-1 font-body text-sm text-i2">{t('home.demo.modalBody')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoOpen(null)}
                  aria-label={t('common.close')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-i1 hover:bg-bg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    setDemoOpen(null);
                    onAction('browse');
                  }}
                >
                  {t('home.demo.explore')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => {
                    setDemoOpen(null);
                    onAction('post');
                  }}
                >
                  {isHirer ? t('home.lookingFor') : t('home.offerService')}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};

export default HomeEmptyFillers;
