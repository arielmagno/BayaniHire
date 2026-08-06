"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymongoWebhook = void 0;
/**
 * PayMongo webhook (P0-4) — the ONLY server-authoritative granter of paid
 * entitlements (premium tiers + boosts).
 *
 * Security model:
 *  - Verifies the `Paymongo-Signature` HMAC over the RAW body (req.rawBody).
 *  - Grants ONLY what the *paid amount* matches (server-side price table), so a
 *    client-set `metadata.tier` cannot forge a higher tier than was paid for.
 *  - Idempotent: each PayMongo event id is recorded in `paymentEvents/{id}` and
 *    never processed twice.
 *  - Pairs with firestore.rules, which forbid clients from writing premiumTier /
 *    boostedUntil / subscription fields (Admin SDK here bypasses rules).
 *
 * Setup (see PRODUCTION_SETUP.md):
 *   firebase functions:secrets:set PAYMONGO_WEBHOOK_SECRET
 *   Register the deployed function URL as a webhook in the PayMongo dashboard.
 */
const crypto = __importStar(require("crypto"));
const admin = __importStar(require("firebase-admin"));
const firebase_functions_1 = require("firebase-functions");
const params_1 = require("firebase-functions/params");
const https_1 = require("firebase-functions/v2/https");
const monitoring_1 = require("./monitoring");
const REGION = 'asia-southeast1';
const PAYMONGO_WEBHOOK_SECRET = (0, params_1.defineSecret)('PAYMONGO_WEBHOOK_SECRET');
// Server-authoritative price table (centavos) → entitlement.
// Mirrors src/lib/payments/constants.ts (SUBSCRIPTION_TIERS / BOOST_PRICING).
const SUBSCRIPTION_BY_AMOUNT = {
    12900: { tier: 'pro', durationDays: 30 },
    21900: { tier: 'premier', durationDays: 30 },
};
const BOOST_AMOUNTS = new Set([4900, 12900, 19900]);
/** Verify PayMongo's `Paymongo-Signature: t=..,te=..,li=..` header. */
function verifySignature(rawBody, header, secret) {
    if (!header)
        return false;
    const parts = {};
    for (const kv of header.split(',')) {
        const [k, v] = kv.split('=').map((s) => s.trim());
        if (k && v)
            parts[k] = v;
    }
    const t = parts['t'];
    const provided = parts['li'] || parts['te']; // live signature preferred, test fallback
    if (!t || !provided)
        return false;
    const signedPayload = `${t}.${rawBody.toString('utf8')}`;
    const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
    try {
        return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    }
    catch {
        return false; // length mismatch → not equal
    }
}
const ts = () => admin.firestore.FieldValue.serverTimestamp();
exports.paymongoWebhook = (0, https_1.onRequest)({ region: REGION, secrets: [PAYMONGO_WEBHOOK_SECRET] }, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method not allowed');
        return;
    }
    if (!verifySignature(req.rawBody, req.header('Paymongo-Signature'), PAYMONGO_WEBHOOK_SECRET.value())) {
        firebase_functions_1.logger.warn('paymongoWebhook: signature verification failed');
        res.status(401).send('invalid signature');
        return;
    }
    const event = req.body?.data;
    const eventId = event?.id;
    const type = event?.attributes?.type;
    if (!eventId || !type) {
        res.status(400).send('malformed event');
        return;
    }
    const db = admin.firestore();
    const ledgerRef = db.doc(`paymentEvents/${eventId}`);
    // Idempotency — never grant twice for the same event.
    if ((await ledgerRef.get()).exists) {
        res.status(200).send('already processed');
        return;
    }
    // Only successful payments grant anything.
    if (type !== 'payment.paid') {
        await ledgerRef.set({ type, handled: false, at: ts() });
        res.status(200).send('ignored');
        return;
    }
    const payment = event.attributes?.data?.attributes ?? {};
    const amount = Number(payment.amount);
    const metadata = (payment.metadata ?? {});
    const userId = metadata.userId;
    const productType = metadata.productType;
    if (!userId || !Number.isFinite(amount)) {
        firebase_functions_1.logger.warn('paymongoWebhook: missing userId/amount', { eventId });
        await ledgerRef.set({ type, handled: false, reason: 'missing-metadata', at: ts() });
        res.status(200).send('ignored');
        return;
    }
    const userRef = db.doc(`users/${userId}`);
    try {
        if (productType === 'subscription') {
            const plan = SUBSCRIPTION_BY_AMOUNT[amount];
            if (!plan) {
                await ledgerRef.set({ type, handled: false, reason: 'amount-mismatch', amount, at: ts() });
                res.status(200).send('amount not recognized');
                return;
            }
            const premiumUntil = new Date(Date.now() + plan.durationDays * 86_400_000).toISOString();
            await userRef.set({
                premiumTier: plan.tier,
                premiumUntil,
                premiumSource: `paymongo:${eventId}`,
                subscriptionStatus: 'active',
            }, { merge: true });
            await ledgerRef.set({ type, handled: true, userId, grant: plan.tier, amount, at: ts() });
            firebase_functions_1.logger.info('paymongoWebhook: granted subscription', { userId, tier: plan.tier, eventId });
            res.status(200).send('ok');
            return;
        }
        if (productType === 'boost') {
            if (!BOOST_AMOUNTS.has(amount)) {
                await ledgerRef.set({ type, handled: false, reason: 'amount-mismatch', amount, at: ts() });
                res.status(200).send('amount not recognized');
                return;
            }
            const hours = Number(metadata.durationHours) > 0 ? Number(metadata.durationHours) : 1;
            const boostedUntil = new Date(Date.now() + hours * 3_600_000).toISOString();
            await userRef.set({ boostedUntil }, { merge: true });
            await ledgerRef.set({ type, handled: true, userId, grant: 'boost', amount, at: ts() });
            firebase_functions_1.logger.info('paymongoWebhook: granted boost', { userId, hours, eventId });
            res.status(200).send('ok');
            return;
        }
        await ledgerRef.set({ type, handled: false, reason: 'unknown-product', at: ts() });
        res.status(200).send('unknown product');
    }
    catch (err) {
        // Surface to Sentry (if configured) + the Functions log.
        await (0, monitoring_1.captureException)(err, { fn: 'paymongoWebhook', eventId, type });
        // Do NOT write the ledger — let PayMongo retry (2xx would stop retries).
        res.status(500).send('grant failed');
    }
});
