export interface AppRouteState {
  screen: string;
  jobId?: string;
  profileId?: string;
  conversationId?: string;
  otherUserId?: string;
  workerId?: string;
  bookingId?: string;
  applicationId?: string;
}

function safeSegment(value?: string): string | undefined {
  if (!value) return undefined;
  return encodeURIComponent(value);
}

export function buildAppPath(route: AppRouteState): string {
  switch (route.screen) {
    case 'grid-map':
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
    case 'all-jobs':
      return '/jobs';
    case 'post-job':
      return '/jobs/new';
    case 'job-detail':
      return route.jobId ? `/jobs/${safeSegment(route.jobId)}` : '/jobs';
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
    case 'pricing':
      return '/pricing';
    default:
      return '/discover';
  }
}

export function parseAppPath(pathname: string): AppRouteState {
  const path = pathname.replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean).map((part) => decodeURIComponent(part));

  if (parts.length === 0) return { screen: 'grid-map' };
  if (parts[0] === 'discover') return { screen: 'grid-map' };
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
  if (parts[0] === 'pricing') return { screen: 'pricing' };

  return { screen: 'grid-map' };
}
