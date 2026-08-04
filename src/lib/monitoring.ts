/**
 * Error/crash monitoring (P0-7).
 *
 * Provider-agnostic wrapper around Sentry. Completely inert until a DSN is
 * configured via `VITE_SENTRY_DSN` — no network calls, no bundle cost (Sentry
 * is dynamically imported only when a DSN is present). This is the single place
 * to swap monitoring vendors.
 *
 * Wire-up:
 *   - main.tsx calls initMonitoring() at boot.
 *   - logger.ts forwards warn/error here.
 *   - AuthContext should call setMonitoringUser(uid) on login/logout.
 */

type SentryModule = typeof import('@sentry/react');

let sentry: SentryModule | null = null;
let enabled = false;

interface Ctx {
  [key: string]: unknown;
}

/** Initialize monitoring. No-op (and resolves immediately) when no DSN is set. */
export async function initMonitoring(): Promise<void> {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return; // inert in dev / when unconfigured
  try {
    sentry = await import('@sentry/react');
    sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      release: import.meta.env.VITE_APP_VERSION as string | undefined,
      // Conservative defaults — tune once volume is known.
      tracesSampleRate: 0.1,
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 0,
    });
    enabled = true;
  } catch (err) {
    // Never let monitoring init break app boot.
    console.warn('[monitoring] Sentry init failed:', err);
  }
}

export function isMonitoringEnabled(): boolean {
  return enabled;
}

/** Attach (or clear) the current user so events are attributable. No PII beyond uid. */
export function setMonitoringUser(userId: string | null): void {
  if (!enabled || !sentry) return;
  sentry.setUser(userId ? { id: userId } : null);
}

/** Report an error. Prefers the real Error object for grouping. */
export function captureError(message: string, error?: unknown, context?: Ctx): void {
  if (!enabled || !sentry) return;
  if (error instanceof Error) {
    sentry.captureException(error, { extra: { message, ...context } });
  } else {
    sentry.captureMessage(message, { level: 'error', extra: { error, ...context } });
  }
}

/** Report a non-error message at a given severity. */
export function captureMessage(
  message: string,
  level: 'info' | 'warning' | 'error' = 'info',
  context?: Ctx,
): void {
  if (!enabled || !sentry) return;
  sentry.captureMessage(message, { level, extra: context });
}

/** Lightweight breadcrumb (used by analytics.trackEvent to trace the funnel). */
export function addBreadcrumb(name: string, data?: Ctx): void {
  if (!enabled || !sentry) return;
  sentry.addBreadcrumb({ category: 'funnel', message: name, level: 'info', data });
}
