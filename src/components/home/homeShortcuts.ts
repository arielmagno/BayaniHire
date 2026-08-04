import type { LucideIcon } from 'lucide-react';
import {
  Bookmark,
  Briefcase,
  CalendarClock,
  ClipboardList,
  Compass,
  CreditCard,
  Heart,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  Radio,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
  UserPlus,
  Wallet,
  Wrench,
} from 'lucide-react';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import type { TranslationKey } from '../../locales/translations';

export type HomeShortcutId =
  | 'browse'
  | 'swipe'
  | 'komunidad'
  | 'post'
  | 'all-jobs'
  | 'saved'
  | 'messages'
  | 'who-liked-you'
  | 'invitations'
  | 'sent-invitations'
  | 'booking-requests'
  | 'availability'
  | 'verification'
  | 'earnings'
  | 'pricing'
  | 'pasabog'
  | 'qr-checkin'
  | 'trabaho-tracker'
  | 'skill-inbox'
  | 'settings'
  | 'past-jobs'
  | 'recommend'
  | 'my-referrals';

export type HomeShortcutGroup = 'discover' | 'work' | 'trust' | 'growth';
export type HomeShortcutRole = 'hirer' | 'worker' | 'both';

export interface HomeShortcutDef {
  id: HomeShortcutId;
  group: HomeShortcutGroup;
  icon: LucideIcon;
  labelKey: TranslationKey;
  /** Optional role-specific label override */
  labelKeyHirer?: TranslationKey;
  labelKeyWorker?: TranslationKey;
  descKey: TranslationKey;
  descKeyHirer?: TranslationKey;
  descKeyWorker?: TranslationKey;
  /** Prefer showing in the compact home grid */
  pin?: boolean;
  /** Visibility: both, or only one role */
  prefer: HomeShortcutRole;
  enabled?: boolean;
}

export const HOME_SHORTCUT_GROUP_KEYS: Record<HomeShortcutGroup, TranslationKey> = {
  discover: 'home.shortcuts.groupDiscover',
  work: 'home.shortcuts.groupWork',
  trust: 'home.shortcuts.groupTrust',
  growth: 'home.shortcuts.groupGrowth',
};

export const HOME_SHORTCUTS: HomeShortcutDef[] = [
  {
    id: 'browse',
    group: 'discover',
    icon: Compass,
    labelKey: 'home.shortcuts.browse',
    labelKeyHirer: 'home.shortcuts.browseWorkers',
    labelKeyWorker: 'home.shortcuts.browseJobs',
    descKey: 'home.shortcuts.browseDesc',
    descKeyHirer: 'home.shortcuts.browseWorkersDesc',
    descKeyWorker: 'home.shortcuts.browseJobsDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'swipe',
    group: 'discover',
    icon: Sparkles,
    labelKey: 'home.shortcuts.swipe',
    descKey: 'home.shortcuts.swipeDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'komunidad',
    group: 'discover',
    icon: MapPin,
    labelKey: 'home.shortcuts.komunidad',
    descKey: 'home.shortcuts.komunidadDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'recommend',
    group: 'discover',
    icon: UserPlus,
    labelKey: 'home.shortcuts.recommend',
    descKey: 'home.shortcuts.recommendDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'my-referrals',
    group: 'discover',
    icon: Users,
    labelKey: 'home.shortcuts.myReferrals',
    descKey: 'home.shortcuts.myReferralsDesc',
    prefer: 'both',
  },
  {
    id: 'post',
    group: 'work',
    icon: Plus,
    labelKey: 'home.shortcuts.post',
    labelKeyHirer: 'home.lookingFor',
    labelKeyWorker: 'home.offerService',
    descKey: 'home.shortcuts.postDesc',
    descKeyHirer: 'home.shortcuts.postJobDesc',
    descKeyWorker: 'home.shortcuts.offerServiceDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'pasabog',
    group: 'work',
    icon: Radio,
    labelKey: 'home.shortcuts.pasabog',
    descKey: 'home.shortcuts.pasabogDesc',
    pin: true,
    prefer: 'hirer',
    enabled: FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST,
  },
  {
    id: 'all-jobs',
    group: 'work',
    icon: Briefcase,
    labelKey: 'home.shortcuts.allJobs',
    descKey: 'home.shortcuts.allJobsDesc',
    pin: true,
    prefer: 'hirer',
  },
  {
    id: 'sent-invitations',
    group: 'work',
    icon: Send,
    labelKey: 'home.shortcuts.sentInvitations',
    descKey: 'home.shortcuts.sentInvitationsDesc',
    pin: true,
    prefer: 'hirer',
  },
  {
    id: 'invitations',
    group: 'work',
    icon: Send,
    labelKey: 'home.shortcuts.invitations',
    descKey: 'home.shortcuts.invitationsDesc',
    pin: true,
    prefer: 'worker',
  },
  {
    id: 'booking-requests',
    group: 'work',
    icon: CalendarClock,
    labelKey: 'home.shortcuts.bookingRequests',
    descKey: 'home.shortcuts.bookingRequestsDesc',
    pin: true,
    prefer: 'worker',
  },
  {
    id: 'availability',
    group: 'work',
    icon: LayoutGrid,
    labelKey: 'home.shortcuts.availability',
    descKey: 'home.shortcuts.availabilityDesc',
    pin: true,
    prefer: 'worker',
  },
  {
    id: 'skill-inbox',
    group: 'work',
    icon: MapPin,
    labelKey: 'home.shortcuts.skillInbox',
    descKey: 'home.shortcuts.skillInboxDesc',
    prefer: 'worker',
  },
  {
    id: 'messages',
    group: 'work',
    icon: MessageCircle,
    labelKey: 'home.shortcuts.messages',
    descKey: 'home.shortcuts.messagesDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'who-liked-you',
    group: 'discover',
    icon: Heart,
    labelKey: 'home.shortcuts.whoLikedYou',
    descKey: 'home.shortcuts.whoLikedYouDesc',
    prefer: 'both',
  },
  {
    id: 'saved',
    group: 'discover',
    icon: Bookmark,
    labelKey: 'home.shortcuts.saved',
    labelKeyHirer: 'home.shortcuts.savedHirer',
    labelKeyWorker: 'home.shortcuts.savedWorker',
    descKey: 'home.shortcuts.savedDesc',
    descKeyHirer: 'home.shortcuts.savedHirerDesc',
    descKeyWorker: 'home.shortcuts.savedWorkerDesc',
    prefer: 'both',
  },
  {
    id: 'past-jobs',
    group: 'work',
    icon: ClipboardList,
    labelKey: 'home.shortcuts.pastJobs',
    descKey: 'home.shortcuts.pastJobsDesc',
    prefer: 'both',
  },
  {
    id: 'qr-checkin',
    group: 'trust',
    icon: QrCode,
    labelKey: 'home.shortcuts.qrCheckin',
    descKey: 'home.shortcuts.qrCheckinDesc',
    prefer: 'both',
    enabled: FEATURE_FLAGS.ENABLE_QR_CHECKIN,
  },
  {
    id: 'trabaho-tracker',
    group: 'trust',
    icon: Timer,
    labelKey: 'home.shortcuts.trabahoTracker',
    descKey: 'home.shortcuts.trabahoTrackerDesc',
    prefer: 'both',
    enabled: FEATURE_FLAGS.ENABLE_TRABAHO_TRACKER,
  },
  {
    id: 'verification',
    group: 'trust',
    icon: ShieldCheck,
    labelKey: 'home.shortcuts.verification',
    descKey: 'home.shortcuts.verificationDesc',
    pin: true,
    prefer: 'both',
  },
  {
    id: 'earnings',
    group: 'growth',
    icon: Wallet,
    labelKey: 'home.shortcuts.earnings',
    descKey: 'home.shortcuts.earningsDesc',
    pin: true,
    prefer: 'worker',
  },
  {
    id: 'pricing',
    group: 'growth',
    icon: CreditCard,
    labelKey: 'home.shortcuts.pricing',
    descKey: 'home.shortcuts.pricingDesc',
    prefer: 'both',
    enabled: FEATURE_FLAGS.SHOW_PRICING_PAGE,
  },
  {
    id: 'settings',
    group: 'growth',
    icon: Settings,
    labelKey: 'home.shortcuts.settings',
    descKey: 'home.shortcuts.settingsDesc',
    prefer: 'both',
  },
];

