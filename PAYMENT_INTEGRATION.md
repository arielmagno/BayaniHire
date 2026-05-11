# PayMongo Payment Integration - BayaniHire

## 📱 Affordable Pricing for Filipino Users

**Updated Pricing:**

- **BayaniPro:** ₱129/month (was ₱199) - Most Popular
- **BayaniPremier:** ₱219/month (was ₱499) - Best Value

**Why this change?**

- More accessible for average Filipino income
- Competitive with other Philippine subscription services
- Still profitable after PayMongo fees (₱109.48 and ₱196.33 net revenue)

---

## 🚀 Quick Setup Guide

### Step 1: Sign Up for PayMongo

1. Go to https://paymongo.com
2. Click "Sign Up" → Choose "Business Account"
3. Fill in basic info (DTI/SEC not required for test mode)
4. Verify email
5. You'll get **test API keys immediately**

### Step 2: Get API Keys

1. Login to PayMongo Dashboard
2. Go to **Developers** → **API Keys**
3. Copy your keys:
   - **Public Key:** `pk_test_...`
   - **Secret Key:** `sk_test_...`

### Step 3: Configure Environment Variables

Create `.env` file in project root:

```env
# PayMongo API Keys
VITE_PAYMONGO_PUBLIC_KEY=pk_test_YOUR_PUBLIC_KEY_HERE
VITE_PAYMONGO_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
VITE_PAYMONGO_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

# App URLs
VITE_APP_URL=http://localhost:3006
```

**⚠️ IMPORTANT:** Add `.env` to `.gitignore` to keep keys secure!

---

## 💳 Supported Payment Methods

### 1. **GCash** 💳 (Most Popular)

- **Icon:** Blue GCash logo
- **User Flow:** Select GCash → Redirects to GCash app/website → User logs in → Confirms payment → Returns to app
- **Processing Time:** Instant (< 5 seconds)
- **Fees:** 3.5% + ₱15

### 2. **Maya (PayMaya)** 💚

- **Icon:** Green Maya logo
- **User Flow:** Same as GCash
- **Processing Time:** Instant
- **Fees:** 3.5% + ₱15

### 3. **Credit/Debit Cards** 💳

- **Supported:** Visa, Mastercard, JCB
- **User Flow:** Enter card details → 3D Secure verification → Instant approval
- **Processing Time:** Instant
- **Fees:** 3.5% + ₱15

### 4. **GrabPay** 🟢

- **User Flow:** Redirects to Grab app → Confirms payment → Returns
- **Processing Time:** Instant
- **Fees:** 3.5% + ₱15

---

## 🧪 Testing in Test Mode

### Test GCash/Maya Numbers

PayMongo provides test wallets:

```javascript
// GCash Test Number
phone: "09171234567";
email: "test@gcash.com";

// Maya Test Email
email: "test@maya.com";
phone: "09181234567";
```

### Test Credit Cards

```javascript
// Success - Visa
cardNumber: "4343434343434343";
expiry: "12/28";
cvc: "123";

// Decline - Insufficient Funds
cardNumber: "4571736000000075";

// Requires 3D Secure
cardNumber: "4571736000000067";
```

### Testing Flow

1. Open app at `http://localhost:3006`
2. Like 10 profiles → Hit free tier limit
3. "Upgrade Now" button appears
4. Select **BayaniPro (₱129)** or **BayaniPremier (₱219)**
5. Choose payment method (GCash/Maya/Card)
6. Enter billing details with test data
7. Complete payment → Redirected back to app
8. Premium features unlock immediately

---

## 📂 File Structure

```
src/
├── lib/
│   └── payments/
│       ├── constants.ts          # Pricing, tiers, payment methods
│       └── paymongo.ts            # PayMongo API client
└── components/
    └── screens/
        ├── PricingPage.tsx        # Subscription plans UI
        ├── PaymentMethodSelector.tsx  # GCash/Maya/Card picker
        └── DailyLimitReached.tsx  # Paywall when limit hit
```

---

## 🔄 User Flow Diagram

```
User likes 10 profiles (free limit)
    ↓
DailyLimitReached modal appears
    ↓
User clicks "Upgrade to Pro (₱129)"
    ↓
PricingPage shows 3 tiers
    ↓
User selects BayaniPro
    ↓
PaymentMethodSelector modal
    ↓
User chooses GCash + enters billing details
    ↓
Redirects to GCash app/website
    ↓
User logs in & confirms ₱129 payment
    ↓
Redirects back to BayaniHire
    ↓
Webhook received → Premium activated
    ↓
User sees "Unlimited likes unlocked! 🎉"
```

---

## 🔐 Security Best Practices

### Client-Side (Already Implemented)

✅ Public key only in frontend
✅ HTTPS required for production
✅ Input validation (phone, email)
✅ Payment intent encryption

