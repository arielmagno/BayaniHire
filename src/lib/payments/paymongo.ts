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
          statement_descriptor: 'HireHero',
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
 * Start a Pro/Premier subscription checkout.
 *
 * Creates a PayMongo payment intent carrying `{ userId, productType:'subscription', tier }`
 * metadata, then attaches the chosen wallet. The actual entitlement grant happens
 * SERVER-SIDE in the PayMongo webhook (functions/src/paymongoWebhook.ts) on
 * `payment.paid` — the client never writes premiumTier (rules forbid it).
 *
 * Returns a redirect URL for GCash/Maya, or `success` for immediate (card) charges.
 * The tier appears on the profile once the webhook processes the payment.
 */
export async function createSubscription(
  userId: string,
  tier: 'pro' | 'premier',
  billingDetails: { name: string; email: string; phone: string },
  paymentMethod: PaymentMethodId,
): Promise<{ success: boolean; redirectUrl?: string }> {
  const tierConfig = SUBSCRIPTION_TIERS[tier];
  const intent = await createPaymentIntent(
    tierConfig.priceCentavos,
    `HireHero ${tier === 'premier' ? 'Premier' : 'Pro'} — monthly subscription`,
    { userId, productType: 'subscription', tier },
  );
  const result = await attachPaymentMethod(
    intent.id,
    paymentMethod,
    billingDetails,
    `${window.location.origin}/profile?upgrade=return`,
  );
  if (result.next_action?.redirect) {
    return { success: false, redirectUrl: result.next_action.redirect.url };
  }
  return { success: result.status === 'succeeded' };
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
      'HireHero Profile Boost - 1 Hour',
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

    // Step 4: Immediate (card) success. The boost is granted SERVER-SIDE by the
    // PayMongo webhook (functions/src/paymongoWebhook.ts) on `payment.paid` —
    // the client never writes boostedUntil (rules forbid it).
    return { success: result.status === 'succeeded' };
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