function visibleForRole(prefer: HomeShortcutRole, isHirer: boolean): boolean {
  if (prefer === 'both') return true;
  return isHirer ? prefer === 'hirer' : prefer === 'worker';
}

export function getEnabledShortcuts(): HomeShortcutDef[] {
  return HOME_SHORTCUTS.filter((s) => s.enabled !== false);
}

/** Role-filtered shortcuts (client vs worker). */
export function getShortcutsForRole(isHirer: boolean): HomeShortcutDef[] {
  return getEnabledShortcuts().filter((s) => visibleForRole(s.prefer, isHirer));
}

/**
 * Curated Home quick-link pins per role.
 *
 * Deliberately EXCLUDES anything already surfaced elsewhere on Home so the grid
 * stops echoing the page:
 *   • `browse` / `post` → the two big primary-action buttons
 *   • `swipe` / `komunidad` (client) → the service-category grid + Find tab
 * Everything omitted here is still one tap away via "All shortcuts".
 */
// Kept to one tidy row of 4 to reduce Home icon load. `messages` is omitted —
// it already has a dedicated bottom-nav tab. The rest live under "All shortcuts".
const HOME_PINNED_BY_ROLE: Record<'hirer' | 'worker', HomeShortcutId[]> = {
  hirer: ['all-jobs', 'sent-invitations', 'pasabog', 'verification'],
  worker: ['invitations', 'booking-requests', 'availability', 'earnings'],
};

export function getPinnedShortcuts(isHirer: boolean): HomeShortcutDef[] {
  const order = HOME_PINNED_BY_ROLE[isHirer ? 'hirer' : 'worker'];
  const byId = new Map(getShortcutsForRole(isHirer).map((s) => [s.id, s] as const));
  return order
    .map((id) => byId.get(id))
    .filter((s): s is HomeShortcutDef => Boolean(s));
}

export function shortcutLabelKey(item: HomeShortcutDef, isHirer: boolean): TranslationKey {
  if (isHirer && item.labelKeyHirer) return item.labelKeyHirer;
  if (!isHirer && item.labelKeyWorker) return item.labelKeyWorker;
  return item.labelKey;
}

export function shortcutDescKey(item: HomeShortcutDef, isHirer: boolean): TranslationKey {
  if (isHirer && item.descKeyHirer) return item.descKeyHirer;
  if (!isHirer && item.descKeyWorker) return item.descKeyWorker;
  return item.descKey;
}

/** Resolve icon for post by role */
export function shortcutIcon(item: HomeShortcutDef, isHirer: boolean): LucideIcon {
  if (item.id === 'post') return isHirer ? Plus : Wrench;
  return item.icon;
}
