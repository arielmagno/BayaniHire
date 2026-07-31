/**
 * Payment and Subscription Constants
 * HireHero - Affordable pricing for Filipino users
 */

export const SUBSCRIPTION_TIERS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    priceDisplay: '₱0',
    dailyLikes: 10,
    features: ['10 likes per day', '3 job applications per day', 'View profiles', 'Chat with matches', 'Basic verification'],
    limitations: ['Cannot see who liked you', 'No profile boost', 'No undo swipes'],
  },
  pro: {
    id: 'pro',
    name: 'BayaniPro',
    price: 129, // ₱129/month - Affordable for most Filipinos
    priceDisplay: '₱129',
    priceCentavos: 12900, // PayMongo uses centavos
    dailyLikes: Infinity,
    features: [
      'Unlimited likes',
      'Unlimited job applications',
      'See who liked you',
      'Undo last swipe',
      '1 free boost per month',
      'Priority support',
      'No ads',
    ],
    badge: 'Most Popular',
    popular: true,
  },
  premier: {
    id: 'premier',
    name: 'BayaniPremier',
    price: 219, // ₱219/month - Premium tier
    priceDisplay: '₱219',
    priceCentavos: 21900,
    dailyLikes: Infinity,
    features: [
      'Everything in Pro',
      '5 free boosts per month',
      'Priority in recommendations',
      'Advanced filters',
      'Read receipts',
      'Dedicated account manager',
    ],
    badge: 'Best Value',
    premium: true,
  },
} as const;

export type SubscriptionTier = keyof typeof SUBSCRIPTION_TIERS;

export const BOOST_PRICING = {
  singleBoost: {
    price: 49,
    priceDisplay: '₱49',
    priceCentavos: 4900,
    duration: 60, // minutes
    visibilityMultiplier: 10,
  },
  boostPack3: {
    price: 129,
    priceDisplay: '₱129',
    priceCentavos: 12900,
    quantity: 3,
    savings: 18, // ₱18 savings vs buying individually
  },
  boostPack5: {
    price: 199,
    priceDisplay: '₱199',
    priceCentavos: 19900,
    quantity: 5,
    savings: 46, // ₱46 savings
  },
} as const;

export const PAYMENT_METHODS = {
  gcash: {
    id: 'gcash',
    name: 'GCash',
    icon: '💳',
    color: '#007DFF',
    description: 'Pay with your GCash wallet',
    popular: true,
  },
  maya: {
    id: 'paymaya',
    name: 'Maya',
    icon: '💚',
    color: '#00D632',
    description: 'Pay with your Maya wallet',
    popular: true,
  },
  card: {
    id: 'card',
    name: 'Credit/Debit Card',
    icon: '💳',
    color: '#6C757D',
    description: 'Visa, Mastercard, JCB',
  },
  grabpay: {
    id: 'grab_pay',
    name: 'GrabPay',
    icon: '🟢',
    color: '#00B14F',
    description: 'Pay with GrabPay',
  },
} as const;

export type PaymentMethodId = keyof typeof PAYMENT_METHODS;

// PayMongo API Configuration.
// Only the PUBLIC key may live in client code. The secret key and webhook
// signing secret must stay in Cloud Functions env — any VITE_* variable is
// embedded into the shipped JS bundle and readable by every user.
export const PAYMONGO_CONFIG = {
  apiUrl: 'https://api.paymongo.com/v1',
  publicKey: import.meta.env.VITE_PAYMONGO_PUBLIC_KEY || '',
};

// Referral Rewards
export const REFERRAL_REWARDS = {
  bhCredits: 20, // ✅ REVAMP 2026: ₱20 referral bonus (changed from 200)
  proTrialDays: 7, // 1 week Pro trial for both referrer and referee
};

// Revenue Calculations (for internal reference)
export const REVENUE_METRICS = {
  pro: {
    monthlyPrice: 129,
    paymongoFee: 19.52, // 3.5% + ₱15
    netRevenue: 109.48,
    annualValue: 1313.76, // 12 months net
  },
  premier: {
    monthlyPrice: 219,
    paymongoFee: 22.67,
    netRevenue: 196.33,
    annualValue: 2355.96,
  },
  boost: {
    singlePrice: 49,
    paymongoFee: 16.72,
    netRevenue: 32.28,
  },
};
