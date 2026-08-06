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
exports.waitlistAdmin = exports.marketplaceFoundationHealth = exports.onBookingUpdatedNotify = exports.onBookingCreatedNotify = exports.paymongoWebhook = void 0;
const admin = __importStar(require("firebase-admin"));
const firebase_functions_1 = require("firebase-functions");
const params_1 = require("firebase-functions/params");
const firestore_1 = require("firebase-functions/v2/firestore");
const https_1 = require("firebase-functions/v2/https");
const monitoring_1 = require("./monitoring");
admin.initializeApp();
// Server-authoritative payment granting (P0-4). Handler runs at request time,
// after initializeApp() above, so admin.firestore() is ready.
var paymongoWebhook_1 = require("./paymongoWebhook");
Object.defineProperty(exports, "paymongoWebhook", { enumerable: true, get: function () { return paymongoWebhook_1.paymongoWebhook; } });
const REGION = 'asia-southeast1';
async function fetchDisplayName(uid) {
    const db = admin.firestore();
    const profileSnap = await db.doc(`profiles/${uid}`).get();
    const profile = profileSnap.data();
    if (profile) {
        const displayName = profile.displayName;
        const name = profile.name;
        if (typeof displayName === 'string' && displayName.trim().length > 0)
            return displayName.trim();
        if (typeof name === 'string' && name.trim().length > 0)
            return name.trim();
    }
    // Fallback: users is write-canonical during Phase 1
    const userSnap = await db.doc(`users/${uid}`).get();
    const user = userSnap.data();
    if (user) {
        const displayName = user.displayName;
        const name = user.name;
        if (typeof displayName === 'string' && displayName.trim().length > 0)
            return displayName.trim();
        if (typeof name === 'string' && name.trim().length > 0)
            return name.trim();
    }
    return 'User';
}
async function sendMulticastToUser(userId, title, body, data) {
    const doc = await admin.firestore().doc(`pushTokens/${userId}`).get();
    const raw = doc.data()?.tokens;
    const tokens = Array.isArray(raw) ? raw.filter((t) => typeof t === 'string' && t.length > 0) : [];
    if (tokens.length === 0) {
        firebase_functions_1.logger.info('No FCM tokens for user', { userId });
        return;
    }
    const res = await admin.messaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
        webpush: {
            fcmOptions: { link: '/' },
        },
    });
    firebase_functions_1.logger.info('FCM booking push', {
        userId,
        success: res.successCount,
        failure: res.failureCount,
    });
}
exports.onBookingCreatedNotify = (0, firestore_1.onDocumentCreated)({ document: 'bookings/{bookingId}', region: REGION }, async (event) => {
    const snap = event.data;
    if (!snap)
        return;
    const d = snap.data();
    const workerId = d.workerId;
    const clientId = d.clientId;
    const status = d.status;
    if (!workerId || !clientId)
        return;
    if (status && status !== 'pending_worker' && status !== 'pending')
        return;
    let hirerLabel = 'Employer';
    try {
        hirerLabel = await fetchDisplayName(clientId);
    }
    catch {
        /* ignore */
    }
    await sendMulticastToUser(workerId, 'Bagong booking request', `${hirerLabel} nagpadala ng booking. Buksan ang BayaniHire.`, {
        bookingId: snap.id,
        event: 'booking_created',
    });
});
exports.onBookingUpdatedNotify = (0, firestore_1.onDocumentUpdated)({ document: 'bookings/{bookingId}', region: REGION }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after)
        return;
    if (before.status === after.status)
        return;
    const next = after.status;
    if (!['confirmed', 'declined', 'changes_requested'].includes(next))
        return;
    const clientId = after.clientId;
    const workerUid = after.workerId;
    if (!clientId || !workerUid)
        return;
    let workerLabel = 'Manggagawa';
    try {
        workerLabel = await fetchDisplayName(workerUid);
    }
    catch {
        /* ignore */
    }
    let title = 'Update sa booking';
    let body = 'May update sa iyong booking.';
    if (next === 'confirmed') {
        title = 'Booking tinanggap';
        body = `${workerLabel} tinanggap ang booking mo.`;
    }
    else if (next === 'declined') {
        title = 'Booking tinanggihan';
        body = `${workerLabel} tinanggihan ang booking.`;
    }
    else {
        title = 'Humiling ng binago';
        body = `${workerLabel} humiling ng pagbabago sa booking.`;
    }
    await sendMulticastToUser(clientId, title, body, {
        bookingId: event.params.bookingId,
        event: `booking_${next}`,
    });
});
/**
 * Phase 1 stubs — real callables land with Phase 2 transaction loop.
 * Kept here so deploy targets and IAM can be reserved without client coupling yet.
 */
