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
exports.onBookingUpdatedNotify = exports.onBookingCreatedNotify = void 0;
const admin = __importStar(require("firebase-admin"));
const firebase_functions_1 = require("firebase-functions");
const firestore_1 = require("firebase-functions/v2/firestore");
admin.initializeApp();
const REGION = 'asia-southeast1';
async function fetchDisplayName(uid) {
    const snap = await admin.firestore().doc(`profiles/${uid}`).get();
    const d = snap.data();
    if (!d)
        return 'User';
    const displayName = d.displayName;
    const name = d.name;
    if (typeof displayName === 'string' && displayName.trim().length > 0)
        return displayName.trim();
    if (typeof name === 'string' && name.trim().length > 0)
        return name.trim();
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
