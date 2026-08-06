import { Capacitor } from '@capacitor/core';

export interface AppRouteState {
  screen: string;
  /** Discover sub-mode: list (workers), map, or jobs/offers feed */
  discoverMode?: 'grid' | 'map' | 'feed';
  jobId?: string;
  /** Focus this applicant on job detail (freelancer user id) */
  applicantId?: string;
  /** /jobs list filter (e.g. needs-review from home triage) */
  jobsFilter?: 'all' | 'needs-review' | 'no-applicants';
  profileId?: string;
  conversationId?: string;
  otherUserId?: string;
  workerId?: string;
  bookingId?: string;
  applicationId?: string;
  claimToken?: string;
}

function safeSegment(value?: string): string | undefined {
  if (!value) return undefined;
  return encodeURIComponent(value);
}

export function buildAppPath(route: AppRouteState): string {
  switch (route.screen) {
    case 'home-dashboard':
      return '/';
    case 'grid-map':
      if (route.discoverMode === 'map') return '/discover/map';
      if (route.discoverMode === 'feed') return '/discover/jobs';
      return '/discover';
    case 'card-stack':
      return '/swipe';
    case 'matches-list':
      return '/messages';
    case 'chat':
      if (route.conversationId && route.otherUserId) {
        return `/messages/${safeSegment(route.conversationId)}/${safeSegment(route.otherUserId)}`;
      }
      if (route.conversationId) {
        return `/messages/${safeSegment(route.conversationId)}`;
      }
      return '/messages';
    case 'user-profile':
      return '/profile';
    case 'worker-detail':
      return route.profileId ? `/profiles/${safeSegment(route.profileId)}` : '/discover';
    case 'all-jobs': {
      if (route.jobsFilter && route.jobsFilter !== 'all') {
        return `/jobs?filter=${encodeURIComponent(route.jobsFilter)}`;
      }
      return '/jobs';
    }
    case 'post-job':
      return '/jobs/new';
    case 'job-detail': {
      if (!route.jobId) return '/jobs';
      const base = `/jobs/${safeSegment(route.jobId)}`;
      return route.applicantId
        ? `${base}?applicant=${safeSegment(route.applicantId)}`
        : base;
    }
    case 'edit-job':
      return route.jobId ? `/jobs/${safeSegment(route.jobId)}/edit` : '/jobs';
    case 'booking':
      return route.workerId ? `/book/${safeSegment(route.workerId)}` : '/discover';
    case 'settings':
      return '/settings';
    case 'accessibility-settings':
      return '/settings/accessibility';
    case 'manage-availability':
      return '/settings/availability';
    case 'verification':
      return '/settings/verification';
    case 'worker-job-detail':
      if (route.applicationId) {
        return `/work/applications/${safeSegment(route.applicationId)}`;
      }
      if (route.bookingId) {
        return `/work/bookings/${safeSegment(route.bookingId)}`;
      }
      return '/profile';
    case 'sent-invitations':
      return '/invitations/sent';
    case 'admin':
      return '/admin';
    case 'pricing':
      return '/pricing';
    case 'earnings':
      return '/earnings';
    case 'past-jobs':
      return '/past-jobs';
    case 'booking-requests':
      return '/my-bookings';
    case 'skill-interest-inbox':
      return '/interests';
    case 'recommend-someone':
      return '/recommend/new';
    case 'community-referrals':
      return '/recommend';
    case 'claim-community-referral':
      return route.claimToken
        ? `/recommend/claim/${safeSegment(route.claimToken)}`
        : '/recommend';
    default:
      return '/';
  }
}

