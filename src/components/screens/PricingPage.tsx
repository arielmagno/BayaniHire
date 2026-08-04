/**
 * PricingPage — HireHero Pro / Premier value page.
 * Framed for low-budget PH users: clear savings, one Apoy CTA path, GCash/Maya trust.
 */

import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Crown,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { EASE_OUT } from '../../lib/motion';
import { PAYMENT_METHODS, SUBSCRIPTION_TIERS } from '../../lib/payments/constants';
import { TIER_FEATURE_MATRIX } from '../../lib/tierAccess';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';

type BillingPeriod = 'monthly' | 'yearly';

interface PricingPageProps {
  onSelectPlan: (plan: 'free' | 'pro' | 'premier', period: BillingPeriod) => void;
  onClose: () => void;
}

const PLAN_META = {
  free: {
    name: 'HireHero Free',
    Icon: ShieldCheck,
    badge: null as string | null,
    featured: false,
  },
  pro: {
    name: 'HireHero Pro',
    Icon: Zap,
    badge: 'Best for most',
    featured: true,
  },
  premier: {
    name: 'HireHero Premier',
    Icon: Crown,
    badge: 'Max reach',
    featured: false,
  },
} as const;

export const PricingPage: React.FC<PricingPageProps> = ({ onSelectPlan, onClose }) => {
  const { t } = useTranslation();
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');

  const proMonthly = SUBSCRIPTION_TIERS.pro.price;
  const premierMonthly = SUBSCRIPTION_TIERS.premier.price;
  const proYearlyPerMo = Math.round(1316 / 12);
  const premierYearlyPerMo = Math.round(2233 / 12);
  const proYearlySave = proMonthly * 12 - 1316;
  const premierYearlySave = premierMonthly * 12 - 2233;

  const priceFor = (id: 'free' | 'pro' | 'premier') => {
    if (id === 'free') return 0;
    if (id === 'pro') return billingPeriod === 'yearly' ? proYearlyPerMo : proMonthly;
    return billingPeriod === 'yearly' ? premierYearlyPerMo : premierMonthly;
  };

  return (
    <div
      data-presence="value"
      className="absolute inset-0 overflow-y-auto bg-bg font-body text-i0"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-d90 via-d70 to-d60 px-5 pb-6 pt-safe">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-10 h-48 w-48 rounded-full bg-a50/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-0 h-40 w-40 rounded-full bg-wh/10 blur-2xl"
        />

        <div className="relative mb-4 flex items-center justify-between gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-wh/25 bg-wh/10 px-3 font-body text-xs font-bold text-wh focus:outline-none focus:ring-2 focus:ring-wh/60"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {t('common.back')}
          </button>
          <Logo size={18} showWordmark variant="white" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="relative text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-wh/15 px-3 py-1 font-body text-[11px] font-bold uppercase tracking-wide text-wh/90">
            <Sparkles className="h-3.5 w-3.5 text-a30" aria-hidden />
            {t('pricing.eyebrow')}
          </span>
          <h1 className="mt-3 font-brand text-[28px] font-extrabold leading-tight tracking-tight text-wh">
            {t('pricing.title')}
          </h1>
          <p className="mx-auto mt-2 max-w-sm font-body text-sm leading-relaxed text-wh/75">
            {t('pricing.subtitle')}
          </p>

          <div className="mt-5 inline-flex rounded-full border border-wh/20 bg-wh/10 p-1">
            {(['monthly', 'yearly'] as const).map((period) => {
              const active = billingPeriod === period;
              return (
                <button
                  key={period}
                  type="button"
                  onClick={() => setBillingPeriod(period)}
                  className={cn(
                    'min-h-11 rounded-full px-4 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-wh/50',
                    active ? 'bg-wh text-d70 shadow-sm' : 'text-wh/80 hover:text-wh',
                  )}
                >
                  {period === 'monthly' ? t('pricing.monthly') : t('pricing.yearly')}
                  {period === 'yearly' ? (
                    <span className="ml-1.5 text-[10px] font-extrabold text-a50">
                      {t('pricing.savePct')}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>

      <div className="space-y-3 px-4 py-4 pb-10">
        <div className="rounded-[20px] border border-a20 bg-a10/60 px-4 py-3">
          <p className="font-brand text-sm font-extrabold text-a60">{t('pricing.budgetHook')}</p>
          <p className="mt-0.5 font-body text-xs leading-snug text-i1">{t('pricing.budgetHookDesc')}</p>
        </div>

        {(['free', 'pro', 'premier'] as const).map((id, index) => {
          const meta = PLAN_META[id];
          const price = priceFor(id);
          const Icon = meta.Icon;
          const yearlySave =
            id === 'pro' ? proYearlySave : id === 'premier' ? premierYearlySave : 0;

          return (
            <motion.section
              key={id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * index, duration: 0.3, ease: EASE_OUT }}
              className={cn(
                'relative rounded-[28px] border bg-wh p-4 shadow-sm',
                meta.featured ? 'border-a50 shadow-apoy ring-1 ring-a50/20' : 'border-line',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span
                    className={cn(
                      'mb-2 flex h-11 w-11 items-center justify-center rounded-2xl',
                      meta.featured
                        ? 'bg-a10 text-a60'
                        : id === 'premier'
                          ? 'bg-g10 text-g60'
                          : 'bg-d5 text-d60',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-brand text-lg font-extrabold tracking-tight text-i0">
                      {meta.name}
                    </h2>
                    {meta.badge ? (
                      <span
                        className={cn(
                          'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 font-body text-[10px] font-extrabold uppercase tracking-wide text-wh',
                          meta.featured ? 'bg-a50' : 'bg-g50',
                        )}
                      >
                        {meta.badge}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      'font-brand text-[28px] font-extrabold leading-none',
                      meta.featured ? 'text-a60' : 'text-d90',
                    )}
                  >
                    {price === 0 ? t('pricing.free') : `₱${price}`}
                  </p>
                  {price > 0 ? (
                    <p className="mt-1 font-body text-[11px] text-i2">
                      {billingPeriod === 'yearly'
                        ? t('pricing.perMoYearly')
                        : t('pricing.perMonth')}
                    </p>
                  ) : (
                    <p className="mt-1 font-body text-[11px] text-i2">{t('pricing.forever')}</p>
                  )}
                  {billingPeriod === 'yearly' && yearlySave > 0 ? (
                    <p className="mt-1 font-body text-[11px] font-bold text-pos">
                      {t('pricing.saveAmount', { amount: yearlySave })}
                    </p>
                  ) : null}
                </div>
              </div>

              <ul className="mt-4 space-y-2 border-t border-line/60 pt-3">
                {TIER_FEATURE_MATRIX.filter((row) => {
                  const val = row[id];
                  return val !== false;
                })
                  .slice(0, id === 'free' ? 4 : 6)
                  .map((row) => {
                    const val = row[id];
                    return (
                      <li key={row.label} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-pos-bg text-pos">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />
                        </span>
                        <span className="font-body text-sm leading-snug text-i1">
                          {row.label}
                          {typeof val === 'string' ? (
                            <span className="font-semibold text-i0"> — {val}</span>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                {id === 'free'
                  ? TIER_FEATURE_MATRIX.filter((row) => row.free === false)
                      .slice(0, 2)
                      .map((row) => (
                        <li key={`no-${row.label}`} className="flex items-start gap-2 opacity-55">
                          <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-bg text-i3">
                            <X className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />
                          </span>
                          <span className="font-body text-sm text-i2">{row.label}</span>
                        </li>
                      ))
                  : null}
              </ul>

              <Button
                type="button"
                variant={meta.featured ? 'primary' : id === 'free' ? 'ghost' : 'secondary'}
                fullWidth
                className="mt-4"
                onClick={() => onSelectPlan(id, billingPeriod)}
              >
                {id === 'free'
                  ? t('pricing.stayFree')
                  : meta.featured
                    ? t('pricing.unlockPro')
                    : t('pricing.choosePremier')}
              </Button>
            </motion.section>
          );
        })}

        <div className="rounded-[20px] border border-line bg-wh px-4 py-3.5 text-center">
          <p className="font-body text-[11px] font-bold uppercase tracking-[0.14em] text-i3">
            {t('pricing.accepted')}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full bg-a50 px-3.5 py-1.5 font-brand text-xs font-extrabold text-wh">
              {PAYMENT_METHODS.gcash.name}
            </span>
            <span className="rounded-full border-2 border-d60 bg-wh px-3.5 py-1.5 font-brand text-xs font-extrabold text-d60">
              {PAYMENT_METHODS.maya.name}
            </span>
          </div>
          <p className="mt-2 font-body text-[11px] leading-snug text-i2">{t('pricing.secureNote')}</p>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
