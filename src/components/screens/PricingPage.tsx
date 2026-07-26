/**
 * PricingPage (Grab-style)
 * Clean pricing tiers with Filipino-friendly pricing
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Zap, Crown, ShieldCheck, ArrowLeft } from 'lucide-react';
import { LogoBadge } from '../ui/Logo';
import { GrabBtn } from '../ui/GrabUI';
import { cn } from '../../lib/utils';

type BillingPeriod = 'monthly' | 'yearly';

interface PricingPageProps {
  onSelectPlan: (plan: 'free' | 'pro' | 'premier', period: BillingPeriod) => void;
  onClose: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onSelectPlan, onClose }) => {
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');

  const plans = [
    {
      id: 'free' as const,
      name: 'BayaniFree',
      Icon: ShieldCheck,
      price: 0,
      yearlyPrice: 0,
      color: 'var(--color-i2)',
      badge: null,
      features: [
        '10 likes/day',
        'Basic profile',
        'Match notifications',
      ],
      unavailable: [
        'See who liked you',
        'Unlimited likes',
        'Priority search',
      ],
    },
    {
      id: 'pro' as const,
      name: 'BayaniPro',
      Icon: Zap,
      price: 129,
      yearlyPrice: 1316,
      color: 'var(--color-a50)',
      badge: 'Most Popular',
      featured: true,
      features: [
        'Unlimited likes',
        'See who liked you',
        'Priority search',
        'Undo swipes',
        '1 boost/month',
        'Advanced filters',
      ],
      unavailable: ['Read receipts'],
    },
    {
      id: 'premier' as const,
      name: 'BayaniPremier',
      Icon: Crown,
      price: 219,
      yearlyPrice: 2233,
      color: 'var(--color-g50)',
      badge: 'Best Value',
      features: [
        'All Pro features',
        '5 boosts/month',
        'Read receipts',
        'Featured profile',
        '5 super likes/day',
        'Priority support',
      ],
      unavailable: [],
    },
  ];

  return (
    <div data-presence="value" className="absolute inset-0 bg-g10 flex flex-col overflow-hidden font-body text-i0">
      {/* Header */}
      <div className="relative flex-shrink-0 bg-gradient-to-br from-d90 to-d60 px-4.5 pb-5 pt-[52px] text-center">
        <button
          onClick={onClose}
          className="absolute left-3.5 top-[54px] flex min-h-[44px] items-center gap-1.5 rounded-xl border border-wh/30 bg-wh/15 px-3 font-body text-[12px] font-semibold text-wh focus-visible:ring-2 focus-visible:ring-wh"
        >
          <ArrowLeft size={14} strokeWidth={2} />
          Back
        </button>

        <div className="mb-2.5">
          <LogoBadge size={36} />
        </div>
        <h1 className="font-brand font-bold text-[28px] text-wh tracking-[-0.04em] mb-1.5">
          Choose Your Plan
        </h1>
        <p className="font-body text-[13.5px] text-wh/70 mb-4.5">
          Affordable for Filipino workers
        </p>

        {/* Toggle */}
        <div className="inline-flex bg-wh/15 rounded-full p-1 gap-1">
          {['Monthly', 'Yearly'].map((label, i) => {
            const isActive = (i === 0 && billingPeriod === 'monthly') || (i === 1 && billingPeriod === 'yearly');
            return (
              <button
                key={label}
                onClick={() => setBillingPeriod(i === 0 ? 'monthly' : 'yearly')}
                className={cn(
                  'min-h-[44px] font-body font-bold text-[13px] px-5 py-2 rounded-full transition-all duration-200',
                  isActive ? 'bg-wh text-d60' : 'text-wh/85'
                )}
              >
                {label}
                {i === 1 && (
                  <span className="text-a30 ml-1 text-[10px]">−17%</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plans */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 pb-8">
        {plans.map((plan, i) => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={cn(
              'bg-wh rounded-card p-4.5 mb-3 relative',
              plan.featured
                ? 'border-2 border-g50 shadow-premium'
                : 'border border-line shadow-sm'
            )}
          >
            {plan.badge && (
              <div
                className="absolute -top-3 right-4 font-body font-bold text-[11.5px] px-3.5 py-1 rounded-full text-wh"
                style={{
                  background: plan.color,
                  color: plan.id === 'premier' ? 'var(--color-i0)' : 'var(--color-wh)',
                }}
              >
                {plan.badge}
              </div>
            )}

            <div className="flex justify-between items-start mb-3.5">
              <div>
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-2"
                  style={{
                    background: plan.featured ? 'var(--color-a10)' : 'var(--color-bg)',
                  }}
                >
                  <plan.Icon size={22} strokeWidth={2} style={{ color: plan.color }} />
                </div>
                <div className="font-brand font-bold text-[19px] text-i0">
                  {plan.name}
                </div>
              </div>

              <div className="text-right">
                <div
                  className="font-brand font-bold text-[28px] leading-none"
                  style={{ color: plan.featured ? 'var(--color-d60)' : 'var(--color-i0)' }}
                >
                  {plan.price === 0 ? (
                    'Free'
                  ) : (
                    <>
                      ₱{billingPeriod === 'yearly' ? Math.round(plan.yearlyPrice / 12) : plan.price}
                    </>
                  )}
                </div>
                {plan.price > 0 && (
                  <div className="font-body text-[11.5px] text-i2 mt-0.5">
                    {billingPeriod === 'yearly' ? '/ mo, billed yearly' : '/ month'}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4">
              {plan.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 mb-1.5">
                  <div className="w-[18px] h-[18px] rounded-full bg-pos-bg flex items-center justify-center flex-shrink-0">
                    <Check size={11} strokeWidth={3} className="text-pos-light" />
                  </div>
                  <span className="font-body text-[13.5px] text-i1">{feature}</span>
                </div>
              ))}
              {plan.unavailable.map((feature) => (
                <div key={feature} className="flex items-center gap-2 mb-1.5 opacity-38">
                  <div className="w-[18px] h-[18px] rounded-full bg-bg flex items-center justify-center flex-shrink-0">
                    <X size={11} strokeWidth={2.5} className="text-i2" />
                  </div>
                  <span className="font-body text-[13.5px] text-i2">{feature}</span>
                </div>
              ))}
            </div>

            <GrabBtn
              label={plan.price === 0 ? 'Current Plan' : `Choose ${plan.name}`}
              onClick={() => onSelectPlan(plan.id, billingPeriod)}
              color={plan.featured ? 'var(--color-a50)' : plan.id === 'premier' ? 'var(--color-g50)' : 'var(--color-bg)'}
              outline={plan.price === 0}
            />
          </motion.div>
        ))}

        {/* Payment methods */}
        <div className="text-center mt-2">
          <div className="font-body text-[12px] text-i2 mb-2.5">
            Accepted payments
          </div>
          <div className="flex justify-center gap-2">
            {['GCash', 'PayMaya', 'Visa/MC'].map((pm) => (
              <span
                key={pm}
                className="font-body font-semibold text-[12px] bg-wh border border-line rounded-xl px-3 py-1.5 text-i1"
              >
                {pm}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