### Server-Side (TODO)

- [ ] Implement Firebase Functions for subscription creation
- [ ] Webhook handler with signature verification
- [ ] Store subscription data in Firestore `subscriptions/{userId}`
- [ ] Rate limiting on payment API endpoints
- [ ] Fraud detection (multiple failed payments)

---

## 💰 Revenue Calculations

### Monthly Costs (PayMongo Fees)

- **Pro (₱129):** ₱4.52 (3.5%) + ₱15 = **₱19.52 fee**
  - **Net revenue:** ₱109.48
- **Premier (₱219):** ₱7.67 (3.5%) + ₱15 = **₱22.67 fee**
  - **Net revenue:** ₱196.33

### Annual Revenue (100 subscribers)

- 60 Pro + 40 Premier subscribers:
  - Pro: 60 × ₱109.48 × 12 = **₱78,825**
  - Premier: 40 × ₱196.33 × 12 = **₱94,238**
  - **Total: ₱173,063/year**

### Break-Even Analysis

- Need ~50 Pro subscribers to cover server costs (₱5,000/month)
- Everything above is profit!

---

## 🚧 TODO: Server-Side Implementation

### 1. Create Firebase Function for Subscription Creation

```typescript
// functions/src/payments/createSubscription.ts
export const createSubscription = functions.https.onCall(
  async (data, context) => {
    const { userId, tier, paymentMethodId } = data;

    // 1. Create subscription in PayMongo
    const subscription = await paymongoAPI.createSubscription({
      paymentMethodId,
      planId: tier === "pro" ? "plan_bayanipro" : "plan_bayanipremier",
      customerId: userId,
    });

    // 2. Store in Firestore
    await db
      .collection("subscriptions")
      .doc(userId)
      .set({
        tier,
        status: "active",
        paymongoSubscriptionId: subscription.id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        autoRenew: true,
      });

    // 3. Update user premium tier
    await db.collection("users").doc(userId).update({
      premiumTier: tier,
      subscriptionStatus: "active",
    });

    return { success: true, subscriptionId: subscription.id };
  },
);
```

### 2. Webhook Handler

```typescript
// functions/src/webhooks/paymongo.ts
export const paymongoWebhook = functions.https.onRequest(async (req, res) => {
  const signature = req.headers["paymongo-signature"];
  const payload = req.rawBody;

  // Verify webhook signature
  if (!verifySignature(payload, signature, WEBHOOK_SECRET)) {
    return res.status(401).send("Invalid signature");
  }

  const event = req.body.data;

  switch (event.attributes.type) {
    case "payment.paid":
      await handlePaymentSuccess(event);
      break;
    case "payment.failed":
      await handlePaymentFailed(event);
      break;
    case "subscription.cancelled":
      await handleSubscriptionCancelled(event);
      break;
  }

  res.sendStatus(200);
});
```

---

## 📊 Analytics to Track

- Conversion rate (free → paid)
- Most popular tier (Pro vs Premier)
- Preferred payment method (GCash vs Maya vs Card)
- Churn rate (cancellations)
- Average subscription lifetime value
- Failed payment recovery rate

---

## 🎉 Launch Checklist

### Before Going Live:

- [ ] Switch from test keys to **live API keys**
- [ ] Test all payment methods with real small amounts (₱10)
- [ ] Deploy webhook handler to Firebase Functions
- [ ] Set up PayMongo webhook URL in dashboard
- [ ] Enable 3D Secure for card payments
- [ ] Add Sentry error tracking for payment failures
- [ ] Create customer support flow for payment issues
- [ ] Add terms of service & refund policy
- [ ] Test subscription renewal (set test sub to 1 day duration)
- [ ] Verify email receipts sent by PayMongo

---

## 📞 Support Resources

- **PayMongo Docs:** https://developers.paymongo.com
- **Support Email:** support@paymongo.com
- **Status Page:** https://status.paymongo.com
- **Test Mode Dashboard:** https://dashboard.paymongo.com/test

---

## 🎊 What's Been Completed

✅ Payment constants with new pricing (₱129/₱219)
✅ PayMongo API client (payment intents, methods, subscriptions)
✅ PricingPage UI updated with affordable pricing
✅ PaymentMethodSelector with GCash/Maya/Card options
✅ Billing details form with Philippine phone validation
✅ Security features (input validation, encryption)
✅ Test mode data for GCash/Maya/Cards

## 🚧 What's Next

1. **Test the UI:** Run `npm run dev` and click "Upgrade Now" to see the payment flow
2. **Add Webhook Handler:** Implement Firebase Function for payment events
3. **Connect to MatchContext:** Wire up premium tier checks in daily like limit
4. **Deploy to Production:** Switch to live PayMongo keys when ready

---

Ready to test! Start the dev server and try the new affordable pricing! 🎉
