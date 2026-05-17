/**
 * PayMongo API Client
 * Handles all payment operations for Philippine payment methods
 * Docs: https://developers.paymongo.com
 */

import { PAYMONGO_CONFIG, SUBSCRIPTION_TIERS, BOOST_PRICING } from './constants';
import type { SubscriptionTier, PaymentMethodId } from './constants';

/** When false, client-side PayMongo calls throw — enable only with keys configured. */
export function isPayMongoClientLive(): boolean {
  return import.meta.env.VITE_PAYMONGO_CLIENT_ENABLED === 'true';
}

function assertPayMongoClientCallsEnabled(): void {
  if (!isPayMongoClientLive()) {
    throw new Error(
      'PayMongo client is disabled. Set VITE_PAYMONGO_CLIENT_ENABLED=true and configure keys when ready.',
    );
  }
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'awaiting_payment_method' | 'awaiting_next_action' | 'processing' | 'succeeded' | 'failed';
  client_key: string;
  next_action?: {
    type: string;
    redirect?: {
      url: string;
      return_url: string;
    };
  };
}

export interface PaymentMethod {
  id: string;
  type: 'gcash' | 'paymaya' | 'card' | 'grab_pay';
  billing: {
    name: string;
    email: string;
    phone: string;
  };
}

export interface Subscription {
  id: string;
  status: 'active' | 'cancelled' | 'past_due' | 'trialing';
  currentPeriodEnd: Date;
  tier: SubscriptionTier;
  autoRenew: boolean;
}

/**
 * Create a payment intent for one-time payment (boosts)
 */
export async function createPaymentIntent(
  amount: number,
  description: string,
  metadata?: Record<string, any>
): Promise<PaymentIntent> {
  assertPayMongoClientCallsEnabled();
  const response = await fetch(`${PAYMONGO_CONFIG.apiUrl}/payment_intents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${btoa(PAYMONGO_CONFIG.publicKey + ':')}`,
    },
    body: JSON.stringify({
      data: {
        attributes: {
          amount, // in centavos
          currency: 'PHP',
          description,
          statement_descriptor: 'BayaniHire',
          metadata: {
            app: 'bayanihire',
            ...metadata,
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`PayMongo error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
  }

  const data = await response.json();
  return {
    id: data.data.id,
    amount: data.data.attributes.amount,
    currency: data.data.attributes.currency,
    status: data.data.attributes.status,
    client_key: data.data.attributes.client_key,
    next_action: data.data.attributes.next_action,
  };
}

/**
 * Attach payment method to payment intent
 */
export async function attachPaymentMethod(
  paymentIntentId: string,
  paymentMethodType: PaymentMethodId,
  billingDetails: {
    name: string;
    email: string;
    phone: string;
  },
  returnUrl: string
): Promise<PaymentIntent> {
  assertPayMongoClientCallsEnabled();
  // Step 1: Create payment method
  const pmResponse = await fetch(`${PAYMONGO_CONFIG.apiUrl}/payment_methods`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${btoa(PAYMONGO_CONFIG.publicKey + ':')}`,
    },
    body: JSON.stringify({
      data: {
        attributes: {
          type: paymentMethodType,
          billing: billingDetails,
        },
      },
    }),
  });

  if (!pmResponse.ok) {
    const error = await pmResponse.json();
    throw new Error(`Payment method creation failed: ${error.errors?.[0]?.detail}`);
  }

  const pmData = await pmResponse.json();
  const paymentMethodId = pmData.data.id;

  // Step 2: Attach to payment intent
  const attachResponse = await fetch(
    `${PAYMONGO_CONFIG.apiUrl}/payment_intents/${paymentIntentId}/attach`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(PAYMONGO_CONFIG.publicKey + ':')}`,
      },
      body: JSON.stringify({
        data: {
          attributes: {
            payment_method: paymentMethodId,
            return_url: returnUrl,
          },
        },
      }),
    }
  );

  if (!attachResponse.ok) {
    const error = await attachResponse.json();
    throw new Error(`Payment attachment failed: ${error.errors?.[0]?.detail}`);
  }

  const attachData = await attachResponse.json();
  return {
    id: attachData.data.id,
    amount: attachData.data.attributes.amount,
    currency: attachData.data.attributes.currency,
    status: attachData.data.attributes.status,
    client_key: attachData.data.attributes.client_key,
    next_action: attachData.data.attributes.next_action,
  };
}

/**
 * Create subscription for Pro/Premier tier
 * Note: PayMongo subscriptions require server-side implementation
 * This is a placeholder - actual implementation should use Firebase Functions
 */
export async function createSubscription(
  userId: string,
  tier: 'pro' | 'premier',
  paymentMethodId: string
): Promise<Subscription> {
  assertPayMongoClientCallsEnabled();
  const tierConfig = SUBSCRIPTION_TIERS[tier];
  
  // This should call your Firebase Function endpoint
  const response = await fetch('/api/subscriptions/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userId,
      tier,
      amount: tierConfig.priceCentavos,
      paymentMethodId,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to create subscription');
  }

  return await response.json();
}

/**
 * Purchase single boost
 */
export async function purchaseBoost(
  userId: string,
  billingDetails: {
    name: string;
    email: string;
    phone: string;
  },
  paymentMethod: PaymentMethodId
): Promise<{ success: boolean; boostId?: string; redirectUrl?: string }> {
  try {
    // Step 1: Create payment intent
    const paymentIntent = await createPaymentIntent(
      BOOST_PRICING.singleBoost.priceCentavos,
      'BayaniHire Profile Boost - 1 Hour',
      { userId, productType: 'boost' }
    );

    // Step 2: Attach payment method
    const result = await attachPaymentMethod(
      paymentIntent.id,
      paymentMethod,
      billingDetails,
      `${window.location.origin}/payment/success?type=boost`
    );

    // Step 3: Handle redirect for GCash/Maya
    if (result.next_action?.redirect) {
      return {
        success: false,
        redirectUrl: result.next_action.redirect.url,
      };
    }

    // Step 4: Payment succeeded immediately (cards)
    if (result.status === 'succeeded') {
      // Activate boost via API
      const boostResponse = await fetch('/api/boosts/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          paymentIntentId: result.id,
        }),
      });

      const boostData = await boostResponse.json();
      return {
        success: true,
        boostId: boostData.boostId,
      };
    }

    return { success: false };
  } catch (error) {
    console.error('Boost purchase failed:', error);
    throw error;
  }
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(userId: string): Promise<void> {
  assertPayMongoClientCallsEnabled();
  await fetch('/api/subscriptions/cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
}

/**
 * Get subscription status
 */
export async function getSubscriptionStatus(userId: string): Promise<Subscription | null> {
  assertPayMongoClientCallsEnabled();
  const response = await fetch(`/api/subscriptions/status?userId=${userId}`);
  
  if (!response.ok) {
    return null;
  }

  return await response.json();
}

/**
 * Verify webhook signature (server-side only)
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!isPayMongoClientLive()) {
    console.warn(
      'verifyWebhookSignature: client stub returns false; verify webhooks in Firebase Functions.',
    );
    return false;
  }
  void payload;
  void signature;
  void secret;
  throw new Error('Implement HMAC SHA256 webhook verification on the server (Firebase Functions).');
}
