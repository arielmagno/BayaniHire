import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lightbulb, Sparkles, Star, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../context/TranslationContext';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { SHEET_TRANSITION, SPRING_SNAPPY, SPRING_SOFT, UI_TRANSITION, fadeUp } from '../../lib/motion';
import type { TranslationKey } from '../../locales/translations';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { LogoBadge } from '../ui/Logo';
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

const TIPS_DISMISS_KEY = 'hh-home-tips-dismissed';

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
    id: 'recommend',
    titleKey: 'home.tips.recommendTitle',
    bodyKey: 'home.tips.recommendBody',
    ctaKey: 'home.tips.recommendCta',
    action: 'recommend',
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
    id: 'recommend',
    titleKey: 'home.tips.recommendTitle',
    bodyKey: 'home.tips.recommendBody',
    ctaKey: 'home.tips.recommendCta',
    action: 'recommend',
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

function readTipsDismissed(): boolean {
  try {
    return localStorage.getItem(TIPS_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export const HomeEmptyFillers: React.FC<HomeEmptyFillersProps> = ({
  isHirer,
  isGuest,
  onAction,
}) => {
  const { t } = useTranslation();
  const tips = (isHirer ? HIRER_TIPS : WORKER_TIPS).filter((tip) => tip.enabled !== false);
  const [activeTip, setActiveTip] = useState(0);
  const [demoOpen, setDemoOpen] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [confirmDismiss, setConfirmDismiss] = useState(false);
  const tip = tips[activeTip] ?? tips[0];
  const showDemo = FEATURE_FLAGS.SHOW_HOME_DEMO_SAMPLES;
  const accentIcon = isHirer ? 'text-a50' : 'text-d60';
  const accentSoft = isHirer ? 'bg-a10 text-a60' : 'bg-d5 text-d60';
  const accentDot = isHirer ? 'bg-a50' : 'bg-d60';
  const accentDotIdle = isHirer ? 'bg-a20 hover:bg-a30' : 'bg-d10 hover:bg-d30';
  const hoverSoft = isHirer ? 'hover:bg-a10 hover:text-i0' : 'hover:bg-d5 hover:text-i0';

  useEffect(() => {
    setDismissed(readTipsDismissed());
  }, []);

  useEffect(() => {
    if (!confirmDismiss) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [confirmDismiss]);

  const persistDismiss = () => {
    try {
      localStorage.setItem(TIPS_DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
    setDismissed(true);
    setConfirmDismiss(false);
  };

  if (dismissed || !tip) return null;

  const dismissSheet =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {confirmDismiss ? (
              <div className="fixed inset-0 z-[220]">
                <motion.button
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setConfirmDismiss(false)}
                  className="absolute inset-0 bg-i0/70"
                  aria-label={t('common.close')}
                />

                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={SPRING_SOFT}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="home-tips-dismiss-title"
                  className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[28px] border-t border-line bg-wh font-body shadow-toast"
                >
                  <div className="flex shrink-0 justify-center pb-1.5 pt-2.5">
                    <div className="h-1.5 w-12 rounded-full bg-line" aria-hidden />
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <LogoBadge size={32} />
                      <div className="min-w-0">
                        <h2
                          id="home-tips-dismiss-title"
                          className="font-brand text-lg font-extrabold tracking-tight text-i0"
                        >
                          {t('home.tips.dismissTitle')}
                        </h2>
                        <p className="font-body text-[11px] text-i2">{t('home.tips.heading')}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDismiss(false)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                      aria-label={t('common.close')}
                    >
                      <X className="h-5 w-5" aria-hidden />
                    </button>
                  </div>

                  <div className="px-4 pb-3">
                    <p className="font-body text-sm leading-snug text-i2">
                      {t('home.tips.dismissBody')}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2 border-t border-line bg-wh px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      onClick={() => setConfirmDismiss(false)}
                    >
                      {t('home.tips.dismissKeep')}
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      fullWidth
                      onClick={persistDismiss}
                    >
                      {t('home.tips.dismissConfirm')}
                    </Button>
                  </div>
                </motion.div>
              </div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <motion.section variants={fadeUp} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-1.5 font-brand text-base font-bold text-i0">
          <Lightbulb className={cn('h-4 w-4 shrink-0', accentIcon)} aria-hidden />
          <span className="truncate">{t('home.tips.heading')}</span>
        </h2>
        <div className="flex shrink-0 items-center gap-1.5">
          {isGuest ? (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-body text-[11px] font-bold',
                accentSoft,
              )}
            >
              {t('home.tips.guestBadge')}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setConfirmDismiss(true)}
            aria-label={t('home.tips.dismiss')}
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full text-i2 transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              hoverSoft,
            )}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tip.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={UI_TRANSITION}
          className="rounded-[28px] border border-line bg-wh px-4 py-3.5 shadow-sm"
        >
          <p className="font-brand text-[15px] font-bold leading-snug text-i0">{t(tip.titleKey)}</p>
          <p className="mt-1.5 font-body text-sm leading-snug text-i2">{t(tip.bodyKey)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={isHirer ? 'primary' : 'secondary'}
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
                className={cn(
                  'h-1.5 min-h-0 rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                  index === activeTip ? cn('w-5', accentDot) : cn('w-1.5', accentDotIdle),
                )}
              />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {showDemo ? (
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-brand text-sm font-bold text-i0">
              <Sparkles className={cn('h-3.5 w-3.5', accentIcon)} aria-hidden />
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
                className={cn(
                  'min-h-11 w-[140px] shrink-0 snap-start overflow-hidden rounded-[28px] border border-dashed text-left',
                  isHirer ? 'border-a30 bg-a10' : 'border-d30 bg-d5',
                )}
              >
                <div
                  className={cn(
                    'flex aspect-square w-full items-center justify-center font-brand text-2xl font-extrabold text-wh',
                    isHirer ? 'bg-a50' : 'bg-d70',
                  )}
                >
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
      ) : null}

      {dismissSheet}

      <AnimatePresence>
        {demoOpen ? (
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
              transition={SHEET_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[20px] border border-line bg-wh p-4 font-body shadow-toast"
              role="dialog"
              aria-modal="true"
              aria-labelledby="home-demo-title"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p id="home-demo-title" className="font-brand text-lg font-bold text-i0">
                    {t('home.demo.modalTitle')}
                  </p>
                  <p className="mt-1 font-body text-sm leading-snug text-i2">
                    {t('home.demo.modalBody')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoOpen(null)}
                  aria-label={t('common.close')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-i2 transition-colors hover:bg-d5 hover:text-i0 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <Button
                type="button"
                variant={isHirer ? 'primary' : 'secondary'}
                size="md"
                fullWidth
                onClick={() => {
                  setDemoOpen(null);
                  onAction('swipe');
                }}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                {t('home.demo.cta')}
              </Button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
};

export default HomeEmptyFillers;