exports.marketplaceFoundationHealth = (0, firestore_1.onDocumentCreated)({ document: 'migrations/{migrationId}', region: REGION }, async (event) => {
    firebase_functions_1.logger.info('Marketplace migration document observed', {
        migrationId: event.params.migrationId,
        data: event.data?.data() ?? null,
    });
});
/**
 * Waitlist admin endpoint (pre-launch marketing site).
 *
 * Verifies a PIN + security answer SERVER-SIDE, then reads/manages the
 * `waitlist` collection via the Admin SDK (bypasses security rules). The correct
 * secret never ships in the website bundle.
 *
 * POST JSON: { action: 'list'|'delete'|'markNotified', pin, questionId, answer, id?, notified? }
 *
 * Credentials live in Secret Manager (never in code or the client bundle). Set them once:
 *   firebase functions:secrets:set ADMIN_PIN       # e.g. 147600
 *   firebase functions:secrets:set ADMIN_ANSWER    # e.g. Banilad  (compared case-insensitively)
 * For the emulator, add ADMIN_PIN / ADMIN_ANSWER to functions/.secret.local instead.
 */
const ADMIN_QUESTION_ID = 'childhood_brgy';
const ADMIN_PIN = (0, params_1.defineSecret)('ADMIN_PIN');
const ADMIN_ANSWER = (0, params_1.defineSecret)('ADMIN_ANSWER');
exports.waitlistAdmin = (0, https_1.onRequest)({ region: REGION, cors: true, secrets: [ADMIN_PIN, ADMIN_ANSWER] }, async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
    }
    if (req.method !== 'POST') {
        res.status(405).json({ ok: false, error: 'Method not allowed' });
        return;
    }
    const body = (req.body ?? {});
    const pin = String(body.pin ?? '').trim();
    const questionId = String(body.questionId ?? '');
    const answer = String(body.answer ?? '').trim().toLowerCase();
    const authed = pin === ADMIN_PIN.value() &&
        questionId === ADMIN_QUESTION_ID &&
        answer === ADMIN_ANSWER.value().trim().toLowerCase();
    if (!authed) {
        // Small delay to slow brute-force attempts.
        await new Promise((r) => setTimeout(r, 600));
        res.status(401).json({ ok: false, error: 'Access denied. Check your PIN and security answer.' });
        return;
    }
    const db = admin.firestore();
    const action = String(body.action ?? 'list');
    try {
        if (action === 'delete' && body.id) {
            await db.collection('waitlist').doc(String(body.id)).delete();
        }
        else if (action === 'markNotified' && body.id) {
            await db.collection('waitlist').doc(String(body.id)).update({ notified: !!body.notified });
        }
        else if ((action === 'deleteMany' || action === 'markNotifiedMany') &&
            Array.isArray(body.ids)) {
            // Batched bulk ops (chunked at 500 — Firestore's per-batch write cap).
            const ids = body.ids.map(String).filter(Boolean).slice(0, 5000);
            const notified = !!body.notified;
            for (let i = 0; i < ids.length; i += 500) {
                const batch = db.batch();
                for (const id of ids.slice(i, i + 500)) {
                    const ref = db.collection('waitlist').doc(id);
                    if (action === 'deleteMany')
                        batch.delete(ref);
                    else
                        batch.update(ref, { notified });
                }
                await batch.commit();
            }
        }
        const snap = await db.collection('waitlist').orderBy('createdAt', 'desc').get();
        const entries = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.createdAt;
            const createdAt = ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString() : new Date().toISOString();
            return {
                id: d.id,
                name: data.name ?? '',
                email: data.email ?? '',
                phone: data.phone ?? '',
                city: data.city ?? '',
                role: data.role ?? '',
                skills: data.skills ?? [],
                experience: data.experience ?? '',
                serviceArea: data.serviceArea ?? '',
                hiringNeeds: data.hiringNeeds ?? [],
                status: data.status ?? 'pending',
                notified: !!data.notified,
                createdAt,
                synced: true,
            };
        });
        res.status(200).json({ ok: true, entries });
    }
    catch (err) {
        await (0, monitoring_1.captureException)(err, { fn: 'waitlistAdmin' });
        res.status(500).json({ ok: false, error: 'Server error reading waitlist.' });
    }
});