export function parseAppPath(pathname: string): AppRouteState {
  const path = pathname.replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean).map((part) => decodeURIComponent(part));

  if (parts.length === 0) return { screen: 'home-dashboard' };
  // Capacitor / WebView sometimes boots at /index.html instead of /
  if (parts[0] === 'index.html' || parts[0] === 'home') return { screen: 'home-dashboard' };
  if (parts[0] === 'discover') {
    if (parts[1] === 'map') return { screen: 'grid-map', discoverMode: 'map' };
    if (parts[1] === 'jobs' || parts[1] === 'feed') {
      return { screen: 'grid-map', discoverMode: 'feed' };
    }
    return { screen: 'grid-map', discoverMode: 'grid' };
  }
  if (parts[0] === 'swipe') return { screen: 'card-stack' };
  if (parts[0] === 'messages') {
    if (parts[1]) {
      return {
        screen: 'chat',
        conversationId: parts[1],
        otherUserId: parts[2],
      };
    }
    return { screen: 'matches-list' };
  }
  if (parts[0] === 'profile') return { screen: 'user-profile' };
  if (parts[0] === 'profiles' && parts[1]) {
    return { screen: 'worker-detail', profileId: parts[1] };
  }
  if (parts[0] === 'jobs') {
    if (parts[1] === 'new') return { screen: 'post-job' };
    if (parts[1] && parts[2] === 'edit') return { screen: 'edit-job', jobId: parts[1] };
    if (parts[1]) return { screen: 'job-detail', jobId: parts[1] };
    return { screen: 'all-jobs' };
  }
  if (parts[0] === 'book' && parts[1]) {
    return { screen: 'booking', workerId: parts[1] };
  }
  if (parts[0] === 'settings') {
    if (parts[1] === 'accessibility') return { screen: 'accessibility-settings' };
    if (parts[1] === 'availability') return { screen: 'manage-availability' };
    if (parts[1] === 'verification') return { screen: 'verification' };
    return { screen: 'settings' };
  }
  if (parts[0] === 'work' && parts[1] === 'applications' && parts[2]) {
    return { screen: 'worker-job-detail', applicationId: parts[2] };
  }
  if (parts[0] === 'work' && parts[1] === 'bookings' && parts[2]) {
    return { screen: 'worker-job-detail', bookingId: parts[2] };
  }
  if (parts[0] === 'invitations' && parts[1] === 'sent') {
    return { screen: 'sent-invitations' };
  }
  if (parts[0] === 'admin') return { screen: 'admin' };
  if (parts[0] === 'pricing') return { screen: 'pricing' };
  if (parts[0] === 'earnings') return { screen: 'earnings' };
  if (parts[0] === 'past-jobs') return { screen: 'past-jobs' };
  if (parts[0] === 'my-bookings') return { screen: 'booking-requests' };
  if (parts[0] === 'interests') return { screen: 'skill-interest-inbox' };
  if (parts[0] === 'recommend') {
    if (parts[1] === 'new') return { screen: 'recommend-someone' };
    if (parts[1] === 'claim' && parts[2]) {
      return { screen: 'claim-community-referral', claimToken: parts[2] };
    }
    return { screen: 'community-referrals' };
  }

  // Unknown paths → new Home lobby (not the old map Discover screen)
  return { screen: 'home-dashboard' };
}

/** Merge path + query (applicant focus, jobs filter). */
export function parseAppLocation(pathname: string, search = ''): AppRouteState {
  const route = parseAppPath(pathname);
  const raw = search.startsWith('?') ? search.slice(1) : search;
  if (!raw) return route;
  const params = new URLSearchParams(raw);

  if (route.screen === 'job-detail') {
    const applicant = params.get('applicant');
    if (applicant) route.applicantId = applicant;
  }
  if (route.screen === 'all-jobs') {
    const filter = params.get('filter');
    if (filter === 'needs-review' || filter === 'no-applicants' || filter === 'all') {
      route.jobsFilter = filter;
    }
  }
  return route;
}

const NATIVE_DEEP_LINK =
  /^\/(messages|jobs|profiles|book|work|settings|invitations|pricing|earnings|past-jobs|my-bookings|interests|swipe|recommend|discover)(\/|$)/;

function isNativeShell(): boolean {
  if (import.meta.env.VITE_CAPACITOR === 'true') return true;
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
}

/**
 * Boot route for the shell. On Capacitor, WebView often restores `/discover`
 * (old map Home) from persisted session state — always open the new dashboard
 * unless the user landed on a real deep link.
 */
export function resolveBootRoute(pathname: string, search = ''): AppRouteState {
  if (isNativeShell()) {
    const path = pathname.replace(/\/+$/, '') || '/';
    if (NATIVE_DEEP_LINK.test(path)) {
      return parseAppLocation(pathname, search);
    }
    return { screen: 'home-dashboard' };
  }
  return parseAppLocation(pathname, search);
}

export function isNativeDeepLinkPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return NATIVE_DEEP_LINK.test(path);
}
