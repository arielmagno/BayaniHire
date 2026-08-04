/**
 * Product analytics (P0-7) — activation-funnel tracking.
 *
 * Deliberately tiny and vendor-neutral: every event flows through trackEvent(),
 * which today records a Sentry breadcrumb + a dev console line. When a dedicated
 * analytics provider (GA4 / PostHog / Amplitude) is added, wire it in ONE place
 * — the `forward` call below — and every existing call site keeps working.
 *
 * The funnel we care about for beta (see PRE_LAUNCH_CHECKLIST P0-7):
 *   signup → profile_complete → job_posted → match → booking_created → job_completed
 */
import { addBreadcrumb } from './monitoring';

export const FunnelEvent = {
  SignUp: 'signup',
  ProfileComplete: 'profile_complete',
  JobPosted: 'job_posted',
  Match: 'match',
  BookingCreated: 'booking_created',
  JobCompleted: 'job_completed',
} as const;

export type FunnelEventName = (typeof FunnelEvent)[keyof typeof FunnelEvent];

type EventProps = Record<string, string | number | boolean | undefined>;

/** Record a product event. Never throws — analytics must not break a user flow. */
export function trackEvent(name: FunnelEventName | string, props?: EventProps): void {
  try {
    addBreadcrumb(name, props);
    if (import.meta.env.DEV) {
      console.info('[analytics]', name, props ?? '');
    }
    // TODO(P0-7 follow-up): forward to GA4 / PostHog here when configured.
  } catch {
    // swallow — analytics is best-effort
  }
}
