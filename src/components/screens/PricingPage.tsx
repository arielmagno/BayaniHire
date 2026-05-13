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
      color: '#7A6E63',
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
      color: '#12A898',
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
      color: '#F0A500',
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
    <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col overflow-hidden">
      {/* Header */}
      <div
        className="flex-shrink-0 px-4.5 pt-[52px] pb-5 text-center relative"
        style={{
          background: 'linear-gradient(155deg, #042E29, #12A898)',
        }}
      >
        <button
          onClick={onClose}
          className="absolute top-[54px] left-3.5 bg-white/18 border border-white/30 rounded-[10px] px-3 py-1.5 text-white font-body font-semibold text-[12px] flex items-center gap-1.5"
        >
          <ArrowLeft size={14} strokeWidth={2} />
          Back
        </button>

        <div className="mb-2.5">
          <LogoBadge size={36} />
        </div>
        <h1 className="font-brand font-bold text-[28px] text-white tracking-[-0.8px] mb-1.5">
          Choose Your Plan
        </h1>
        <p className="font-body text-[13.5px] text-white/70 mb-4.5">
          Affordable for Filipino workers
        </p>

        {/* Toggle */}
        <div className="inline-flex bg-white/14 rounded-full p-1 gap-1">
          {['Monthly', 'Yearly'].map((label, i) => {
            const isActive = (i === 0 && billingPeriod === 'monthly') || (i === 1 && billingPeriod === 'yearly');
            return (
              <button
                key={label}
                onClick={() => setBillingPeriod(i === 0 ? 'monthly' : 'yearly')}
                className={cn(
                  'font-body font-bold text-[13px] px-5 py-2 rounded-full transition-all duration-200',
                  isActive ? 'bg-white text-[#0D8073]' : 'text-white/85'
                )}
              >
                {label}
                {i === 1 && (
                  <span className="text-[#FFAA82] ml-1 text-[10px]">−17%</span>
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
              'bg-white rounded-[20px] p-4.5 mb-3 relative',
              plan.featured
                ? 'border-[2.5px] border-[#12A898] shadow-[0_6px_24px_rgba(18,168,152,0.13)]'
                : 'border border-[#E2DDD8] shadow-[0_2px_8px_rgba(0,0,0,0.04)]'
            )}
          >
            {plan.badge && (
              <div
                className="absolute -top-3 right-4 font-body font-bold text-[11.5px] px-3.5 py-1 rounded-full text-white"
                style={{
                  background: plan.color,
                  color: plan.id === 'premier' ? '#1A1209' : '#fff',
                }}
              >
                {plan.badge}
              </div>
            )}

            <div className="flex justify-between items-start mb-3.5">
              <div>
                <div
                  className="w-11 h-11 rounded-[14px] flex items-center justify-center mb-2"
                  style={{
                    background: plan.featured ? '#EBF9F7' : '#F5F2EE',
                  }}
                >
                  <plan.Icon size={22} strokeWidth={2} style={{ color: plan.color }} />
                </div>
                <div className="font-brand font-bold text-[19px] text-[#1A1209]">
                  {plan.name}
                </div>
              </div>

              <div className="text-right">
                <div
                  className="font-brand font-bold text-[28px] leading-none"
                  style={{ color: plan.featured ? '#12A898' : '#1A1209' }}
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
                  <div className="font-body text-[11.5px] text-[#7A6E63] mt-0.5">
                    {billingPeriod === 'yearly' ? '/ mo, billed yearly' : '/ month'}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4">
              {plan.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 mb-1.5">
                  <div className="w-[18px] h-[18px] rounded-full bg-[#E3F6ED] flex items-center justify-center flex-shrink-0">
                    <Check size={11} strokeWidth={3} className="text-[#16A057]" />
                  </div>
                  <span className="font-body text-[13.5px] text-[#36291A]">{feature}</span>
                </div>
              ))}
              {plan.unavailable.map((feature) => (
                <div key={feature} className="flex items-center gap-2 mb-1.5 opacity-38">
                  <div className="w-[18px] h-[18px] rounded-full bg-[#F5F2EE] flex items-center justify-center flex-shrink-0">
                    <X size={11} strokeWidth={2.5} className="text-[#7A6E63]" />
                  </div>
                  <span className="font-body text-[13.5px] text-[#7A6E63]">{feature}</span>
                </div>
              ))}
            </div>

            <GrabBtn
              label={plan.price === 0 ? 'Current Plan' : `Choose ${plan.name}`}
              onClick={() => onSelectPlan(plan.id, billingPeriod)}
              color={plan.featured ? '#12A898' : plan.id === 'premier' ? '#F0A500' : '#F5F2EE'}
              outline={plan.price === 0}
            />
          </motion.div>
        ))}

        {/* Payment methods */}
        <div className="text-center mt-2">
          <div className="font-body text-[12px] text-[#7A6E63] mb-2.5">
            Accepted payments
          </div>
          <div className="flex justify-center gap-2">
            {['GCash', 'PayMaya', 'Visa/MC'].map((pm) => (
              <span
                key={pm}
                className="font-body font-semibold text-[12px] bg-[#F5F2EE] border border-[#E2DDD8] rounded-[10px] px-3 py-1.5 text-[#36291A]"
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
