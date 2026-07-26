import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle,
  Clock3,
  Heart,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InstallPWA } from './components/InstallPWA';
import { LocationPreviewModal } from './components/LocationPreviewModal';
import { PortfolioListModal } from './components/PortfolioListModal';
import { SchedulePickerModal } from './components/SchedulePickerModal';
import type { HomeShortcutId } from './components/home';
import {
  BottomNavV2,
  CardStackViewV2,
  EmptyState,
  GridMapViewV2,
  SplashScreen,
} from './components/screens';

// React.lazy definitions for Code Splitting (Phase 3)
const AccessibilitySettings = React.lazy(() =>
  import('./components/screens/AccessibilitySettings').then((m) => ({
    default: m.AccessibilitySettings,
  })),
);
const AllJobsScreenWrapper = React.lazy(() =>
  import('./components/screens/AllJobsScreenWrapper').then((m) => ({
    default: m.AllJobsScreenWrapper,
  })),
);
const AuthModal = React.lazy(() => import('./components/screens/AuthModal'));
const BookingScreen = React.lazy(() =>
  import('./components/screens/BookingScreen').then((m) => ({ default: m.BookingScreen })),
);
const ChatInterfaceWrapperV2 = React.lazy(() =>
  import('./components/screens/ChatInterfaceWrapper.v2').then((m) => ({
    default: m.ChatInterfaceWrapperV2,
  })),
);
const CommunityDashboardV2 = React.lazy(() =>
  import('./components/screens/CommunityDashboard.v2').then((m) => ({
    default: m.CommunityDashboardV2,
  })),
);
const CompleteProfilePrompt = React.lazy(() =>
  import('./components/screens/CompleteProfilePrompt').then((m) => ({
    default: m.CompleteProfilePrompt,
  })),
);
const DailyLimitReached = React.lazy(() =>
  import('./components/screens/DailyLimitReached').then((m) => ({ default: m.DailyLimitReached })),
);
const EarningsScreenWrapper = React.lazy(() =>
  import('./components/screens/EarningsScreenWrapper').then((m) => ({
    default: m.EarningsScreenWrapper,
  })),
);
const EditJobScreenWrapper = React.lazy(() =>
  import('./components/screens/EditJobScreenWrapper').then((m) => ({
    default: m.EditJobScreenWrapper,
  })),
);
const GuestModePrompt = React.lazy(() => import('./components/screens/GuestModePrompt'));
const HomeDashboard = React.lazy(() =>
  import('./components/screens/HomeDashboard').then((m) => ({ default: m.HomeDashboard })),
);
const InviteWorkerToJobModal = React.lazy(() =>
  import('./components/screens/InviteWorkerToJobModal').then((m) => ({
    default: m.InviteWorkerToJobModal,
  })),
);
const JobDetailScreenWrapper = React.lazy(() =>
  import('./components/screens/JobDetailScreenWrapper').then((m) => ({
    default: m.JobDetailScreenWrapper,
  })),
);
const JobInvitationsInboxScreen = React.lazy(() =>
  import('./components/screens/JobInvitationsInboxScreen').then((m) => ({
    default: m.JobInvitationsInboxScreen,
  })),
);
const JobSelectionModal = React.lazy(() =>
  import('./components/screens/JobSelectionModal').then((m) => ({ default: m.JobSelectionModal })),
);
const ManageAvailabilityScreen = React.lazy(() =>
  import('./components/screens/ManageAvailabilityScreen').then((m) => ({
    default: m.ManageAvailabilityScreen,
  })),
);
const MatchesListWrapperV2 = React.lazy(() =>
  import('./components/screens/MatchesListWrapper.v2').then((m) => ({
    default: m.MatchesListWrapperV2,
  })),
);
const MatchNotificationModal = React.lazy(
  () => import('./components/screens/MatchNotificationModal'),
);
const ModeSelector = React.lazy(() =>
  import('./components/screens/ModeSelector').then((m) => ({ default: m.ModeSelector })),
);
const OnboardingCarousel = React.lazy(() => import('./components/screens/OnboardingCarousel'));
const OnboardingLocation = React.lazy(() =>
  import('./components/screens/OnboardingLocation').then((m) => ({
    default: m.OnboardingLocation,
  })),
);
const OnboardingPurpose = React.lazy(() =>
  import('./components/screens/OnboardingPurpose').then((m) => ({ default: m.OnboardingPurpose })),
);
const OnboardingSkills = React.lazy(() =>
  import('./components/screens/OnboardingSkills').then((m) => ({ default: m.OnboardingSkills })),
);
const PasabogBroadcast = React.lazy(() =>
  import('./components/screens/PasabogBroadcast').then((m) => ({ default: m.PasabogBroadcast })),
);
const PastJobsScreen = React.lazy(() =>
  import('./components/screens/PastJobsScreen').then((m) => ({ default: m.PastJobsScreen })),
);
const PostJobScreen = React.lazy(() =>
  import('./components/screens/PostJobScreen.v2').then((m) => ({ default: m.PostJobScreen })),
);
const SkillOfferingWizardScreen = React.lazy(() =>
  import('./components/screens/SkillOfferingWizardScreen.v2').then((m) => ({
    default: m.SkillOfferingWizardScreenV2,
  })),
);
const SkillInterestInboxScreen = React.lazy(() =>
  import('./components/screens/SkillInterestInboxScreen').then((m) => ({
    default: m.SkillInterestInboxScreen,
  })),
);
const ServiceOfferingDetailScreen = React.lazy(() =>
  import('./components/screens/ServiceOfferingDetailScreen').then((m) => ({
    default: m.ServiceOfferingDetailScreen,
  })),
);
const WorkerJobDetailScreen = React.lazy(() =>
  import('./components/screens/WorkerJobDetailScreen').then((m) => ({
    default: m.WorkerJobDetailScreen,
  })),
);
const PricingPage = React.lazy(() =>
  import('./components/screens/PricingPage').then((m) => ({ default: m.PricingPage })),
);
const ProfileDetailModal = React.lazy(() =>
  import('./components/screens/ProfileDetailModal').then((m) => ({
    default: m.ProfileDetailModal,
  })),
);
const ProfileSetupDeferredBanner = React.lazy(() =>
  import('./components/screens/ProfileSetupDeferredBanner').then((m) => ({
    default: m.ProfileSetupDeferredBanner,
  })),
);
const ProfileSetupWizard = React.lazy(() => import('./components/screens/ProfileSetupWizard'));
const PublicUserProfileScreen = React.lazy(() =>
  import('./components/screens/PublicUserProfileScreen').then((m) => ({
    default: m.PublicUserProfileScreen,
  })),
);
const QRCheckin = React.lazy(() =>
  import('./components/screens/QRCheckin').then((m) => ({ default: m.QRCheckin })),
);
const ReviewPromptModal = React.lazy(() =>
  import('./components/screens/ReviewPromptModal').then((m) => ({ default: m.ReviewPromptModal })),
);
const RoleSelectionScreen = React.lazy(() => import('./components/screens/RoleSelectionScreen'));
const SeeWhoLikedYou = React.lazy(() =>
  import('./components/screens/SeeWhoLikedYou').then((m) => ({ default: m.SeeWhoLikedYou })),
);
const SettingsScreen = React.lazy(() =>
  import('./components/screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);
const SentInvitationsScreen = React.lazy(() =>
  import('./components/screens/SentInvitationsScreen').then((m) => ({
    default: m.SentInvitationsScreen,
  })),
);
const TrabahoTracker = React.lazy(() =>
  import('./components/screens/TrabahoTracker').then((m) => ({ default: m.TrabahoTracker })),
);
const TutorialOverlay = React.lazy(() =>
  import('./components/screens/TutorialOverlay').then((m) => ({ default: m.TutorialOverlay })),
);
const UnifiedProfile = React.lazy(() =>
  import('./components/screens/UnifiedProfile').then((m) => ({ default: m.UnifiedProfile })),
);
const VerificationFlow = React.lazy(() =>
  import('./components/screens/VerificationFlow').then((m) => ({ default: m.VerificationFlow })),
);
const VoiceInputUI = React.lazy(() =>
  import('./components/screens/VoiceInputUI').then((m) => ({ default: m.VoiceInputUI })),
);
const WorkerBookingRequestsScreen = React.lazy(() =>
  import('./components/screens/WorkerBookingRequestsScreen').then((m) => ({
    default: m.WorkerBookingRequestsScreen,
  })),
);

import type { UserMode } from './components/screens/ModeToggle';
import {
  BrandScreenHeader,
  EmptyPanel,
  GlobalLoader,
  LogoBadge,
  ScreenSkeleton,
  useErrorToast,
  useSuccessToast,
  useToast,
} from './components/ui';
import type { ScreenSkeletonVariant } from './components/ui';
import { screenFade } from './lib/motion';
import { UpgradeSheet } from './components/ui/UpgradeSheet';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { useTranslation } from './context/TranslationContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import {
  NotificationsProvider,
  useNotifications,
  type GroupedNotification,
} from './context/NotificationsContext';
import { buildAppPath, parseAppPath, resolveBootRoute, isNativeDeepLinkPath, type AppRouteState } from './lib/appRoutes';
import { isProfileActuallyComplete, isProfileComplete, needsRoleSelection } from './lib/authGuards';
import { effectiveOpenForWorkToday } from './lib/availabilityTodaySync';
import {
  canUserActAsClientForBooking,
  createBooking,
  fetchBooking,
  isBookableWorkerProfile,
  subscribeBookingById,
  type BookingRecord,
} from './lib/bookingAPI';
import {
  clientInitiateBookingCheckInLifecycle,
  clientVerifiedStartWorkflow,
  pingWorkerChatForNewBooking,
} from './lib/bookingChatNotifications';
import { isBookingSyntheticLedgerId } from './lib/bookingEarnings';
import { FEATURE_FLAGS } from './lib/featureFlags';
import {
  clearGuestState,
  getRemainingSwipes,
  incrementProfileView,
  recordPromptShown,
} from './lib/guestMode';
import { createJobInvitation } from './lib/invitationAPI';
import { createJobPosting, getJobApplication, getJobPosting } from './lib/jobAPI';
import {
  calculateDistance,
  getAlreadySeenIds,
  getMatchedProfileIds,
} from './lib/matchingAlgorithm';
import { fetchCandidates, getUserLikes, getUserMatches, recordSwipe } from './lib/matchingAPI';
import {
  getConversation,
  getOrCreateConversation,
  sendMessage,
  subscribeToConversationCount,
} from './lib/messagingAPI';
import {
  InAppNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './lib/notificationAPI';
import { formatPublicDisplayName } from './lib/profileDisplayName';
import { submitReview } from './lib/reviewAPI';
import {
  createSkillOffering,
  deleteSkillOffering,
  getSkillOfferingsForWorker,
  recordSkillOfferingInterest,
  updateSkillOffering,
} from './lib/skillOfferingAPI';
import { formatSkillOfferingRate } from './lib/skillOfferingFormat';
import { getUserProfile, updateUserProfile, updateUserRoleSelection } from './lib/userAPI';
import { cn } from './lib/utils';
import type {
  AccountType,
  JobApplication,
  JobPosting,
  SkillOffering,
  UserProfile,
} from './types/matching';
import type { Message } from './types/messaging';

type Screen =
  | 'splash'
  | 'home-dashboard'
  | 'onboarding-carousel'
  | 'auth-modal'
  | 'role-selection'
  | 'profile-setup'
  | 'mode-selector'
  | 'onboarding-purpose'
  | 'onboarding-skills'
  | 'onboarding-location'
  | 'tutorial'
  | 'card-stack'
  | 'profile-detail'
  | 'match-notification'
  | 'empty-state'
  | 'daily-limit'
  | 'matches-list'
  | 'chat'
  | 'see-who-liked'
  | 'pricing'
  | 'user-profile'
  | 'verification'
  | 'grid-map'
  | 'voice-input'
  | 'komunidad'
  | 'settings'
  | 'accessibility-settings'
  | 'pasabog-broadcast'
  | 'trabaho-tracker'
  | 'qr-checkin'
  | 'worker-detail'
  | 'booking'
  | 'booking-requests'
  | 'manage-availability'
  | 'job-invitations'
  | 'earnings'
  | 'past-jobs'
  | 'post-job'
  | 'skill-offer-wizard'
  | 'skill-interest-inbox'
  | 'edit-job'
  | 'job-detail'
  | 'all-jobs'
  | 'sent-invitations'
  | 'service-offering-detail'
  | 'worker-job-detail';

// ✅ REVAMP 2026: New 5-tab navigation (Taglish)
type Tab = 'home' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

const SCREENS_WITH_NAV: Screen[] = [
  'home-dashboard',
  'grid-map',
  'card-stack',
  'matches-list',
  'user-profile',
  'accessibility-settings',
  'komunidad',
];

const screenToTabMap: Record<string, Tab> = {
  'home-dashboard': 'home',
  'grid-map': 'home',
  komunidad: 'home',
  'card-stack': 'mapa',
  'matches-list': 'mensahe',
  'user-profile': 'profile',
  'accessibility-settings': 'profile',
};

function skeletonVariantForScreen(screen: Screen): ScreenSkeletonVariant {
  switch (screen) {
    case 'home-dashboard':
    case 'grid-map':
    case 'komunidad':
      return 'home';
    case 'card-stack':
      return 'swipe';
    case 'matches-list':
    case 'chat':
      return 'messages';
    case 'user-profile':
    case 'settings':
    case 'accessibility-settings':
      return 'profile';
    default:
      return 'generic';
  }
}

const ROUTE_MANAGED_SCREENS: Screen[] = [
  'home-dashboard',
  'grid-map',
  'card-stack',
  'matches-list',
  'chat',
  'user-profile',
  'worker-detail',
  'all-jobs',
  'post-job',
  'job-detail',
  'edit-job',
  'booking',
  'settings',
  'accessibility-settings',
  'manage-availability',
  'verification',
  'worker-job-detail',
  'sent-invitations',
  'pricing',
];

const ROUTE_MANAGED_SCREEN_SET = new Set<Screen>(ROUTE_MANAGED_SCREENS);
const FALLBACK_ROUTE_SCREEN: Screen = 'home-dashboard';

interface BrowserHistoryState {
  bhRoute?: AppRouteState;
}

function coerceRouteScreen(screen?: string): Screen {
  return screen ? (screen as Screen) : FALLBACK_ROUTE_SCREEN;
}

interface SwipeDismissNotificationRowProps {
  group: GroupedNotification;
  showDivider: boolean;
  renderGlyph: (group: GroupedNotification) => React.ReactNode;
  formatTime: (value: Date) => string;
  onOpen: () => void;
  onDismiss: () => void;
}

function SwipeDismissNotificationRow({
  group,
  showDivider,
  renderGlyph,
  formatTime,
  onOpen,
  onDismiss,
}: SwipeDismissNotificationRowProps) {
  const x = useMotionValue(0);
  const reveal = useTransform(x, [0, 96], [0, 1]);
  const [dragging, setDragging] = useState(false);

  return (
    <div className={cn('relative overflow-hidden', showDivider && 'border-b border-line/70')}>
      <motion.div
        aria-hidden="true"
        style={{ opacity: reveal }}
        className="pointer-events-none absolute inset-y-0 right-0 flex w-[108px] items-center justify-center bg-d60/12"
      >
        <div className="rounded-full bg-wh px-3 py-1 font-body text-xs font-bold text-d60 shadow-sm">
          Mark read
        </div>
      </motion.div>

      <motion.button
        type="button"
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 108 }}
        dragElastic={0.08}
        style={{ x }}
        onDragStart={() => setDragging(true)}
        onDragEnd={(_, info) => {
          const shouldDismiss = info.offset.x > 92;
          if (shouldDismiss) {
            onDismiss();
          } else {
            animate(x, 0, { type: 'spring', stiffness: 340, damping: 28 });
          }
          window.setTimeout(() => setDragging(false), 0);
        }}
        onTap={() => {
          if (dragging) return;
          onOpen();
        }}
        className={cn(
          'relative flex w-full items-start gap-3 bg-wh px-4 py-4 text-left transition-colors',
          group.isRead ? 'hover:bg-bg/70' : 'bg-d5/18 hover:bg-d5/28',
        )}
      >
        <div className="relative shrink-0">
          {group.actorPhotoURL ? (
            <img
              src={group.actorPhotoURL}
              alt={group.actorName}
              className="h-12 w-12 rounded-full border border-line object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-d10 font-brand text-base font-extrabold text-d70">
              {group.actorName.charAt(0).toUpperCase()}
            </div>
          )}
          {renderGlyph(group)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 font-body text-[15px] leading-5 text-i1">
                <span className="font-brand font-extrabold text-i0">{group.actorName}</span>{' '}
                <span className={group.isRead ? 'text-i2' : 'text-i1'}>{group.actionText}</span>
              </p>
              <p className="mt-1 line-clamp-2 font-body text-sm leading-5 text-i2">
                {group.previewText}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="flex items-center gap-1 font-body text-xs font-semibold text-i3">
                  <Clock3 className="h-3.5 w-3.5" />
                  {formatTime(group.createdAt)}
                </span>
                {group.totalCount > 1 && (
                  <span className="rounded-full bg-d5 px-2 py-0.5 font-body text-[11px] font-bold text-d70">
                    {group.unreadCount > 1
                      ? `${group.unreadCount} new`
                      : `${group.totalCount} total`}
                  </span>
                )}
              </div>
            </div>
            {!group.isRead && <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-d60" />}
          </div>
        </div>
      </motion.button>
    </div>
  );
}

interface AppProps {
  currentUser: UserProfile | null; // null for guest users
  availableProfiles?: UserProfile[]; // Profiles loaded from Firestore
}

function App({ currentUser }: AppProps) {
  // Guest mode check - allow browsing without authentication
  const isGuestUser = !currentUser;
  const { user: authUser } = useAuth();

  const devMockDeck = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_PROFILES === 'true';

  const matchDemoModeDevOnly =
    import.meta.env.DEV && import.meta.env.VITE_MATCH_DEMO_MODE === 'true';

  // Load profiles from Firestore
  const [firestoreProfiles, setFirestoreProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [mockProfiles, setMockProfiles] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (devMockDeck) {
      void import('./MockData').then((module) => {
        setMockProfiles(Object.values(module.MOCK_USER_PROFILES));
      });
    }
  }, [devMockDeck]);

  useEffect(() => {
    const loadProfiles = async () => {
      if (devMockDeck) {
        setLoadingProfiles(false);
        return;
      }

      if (isGuestUser) {
        // Firestore rules require auth for all profile reads, so guest queries
        // would only produce permission-denied noise. Guests get sign-up CTAs.
        setFirestoreProfiles([]);
        setLoadingProfiles(false);
        return;
      }

      try {
        console.log('📥 Loading profiles from Firestore...');
        const uid = currentUser!.id;

        const [workers, employers] = await Promise.all([
          fetchCandidates('worker'),
          fetchCandidates('employer'),
        ]);
        const dedupe = new Set<string>();
        let profiles = [...workers, ...employers].filter((p) => {
          if (p.id === uid) return false;
          if (dedupe.has(p.id)) return false;
          dedupe.add(p.id);
          return true;
        });

        const matches = await getUserMatches(uid);
        const matchedUserIds = new Set(getMatchedProfileIds(matches, uid));
        const likes = await getUserLikes(uid);
        const swipedIds = new Set(getAlreadySeenIds(likes));

        profiles = profiles.filter((p) => !matchedUserIds.has(p.id) && !swipedIds.has(p.id));

        console.log('✅ Loaded profiles (excluding matches & prior swipes):', profiles.length);
        setFirestoreProfiles(profiles);
      } catch (error) {
        console.error('❌ Error loading profiles:', error);
      } finally {
        setLoadingProfiles(false);
      }
    };

    loadProfiles();
  }, [currentUser, isGuestUser, devMockDeck]);

  const availableProfiles = useMemo(() => {
    if (devMockDeck) return mockProfiles;
    if (loadingProfiles) return [];
    return firestoreProfiles;
  }, [devMockDeck, mockProfiles, loadingProfiles, firestoreProfiles]);

  console.log(
    'Profile source:',
    devMockDeck
      ? 'DEV MOCK DECK (MockData.ts)'
      : loadingProfiles
        ? `loading (${firestoreProfiles.length} buffered)`
        : `Firestore (${firestoreProfiles.length})`,
  );

  return (
    <AccessibilityProvider>
      <MatchProvider
        currentUser={
          currentUser ||
          ({
            id: 'guest',
            name: 'Guest',
            location: { lat: 14.5995, lng: 120.9842, address: 'Manila, Philippines' },
            skills: [],
            bio: '',
            photoURL: '',
          } as UserProfile)
        }
        premiumTier={currentUser?.premiumTier ?? 'free'}
        demoMode={matchDemoModeDevOnly}
        availableProfiles={availableProfiles}
      >
        <AppInner
          currentUser={currentUser}
          availableProfiles={availableProfiles}
          isGuest={isGuestUser}
        />
      </MatchProvider>
    </AccessibilityProvider>
  );
}

// Inner App component that uses MatchContext
interface AppInnerProps {
  currentUser: UserProfile | null; // null for guest users
  availableProfiles: UserProfile[];
  isGuest: boolean;
}

function AppInner({ currentUser, availableProfiles = [], isGuest }: AppInnerProps) {
  const {
    swipe: matchContextSwipe,
    updateFilters,
    excludedBrowseIds,
    matches: contextMatches,
    syncBrowseStack,
    isLoadingStack,
  } = useMatch();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const { notifications, groupedNotifications, unreadCount, drawerOpen, setDrawerOpen } =
    useNotifications();
  const {
    user,
    profile: authProfile,
    refreshProfile,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
    openProfileSetupWizard,
  } = useAuth();

  const isBrowseOnly = !isGuest && currentUser?.profileSetupDeferred === true;

  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [showCompleteProfilePrompt, setShowCompleteProfilePrompt] = useState(false);
  const [guestPromptTrigger, setGuestPromptTrigger] = useState<
    'swipe-limit' | 'view-profile' | 'message' | 'booking' | 'post-job'
  >('swipe-limit');
  const [guestSwipeCount, setGuestSwipeCount] = useState(getRemainingSwipes());

  // Auth modal state for guest users
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'login'>('signup');

  // GCash/Maya checkout sheet (nearby-profile paywall)
  const [showUpgradeSheet, setShowUpgradeSheet] = useState(false);

  // Real-time conversation count for badge
  const [conversationCount, setConversationCount] = useState(0);

  // Subscribe to conversation count for matches badge
  useEffect(() => {
    if (!user) {
      setConversationCount(0);
      return;
    }

    console.log('🔔 Subscribing to conversation count for user:', user.uid);
    const unsubscribe = subscribeToConversationCount(user.uid, (count) => {
      console.log('📊 Conversation count updated:', count);
      setConversationCount(count);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!isGuest) return;
    if (localStorage.getItem('bayani_open_auth_after_intro') === 'true') {
      localStorage.removeItem('bayani_open_auth_after_intro');
      setAuthModalMode('signup');
      setShowAuthModal(true);
    }
  }, [isGuest]);

  // Account type state: 'freelancer' = offers services, 'hiring-manager' = posts jobs
  const [accountType, setAccountType] = useState<'freelancer' | 'hiring-manager'>(() =>
    currentUser?.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer',
  );

  useEffect(() => {
    if (!currentUser) return;
    setAccountType(currentUser.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer');
  }, [currentUser?.id, currentUser?.accountType]);

  // Full candidate list (swipe stack + lookups). Home/map hide passed & matched via excludedBrowseIds.
  const profiles = availableProfiles;

  const browseProfiles = useMemo(() => {
    const base =
      isGuest || !currentUser?.id ? profiles : profiles.filter((p) => !excludedBrowseIds.has(p.id));
    // Nearest-first ordering: the free tier only unlocks the N nearest
    // profiles (FREE_NEARBY_PROFILE_LIMIT), so deck/grid order must be by
    // distance from the viewer for that promise to be truthful.
    const viewerLat = currentUser?.location?.lat ?? 14.5995;
    const viewerLng = currentUser?.location?.lng ?? 120.9842;
    return [...base].sort((a, b) => {
      const da =
        a.location?.lat != null
          ? calculateDistance(viewerLat, viewerLng, a.location.lat, a.location.lng)
          : Number.MAX_SAFE_INTEGER;
      const db =
        b.location?.lat != null
          ? calculateDistance(viewerLat, viewerLng, b.location.lat, b.location.lng)
          : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  }, [
    profiles,
    isGuest,
    currentUser?.id,
    currentUser?.location?.lat,
    currentUser?.location?.lng,
    excludedBrowseIds,
  ]);

  const browseProfileById = useMemo(
    () => Object.fromEntries(browseProfiles.map((p) => [p.id, p] as const)),
    [browseProfiles],
  );

  const mutualMatchIds = useMemo(() => {
    if (!currentUser?.id || currentUser.id === 'guest') return new Set<string>();
    return new Set(getMatchedProfileIds(contextMatches, currentUser.id));
  }, [contextMatches, currentUser?.id]);

  const browseIdsSyncKey = useMemo(
    () => browseProfiles.map((p) => p.id).join(','),
    [browseProfiles],
  );

  useEffect(() => {
    if (isLoadingStack) return;
    syncBrowseStack(browseProfiles.map((p) => p.id));
  }, [browseIdsSyncKey, syncBrowseStack, browseProfiles, isLoadingStack]);

  const profileSourceLabel =
    import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_PROFILES === 'true'
      ? 'dev-mock-deck'
      : 'firestore';

  console.log(
    'Using profiles:',
    profiles.length,
    'browse:',
    browseProfiles.length,
    '(',
    profileSourceLabel,
    ')',
  );

  const initialRouteRef = useRef<AppRouteState>(
    typeof window === 'undefined'
      ? { screen: FALLBACK_ROUTE_SCREEN }
      : resolveBootRoute(window.location.pathname),
  );
  const [routeContext, setRouteContext] = useState<AppRouteState>(initialRouteRef.current);
  const [currentScreen, setCurrentScreen] = useState<Screen>(
    coerceRouteScreen(initialRouteRef.current.screen),
  );
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [skillOfferingEdit, setSkillOfferingEdit] = useState<SkillOffering | null>(null);
  const [offeringsRefreshTick, setOfferingsRefreshTick] = useState(0);
  const [selectedSkillOffering, setSelectedSkillOffering] = useState<SkillOffering | null>(null);
  const [selectedSkillOfferingInterest, setSelectedSkillOfferingInterest] = useState<number>(0);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [selectedBookingEmployerName, setSelectedBookingEmployerName] =
    useState<string>('Employer');
  const [qrCheckinViewerRole, setQrCheckinViewerRole] = useState<'client' | 'worker'>('client');
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [selectedProfileTab, setSelectedProfileTab] = useState<string>('overview');
  const [profileDetailBrowseRole, setProfileDetailBrowseRole] = useState<
    'freelancer' | 'hiring-manager' | undefined
  >(undefined);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedOtherUserId, setSelectedOtherUserId] = useState<string | null>(null);
  const [showMatchNotification, setShowMatchNotification] = useState(false);
  const [userMode, setUserMode] = useState<UserMode>('client');
  const [viewedProfiles, setViewedProfiles] = useState(0);
  const [isViewingMatchedProfile, setIsViewingMatchedProfile] = useState(false);
  const screenHistoryRef = useRef<Screen[]>([]);

  const clearScreenHistory = useCallback(() => {
    screenHistoryRef.current = [];
  }, []);

  const [activeTab, setActiveTab] = useState<Tab>(
    screenToTabMap[coerceRouteScreen(initialRouteRef.current.screen)] ?? 'home',
  );

  const createRouteState = useCallback(
    (screen: Screen, overrides: Partial<AppRouteState> = {}): AppRouteState => ({
      screen,
      jobId:
        overrides.jobId ??
        (screen === 'job-detail' || screen === 'edit-job'
          ? (selectedJobId ?? undefined)
          : undefined),
      profileId:
        overrides.profileId ??
        (screen === 'worker-detail' ? (selectedProfile?.id ?? undefined) : undefined),
      conversationId:
        overrides.conversationId ??
        (screen === 'chat' ? (selectedConversationId ?? undefined) : undefined),
      otherUserId:
        overrides.otherUserId ??
        (screen === 'chat' ? (selectedOtherUserId ?? undefined) : undefined),
      workerId:
        overrides.workerId ??
        (screen === 'booking' ? (selectedProfile?.id ?? undefined) : undefined),
      bookingId:
        overrides.bookingId ??
        (screen === 'worker-job-detail' ? (selectedBooking?.id ?? undefined) : undefined),
      applicationId:
        overrides.applicationId ??
        (screen === 'worker-job-detail' ? (selectedApplication?.id ?? undefined) : undefined),
    }),
    [
      selectedApplication?.id,
      selectedBooking?.id,
      selectedConversationId,
      selectedJobId,
      selectedOtherUserId,
      selectedProfile?.id,
    ],
  );

  const applyRouteContext = useCallback(
    (nextRoute: AppRouteState, options?: { replace?: boolean; fromPopState?: boolean }) => {
      const normalizedScreen = coerceRouteScreen(nextRoute.screen);
      const normalizedRoute = { ...nextRoute, screen: normalizedScreen };

      setRouteContext(normalizedRoute);
      setCurrentScreen(normalizedScreen);

      const mappedTab = screenToTabMap[normalizedScreen];
      if (mappedTab) {
        setActiveTab(mappedTab);
      }

      if (normalizedScreen === 'job-detail' || normalizedScreen === 'edit-job') {
        setSelectedJobId(normalizedRoute.jobId ?? null);
      }

      if (normalizedScreen === 'chat') {
        setSelectedConversationId(normalizedRoute.conversationId ?? null);
        if (normalizedRoute.otherUserId) {
          setSelectedOtherUserId(normalizedRoute.otherUserId);
        }
      }

      if (!options?.fromPopState && typeof window !== 'undefined') {
        const nextPath = ROUTE_MANAGED_SCREEN_SET.has(normalizedScreen)
          ? buildAppPath(normalizedRoute)
          : window.location.pathname;
        const state: BrowserHistoryState = { bhRoute: normalizedRoute };
        if (options?.replace) {
          window.history.replaceState(state, '', nextPath);
        } else {
          window.history.pushState(state, '', nextPath);
        }
      }
    },
    [],
  );

  const navigateTo = useCallback(
    (
      next: Screen,
      options?: Partial<AppRouteState> & { replace?: boolean; clearHistory?: boolean },
    ) => {
      if (options?.clearHistory) {
        clearScreenHistory();
      }
      if (!options?.replace) {
        screenHistoryRef.current.push(currentScreen);
      }
      applyRouteContext(createRouteState(next, options), {
        replace: options?.replace,
      });
    },
    [applyRouteContext, clearScreenHistory, createRouteState, currentScreen],
  );

  const goBack = useCallback(() => {
    const prev = screenHistoryRef.current.pop();
    if (typeof window !== 'undefined' && prev !== undefined) {
      window.history.back();
      return;
    }
    applyRouteContext(createRouteState(FALLBACK_ROUTE_SCREEN), { replace: true });
  }, [applyRouteContext, createRouteState]);

  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initialScreen = coerceRouteScreen(initialRouteRef.current.screen);
    const initialRoute = { ...initialRouteRef.current, screen: initialScreen };

    window.history.replaceState(
      { bhRoute: initialRoute } satisfies BrowserHistoryState,
      '',
      buildAppPath(initialRoute),
    );

    // Belt-and-suspenders: WebView session restore can still land on grid-map.
    if (
      import.meta.env.VITE_CAPACITOR === 'true' &&
      initialScreen === 'grid-map' &&
      !isNativeDeepLinkPath(window.location.pathname)
    ) {
      applyRouteContext({ screen: 'home-dashboard' }, { replace: true });
    }

    const handlePopState = (event: PopStateEvent) => {
      if (screenHistoryRef.current.length > 0) {
        screenHistoryRef.current.pop();
      }
      const state = event.state as BrowserHistoryState | null;
      const nextRoute = state?.bhRoute ?? parseAppPath(window.location.pathname);
      applyRouteContext(nextRoute, { replace: true, fromPopState: true });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyRouteContext]);

  useEffect(() => {
    if (!ROUTE_MANAGED_SCREEN_SET.has(currentScreen)) return;
    if (routeContext.screen === currentScreen) return;
    applyRouteContext(createRouteState(currentScreen), { replace: true });
  }, [applyRouteContext, createRouteState, currentScreen, routeContext.screen]);

  useEffect(() => {
    let listener: { remove: () => Promise<void> } | undefined;
    void (async () => {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.getPlatform() === 'web') return;
      const { App } = await import('@capacitor/app');
      listener = await App.addListener('backButton', () => {
        goBackRef.current();
      });
    })();
    return () => {
      void listener?.remove();
    };
  }, []);

  // Watcher effect: Auto-redirect on Profile Setup Completion from EditProfileModal
  useEffect(() => {
    if (!currentUser || isGuest) return;

    if (currentUser.profileSetupDeferred === true && isProfileActuallyComplete(currentUser)) {
      const completeProfile = async () => {
        try {
          console.log('🔄 Profile actually complete! Updating profileSetupDeferred to false...');
          await updateUserProfile(currentUser.id, { profileSetupDeferred: false });
          await refreshProfile?.();
          navigateTo('home-dashboard', { replace: true, clearHistory: true });
          successToast(t('toast.profileCompleteTitle'), t('toast.profileCompleteDesc'));
        } catch (error) {
          console.error('Error completing profile setup deferred:', error);
          errorToast(t('toast.profileUpdateFail'), t('toast.tryAgain'));
        }
      };
      void completeProfile();
    }
  }, [currentUser, errorToast, isGuest, navigateTo, refreshProfile, successToast]);

  // ========== GUEST MODE HANDLERS ==========

  const handleGuestSwipe = (direction: 'left' | 'right') => {
    if (!isGuest) return;

    const limitReached = incrementProfileView();
    setGuestSwipeCount(getRemainingSwipes());

    if (limitReached) {
      setGuestPromptTrigger('swipe-limit');
      setShowGuestPrompt(true);
      recordPromptShown();
    }
  };

  const handleGuestViewProfile = () => {
    if (!isGuest) return;

    setGuestPromptTrigger('view-profile');
    setShowGuestPrompt(true);
    recordPromptShown();
  };

  const handleGuestMessage = () => {
    if (!isGuest) return;

    setGuestPromptTrigger('message');
    setShowGuestPrompt(true);
    recordPromptShown();
  };

  const handleGuestBooking = () => {
    if (!isGuest) return;

    setGuestPromptTrigger('booking');
    setShowGuestPrompt(true);
    recordPromptShown();
  };

  const handleGuestPostJob = () => {
    if (!isGuest) return;

    setGuestPromptTrigger('post-job');
    setShowGuestPrompt(true);
    recordPromptShown();
  };

  const handleBottomCenterMagPost = useCallback(() => {
    if (isGuest) {
      handleGuestPostJob();
      return;
    }
    if (isBrowseOnly) {
      setShowCompleteProfilePrompt(true);
      return;
    }
    if (accountType === 'hiring-manager') {
      navigateTo('post-job');
    } else {
      navigateTo('skill-offer-wizard');
    }
  }, [isGuest, isBrowseOnly, accountType, navigateTo]);

  const handleHomeShortcut = useCallback(
    (id: HomeShortcutId) => {
      if (isGuest) {
        if (id === 'messages') {
          handleGuestMessage();
          return;
        }
        if (id === 'post') {
          handleGuestPostJob();
          return;
        }
        handleGuestViewProfile();
        return;
      }

      const needsProfile = [
        'messages',
        'post',
        'all-jobs',
        'invitations',
        'sent-invitations',
        'booking-requests',
        'availability',
        'skill-inbox',
        'pasabog',
        'earnings',
        'past-jobs',
        'qr-checkin',
        'trabaho-tracker',
      ].includes(id);

      if (isBrowseOnly && needsProfile) {
        setShowCompleteProfilePrompt(true);
        return;
      }

      switch (id) {
        case 'browse':
          navigateTo('grid-map');
          break;
        case 'swipe':
          navigateTo('card-stack');
          break;
        case 'komunidad':
          navigateTo('komunidad');
          break;
        case 'post':
          handleBottomCenterMagPost();
          break;
        case 'all-jobs':
          navigateTo('all-jobs');
          break;
        case 'past-jobs':
          navigateTo('past-jobs');
          break;
        case 'messages':
          navigateTo('matches-list');
          break;
        case 'invitations':
          navigateTo('job-invitations');
          break;
        case 'sent-invitations':
          navigateTo('sent-invitations');
          break;
        case 'booking-requests':
          navigateTo('booking-requests');
          break;
        case 'availability':
          navigateTo('manage-availability');
          break;
        case 'skill-inbox':
          navigateTo('skill-interest-inbox');
          break;
        case 'pasabog':
          navigateTo('pasabog-broadcast');
          break;
        case 'qr-checkin':
          navigateTo('qr-checkin');
          break;
        case 'trabaho-tracker':
          navigateTo('trabaho-tracker');
          break;
        case 'verification':
          navigateTo('verification');
          break;
        case 'earnings':
          navigateTo('earnings');
          break;
        case 'pricing':
          navigateTo('pricing');
          break;
        case 'settings':
          navigateTo('settings');
          break;
        default:
          break;
      }
    },
    [
      handleBottomCenterMagPost,
      handleGuestMessage,
      handleGuestPostJob,
      handleGuestViewProfile,
      isBrowseOnly,
      isGuest,
      navigateTo,
    ],
  );

  const handleNavNavigate = useCallback(
    (tab: Tab) => {
      setActiveTab(tab);
      if (tab === 'home') {
        navigateTo('home-dashboard', { replace: true, clearHistory: true });
      } else if (tab === 'mapa') {
        navigateTo('card-stack', { replace: true, clearHistory: true });
      } else if (tab === 'mag-post') {
        handleBottomCenterMagPost();
      } else if (tab === 'mensahe') {
        if (isGuest) {
          handleGuestMessage();
          return;
        }
        if (isBrowseOnly) {
          setShowCompleteProfilePrompt(true);
          return;
        }
        navigateTo('matches-list', { replace: true, clearHistory: true });
      } else if (tab === 'profile') {
        if (isGuest) {
          setGuestPromptTrigger('view-profile');
          setShowGuestPrompt(true);
          recordPromptShown();
          return;
        }
        navigateTo('user-profile', { replace: true, clearHistory: true });
      }
    },
    [handleBottomCenterMagPost, handleGuestMessage, isBrowseOnly, isGuest, navigateTo],
  );

  const [showProfileDetail, setShowProfileDetail] = useState(false);

  const [pendingNotificationRead, setPendingNotificationRead] = useState<{
    notificationIds: string[];
    targetScreen: Screen;
  } | null>(null);
  const [optimisticallyHiddenNotificationIds, setOptimisticallyHiddenNotificationIds] = useState<
    Set<string>
  >(new Set());
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const notificationsLoadedRef = useRef(false);
  const prevNotificationsRef = useRef<InAppNotification[]>([]);

  useEffect(() => {
    if (!currentUser?.id) {
      notificationsLoadedRef.current = false;
      prevNotificationsRef.current = [];
      return;
    }

    if (notificationsLoadedRef.current) {
      const prevIds = new Set(prevNotificationsRef.current.map((n) => n.id));
      const newUnread = notifications.filter((n) => !n.isRead && !prevIds.has(n.id));
      const nonMessageUnread = newUnread.filter((n) => n.type !== 'message');

      if (nonMessageUnread.length > 0) {
        const newest = nonMessageUnread[0];
        showToast({
          type: 'info',
          title: newest.title,
          message: newest.body,
          duration: 6000,
        });
      }
    } else if (notifications.length > 0) {
      // Mark loaded only once we have real data so the first non-empty
      // batch is treated as baseline (not shown as new toasts).
      notificationsLoadedRef.current = true;
    }

    prevNotificationsRef.current = notifications;
  }, [currentUser?.id, notifications, showToast]);

  useEffect(() => {
    if (!pendingNotificationRead) return;
    if (currentScreen !== pendingNotificationRead.targetScreen) return;

    let cancelled = false;

    const completeRead = async () => {
      try {
        await Promise.all(
          pendingNotificationRead.notificationIds.map((notificationId) =>
            markNotificationAsRead(notificationId),
          ),
        );
      } catch (err) {
        console.error('Failed to mark notification as read:', err);
      } finally {
        if (!cancelled) {
          setPendingNotificationRead((current) =>
            current?.notificationIds.join('|') === pendingNotificationRead.notificationIds.join('|')
              ? null
              : current,
          );
        }
      }
    };

    void completeRead();

    return () => {
      cancelled = true;
    };
  }, [currentScreen, pendingNotificationRead]);

  useEffect(() => {
    if (!drawerOpen || !currentUser?.id) return;

    const storageKey = `bayani_seen_notification_swipe_hint_${currentUser.id}`;
    let alreadySeen = false;
    try {
      alreadySeen = localStorage.getItem(storageKey) === '1';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return;

    setShowSwipeHint(true);
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      /* ignore */
    }

    const timeout = window.setTimeout(() => {
      setShowSwipeHint(false);
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [drawerOpen, currentUser?.id]);

  const handleNotificationClick = async (
    notification: InAppNotification,
    notificationIds: string[] = [notification.id],
    groupIdToHide?: string,
  ) => {
    setDrawerOpen(false);
    if (groupIdToHide) {
      hideNotificationGroup(groupIdToHide);
    }

    let navigated = false;
    let targetScreen: Screen | null = null;

    if (notification.type === 'message') {
      const { conversationId, senderId } = notification.metadata;
      if (conversationId && senderId) {
        setSelectedConversationId(conversationId);
        setSelectedOtherUserId(senderId);
        navigateTo('chat', { conversationId, otherUserId: senderId });
        navigated = true;
        targetScreen = 'chat';
      }
    } else if (
      notification.type === 'application_status' ||
      notification.type === 'application_update'
    ) {
      const { applicationId } = notification.metadata;
      if (applicationId) {
        try {
          const app = await getJobApplication(applicationId);
          if (app) {
            setSelectedApplication(app);
            setSelectedBooking(null);
            navigateTo('worker-job-detail', { applicationId: app.id });
            navigated = true;
            targetScreen = 'worker-job-detail';
          } else {
            showToast({
              type: 'error',
              title: 'Not Found',
              message: 'This application details could not be found.',
              duration: 5000,
            });
          }
        } catch (err) {
          console.error('Error fetching job application for notification:', err);
        }
      }
    } else if (
      notification.type === 'job_application' ||
      (notification.type === 'worker_interest' && !!notification.metadata.jobId)
    ) {
      const { jobId } = notification.metadata;
      if (jobId) {
        setSelectedJobId(jobId);
        navigateTo('job-detail', { jobId });
        navigated = true;
        targetScreen = 'job-detail';
      }
    } else if (notification.type === 'skill_interest') {
      setSkillInterestInboxFocus({
        offeringId: notification.metadata.offeringId,
        hirerId: notification.metadata.senderId,
      });
      navigateTo('skill-interest-inbox');
      navigated = true;
      targetScreen = 'skill-interest-inbox';
    } else if (notification.type === 'job_invitation') {
      setJobInvitationsFocusId(notification.metadata.invitationId ?? null);
      navigateTo('job-invitations');
      navigated = true;
      targetScreen = 'job-invitations';
    } else if (notification.type === 'invitation_response') {
      setSentInvitationsFocusId(notification.metadata.invitationId ?? null);
      navigateTo('sent-invitations');
      navigated = true;
      targetScreen = 'sent-invitations';
    } else if (notification.type === 'worker_interest') {
      navigateTo('skill-interest-inbox');
      navigated = true;
      targetScreen = 'skill-interest-inbox';
    }

    if (navigated && targetScreen) {
      setPendingNotificationRead({
        notificationIds,
        targetScreen,
      });
    } else if (groupIdToHide) {
      setOptimisticallyHiddenNotificationIds((current) => {
        const next = new Set(current);
        next.delete(groupIdToHide);
        return next;
      });
    }
  };

  const formatNotificationTime = useCallback((value: Date) => {
    const diffMs = Date.now() - value.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHrs < 24) return `${diffHrs}h`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d`;
    return value.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, []);

  const groupedNotificationSections = useMemo(() => {
    const sections = new Map<string, GroupedNotification[]>();

    groupedNotifications
      .filter((group) => !group.isRead && !optimisticallyHiddenNotificationIds.has(group.id))
      .forEach((group) => {
        const createdAt = new Date(group.createdAt);
        const now = new Date();
        const isToday = createdAt.toDateString() === now.toDateString();
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        const isYesterday = createdAt.toDateString() === yesterday.toDateString();
        const label = isToday ? 'Today' : isYesterday ? 'Yesterday' : 'Earlier';

        const current = sections.get(label) ?? [];
        current.push(group);
        sections.set(label, current);
      });

    return Array.from(sections.entries()).map(([label, items]) => ({ label, items }));
  }, [groupedNotifications, optimisticallyHiddenNotificationIds]);

  useEffect(() => {
    const activeIds = new Set(
      groupedNotifications.filter((group) => !group.isRead).map((group) => group.id),
    );
    setOptimisticallyHiddenNotificationIds((current) => {
      const next = new Set<string>();
      current.forEach((id) => {
        if (activeIds.has(id)) next.add(id);
      });
      if (next.size === current.size) {
        let identical = true;
        current.forEach((id) => {
          if (!next.has(id)) identical = false;
        });
        if (identical) return current;
      }
      return next;
    });
  }, [groupedNotifications]);

  const renderNotificationGlyph = useCallback((group: GroupedNotification) => {
    const badgeClass =
      'absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-wh shadow-sm';

    switch (group.type) {
      case 'message':
        return (
          <span className={`${badgeClass} bg-d60 text-wh`}>
            <MessageSquare className="h-2.5 w-2.5" />
          </span>
        );
      case 'job_application':
        return (
          <span className={`${badgeClass} bg-a50 text-wh`}>
            <Briefcase className="h-2.5 w-2.5" />
          </span>
        );
      case 'skill_interest':
        return (
          <span className={`${badgeClass} bg-neg text-wh`}>
            <Heart className="h-2.5 w-2.5 fill-current" />
          </span>
        );
      case 'job_invitation':
        return (
          <span className={`${badgeClass} bg-d60 text-wh`}>
            <Send className="h-2.5 w-2.5" />
          </span>
        );
      case 'invitation_response':
        return (
          <span
            className={`${badgeClass} ${
              group.latestNotification.metadata.invitationStatus === 'accepted'
                ? 'bg-pos text-wh'
                : 'bg-neg text-wh'
            }`}
          >
            {group.latestNotification.metadata.invitationStatus === 'accepted' ? (
              <CheckCircle className="h-2.5 w-2.5" />
            ) : (
              <X className="h-2.5 w-2.5" />
            )}
          </span>
        );
      case 'application_status':
      case 'application_update':
        return (
          <span className={`${badgeClass} bg-pos text-wh`}>
            <CheckCircle className="h-2.5 w-2.5" />
          </span>
        );
      default:
        return (
          <span className={`${badgeClass} bg-bg text-i2`}>
            <Bell className="h-2.5 w-2.5" />
          </span>
        );
    }
  }, []);

  const hideNotificationGroup = useCallback((groupId: string) => {
    setOptimisticallyHiddenNotificationIds((current) => {
      const next = new Set(current);
      next.add(groupId);
      return next;
    });
  }, []);

  const markNotificationGroupAsRead = useCallback(
    async (group: GroupedNotification) => {
      hideNotificationGroup(group.id);
      try {
        await Promise.all(group.notifications.map((item) => markNotificationAsRead(item.id)));
      } catch (err) {
        console.error('Failed to mark notification group as read:', err);
        setOptimisticallyHiddenNotificationIds((current) => {
          const next = new Set(current);
          next.delete(group.id);
          return next;
        });
      }
    },
    [hideNotificationGroup],
  );

  const handleMarkAllNotificationsRead = useCallback(async () => {
    if (!currentUser?.id) return;
    setOptimisticallyHiddenNotificationIds(
      new Set(groupedNotifications.filter((group) => !group.isRead).map((group) => group.id)),
    );
    try {
      await markAllNotificationsAsRead(currentUser.id, notifications);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      setOptimisticallyHiddenNotificationIds(new Set());
    }
  }, [currentUser?.id, groupedNotifications, notifications]);

  // Guests deep-linking to authed screens get redirected to browse + sign-up prompt
  useEffect(() => {
    if (!isGuest) return;
    const guestBlocked: Screen[] = [
      'matches-list',
      'chat',
      'user-profile',
      'post-job',
      'skill-offer-wizard',
      'skill-interest-inbox',
      'booking',
      'booking-requests',
      'manage-availability',
      'verification',
      'job-invitations',
      'sent-invitations',
      'earnings',
      'past-jobs',
      'worker-job-detail',
      'pasabog-broadcast',
    ];
    if (guestBlocked.includes(currentScreen)) {
      navigateTo('home-dashboard', { replace: true, clearHistory: true });
      setGuestPromptTrigger('view-profile');
      setShowGuestPrompt(true);
    }
  }, [currentScreen, isGuest, navigateTo]);

  useEffect(() => {
    if (!isBrowseOnly) return;
    const blocked: Screen[] = [
      'post-job',
      'skill-offer-wizard',
      'skill-interest-inbox',
      'chat',
      'booking',
      'matches-list',
      'worker-detail',
      'pasabog-broadcast',
    ];
    if (blocked.includes(currentScreen)) {
      navigateTo('home-dashboard', { replace: true, clearHistory: true });
      setShowCompleteProfilePrompt(true);
    }
  }, [currentScreen, isBrowseOnly, navigateTo]);

  useEffect(() => {
    if ((currentScreen === 'job-detail' || currentScreen === 'edit-job') && !selectedJobId) {
      navigateTo('all-jobs', { replace: true });
    }
  }, [currentScreen, navigateTo, selectedJobId]);

  // ✅ REVAMP 2026 Phase 2.3: Review prompt state
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const [completedJobData, setCompletedJobData] = useState<{
    jobId: string;
    workerId: string;
    workerName: string;
    workerPhoto?: string;
    jobTitle: string;
  } | null>(null);

  // ✅ REVAMP 2026: Job selection modal for worker-likes-employer swipe
  const [showJobSelectionModal, setShowJobSelectionModal] = useState(false);
  const [selectedEmployer, setSelectedEmployer] = useState<UserProfile | null>(null);
  const [showInviteWorkerModal, setShowInviteWorkerModal] = useState(false);
  const [skillInterestInboxFocus, setSkillInterestInboxFocus] = useState<{
    offeringId?: string;
    hirerId?: string;
  } | null>(null);
  const [jobInvitationsFocusId, setJobInvitationsFocusId] = useState<string | null>(null);
  const [sentInvitationsFocusId, setSentInvitationsFocusId] = useState<string | null>(null);

  // Location sharing modal state
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Portfolio list modal state
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);

  // Schedule picker modal state
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  useEffect(() => {
    if (currentScreen === 'worker-detail' && routeContext.profileId) {
      const cachedProfile =
        profiles.find((profile) => profile.id === routeContext.profileId) ?? null;
      if (cachedProfile) {
        setSelectedProfile(cachedProfile);
      }
      void (async () => {
        const liveProfile = await getUserProfile(routeContext.profileId!);
        if (liveProfile) {
          setSelectedProfile(liveProfile);
        }
      })();
    }

    if (currentScreen === 'booking' && routeContext.workerId) {
      const cachedWorker = profiles.find((profile) => profile.id === routeContext.workerId) ?? null;
      if (cachedWorker) {
        setSelectedProfile(cachedWorker);
      }
      void (async () => {
        const liveWorker = await getUserProfile(routeContext.workerId!);
        if (liveWorker) {
          setSelectedProfile(liveWorker);
        }
      })();
    }

    if (
      currentScreen === 'chat' &&
      routeContext.conversationId &&
      !routeContext.otherUserId &&
      currentUser
    ) {
      void (async () => {
        const conversation = await getConversation(routeContext.conversationId!);
        if (!conversation) return;
        const otherUserId = conversation.participants.find((id) => id !== currentUser.id) ?? null;
        if (otherUserId) {
          setSelectedOtherUserId(otherUserId);
        }
      })();
    }

    if (currentScreen === 'worker-job-detail' && routeContext.applicationId) {
      setSelectedBooking(null);
      void (async () => {
        const application = await getJobApplication(routeContext.applicationId!);
        setSelectedApplication(application ?? null);
      })();
    }

    if (currentScreen === 'worker-job-detail' && routeContext.bookingId) {
      setSelectedApplication(null);
      return subscribeBookingById(routeContext.bookingId, (booking) => {
        setSelectedBooking(booking);
        if (booking?.clientId) {
          void (async () => {
            const employerProfile = await getUserProfile(booking.clientId);
            setSelectedBookingEmployerName(employerProfile?.name || 'Employer');
          })();
        }
      });
    }

    return undefined;
  }, [
    currentScreen,
    currentUser,
    profiles,
    routeContext.applicationId,
    routeContext.bookingId,
    routeContext.conversationId,
    routeContext.otherUserId,
    routeContext.profileId,
    routeContext.workerId,
  ]);

  /** Mga Trabaho → open earnings scrolled to completed booking ledger row */
  const [earningsHighlightBookingId, setEarningsHighlightBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (currentScreen !== 'earnings') setEarningsHighlightBookingId(null);
  }, [currentScreen]);

  useEffect(() => {
    if (currentScreen !== 'skill-interest-inbox') {
      setSkillInterestInboxFocus(null);
    }
    if (currentScreen !== 'job-invitations') {
      setJobInvitationsFocusId(null);
    }
    if (currentScreen !== 'sent-invitations') {
      setSentInvitationsFocusId(null);
    }
  }, [currentScreen]);

  // Handler for sharing location in chat
  const handleShareLocation = async (latitude: number, longitude: number, address: string) => {
    if (!currentUser || !selectedConversationId || !selectedOtherUserId) {
      console.error('Missing required data for sharing location');
      return;
    }

    try {
      const locationMessage = address;
      const locationMetadata: Message['metadata'] = {
        location: {
          lat: latitude,
          lng: longitude,
          address: address,
        },
      };
      await sendMessage(
        selectedConversationId,
        currentUser.id,
        selectedOtherUserId,
        locationMessage,
        'location',
        locationMetadata,
      );
      console.log('✅ Location shared successfully');
    } catch (error) {
      console.error('❌ Error sharing location:', error);
      errorToast(t('toast.cantShare'), t('toast.cantShareLocationDesc'));
    }
  };

  const profilePeekIsMatch =
    !!selectedProfile && !!currentUser?.id && currentUser.id !== 'guest'
      ? mutualMatchIds.has(selectedProfile.id)
      : false;
  const blockMensaheWhilePeeking =
    !isGuest &&
    !!currentUser?.id &&
    !!selectedProfile &&
    !profilePeekIsMatch &&
    (currentScreen === 'worker-detail' || showProfileDetail);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'splash':
        return (
          <SplashScreen
            onContinue={() => {
              setCurrentScreen('home-dashboard');
            }}
            onLanguageSelect={(lang) => console.log('Language:', lang)}
          />
        );

      case 'mode-selector':
        return (
          <ModeSelector
            onSelectMode={(mode) => {
              console.log('Selected mode:', mode);
              setCurrentScreen('onboarding-purpose');
            }}
          />
        );

      case 'onboarding-purpose':
        return (
          <OnboardingPurpose
            onSelect={(purpose) => {
              console.log('Purpose:', purpose);
              setCurrentScreen('onboarding-skills');
            }}
          />
        );

      case 'onboarding-skills':
        return (
          <OnboardingSkills
            onContinue={(skills) => {
              console.log('Skills:', skills);
              setCurrentScreen('onboarding-location');
            }}
            onBack={() => setCurrentScreen('onboarding-purpose')}
          />
        );

      case 'onboarding-location':
        return (
          <OnboardingLocation
            onFinish={(location) => {
              console.log('Location:', location);
              setCurrentScreen('tutorial');
            }}
          />
        );

      case 'tutorial':
        return (
          <TutorialOverlay
            onComplete={() => setCurrentScreen('home-dashboard')}
            onSkip={() => setCurrentScreen('home-dashboard')}
          />
        );

      case 'card-stack':
        const profilesMap =
          browseProfiles.length > 0
            ? browseProfiles.reduce(
                (acc, p) => ({ ...acc, [p.id]: p }),
                {} as Record<string, UserProfile>,
              )
            : {};

        return (
          <>
            {/* Full-screen stack: bottom nav overlaid, no padding needed */}
            <div className="h-screen flex flex-col relative overflow-hidden">
              <CardStackViewV2
                mutualMatchIds={mutualMatchIds}
                browseOnlyMode={isBrowseOnly}
                isGuest={isGuest}
                onGuestSignUp={() => {
                  setAuthModalMode('signup');
                  setShowAuthModal(true);
                }}
                onRequireCompleteProfile={() => setShowCompleteProfilePrompt(true)}
                allowJobApply={Boolean(
                  currentUser && !isBrowseOnly && !isGuest && accountType === 'freelancer',
                )}
                currentUser={
                  currentUser ||
                  ({
                    id: 'guest',
                    name: 'Guest',
                    location: { lat: 14.5995, lng: 120.9842, address: 'Manila, Philippines' },
                    skills: [],
                    bio: '',
                    photoURL: '',
                  } as UserProfile)
                }
                profiles={profilesMap}
                onViewProfile={(id) => {
                  if (isGuest) {
                    handleGuestViewProfile();
                    return;
                  }
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }

                  const profile = profiles.find((p) => p.id === id);
                  if (profile) {
                    setSelectedProfile(profile);
                    navigateTo('worker-detail', { profileId: profile.id });
                  }
                }}
                onNavigateToMatches={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('matches-list', { replace: true, clearHistory: true });
                }}
                onOpenChat={async (otherUserId, firstMessage) => {
                  if (isGuest) {
                    handleGuestMessage();
                    return;
                  }
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  try {
                    if (!currentUser) return;
                    const currentUserDetails = {
                      name: currentUser.name,
                      photoURL: currentUser.photoURL || '',
                      skills: currentUser.skills || [],
                    };
                    const otherUser = profiles.find((p) => p.id === otherUserId);
                    if (!otherUser) {
                      console.error('Other user not found:', otherUserId);
                      return;
                    }
                    const otherUserDetails = {
                      name: otherUser.name,
                      photoURL: otherUser.photoURL || '',
                      skills: otherUser.skills || [],
                    };
                    const conversationId = await getOrCreateConversation(
                      currentUser.id,
                      otherUserId,
                      currentUserDetails,
                      otherUserDetails,
                    );
                    if (firstMessage && firstMessage.trim()) {
                      await sendMessage(
                        conversationId,
                        currentUser.id,
                        otherUserId,
                        firstMessage.trim(),
                      );
                    }
                    setSelectedConversationId(conversationId);
                    setSelectedOtherUserId(otherUserId);
                    navigateTo('chat', { conversationId, otherUserId });
                  } catch (error) {
                    console.error('Error opening chat:', error);
                    errorToast(t('toast.cantOpenChat'), t('toast.tryAgain'));
                  }
                }}
                onUpgrade={() => setShowUpgradeSheet(true)}
                onMatchFound={(matchedProfile) => {
                  // Guest mode check: guests can swipe but can't create matches
                  if (isGuest) {
                    handleGuestSwipe('right');
                    return;
                  }

                  if (!currentUser) return;

                  // ✅ REVAMP 2026: Dynamic swipe workflow based on user roles
                  const userAccountType =
                    currentUser.accountType || currentUser.type || 'freelancer';
                  const matchedAccountType =
                    matchedProfile.accountType || matchedProfile.type || 'freelancer';

                  // CASE 1: Worker likes Employer → Show job selection modal
                  if (userAccountType === 'freelancer' && matchedAccountType === 'hiring-manager') {
                    console.log('🎯 Worker liked employer - showing job selection');
                    setSelectedEmployer(matchedProfile);
                    setShowJobSelectionModal(true);
                    return;
                  }

                  // CASE 2 & 3: Match list reflects Firestore subscriptions (MatchesListWrapper).
                }}
                onSOSClick={() => navigateTo('pasabog-broadcast')}
              />
            </div>

            {/* Job Selection Modal - shown when worker likes employer */}
            <JobSelectionModal
              isOpen={showJobSelectionModal}
              employerId={selectedEmployer?.id || ''}
              employerName={selectedEmployer?.name || ''}
              employerPhoto={selectedEmployer?.photoURL}
              onClose={() => {
                setShowJobSelectionModal(false);
                setSelectedEmployer(null);
              }}
              onReviewJob={(jobId) => {
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  setShowJobSelectionModal(false);
                  setSelectedEmployer(null);
                  return;
                }
                setSelectedJobId(jobId);
                setShowJobSelectionModal(false);
                setSelectedEmployer(null);
                navigateTo('job-detail', { jobId });
              }}
              onKeepSwiping={() => {
                setShowJobSelectionModal(false);
                setSelectedEmployer(null);
              }}
            />
          </>
        );

      case 'matches-list':
        return (
          <div className="h-screen flex flex-col relative">
            <MatchesListWrapperV2
              activeMode={accountType}
              onStartSwiping={() => navigateTo('card-stack')}
              onMatchClick={async (conversationId) => {
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                // Open chat interface with real-time messaging
                try {
                  const conversation = await getConversation(conversationId);
                  if (conversation && currentUser) {
                    const otherUserId = conversation.participants.find(
                      (id) => id !== currentUser.id,
                    );
                    if (otherUserId) {
                      setSelectedConversationId(conversationId);
                      setSelectedOtherUserId(otherUserId);
                      navigateTo('chat', { conversationId, otherUserId });
                    }
                  }
                } catch (error) {
                  console.error('Error loading conversation:', error);
                  errorToast(t('toast.cantOpenChat'), t('toast.tryAgain'));
                }
              }}
              onProfileClick={async (userId) => {
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                try {
                  let otherUserProfile = availableProfiles.find((p) => p.id === userId);
                  if (!otherUserProfile) {
                    otherUserProfile = (await getUserProfile(userId)) ?? undefined;
                  }
                  if (otherUserProfile) {
                    setSelectedProfile(otherUserProfile);
                    setSelectedOtherUserId(userId);
                    navigateTo('worker-detail', { profileId: otherUserProfile.id });
                  } else {
                    console.warn('Profile not found for user:', userId);
                  }
                } catch (error) {
                  console.error('Error loading profile:', error);
                }
              }}
            />
          </div>
        );

      case 'chat':
        return selectedConversationId && selectedOtherUserId ? (
          <ChatInterfaceWrapperV2
            conversationId={selectedConversationId}
            otherUserId={selectedOtherUserId}
            isMutualMatch={mutualMatchIds.has(selectedOtherUserId)}
            onBack={goBack}
            onViewProfile={async () => {
              if (!selectedOtherUserId) return;
              let profile = availableProfiles.find((p) => p.id === selectedOtherUserId);
              if (!profile) {
                profile = (await getUserProfile(selectedOtherUserId)) ?? undefined;
              }
              if (profile) {
                setSelectedProfile(profile);
                navigateTo('worker-detail', { profileId: profile.id });
              }
            }}
            onViewPortfolio={() => {
              // Show current user's portfolio
              setIsPortfolioModalOpen(true);
            }}
            onSchedule={() => setIsScheduleModalOpen(true)}
            onShareLocation={() => {
              setIsLocationModalOpen(true);
            }}
            onCall={() => errorToast(t('toast.callSoon'), t('toast.callSoonDesc'))}
            onOpenVerifiedStartFromBooking={async (bookingId) => {
              if (!currentUser || !bookingId) return;
              const booking = await fetchBooking(bookingId);
              if (!booking) {
                throw new Error('Booking not found.');
              }

              setSelectedBooking(booking);
              if (currentUser.id === booking.workerId) {
                const workerProfile =
                  availableProfiles.find((p) => p.id === booking.workerId) ??
                  (selectedProfile?.id === booking.workerId ? selectedProfile : null) ??
                  (await getUserProfile(booking.workerId));

                if (!workerProfile) {
                  throw new Error('Worker profile could not be loaded for check-in.');
                }

                setQrCheckinViewerRole('worker');
                setSelectedProfile(workerProfile);
                navigateTo('qr-checkin');
                return;
              }

              let workerProfile =
                availableProfiles.find((p) => p.id === booking.workerId) ??
                (selectedProfile?.id === booking.workerId ? selectedProfile : null);

              if (!workerProfile) {
                workerProfile = await getUserProfile(booking.workerId);
              }

              if (!workerProfile) {
                throw new Error('Worker profile could not be loaded for verified start.');
              }

              setQrCheckinViewerRole('client');
              setSelectedProfile(workerProfile);
              if (booking.status === 'confirmed') {
                await clientInitiateBookingCheckInLifecycle(bookingId, currentUser.id);
                const refreshedBooking = await fetchBooking(bookingId);
                if (refreshedBooking) {
                  setSelectedBooking(refreshedBooking);
                }
              }
              navigateTo('qr-checkin');
            }}
          />
        ) : (
          <div data-presence="focused" className="absolute inset-0 bg-wh flex items-center justify-center font-body">
            <div className="text-center">
              <LogoBadge size={40} className="mx-auto mb-4" />
              <p className="text-i2">Loading chat...</p>
            </div>
          </div>
        );

      case 'worker-detail':
        return selectedProfile ? (
          <PublicUserProfileScreen
            initialProfile={selectedProfile}
            currentUser={currentUser ?? null}
            viewerHasMutualMatch={profilePeekIsMatch}
            allowSkillInterestActions={!isGuest && !isBrowseOnly}
            onLiveProfileSync={(p) => setSelectedProfile(p)}
            onBack={goBack}
            onInviteToJob={
              currentUser && canUserActAsClientForBooking(currentUser)
                ? () => {
                    if (isBrowseOnly) {
                      setShowCompleteProfilePrompt(true);
                      return;
                    }
                    if (!selectedProfile) return;
                    setShowInviteWorkerModal(true);
                  }
                : undefined
            }
            onMessage={async () => {
              if (isGuest) {
                handleGuestMessage();
                return;
              }
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              if (!currentUser || !selectedProfile) return;
              try {
                const otherId = selectedProfile.id;
                // Automatically register a swipe like
                await recordSwipe(currentUser.id, otherId, 'like');

                // Automatically record interest in worker's active offering
                try {
                  const offerings = await getSkillOfferingsForWorker(otherId);
                  if (offerings.length > 0) {
                    await recordSkillOfferingInterest(
                      offerings[0].id,
                      currentUser.id,
                      currentUser.name || 'Client',
                    );
                  }
                } catch (interestErr) {
                  console.warn('Failed to record automatic skill interest:', interestErr);
                }

                const other = (await getUserProfile(otherId)) ?? selectedProfile;
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  otherId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other.name,
                    photoURL: other.photoURL || '',
                    skills: other.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherId);
                navigateTo('chat', { conversationId, otherUserId: otherId });
              } catch (err) {
                console.error('Auto-swipe & open chat failed:', err);
              }
            }}
            onBook={async () => {
              if (isGuest) {
                handleGuestBooking();
                return;
              }
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              if (!currentUser || !selectedProfile) return;
              if (
                !canUserActAsClientForBooking(currentUser) ||
                !isBookableWorkerProfile(selectedProfile)
              ) {
                errorToast(
                  'Booking not available',
                  'Employers lamang ang puwedeng mag-book ng worker.',
                );
                return;
              }
              try {
                const otherId = selectedProfile.id;
                // Automatically register a swipe like
                await recordSwipe(currentUser.id, otherId, 'like');

                // Automatically record interest in worker's active offering
                try {
                  const offerings = await getSkillOfferingsForWorker(otherId);
                  if (offerings.length > 0) {
                    await recordSkillOfferingInterest(
                      offerings[0].id,
                      currentUser.id,
                      currentUser.name || 'Client',
                    );
                  }
                } catch (interestErr) {
                  console.warn('Failed to record automatic skill interest:', interestErr);
                }

                navigateTo('booking', { workerId: otherId });
              } catch (err) {
                console.error('Auto-swipe & booking redirect failed:', err);
              }
            }}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
            onOpenChatWithUser={async (otherUserId) => {
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              if (!currentUser) return;
              try {
                const other = (await getUserProfile(otherUserId)) ?? undefined;
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  otherUserId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'User',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherUserId);
                navigateTo('chat', { conversationId, otherUserId });
              } catch (err) {
                console.error('Open chat failed:', err);
              }
            }}
            onInquireSkillOffering={async (offering) => {
              if (isGuest) {
                handleGuestMessage();
                return;
              }
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              if (!profilePeekIsMatch) {
                errorToast(
                  'Mag-match muna',
                  'Mag-swipe pareho toward bago magtanong tungkol sa alok na ito.',
                );
                return;
              }
              if (!currentUser || !selectedProfile) return;
              try {
                const otherId = selectedProfile.id;
                const other = (await getUserProfile(otherId)) ?? selectedProfile;
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  otherId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other.name,
                    photoURL: other.photoURL || '',
                    skills: other.skills || [],
                  },
                );
                const rateLine = formatSkillOfferingRate(offering);
                await sendMessage(
                  conversationId,
                  currentUser.id,
                  otherId,
                  `Kumusta! Interesado ako sa alok mo: "${offering.title}" (${rateLine}). Pwede ba nating pag-usapan?`,
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherId);
                navigateTo('chat', { conversationId, otherUserId: otherId });
              } catch (err) {
                console.error('Inquire skill offering failed:', err);
              }
            }}
          />
        ) : null;

      case 'booking':
        return selectedProfile ? (
          <BookingScreen
            worker={selectedProfile}
            onBack={goBack}
            onConfirmBooking={async (booking) => {
              if (!currentUser || !selectedProfile) return;
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              try {
                const bookingId = await createBooking({
                  client: currentUser,
                  worker: selectedProfile,
                  bookingDateKeys: booking.bookingDateKeys,
                  date: booking.date,
                  timeSlot: booking.timeSlot,
                  pricingMode: booking.pricingMode,
                  hoursPerSession: booking.hoursPerSession,
                  description: booking.description,
                  location: booking.location,
                  attachmentPhotoURL: booking.attachmentPhotoURL,
                  locationLat: booking.locationLat,
                  locationLng: booking.locationLng,
                });
                try {
                  await pingWorkerChatForNewBooking({
                    bookingId,
                    hirer: {
                      id: currentUser.id,
                      name: currentUser.name,
                      photoURL: currentUser.photoURL || '',
                      skills: currentUser.skills ?? [],
                    },
                    worker: {
                      id: selectedProfile.id,
                      name: selectedProfile.name,
                      photoURL: selectedProfile.photoURL || '',
                      skills: selectedProfile.skills ?? [],
                    },
                    totalSnapshot: booking.estimatedTotalClient,
                    bookingDays: booking.bookingDateKeys.length,
                  });
                } catch (pingErr) {
                  console.warn('Booking chat ping failed:', pingErr);
                }
                successToast(t('toast.bookingSentTitle'), t('toast.bookingSentDesc'));
              } catch (e) {
                console.error(e);
                errorToast(
                  'Hindi na-save ang booking',
                  e instanceof Error ? e.message : 'Subukan ulit.',
                );
                return;
              }
              goBack();
            }}
          />
        ) : null;

      case 'booking-requests':
        return <WorkerBookingRequestsScreen onBack={goBack} />;

      case 'manage-availability':
        return <ManageAvailabilityScreen onBack={goBack} />;

      case 'job-invitations':
        if (!currentUser?.id) return null;
        return (
          <JobInvitationsInboxScreen
            freelancerId={currentUser.id}
            highlightInvitationId={jobInvitationsFocusId}
            onBack={goBack}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
          />
        );

      case 'sent-invitations':
        if (!currentUser) return null;
        return (
          <SentInvitationsScreen
            hirerId={currentUser.id}
            highlightInvitationId={sentInvitationsFocusId}
            onBack={goBack}
            onPostJob={() => navigateTo('post-job')}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
            onViewFreelancerProfile={async (freelancerId) => {
              try {
                const profile = await getUserProfile(freelancerId);
                if (profile) {
                  setSelectedProfile(profile);
                  navigateTo('worker-detail', { profileId: profile.id });
                }
              } catch (error) {
                console.error('Error loading freelancer profile:', error);
              }
            }}
            onMessageFreelancer={async (freelancerId) => {
              try {
                const other = await getUserProfile(freelancerId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  freelancerId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'Worker',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(freelancerId);
                navigateTo('chat', { conversationId, otherUserId: freelancerId });
              } catch (error) {
                console.error('Error opening worker chat from sent invitations:', error);
                errorToast(t('toast.cantOpenChat'), t('toast.tryAgain'));
              }
            }}
          />
        );

      case 'earnings':
        return (
          <EarningsScreenWrapper
            highlightBookingId={earningsHighlightBookingId}
            onBack={goBack}
            onViewTransaction={(id) => {
              if (!isBookingSyntheticLedgerId(id)) {
                console.log('View transaction:', id);
              }
            }}
          />
        );

      case 'past-jobs':
        return (
          <PastJobsScreen
            jobs={[]}
            onBack={goBack}
            onViewDetails={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
            onContactClient={async (clientId) => {
              if (!currentUser) return;
              try {
                const other = await getUserProfile(clientId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  clientId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'Client',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(clientId);
                navigateTo('chat', { conversationId, otherUserId: clientId });
              } catch (error) {
                console.error('Error opening client chat from past jobs:', error);
                errorToast(t('toast.cantOpenChat'), t('toast.tryAgain'));
              }
            }}
          />
        );

      case 'post-job':
        return (
          <PostJobScreen
            skipSuccessCelebration
            onBack={goBack}
            onSubmit={async (jobData) => {
              if (!currentUser?.id) {
                errorToast(t('toast.noUser'), t('toast.noUserDesc'));
                throw new Error('No user ID');
              }

              type JobCreatePayload = Omit<
                JobPosting,
                'id' | 'hirerId' | 'postedAt' | 'status' | 'applicantsCount' | 'viewsCount'
              >;

              const jobPayload: JobCreatePayload = {
                hirerName: currentUser.name || 'Anonymous User',
                title: jobData.title,
                description: jobData.description || '',
                skillsRequired: jobData.skillsRequired,
                location: jobData.location,
                budget: {
                  min: jobData.budgetMin,
                  max: jobData.budgetMax,
                  currency: 'PHP',
                  type: jobData.budgetType,
                },
              };

              if (currentUser.photoURL) jobPayload.hirerPhoto = currentUser.photoURL;
              if (currentUser.name?.trim()) {
                jobPayload.hirerCompany = currentUser.name.trim();
              }
              if (jobData.startDate) jobPayload.startDate = new Date(jobData.startDate);
              if (jobData.duration) jobPayload.duration = jobData.duration;

              try {
                const jobId = await createJobPosting(currentUser.id, jobPayload);
                console.log('✅ Job posted successfully with ID:', jobId);
                try {
                  sessionStorage.setItem('bh_profile_focus_my_jobs', '1');
                } catch {
                  /* private mode / quota */
                }
                void refreshProfile?.();
                successToast(
                  'Nai-post na ang trabaho',
                  'Nasa My Jobs mo na — active hanggang mag-expire.',
                );
                navigateTo('job-detail', { jobId, replace: true, clearHistory: true });
              } catch (error) {
                console.error('❌ Failed to post job:', error);
                errorToast(
                  'Hindi na-post',
                  error instanceof Error ? error.message : 'Subukan ulit.',
                );
                throw error;
              }
            }}
          />
        );

      case 'skill-offer-wizard':
        if (!currentUser?.id) return null;
        return (
          <SkillOfferingWizardScreen
            initialOffering={skillOfferingEdit}
            onBack={() => {
              setSkillOfferingEdit(null);
              goBack();
            }}
            onPublished={() => setOfferingsRefreshTick((t) => t + 1)}
            onSubmit={async (draft) => {
              if (skillOfferingEdit) {
                await updateSkillOffering(skillOfferingEdit.id, currentUser.id, draft);
              } else {
                await createSkillOffering(currentUser.id, draft);
              }
            }}
          />
        );

      case 'skill-interest-inbox':
        if (!currentUser?.id) return null;
        return (
          <SkillInterestInboxScreen
            workerId={currentUser.id}
            initialOfferingId={skillInterestInboxFocus?.offeringId}
            initialHirerId={skillInterestInboxFocus?.hirerId}
            onBack={goBack}
            onMessageHirer={async (hirerId) => {
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              try {
                const other = await getUserProfile(hirerId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  hirerId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'User',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(hirerId);
                navigateTo('chat', { conversationId, otherUserId: hirerId });
              } catch (err) {
                console.error('Open chat failed:', err);
              }
            }}
          />
        );

      case 'job-detail':
        if (!selectedJobId) {
          return null;
        }
        return (
          <JobDetailScreenWrapper
            jobId={selectedJobId}
            onBack={goBack}
            onEdit={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('edit-job', { jobId });
            }}
            onViewApplicantProfile={async (freelancerId) => {
              try {
                const p = await getUserProfile(freelancerId);
                if (p) {
                  setSelectedProfile(p);
                  navigateTo('worker-detail', { profileId: p.id });
                }
              } catch (e) {
                console.error(e);
              }
            }}
            onMessageApplicant={async (freelancerId) => {
              if (!currentUser) return;
              try {
                const other = await getUserProfile(freelancerId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  freelancerId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'Applicant',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(freelancerId);
                navigateTo('chat', { conversationId, otherUserId: freelancerId });
              } catch (e) {
                console.error(e);
              }
            }}
            onMessageHirer={async (hirerId) => {
              if (!currentUser) return;
              try {
                const other = await getUserProfile(hirerId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  hirerId,
                  {
                    name: currentUser.name,
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: other?.name || 'Employer',
                    photoURL: other?.photoURL || '',
                    skills: other?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(hirerId);
                navigateTo('chat', { conversationId, otherUserId: hirerId });
              } catch (e) {
                console.error(e);
              }
            }}
          />
        );

      case 'edit-job':
        if (!selectedJobId) {
          return null;
        }
        return <EditJobScreenWrapper jobId={selectedJobId} onBack={goBack} />;

      case 'all-jobs':
        return (
          <AllJobsScreenWrapper
            onBack={goBack}
            onPostJob={() => navigateTo('post-job')}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
          />
        );

      case 'komunidad':
        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <CommunityDashboardV2
              profiles={browseProfiles}
              currentUser={currentUser}
              browseOnlyMode={isBrowseOnly}
              onRequireCompleteProfile={() => setShowCompleteProfilePrompt(true)}
              isGuest={isGuest}
              onGuestRestrict={handleGuestViewProfile}
              onProfileClick={(id) => {
                const profile = profiles.find((p) => p.id === id);
                if (profile) {
                  setProfileDetailBrowseRole(
                    profile.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer',
                  );
                  setSelectedProfile(profile);
                  setShowProfileDetail(true);
                  setViewedProfiles((prev) => prev + 1);
                }
              }}
              onUpgrade={() => navigateTo('pricing')}
            />
          </div>
        );

      case 'home-dashboard':
        return (
          <div className="h-screen flex flex-col pb-16">
            <HomeDashboard
              currentUser={currentUser}
              profiles={browseProfiles}
              accountType={accountType}
              unreadMessages={conversationCount}
              isGuest={isGuest}
              onOpenNotifications={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                setDrawerOpen(true);
              }}
              onPrimaryPost={handleBottomCenterMagPost}
              onFindWork={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                navigateTo('grid-map');
              }}
              onOpenSearch={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                navigateTo('grid-map');
              }}
              onStartSwiping={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                navigateTo('card-stack');
              }}
              onViewProfile={(id) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                const profile = profiles.find((p) => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  navigateTo('worker-detail', { profileId: profile.id });
                }
              }}
              onOpenBooking={(booking) => {
                setSelectedApplication(null);
                setSelectedBooking(booking);
                navigateTo('worker-job-detail', { bookingId: booking.id });
              }}
              onOpenMessages={() => {
                if (isGuest) {
                  handleGuestMessage();
                  return;
                }
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                navigateTo('matches-list');
              }}
              onShortcut={handleHomeShortcut}
              onCompletionAction={(action) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (isBrowseOnly && action !== 'edit-profile') {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                switch (action) {
                  case 'edit-profile':
                  case 'portfolio':
                    navigateTo('user-profile');
                    break;
                  case 'offering':
                    setSkillOfferingEdit(null);
                    navigateTo('skill-offer-wizard');
                    break;
                  case 'post-job':
                    navigateTo('post-job');
                    break;
                  case 'verification':
                    navigateTo('verification');
                    break;
                  case 'availability':
                    navigateTo('manage-availability');
                    break;
                  default:
                    break;
                }
              }}
            />
          </div>
        );

      case 'grid-map':
        // Discoverable markers from browse stack (Firestore; dev mock deck only under VITE dev flags)
        // Use the current user's actual location, fall back to Metro Manila center for guests
        const userLat = currentUser?.location?.lat ?? 14.5995; // Metro Manila center (more central PH)
        const userLng = currentUser?.location?.lng ?? 120.9842;

        const gridMapProfiles = browseProfiles.map((profile) => ({
          id: profile.id,
          name: mutualMatchIds.has(profile.id)
            ? profile.name
            : formatPublicDisplayName(profile.name),
          photo: profile.photoURL || undefined,
          distance: calculateDistance(userLat, userLng, profile.location.lat, profile.location.lng),
          rating: profile.rating || 0,
          hourlyRate: profile.hourlyRate,
          dailyRate: profile.dailyRate,
          skills: profile.skills,
          available: profile.availabilityCalendar
            ? effectiveOpenForWorkToday(profile.availabilityCalendar)
            : Boolean(profile.availability?.availableNow ?? profile.isAvailable),
          availability: profile.availabilityCalendar?.availableNow ? 'now' : undefined,
          verificationTier:
            profile.verificationTier != null && profile.verificationTier >= 2
              ? ('verified' as const)
              : undefined,
          yearsOfExperience: profile.yearsOfExperience,
          lat: profile.location.lat,
          lng: profile.location.lng,
        }));

        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <GridMapViewV2
              profiles={gridMapProfiles}
              profileModels={browseProfileById}
              currentUser={currentUser}
              filterViewer={currentUser}
              isGuest={isGuest}
              onGuestSignUp={() => {
                setAuthModalMode('signup');
                setShowAuthModal(true);
              }}
              onUpgrade={() => setShowUpgradeSheet(true)}
              browseOnlyMode={isBrowseOnly}
              onRequireCompleteProfile={() => setShowCompleteProfilePrompt(true)}
              onProfileClick={(id) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (isBrowseOnly) return;

                const profile = profiles.find((p) => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  navigateTo('worker-detail', { profileId: profile.id });
                }
              }}
              onSOSClick={() => {
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                navigateTo('pasabog-broadcast');
              }}
              onMatchDetected={(matchedProfile) => {
                setSelectedProfile(matchedProfile);
                setShowMatchNotification(true);
              }}
              userLocation={{ lat: userLat, lng: userLng }}
            />
          </div>
        );

      case 'user-profile':
        if (!currentUser) return null;
        {
          const base = authProfile ?? currentUser;
          const employerOnlySingle =
            base.type !== 'both' &&
            (base.accountType === 'hiring-manager' || base.type === 'client');
          const profileViewRole: 'freelancer' | 'employer' = employerOnlySingle
            ? 'employer'
            : base.type === 'both'
              ? accountType === 'hiring-manager'
                ? 'employer'
                : 'freelancer'
              : 'freelancer';
          const userProfileData: UserProfile = {
            ...base,
            id: base.id,
            name: base.name || 'You',
            skills: base.skills ?? [],
            location: base.location ?? {
              lat: 10.3157,
              lng: 123.8854,
              address: 'Set your location in Edit profile',
              city: '',
            },
            createdAt:
              base.createdAt instanceof Date
                ? base.createdAt
                : new Date(base.createdAt ?? Date.now()),
            accountType:
              base.accountType ??
              (accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer'),
          };

          return (
            <div className="h-screen flex flex-col pb-16">
              <UnifiedProfile
                profile={userProfileData}
                currentRole={profileViewRole}
                isOwnProfile={true}
                onSettings={() => navigateTo('settings')}
                onManageAvailability={() => navigateTo('manage-availability')}
                onManageVerification={() => navigateTo('verification')}
                onSwitchRole={
                  userProfileData.type === 'both'
                    ? (role) => {
                        setAccountType(role === 'freelancer' ? 'freelancer' : 'hiring-manager');
                      }
                    : undefined
                }
                onPostJob={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('post-job');
                }}
                onCreateSkillOffering={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  setSkillOfferingEdit(null);
                  navigateTo('skill-offer-wizard');
                }}
                onEditSkillOffering={(offering) => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  setSkillOfferingEdit(offering);
                  navigateTo('skill-offer-wizard');
                }}
                offeringsRefreshTick={offeringsRefreshTick}
                onOpenSkillInterestInbox={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  if (profileViewRole !== 'freelancer') return;
                  navigateTo('skill-interest-inbox');
                }}
                onViewSkillOfferingDetail={(offering, interestCount) => {
                  setSelectedSkillOffering(offering);
                  setSelectedSkillOfferingInterest(interestCount);
                  navigateTo('service-offering-detail');
                }}
                onViewBookingDetail={(booking, employerName) => {
                  setSelectedBooking(booking);
                  setSelectedBookingEmployerName(employerName);
                  setSelectedApplication(null);
                  navigateTo('worker-job-detail', { bookingId: booking.id });
                }}
                onViewApplicationDetail={(app) => {
                  setSelectedApplication(app);
                  setSelectedBooking(null);
                  navigateTo('worker-job-detail', { applicationId: app.id });
                }}
                onViewJob={(jobId) => {
                  setSelectedJobId(jobId);
                  navigateTo('job-detail', { jobId });
                }}
                onViewAllJobs={() => navigateTo('all-jobs')}
                onViewSentInvitations={() => navigateTo('sent-invitations')}
                onMessage={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('matches-list');
                }}
                onBook={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('booking');
                }}
                onViewEarnings={(bookingId) => {
                  setEarningsHighlightBookingId(bookingId ?? null);
                  navigateTo('earnings');
                }}
                onViewPastJobs={() => navigateTo('past-jobs')}
                onProfileClick={(id) => {
                  const targetProfile = profiles.find((p) => p.id === id);
                  if (targetProfile) {
                    setProfileDetailBrowseRole(
                      targetProfile.accountType === 'hiring-manager'
                        ? 'hiring-manager'
                        : 'freelancer',
                    );
                    setSelectedProfile(targetProfile);
                    setShowProfileDetail(true);
                  }
                }}
                onOpenChatWithUser={async (otherUserId) => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  if (!currentUser) return;
                  try {
                    const other = await getUserProfile(otherUserId);
                    const conversationId = await getOrCreateConversation(
                      currentUser.id,
                      otherUserId,
                      {
                        name: currentUser.name,
                        photoURL: currentUser.photoURL || '',
                        skills: currentUser.skills || [],
                      },
                      {
                        name: other?.name || 'User',
                        photoURL: other?.photoURL || '',
                        skills: other?.skills || [],
                      },
                    );
                    setSelectedConversationId(conversationId);
                    setSelectedOtherUserId(otherUserId);
                    navigateTo('chat', { conversationId, otherUserId });
                  } catch (err) {
                    console.error('Open chat failed:', err);
                  }
                }}
                onOpenExistingChat={(conversationId, otherUserId) => {
                  setSelectedConversationId(conversationId);
                  setSelectedOtherUserId(otherUserId);
                  navigateTo('chat', { conversationId, otherUserId });
                }}
              />
            </div>
          );
        }

      case 'verification':
        if (!user) {
          return (
            <div className="h-screen flex items-center justify-center bg-bg font-body text-i2">
              Mag-sign in muna para mag-verify ng profile.
            </div>
          );
        }
        return (
          <VerificationFlow
            userId={user.uid}
            profileFullName={(authProfile ?? currentUser)?.name?.trim() ?? ''}
            onComplete={async () => {
              await refreshProfile();
              goBack();
            }}
            onSkip={() => goBack()}
          />
        );

      case 'empty-state':
        return <EmptyState />;

      case 'daily-limit':
        return (
          <DailyLimitReached
            onUpgrade={() => navigateTo('pricing')}
            onKeepSwiping={() => navigateTo('card-stack', { replace: true, clearHistory: true })}
          />
        );

      case 'see-who-liked':
        return (
          <SeeWhoLikedYou
            likeCount={12}
            blurredPhotos={Array(12).fill('https://picsum.photos/300/400?random=40')}
            onUpgrade={() => navigateTo('pricing')}
          />
        );

      case 'pricing':
        return (
          <PricingPage
            onSelectPlan={(plan, period) => {
              console.log('Selected:', plan, period);
              navigateTo('card-stack', { replace: true, clearHistory: true });
            }}
            onClose={() => navigateTo('card-stack', { replace: true, clearHistory: true })}
          />
        );

      case 'voice-input':
        return (
          <VoiceInputUI
            onTranscript={(text) => console.log('Voice:', text)}
            onClose={() => navigateTo('card-stack', { replace: true, clearHistory: true })}
            language="en"
          />
        );

      case 'accessibility-settings':
        return (
          <div className="min-h-dvh flex flex-col pb-nav" data-presence="operational">
            <BrandScreenHeader subtitle="Accessibility" onBack={goBack} />
            <div className="flex-1 overflow-y-auto">
              <AccessibilitySettings embedded />
            </div>
          </div>
        );

      case 'settings':
        return (
          <SettingsScreen
            onClose={goBack}
            onOpenProfile={() => navigateTo('user-profile')}
            onOpenAccessibility={() => navigateTo('accessibility-settings')}
            onOpenManageAvailability={() => navigateTo('manage-availability')}
            onOpenVerification={() => navigateTo('verification')}
            onOpenNotifications={() => setDrawerOpen(true)}
            activeMode={accountType}
            onSwitchMode={(mode) => {
              setAccountType(mode);
              successToast(
                t('settings.modeSwitchedTitle'),
                mode === 'hiring-manager'
                  ? t('settings.modeClientDesc')
                  : t('settings.modeWorkerDesc'),
              );
              navigateTo('home-dashboard', { replace: true, clearHistory: true });
            }}
          />
        );

      case 'pasabog-broadcast':
        return (
          <PasabogBroadcast
            currentUser={currentUser}
            onClose={goBack}
            onBroadcastComplete={(broadcastId) => {
              console.log('Broadcast complete:', broadcastId);
              navigateTo('matches-list', { replace: true, clearHistory: true });
            }}
          />
        );

      case 'trabaho-tracker':
        return selectedProfile ? (
          <TrabahoTracker
            worker={selectedProfile}
            client={currentUser}
            jobId={`demo-job-${Date.now()}`}
            hourlyRate={selectedProfile.hourlyRate || 250}
            onClose={goBack}
            onComplete={(duration, totalCost, photos) => {
              console.log('Job complete:', { duration, totalCost, photos });

              // ✅ REVAMP 2026 Phase 2.3: Trigger review prompt after job completion
              // In production, schedule this with a 1-hour delay via Cloud Functions
              setCompletedJobData({
                jobId: `demo-job-${Date.now()}`,
                workerId: selectedProfile.id,
                workerName: selectedProfile.name,
                workerPhoto: selectedProfile.photoURL,
                jobTitle: 'Electrical Work', // In production, get from job data
              });

              // Simulate 1-hour delay (in production, use Cloud Functions scheduler)
              setTimeout(() => {
                setShowReviewPrompt(true);
              }, 2000); // 2 seconds for demo, 1 hour in production

              // Return to chat after job completion
              setCurrentScreen('chat');
            }}
          />
        ) : (
          <div>No profile selected</div>
        );

      case 'qr-checkin':
        return selectedProfile && selectedBooking && currentUser ? (
          <QRCheckin
            profile={selectedProfile}
            bookingId={selectedBooking.id ?? ''}
            type="start"
            viewerRole={qrCheckinViewerRole}
            expectedLocation={
              selectedBooking.locationLat != null && selectedBooking.locationLng != null
                ? { lat: selectedBooking.locationLat, lng: selectedBooking.locationLng }
                : selectedProfile.location
            }
            onSuccess={async (checkInData) => {
              if (qrCheckinViewerRole === 'worker') {
                goBack();
                return;
              }
              console.log('QR check-in successful:', checkInData);
              // Use new verified start workflow with work-thread integration
              await clientVerifiedStartWorkflow({
                bookingId: selectedBooking.id ?? '',
                clientId: currentUser.id,
                checkInData,
              });
              const refreshedBooking = await fetchBooking(selectedBooking.id ?? '');
              if (refreshedBooking) {
                setSelectedBooking(refreshedBooking);
              }
              goBack();
            }}
            onBack={goBack}
          />
        ) : (
          <div>No booking selected</div>
        );

      case 'service-offering-detail':
        if (!selectedSkillOffering || !currentUser) return null;
        return (
          <ServiceOfferingDetailScreen
            offering={selectedSkillOffering}
            interestCount={selectedSkillOfferingInterest}
            onBack={goBack}
            onEdit={() => {
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              setSkillOfferingEdit(selectedSkillOffering);
              navigateTo('skill-offer-wizard');
            }}
            onDelete={async () => {
              await deleteSkillOffering(selectedSkillOffering.id, currentUser.id);
              // Trigger refresh in profile page
              setOfferingsRefreshTick((prev) => prev + 1);
              goBack();
            }}
            onOpenInterestInbox={() => {
              navigateTo('skill-interest-inbox');
            }}
          />
        );

      case 'worker-job-detail':
        if (!selectedBooking && !selectedApplication) return null;
        return (
          <WorkerJobDetailScreen
            type={selectedBooking ? 'booking' : 'application'}
            booking={selectedBooking || undefined}
            employerName={selectedBookingEmployerName}
            application={selectedApplication || undefined}
            onBack={goBack}
            onCall={(phone) => {
              window.open(`tel:${phone}`);
            }}
            onMessageEmployer={async () => {
              let otherUserId: string | undefined = selectedBooking
                ? selectedBooking.clientId
                : selectedApplication?.employerId;

              // Fallback: if application is missing employerId (legacy record), fetch it from the job post
              if (!otherUserId && selectedApplication?.jobId) {
                try {
                  const job = await getJobPosting(selectedApplication.jobId);
                  otherUserId = job?.hirerId;
                } catch (e) {
                  console.error('Failed to fetch job for employer ID fallback:', e);
                }
              }

              if (!otherUserId || !currentUser) return;
              try {
                const otherUser = await getUserProfile(otherUserId);
                const conversationId = await getOrCreateConversation(
                  currentUser.id,
                  otherUserId,
                  {
                    name: currentUser.name || 'Worker',
                    photoURL: currentUser.photoURL || '',
                    skills: currentUser.skills || [],
                  },
                  {
                    name: otherUser?.name || 'Client',
                    photoURL: otherUser?.photoURL || '',
                    skills: otherUser?.skills || [],
                  },
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherUserId);
                navigateTo('chat', { conversationId, otherUserId });
              } catch (e) {
                console.error(e);
              }
            }}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
            onViewInEarnings={() => {
              const bId = selectedBooking?.id;
              setEarningsHighlightBookingId(bId ?? null);
              navigateTo('earnings');
            }}
          />
        );

      default:
        return <div>Screen not found</div>;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen bg-bg">
      {isBrowseOnly && currentUser && (
        <ProfileSetupDeferredBanner onPress={() => openProfileSetupWizard()} />
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={currentScreen}
          variants={screenFade}
          initial="initial"
          animate="animate"
          exit="exit"
          className="min-h-screen font-body"
        >
          <React.Suspense
            fallback={<ScreenSkeleton variant={skeletonVariantForScreen(currentScreen)} />}
          >
            {renderScreen()}
          </React.Suspense>
        </motion.div>
      </AnimatePresence>

      {SCREENS_WITH_NAV.includes(currentScreen) && (
        <BottomNavV2
          centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
          active={screenToTabMap[currentScreen]}
          onNavigate={handleNavNavigate}
          messageCount={conversationCount}
          mensaheDisabled={blockMensaheWhilePeeking}
          onMensaheBlocked={() =>
            errorToast(
              'Mag-match muna',
              'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
            )
          }
        />
      )}

      {/* Real-time Notifications Sliding Drawer */}
      <AnimatePresence>
        {drawerOpen && currentUser && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black z-[100] cursor-pointer"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              data-presence="operational"
              className="fixed inset-y-0 right-0 z-[101] flex h-screen w-full max-w-[420px] flex-col border-l border-line bg-wh shadow-card"
            >
              <div className="shrink-0 border-b border-line bg-wh px-5 pb-4 pt-safe">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <LogoBadge size={36} />
                    <div>
                    <p className="font-body text-[11px] font-bold uppercase tracking-[0.24em] text-d60/70">
                      Activity
                    </p>
                    <h2 className="mt-1 flex items-center gap-2 font-brand text-[26px] font-black text-i0">
                      <Bell className="h-5 w-5 text-d60" />
                      Notifications
                    </h2>
                    <p className="mt-1 font-body text-sm text-i2">
                      {unreadCount === 0
                        ? 'You are all caught up.'
                        : `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`}
                    </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {groupedNotificationSections.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllNotificationsRead()}
                        className="min-h-11 rounded-full bg-d5 px-3 py-1.5 font-body text-xs font-bold text-d60 transition-colors hover:bg-d10"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close notifications"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-bg"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-wh">
                {groupedNotificationSections.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-5 py-16">
                    <EmptyPanel
                      icon={Bell}
                      title={t('empty.notificationsTitle')}
                      description={t('empty.notificationsDesc')}
                      compact
                    />
                  </div>
                ) : (
                  <div className="space-y-6 px-3 py-4">
                    <AnimatePresence>
                      {showSwipeHint && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          className="rounded-modal border border-d10 bg-wh px-4 py-3 shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-d5 text-d60">
                              <ArrowRight className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-body text-sm font-bold text-i0">
                                Swipe right to clear
                              </p>
                              <p className="font-body text-xs leading-5 text-i2">
                                Dismiss updates you already handled. Tapping still opens the related
                                screen.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowSwipeHint(false)}
                              className="min-h-11 rounded-full px-3 py-1 font-body text-xs font-bold text-d60"
                            >
                              Got it
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {groupedNotificationSections.map((section) => (
                      <section key={section.label}>
                        <div className="mb-2 px-2">
                          <p className="font-body text-[11px] font-bold uppercase tracking-[0.22em] text-i3">
                            {section.label}
                          </p>
                        </div>
                        <div className="overflow-hidden rounded-card border border-line bg-wh premium-shadow">
                          {section.items.map((group, index) => (
                            <SwipeDismissNotificationRow
                              key={group.key}
                              group={group}
                              showDivider={index !== section.items.length - 1}
                              renderGlyph={renderNotificationGlyph}
                              formatTime={formatNotificationTime}
                              onOpen={() =>
                                handleNotificationClick(
                                  group.latestNotification,
                                  group.notifications.map((item) => item.id),
                                  group.id,
                                )
                              }
                              onDismiss={() => void markNotificationGroupAsRead(group)}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modals */}
      <React.Suspense fallback={null}>
        <AnimatePresence>
          {showProfileDetail && selectedProfile && (
            <ProfileDetailModal
              key="profile-detail"
              profile={selectedProfile}
              currentUser={currentUser}
              listBrowseRole={profileDetailBrowseRole}
              defaultTab={selectedProfileTab}
              browseOnlyMode={isBrowseOnly}
              onRequireCompleteProfile={() => setShowCompleteProfilePrompt(true)}
              skillInterestViewer={
                currentUser &&
                !isGuest &&
                !isBrowseOnly &&
                canUserActAsClientForBooking(currentUser) &&
                profileDetailBrowseRole === 'freelancer'
                  ? {
                      userId: currentUser.id,
                      displayName: currentUser.name?.trim() || 'Client',
                    }
                  : undefined
              }
              allowJobApply={Boolean(
                currentUser && !isBrowseOnly && !isGuest && accountType === 'freelancer',
              )}
              onClose={() => {
                setShowProfileDetail(false);
                setProfileDetailBrowseRole(undefined);
                setIsViewingMatchedProfile(false);
                setSelectedProfileTab('overview'); // Reset to default
              }}
              onLike={async () => {
                try {
                  const result = await matchContextSwipe(selectedProfile.id, 'like');
                  setShowProfileDetail(false);
                  setProfileDetailBrowseRole(undefined);
                  setIsViewingMatchedProfile(false);
                  console.log('✅ Like from modal:', result.isMatch ? 'MATCH!' : 'liked');
                } catch (error) {
                  console.error('❌ Error liking from modal:', error);
                  setShowProfileDetail(false);
                  setProfileDetailBrowseRole(undefined);
                  setIsViewingMatchedProfile(false);
                }
              }}
              onPass={async () => {
                try {
                  await matchContextSwipe(selectedProfile.id, 'pass');
                  console.log('✅ Pass from modal recorded');
                } catch (error) {
                  console.error('❌ Error passing from modal:', error);
                }
                setShowProfileDetail(false);
                setProfileDetailBrowseRole(undefined);
                setIsViewingMatchedProfile(false);
              }}
              isMatched={selectedProfile ? mutualMatchIds.has(selectedProfile.id) : false}
              onUnmatch={() => {
                setShowProfileDetail(false);
                setProfileDetailBrowseRole(undefined);
                setIsViewingMatchedProfile(false);
                successToast(
                  t('toast.unmatched'),
                  t('toast.unmatchedDesc', { name: selectedProfile.name }),
                );
              }}
            />
          )}

          {showMatchNotification && selectedProfile && (
            <MatchNotificationModal
              key="match-notification"
              yourName={currentUser.name || 'You'}
              yourPhoto={currentUser.photoURL || ''}
              matchedUserPhoto={selectedProfile.photoURL || ''}
              matchedUserName={selectedProfile.name}
              matchedProfile={selectedProfile}
              matchedUserSkills={selectedProfile.skills}
              onSendMessage={async (messageText) => {
                setShowMatchNotification(false);
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                if (!currentUser) return;
                try {
                  const otherId = selectedProfile.id;
                  const conversationId = await getOrCreateConversation(
                    currentUser.id,
                    otherId,
                    {
                      name: currentUser.name,
                      photoURL: currentUser.photoURL || '',
                      skills: currentUser.skills || [],
                    },
                    {
                      name: selectedProfile.name,
                      photoURL: selectedProfile.photoURL || '',
                      skills: selectedProfile.skills || [],
                    },
                  );
                  // Send the first message typed in the match modal
                  if (messageText.trim()) {
                    await sendMessage(conversationId, currentUser.id, otherId, messageText.trim());
                  }
                  setSelectedConversationId(conversationId);
                  setSelectedOtherUserId(otherId);
                  navigateTo('chat', { conversationId, otherUserId: otherId });
                } catch (err) {
                  console.error('Match modal: open chat failed:', err);
                  // Fallback — navigate to chat screen without pre-send
                  navigateTo('chat', {
                    conversationId: selectedConversationId ?? undefined,
                    otherUserId: selectedProfile.id,
                  });
                }
              }}
              onViewProfile={() => {
                setShowMatchNotification(false);
                setShowProfileDetail(true);
              }}
              onKeepSwiping={() => setShowMatchNotification(false)}
            />
          )}

          {/* ✅ REVAMP 2026 Phase 2.3: Review Prompt Modal */}
          {showReviewPrompt && completedJobData && currentUser && (
            <ReviewPromptModal
              key="review-prompt"
              isOpen={showReviewPrompt}
              workerName={completedJobData.workerName}
              workerPhoto={completedJobData.workerPhoto}
              jobTitle={completedJobData.jobTitle}
              workerId={completedJobData.workerId}
              jobId={completedJobData.jobId}
              onSubmit={async (review) => {
                try {
                  await submitReview(
                    review.jobId,
                    currentUser!.id,
                    review.workerId,
                    review.rating,
                    review.comment,
                    completedJobData.jobTitle,
                    review.rating >= 4,
                  );
                  console.log('✅ Review submitted successfully');
                  setShowReviewPrompt(false);
                  setCompletedJobData(null);
                } catch (error) {
                  console.error('❌ Failed to submit review:', error);
                  throw error;
                }
              }}
              onClose={() => {
                setShowReviewPrompt(false);
                setCompletedJobData(null);
              }}
              onSkip={() => {
                console.log('Review skipped - will remind later');
                setShowReviewPrompt(false);
                // In production, reschedule the prompt
              }}
            />
          )}

          {showInviteWorkerModal && currentUser && selectedProfile && (
            <InviteWorkerToJobModal
              key="invite-worker-job"
              isOpen={showInviteWorkerModal}
              hirerId={currentUser.id}
              workerName={selectedProfile.name}
              workerPhoto={selectedProfile.photoURL}
              onClose={() => setShowInviteWorkerModal(false)}
              onKeepBrowsing={() => setShowInviteWorkerModal(false)}
              onPostJob={() => {
                setShowInviteWorkerModal(false);
                navigateTo('post-job');
              }}
              onInvite={async (jobId, message) => {
                try {
                  await createJobInvitation(jobId, selectedProfile.id, message);
                  setShowInviteWorkerModal(false);
                  successToast(
                    'Job invite sent',
                    `${selectedProfile.name} can now review your invitation. You can track it in Sent Invitations.`,
                  );
                  navigateTo('sent-invitations');
                } catch (error) {
                  console.error('Failed to send job invitation:', error);
                  errorToast(
                    'Invite failed',
                    error instanceof Error ? error.message : 'Please try again.',
                  );
                }
              }}
            />
          )}

          {showCompleteProfilePrompt && (
            <CompleteProfilePrompt
              key="complete-profile"
              isOpen={showCompleteProfilePrompt}
              onClose={() => setShowCompleteProfilePrompt(false)}
              onCompleteProfile={() => openProfileSetupWizard()}
            />
          )}

          {/* Guest Mode Prompt */}
          {showGuestPrompt && (
            <GuestModePrompt
              key="guest-prompt"
              isOpen={showGuestPrompt}
              onClose={() => setShowGuestPrompt(false)}
              onSignUp={() => {
                setShowGuestPrompt(false);
                setAuthModalMode('signup');
                setShowAuthModal(true);
              }}
              onLogin={() => {
                setShowGuestPrompt(false);
                setAuthModalMode('login');
                setShowAuthModal(true);
              }}
              trigger={guestPromptTrigger}
            />
          )}

          {/* Auth Modal for Guest Users */}
          {showAuthModal && (
            <AuthModal
              key="auth-modal"
              isOpen={showAuthModal}
              mode={authModalMode}
              onClose={() => setShowAuthModal(false)}
              onSignUpWithEmail={async (email, password, name) => {
                try {
                  await signUpWithEmail(email, password, name);
                  setShowAuthModal(false);
                  clearGuestState();
                  // Auth will handle redirect to role selection/profile setup
                } catch (error: any) {
                  throw error; // Let AuthModal handle error display
                }
              }}
              onLoginWithEmail={async (email, password) => {
                try {
                  await signInWithEmail(email, password);
                  setShowAuthModal(false);
                  clearGuestState();
                  // Auth will handle redirect to main app
                } catch (error: any) {
                  throw error; // Let AuthModal handle error display
                }
              }}
              onGoogleAuth={async () => {
                try {
                  await signInWithGoogle();
                  setShowAuthModal(false);
                  clearGuestState();
                  // Auth will handle redirect to main app
                } catch (error: any) {
                  throw error; // Let AuthModal handle error display
                }
              }}
              onSwitchMode={() =>
                setAuthModalMode((prev) => (prev === 'signup' ? 'login' : 'signup'))
              }
            />
          )}

          {/* Location Preview Modal */}
          <LocationPreviewModal
            key="location-preview"
            isOpen={isLocationModalOpen}
            onClose={() => setIsLocationModalOpen(false)}
            onShareLocation={handleShareLocation}
            recipientName={
              selectedOtherUserId
                ? availableProfiles.find((p) => p.id === selectedOtherUserId)?.name || 'User'
                : 'User'
            }
          />

          {/* Portfolio List Modal */}
          {currentUser && (
            <PortfolioListModal
              key="portfolio-list"
              isOpen={isPortfolioModalOpen}
              onClose={() => setIsPortfolioModalOpen(false)}
              portfolioItems={currentUser.portfolioItems || []}
              userName={currentUser.name}
            />
          )}

          {/* Schedule Picker Modal */}
          {selectedOtherUserId && (
            <SchedulePickerModal
              key="schedule-picker"
              isOpen={isScheduleModalOpen}
              onClose={() => setIsScheduleModalOpen(false)}
              availability={
                availableProfiles.find((p) => p.id === selectedOtherUserId)
                  ?.availabilityCalendar || {
                  blockedDates: [],
                  weeklySchedule: {
                    monday: [{ startTime: '09:00', endTime: '17:00' }],
                    tuesday: [{ startTime: '09:00', endTime: '17:00' }],
                    wednesday: [{ startTime: '09:00', endTime: '17:00' }],
                    thursday: [{ startTime: '09:00', endTime: '17:00' }],
                    friday: [{ startTime: '09:00', endTime: '17:00' }],
                    saturday: [],
                    sunday: [],
                  },
                  availableNow: false,
                  lastUpdated: new Date(),
                }
              }
              workerName={
                availableProfiles.find((p) => p.id === selectedOtherUserId)?.name || 'Worker'
              }
              onSchedule={async (date, timeSlot, location, notes) => {
                try {
                  if (!currentUser || !selectedConversationId || !selectedOtherUserId) return;

                  const scheduleMessage = `Work Scheduled\n\nDate: ${new Date(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}\nTime: ${timeSlot.startTime} - ${timeSlot.endTime}\nLocation: ${location}${notes ? `\n\nNotes: ${notes}` : ''}`;

                  await sendMessage(
                    selectedConversationId,
                    currentUser.id,
                    selectedOtherUserId,
                    scheduleMessage,
                  );

                  console.log('✅ Schedule shared successfully');
                } catch (error) {
                  console.error('❌ Error sharing schedule:', error);
                  errorToast(t('toast.cantShare'), t('toast.cantShareScheduleDesc'));
                }
              }}
            />
          )}
        </AnimatePresence>
      </React.Suspense>

      <UpgradeSheet
        isOpen={showUpgradeSheet}
        onClose={() => setShowUpgradeSheet(false)}
        currentUser={currentUser}
        onSeeAllPlans={() => {
          setShowUpgradeSheet(false);
          navigateTo('pricing');
        }}
      />

      <InstallPWA />
    </div>
    </MotionConfig>
  );
}

// Wrap with AuthProvider
function AppWithAuth() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

// Auth-aware App Content
function AppContent() {
  const { user, loading, profile, refreshProfile, profileWizardOpen, closeProfileSetupWizard } =
    useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();

  console.log('🎯 AppContent state:', {
    user: user?.email || null,
    loading,
    profile: profile?.name || null,
    hasUser: !!user,
    hasProfile: !!profile,
  });

  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(
    localStorage.getItem('bayani_seen_onboarding') === 'true',
  );

  const [postSignOutPhase, setPostSignOutPhase] = useState<'idle' | 'splash' | 'welcome'>(() => {
    try {
      return sessionStorage.getItem('bayani_post_signout_flow') === '1' ? 'splash' : 'idle';
    } catch {
      return 'idle';
    }
  });

  useEffect(() => {
    if (user) {
      setPostSignOutPhase('idle');
      try {
        sessionStorage.removeItem('bayani_post_signout_flow');
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      if (sessionStorage.getItem('bayani_post_signout_flow') === '1') {
        setPostSignOutPhase('splash');
      }
    } catch {
      /* ignore */
    }
  }, [user]);

  const finishPostSignOutFlow = useCallback(() => {
    try {
      sessionStorage.removeItem('bayani_post_signout_flow');
    } catch {
      /* ignore */
    }
    setPostSignOutPhase('idle');
  }, []);

  const advancePostSignOutFromSplash = useCallback(() => {
    setPostSignOutPhase('welcome');
  }, []);

  if (loading || (user && !profile)) {
    return <GlobalLoader />;
  }

  const markOnboardingSeen = () => {
    localStorage.setItem('bayani_seen_onboarding', 'true');
    setHasSeenOnboarding(true);
  };

  const handleOnboardingFinish = () => {
    markOnboardingSeen();
    localStorage.setItem('bayani_open_auth_after_intro', 'true');
  };

  const handleSkipOnboarding = () => {
    markOnboardingSeen();
  };

  const wizardAccountType = (p: UserProfile): AccountType | 'both' => {
    if (p.type === 'both') return 'both';
    if (p.accountType === 'hiring-manager') return 'hiring-manager';
    return 'freelancer';
  };

  const handleRoleSelected = async (role: 'freelancer' | 'hiring-manager' | 'both') => {
    if (!user) return;
    if (role === 'both' && !FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED) {
      showToast({
        type: 'error',
        title: 'Isang role bawat account',
        message: 'Pumili ng Worker o Hiring, o gumawa ng hiwalay na account para sa kabila.',
        duration: 7000,
      });
      return;
    }
    try {
      await updateUserRoleSelection(user.uid, role);
      await refreshProfile();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Hindi na-save ang role. Subukan ulit.';
      showToast({
        type: 'error',
        title: 'Hindi available',
        message,
        duration: 8000,
      });
    }
  };

  const handleProfileSetupComplete = async (data: Partial<UserProfile>) => {
    if (!user) return;
    await updateUserProfile(user.uid, { ...data, profileSetupDeferred: false });
    await refreshProfile();
    closeProfileSetupWizard();
    showToast({
      type: 'success',
      title: t('setup.completeTitle'),
      message: t('setup.completeDesc'),
      duration: 10000,
    });
  };

  const handleProfileSetupDefer = async () => {
    if (!user) return;
    await updateUserProfile(user.uid, { profileSetupDeferred: true });
    await refreshProfile();
    closeProfileSetupWizard();
  };

  console.log('🔍 AppContent routing:', {
    hasUser: !!user,
    needsRole: user && profile ? needsRoleSelection(profile) : 'N/A',
    isComplete: user && profile ? isProfileComplete(profile) : 'N/A',
  });

  if (user && profile && needsRoleSelection(profile)) {
    return (
      <RoleSelectionScreen
        onSelect={(role) => void handleRoleSelected(role)}
        userName={user.displayName || profile.name || ''}
      />
    );
  }

  if (user && profile && (profile.profileSetupDeferred === undefined || profileWizardOpen)) {
    return (
      <ProfileSetupWizard
        accountType={wizardAccountType(profile)}
        userId={user.uid}
        initialName={user.displayName || profile.name || ''}
        initialEmail={user.email || ''}
        initialPhotoURL={user.photoURL || profile.photoURL || ''}
        premiumTier={profile.premiumTier}
        subscriptionStatus={profile.subscriptionStatus}
        onComplete={handleProfileSetupComplete}
        onDeferSetup={handleProfileSetupDefer}
        onBackToRoleSelection={async () => {
          await updateUserRoleSelection(user.uid, '');
          await refreshProfile();
        }}
      />
    );
  }

  if (user && profile && profile.profileSetupDeferred !== undefined) {
    return (
      <NotificationsProvider userId={profile.id}>
        <App currentUser={profile} />
      </NotificationsProvider>
    );
  }

  if (!user) {
    if (postSignOutPhase === 'splash') {
      return (
        <div className="min-h-screen relative">
          <SplashScreen
            onContinue={advancePostSignOutFromSplash}
            onLanguageSelect={(lang) => console.log('Language:', lang)}
          />
        </div>
      );
    }
    if (postSignOutPhase === 'welcome') {
      return (
        <OnboardingCarousel onComplete={finishPostSignOutFlow} onSkip={finishPostSignOutFlow} />
      );
    }
    if (!hasSeenOnboarding) {
      return (
        <OnboardingCarousel onComplete={handleOnboardingFinish} onSkip={handleSkipOnboarding} />
      );
    }

    return (
      <NotificationsProvider userId={null}>
        <App currentUser={null} />
      </NotificationsProvider>
    );
  }

  return (
    <div className="min-h-screen bg-d70 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
        <p className="text-white font-semibold">Routing...</p>
      </div>
    </div>
  );
}

export default AppWithAuth;
