/**
 * Cloud Functions error monitoring — Sentry (P0-7, server side).
 *
 * Mirrors the client's DSN-gated wrapper: fully **inert** unless `SENTRY_DSN` is
 * set. `@sentry/node` is loaded lazily via a non-literal specifier so the
 * Functions build/deploy never hard-depends on the package being installed —
 * add it to prod (`npm i @sentry/node` in functions/) and set the DSN to turn it
 * on; until then, errors just go to the Functions log as before.
 */
import { logger } from 'firebase-functions';

// Non-literal specifier: tsc will NOT try to resolve this at build time, so the
// build stays green even before `@sentry/node` is installed. Resolved at runtime.
const SENTRY_MODULE: string = '@sentry/node';

let sentryPromise: Promise<any | null> | null = null;

async function getSentry(): Promise<any | null> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return null;
  if (!sentryPromise) {
    sentryPromise = import(SENTRY_MODULE)
      .then((Sentry: any) => {
        Sentry.init({
          dsn,
          environment: process.env.NODE_ENV || 'production',
          tracesSampleRate: 0,
        });
        return Sentry;
      })
      .catch((err) => {
        logger.warn('Sentry unavailable (package not installed?) — errors log-only.', err);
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
export async function captureException(
  error: unknown,
  context?: Record<string, unknown>,
): Promise<void> {
  logger.error('captured exception', { error, ...(context ?? {}) });
  const Sentry = await getSentry();
  if (!Sentry) return;
  try {
    if (context) Sentry.setContext('extra', context);
    Sentry.captureException(error);
    await Sentry.flush(2000);
  } catch (e) {
    logger.warn('Sentry capture failed', e);
  }
}
