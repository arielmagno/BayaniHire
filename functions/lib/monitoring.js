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
exports.captureException = captureException;
/**
 * Cloud Functions error monitoring — Sentry (P0-7, server side).
 *
 * Mirrors the client's DSN-gated wrapper: fully **inert** unless `SENTRY_DSN` is
 * set. `@sentry/node` is loaded lazily via a non-literal specifier so the
 * Functions build/deploy never hard-depends on the package being installed —
 * add it to prod (`npm i @sentry/node` in functions/) and set the DSN to turn it
 * on; until then, errors just go to the Functions log as before.
 */
const firebase_functions_1 = require("firebase-functions");
// Non-literal specifier: tsc will NOT try to resolve this at build time, so the
// build stays green even before `@sentry/node` is installed. Resolved at runtime.
const SENTRY_MODULE = '@sentry/node';
let sentryPromise = null;
async function getSentry() {
    const dsn = process.env.SENTRY_DSN;
    if (!dsn)
        return null;
    if (!sentryPromise) {
        sentryPromise = Promise.resolve(`${SENTRY_MODULE}`).then(s => __importStar(require(s))).then((Sentry) => {
            Sentry.init({
                dsn,
                environment: process.env.NODE_ENV || 'production',
                tracesSampleRate: 0,
            });
            return Sentry;
        })
            .catch((err) => {
            firebase_functions_1.logger.warn('Sentry unavailable (package not installed?) — errors log-only.', err);
            return null;
        });
    }
    return sentryPromise;
}
/**
 * Report an error to Sentry (when configured) and ALWAYS to the Functions log.
 * Flushes before returning — Functions instances are short-lived and can be
 * frozen right after the handler resolves.
 */
async function captureException(error, context) {
    firebase_functions_1.logger.error('captured exception', { error, ...(context ?? {}) });
    const Sentry = await getSentry();
    if (!Sentry)
        return;
    try {
        if (context)
            Sentry.setContext('extra', context);
        Sentry.captureException(error);
        await Sentry.flush(2000);
    }
    catch (e) {
        firebase_functions_1.logger.warn('Sentry capture failed', e);
    }
}
