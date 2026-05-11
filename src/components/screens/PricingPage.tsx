import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Zap, Crown, Sparkles } from 'lucide-react';
import { Button, Badge } from '../ui';
import { SUBSCRIPTION_TIERS } from '../../lib/payments/constants';

type BillingPeriod = 'monthly' | 'yearly';

interface PricingPageProps {
  onSelectPlan: (plan: 'free' | 'pro' | 'premier', period: BillingPeriod) => void;
  onClose: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onSelectPlan, onClose }) => {
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');
  
  // Calculate yearly pricing with 15% discount
  const annualDiscount = 0.15;
  
  const plans = [
    {
      id: 'free' as const,
      name: 'BayaniFree',
      icon: Sparkles,
      price: 0,
      yearlyPrice: 0,
      color: 'gray',
      features: [
        { text: '10 likes per day', included: true },
        { text: 'Basic profile', included: true },
        { text: 'Match notifications', included: true },
        { text: 'See who liked you', included: false },
        { text: 'Unlimited likes', included: false },
        { text: 'Priority in search', included: false },
        { text: 'Undo swipes', included: false },
        { text: 'Advanced filters', included: false },
      ],
    },
    {
      id: 'pro' as const,
      name: 'BayaniPro',
      icon: Zap,
      price: 129, // Updated: More affordable for Filipino users
      yearlyPrice: Math.round(129 * 12 * (1 - annualDiscount)), // ₱1,316 annually
      color: 'teal',
      badge: 'Most Popular',
      features: [
        { text: 'Unlimited likes', included: true },
        { text: 'See who liked you', included: true },
        { text: 'Priority in search', included: true },
        { text: 'Undo swipes', included: true },
        { text: '1 free boost/month', included: true },
        { text: 'Advanced filters', included: true },
        { text: 'Read receipts', included: false },
        { text: 'Exclusive support', included: false },
      ],
    },
    {
      id: 'premier' as const,
      name: 'BayaniPremier',
      icon: Crown,
      price: 219, // Updated: More affordable premium tier
      yearlyPrice: Math.round(219 * 12 * (1 - annualDiscount)), // ₱2,233 annually
      color: 'yellow',
      badge: 'Best Value',
      features: [
        { text: 'Everything in Pro', included: true },
        { text: '5 free boosts/month', included: true },
        { text: 'Priority recommendations', included: true },
        { text: 'Read receipts', included: true },
        { text: 'Exclusive support', included: true },
        { text: 'Featured profile', included: true },
        { text: 'Unlimited rewinds', included: true },
        { text: 'Super likes (5/day)', included: true },
      ],
    },
  ];
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] overflow-y-auto pb-20">
      <div className="bg-gradient-to-br from-[#16A696] to-[#0E7A6F] px-6 py-8 text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center"
        >
          <X className="w-6 h-6 text-white" />
        </button>
        
        <h1 className="text-3xl font-bold text-white mb-2">Choose Your Plan</h1>
        <p className="text-white/80">Unlock the full BayaniHire experience</p>
        
        <div className="mt-6 inline-flex bg-white/20 rounded-full p-1">
          <button
            onClick={() => setBillingPeriod('monthly')}
            className={`px-6 py-2 rounded-full text-sm font-medium transition-colors ${
              billingPeriod === 'monthly'
                ? 'bg-white text-[#16A696]'
                : 'text-white'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingPeriod('yearly')}
            className={`px-6 py-2 rounded-full text-sm font-medium transition-colors ${
              billingPeriod === 'yearly'
                ? 'bg-white text-[#16A696]'
                : 'text-white'
            }`}
          >
            Yearly
            <span className="ml-1 text-xs">(Save 17%)</span>
          </button>
        </div>
      </div>
      
      <div className="px-6 py-8 space-y-4 max-w-2xl mx-auto">
        {plans.map((plan, index) => {
          const Icon = plan.icon;
          const monthlyPrice = billingPeriod === 'yearly' ? Math.round(plan.yearlyPrice / 12) : plan.price;
          const isPro = plan.id === 'pro';
          
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`bg-white rounded-3xl p-6 shadow-lg ${
                isPro ? 'ring-2 ring-[#16A696]' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      plan.color === 'gray'
                        ? 'bg-gray-100'
                        : plan.color === 'teal'
                        ? 'bg-[#16A696]/10'
                        : 'bg-yellow-400/10'
                    }`}
                  >
                    <Icon
                      className={`w-6 h-6 ${
                        plan.color === 'gray'
                          ? 'text-gray-600'
                          : plan.color === 'teal'
                          ? 'text-[#16A696]'
                          : 'text-yellow-600'
                      }`}
                    />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                    {plan.badge && (
                      <Badge
                        variant={isPro ? 'default' : 'warning'}
                        className="mt-1"
                      >
                        {plan.badge}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="text-right">
                  {plan.price === 0 ? (
                    <p className="text-2xl font-bold text-gray-900">Free</p>
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-gray-900">
                        ₱{monthlyPrice}
                      </p>
                      <p className="text-sm text-gray-600">/month</p>
                      {billingPeriod === 'yearly' && (
                        <p className="text-xs text-gray-500 mt-1">
                          ₱{plan.yearlyPrice} billed annually
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
              
              <div className="space-y-2 mb-6">
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-start gap-2">
                    {feature.included ? (
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    ) : (
                      <X className="w-5 h-5 text-gray-300 flex-shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-sm ${
                        feature.included ? 'text-gray-700' : 'text-gray-400'
                      }`}
                    >
                      {feature.text}
                    </span>
                  </div>
                ))}
              </div>
              
              <Button
                size="lg"
                fullWidth
                variant={isPro ? 'primary' : 'outline'}
                onClick={() => onSelectPlan(plan.id, billingPeriod)}
              >
                {plan.price === 0 ? 'Current Plan' : 'Choose Plan'}
              </Button>
            </motion.div>
          );
        })}
      </div>
      
      <div className="text-center px-6 pb-8 text-sm text-gray-600">
        <p>Plans auto-renew. Cancel anytime.</p>
        <p className="mt-2">
          By subscribing, you agree to our{' '}
          <a href="#" className="text-[#16A696] underline">
            Terms of Service
          </a>
        </p>
      </div>
    </div>
  );
};
