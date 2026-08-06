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
const PostSignInTour = React.lazy(() =>
  import('./components/screens/PostSignInTour').then((m) => ({
    default: m.PostSignInTour,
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
const EditProfileScreen = React.lazy(() =>
  import('./components/screens/EditProfileScreen').then((m) => ({
    default: m.EditProfileScreen,
  })),
);
const RecommendSomeoneScreen = React.lazy(() =>
  import('./components/screens/RecommendSomeoneScreen').then((m) => ({
    default: m.RecommendSomeoneScreen,
  })),
);
const CommunityReferralsScreen = React.lazy(() =>
  import('./components/screens/CommunityReferralsScreen').then((m) => ({
    default: m.CommunityReferralsScreen,
  })),
);
const ClaimCommunityReferralScreen = React.lazy(() =>
  import('./components/screens/ClaimCommunityReferralScreen').then((m) => ({
    default: m.ClaimCommunityReferralScreen,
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
const QRCheckinBookingPicker = React.lazy(() =>
  import('./components/screens/QRCheckinBookingPicker').then((m) => ({
    default: m.QRCheckinBookingPicker,
  })),
);
const ReviewPromptModal = React.lazy(() =>
  import('./components/screens/ReviewPromptModal').then((m) => ({ default: m.ReviewPromptModal })),
);
const RoleSelectionScreen = React.lazy(() => import('./components/screens/RoleSelectionScreen'));
const SeeWhoLikedYou = React.lazy(() =>
  import('./components/screens/SeeWhoLikedYou').then((m) => ({ default: m.SeeWhoLikedYou })),
);
const SavedScreen = React.lazy(() =>
  import('./components/screens/SavedScreen').then((m) => ({ default: m.SavedScreen })),
);
const AdminReviewScreen = React.lazy(() =>
  import('./components/screens/AdminReviewScreen').then((m) => ({
    default: m.AdminReviewScreen,
  })),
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
const TrabahoTrackerBookingPicker = React.lazy(() =>
  import('./components/screens/TrabahoTrackerBookingPicker').then((m) => ({
    default: m.TrabahoTrackerBookingPicker,
  })),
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
  ErrorPanel,
  GlobalLoader,
  LogoBadge,
  ScreenSkeleton,
  useErrorToast,
  useSuccessToast,
  useApoyToast,
  useToast,
} from './components/ui';
import type { ScreenSkeletonVariant } from './components/ui';
import { installGlobalTapHaptics } from './lib/haptics';
import { screenFade } from './lib/motion';
import {
  clearPostSignInTourDismissed,
  type AppTourNavigateTarget,
} from './components/screens/PostSignInTour';
import { UpgradeSheet } from './components/ui/UpgradeSheet';
import { PostTypeSheet } from './components/screens/PostTypeSheet';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { useTranslation } from './context/TranslationContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import {
  NotificationsProvider,
  useNotifications,
  type GroupedNotification,
} from './context/NotificationsContext';
import { buildAppPath, parseAppLocation, resolveBootRoute, isNativeDeepLinkPath, type AppRouteState } from './lib/appRoutes';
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
import { bookingPrefillFromOffer, type BookingRatePrefill } from './lib/bookingPrefill';
import {
  clientInitiateBookingCheckInLifecycle,
  clientVerifiedStartWorkflow,
  pingWorkerChatForNewBooking,
} from './lib/bookingChatNotifications';
import { isBookingSyntheticLedgerId } from './lib/bookingEarnings';
import { FEATURE_FLAGS, resolveActiveTier } from './lib/featureFlags';
import { getTierOverride, resolveCapabilities } from './lib/tierAccess';
import {
  clearGuestState,
  getRemainingSwipes,
  incrementProfileView,
  recordPromptShown,
} from './lib/guestMode';
import { createJobInvitation } from './lib/invitationAPI';
import {
  getLatestPendingApplicationFromWorker,
  subscribeToPendingApplicationCount,
} from './lib/jobInvitationAPI';
import { createJobPosting, getJobApplication, getJobPosting, hireApplicantForJob } from './lib/jobAPI';
import { createEmergencyBroadcast } from './lib/emergencyBroadcastAPI';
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
import { withSyncedWorkerSkills } from './lib/profileSkills';
import { submitReview } from './lib/reviewAPI';
import {
  createSkillOffering,
  deleteSkillOffering,
  getSkillOfferingsForWorker,
  recordSkillOfferingInterest,
  updateSkillOffering,
} from './lib/skillOfferingAPI';
import { formatSkillOfferingRate } from './lib/skillOfferingFormat';
import { getUserProfile, switchActiveView, updateUserProfile, updateUserRoleSelection } from './lib/userAPI';
import { activeViewToAccountType, accountTypeToActiveView, isDualRoleProfile, resolveActiveView } from './lib/roles';
import { cn } from './lib/utils';
import { useSavedStore } from './store';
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
  | 'edit-profile'
  | 'recommend-someone'
  | 'community-referrals'
  | 'claim-community-referral'
  | 'job-invitations'
  | 'earnings'
  | 'past-jobs'
  | 'post-job'
  | 'skill-offer-wizard'
  | 'skill-interest-inbox'
  | 'edit-job'
  | 'job-detail'
  | 'all-jobs'
  | 'saved'
  | 'admin'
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
  'grid-map': 'mapa',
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
  'edit-profile',
  'recommend-someone',
  'community-referrals',
  'claim-community-referral',
  'verification',
  'worker-job-detail',
  'sent-invitations',
  'pricing',
  'earnings',
  'past-jobs',
  'booking-requests',
  'skill-interest-inbox',
  'admin',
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

const GUEST_MATCH_USER = {
  id: 'guest',
  name: 'Guest',
  location: { lat: 14.5995, lng: 120.9842, address: 'Manila, Philippines' },
  skills: [] as string[],
  bio: '',
  photoURL: '',
} as UserProfile;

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

  // Native tactile feedback on every button-like tap, app-wide (opt out with
  // data-haptic="off"). Covers all raw <button>s without per-component wiring.
  useEffect(() => installGlobalTapHaptics(), []);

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
  }, [currentUser?.id, isGuestUser, devMockDeck]);

  const availableProfiles = useMemo(() => {
    if (devMockDeck) return mockProfiles.map(withSyncedWorkerSkills);
    if (loadingProfiles) return [];
    return firestoreProfiles.map(withSyncedWorkerSkills);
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
        currentUser={currentUser || GUEST_MATCH_USER}
        premiumTier={getTierOverride() ?? resolveActiveTier(currentUser)}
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
  const apoyToast = useApoyToast();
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
  const [showPostSignInTour, setShowPostSignInTour] = useState(false);
  const [guestPromptTrigger, setGuestPromptTrigger] = useState<
    'swipe-limit' | 'view-profile' | 'message' | 'booking' | 'post-job'
  >('swipe-limit');
  const [guestSwipeCount, setGuestSwipeCount] = useState(getRemainingSwipes());

  // Auth modal state for guest users
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'login'>('signup');

  // GCash/Maya checkout sheet (nearby-profile paywall)
  const [showUpgradeSheet, setShowUpgradeSheet] = useState(false);

  // Center Apoy FAB chooser (Post a Job / Offer a Skill / Urgent Job)
  const [showPostSheet, setShowPostSheet] = useState(false);

  // Real-time conversation count for badge
  const [conversationCount, setConversationCount] = useState(0);
  const [pendingApplicationsToReview, setPendingApplicationsToReview] = useState(0);
  const [profilePendingApplication, setProfilePendingApplication] = useState<{
    jobId: string;
    applicationId: string;
    jobTitle: string;
  } | null>(null);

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
      setAuthModalMode('login');
      setShowAuthModal(true);
    }
  }, [isGuest]);

  // Account type state mirrors persisted activeView (Hire / Offer)
  const [accountType, setAccountType] = useState<'freelancer' | 'hiring-manager'>(() =>
    currentUser
      ? activeViewToAccountType(resolveActiveView(currentUser))
      : 'freelancer',
  );

  useEffect(() => {
    if (!currentUser) return;
    setAccountType(activeViewToAccountType(resolveActiveView(currentUser)));
  }, [currentUser?.id, currentUser?.activeView, currentUser?.accountType, currentUser?.roles]);

  // Hirer: pending applications across all jobs (home triage)
  useEffect(() => {
    if (!user || accountType !== 'hiring-manager') {
      setPendingApplicationsToReview(0);
      return;
    }
    return subscribeToPendingApplicationCount(user.uid, setPendingApplicationsToReview);
  }, [user, accountType]);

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
      : resolveBootRoute(window.location.pathname, window.location.search),
  );
  const [routeContext, setRouteContext] = useState<AppRouteState>(initialRouteRef.current);
  const [currentScreen, setCurrentScreen] = useState<Screen>(
    coerceRouteScreen(initialRouteRef.current.screen),
  );

  // Post-sign-in / Settings app tour (once per account until hide forever)
  useEffect(() => {
    if (isGuest || !user?.uid || !currentUser) {
      setShowPostSignInTour(false);
      return;
    }
    if (currentScreen !== 'home-dashboard') return;
    if (currentUser.profileSetupDeferred === undefined) return;
    if (showCompleteProfilePrompt || showGuestPrompt || showAuthModal) return;
    try {
      if (localStorage.getItem(`hh-post-signin-tour-dismissed_${user.uid}`) === '1') {
        return;
      }
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setShowPostSignInTour(true), 700);
    return () => window.clearTimeout(timer);
  }, [
    isGuest,
    user?.uid,
    currentUser?.id,
    currentUser?.profileSetupDeferred,
    currentScreen,
    showCompleteProfilePrompt,
    showGuestPrompt,
    showAuthModal,
  ]);

  // Keep the saved-items ("Interests") store subscribed to the signed-in user.
  useEffect(() => {
    const uid = isGuest ? null : currentUser?.id ?? null;
    useSavedStore.getState().start(uid);
    return () => {
      // Only tear down on real sign-out; id-change re-subscribes above.
      if (!uid) useSavedStore.getState().stop();
    };
  }, [currentUser?.id, isGuest]);

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  // Seeds GridMapView's category filter when a Home service tile is tapped.
  const [discoverCategory, setDiscoverCategory] = useState<string | undefined>(undefined);
  const [skillOfferingEdit, setSkillOfferingEdit] = useState<SkillOffering | null>(null);
  const [editProfileFocus, setEditProfileFocus] = useState<{
    section?: 'intro' | 'location' | 'skills' | 'contact';
    field?: 'phone' | 'payment' | 'address';
    roleTab?: 'worker' | 'employer';
  } | null>(null);
  const [profileTabFocus, setProfileTabFocus] = useState<
    'portfolio' | 'certifications' | null
  >(null);
  const clearProfileTabFocus = useCallback(() => setProfileTabFocus(null), []);
  const [offeringsRefreshTick, setOfferingsRefreshTick] = useState(0);
  const [selectedSkillOffering, setSelectedSkillOffering] = useState<SkillOffering | null>(null);
  const [selectedSkillOfferingInterest, setSelectedSkillOfferingInterest] = useState<number>(0);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [selectedBookingEmployerName, setSelectedBookingEmployerName] =
    useState<string>('Employer');
  const [qrCheckinViewerRole, setQrCheckinViewerRole] = useState<'client' | 'worker'>('client');
  const [qrCheckinFromPicker, setQrCheckinFromPicker] = useState(false);
  const [trackerClientProfile, setTrackerClientProfile] = useState<UserProfile | null>(null);
  const [trackerFromPicker, setTrackerFromPicker] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [bookingRatePrefill, setBookingRatePrefill] = useState<BookingRatePrefill | null>(null);
  /** Accept application → Book this worker; hire finalizes after booking is sent. */
  const [pendingApplicationHire, setPendingApplicationHire] = useState<{
    jobId: string;
    applicationId: string;
    jobTitle?: string;
    jobDescription?: string;
    jobLocation?: string;
  } | null>(null);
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

  // When viewing a worker profile as a client, surface pending application CTA
  useEffect(() => {
    if (
      currentScreen !== 'worker-detail' ||
      !currentUser?.id ||
      !selectedProfile?.id ||
      !canUserActAsClientForBooking(currentUser)
    ) {
      setProfilePendingApplication(null);
      return;
    }
    let cancelled = false;
    void getLatestPendingApplicationFromWorker(currentUser.id, selectedProfile.id).then((app) => {
      if (cancelled) return;
      setProfilePendingApplication(
        app
          ? { jobId: app.jobId, applicationId: app.id, jobTitle: app.jobTitle }
          : null,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [currentScreen, currentUser, selectedProfile?.id]);

  const clearScreenHistory = useCallback(() => {
    screenHistoryRef.current = [];
  }, []);

  const [activeTab, setActiveTab] = useState<Tab>(
    screenToTabMap[coerceRouteScreen(initialRouteRef.current.screen)] ?? 'home',
  );

  const createRouteState = useCallback(
    (screen: Screen, overrides: Partial<AppRouteState> = {}): AppRouteState => ({
      screen,
      discoverMode:
        overrides.discoverMode ??
        (screen === 'grid-map' ? routeContext.discoverMode : undefined),
      jobId:
        overrides.jobId ??
        (screen === 'job-detail' || screen === 'edit-job'
          ? (selectedJobId ?? undefined)
          : undefined),
      applicantId: screen === 'job-detail' ? overrides.applicantId : undefined,
      jobsFilter: screen === 'all-jobs' ? overrides.jobsFilter : undefined,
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
      claimToken:
        overrides.claimToken ??
        (screen === 'claim-community-referral' ? routeContext.claimToken : undefined),
    }),
    [
      selectedApplication?.id,
      selectedBooking?.id,
      selectedConversationId,
      selectedJobId,
      selectedOtherUserId,
      selectedProfile?.id,
      routeContext.claimToken,
      routeContext.discoverMode,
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
      const nextRoute = state?.bhRoute ?? parseAppLocation(window.location.pathname, window.location.search);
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

  // Watcher effect: Auto-redirect on Profile Setup Completion from Edit Profile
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
    // Honest chooser: dual-role users can post a job, offer a skill, or fire an
    // urgent broadcast without first switching modes.
    setShowPostSheet(true);
  }, [isGuest, isBrowseOnly]);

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
        'recommend',
        'my-referrals',
      ].includes(id);

      if (isBrowseOnly && needsProfile) {
        setShowCompleteProfilePrompt(true);
        return;
      }

      switch (id) {
        case 'browse':
          navigateTo('grid-map', {
            discoverMode: accountType === 'hiring-manager' ? 'grid' : 'feed',
          });
          break;
        case 'swipe':
          navigateTo('card-stack');
          break;
        case 'komunidad':
          navigateTo('grid-map', { discoverMode: 'map' });
          break;
        case 'post':
          handleBottomCenterMagPost();
          break;
        case 'all-jobs':
          navigateTo('all-jobs');
          break;
        case 'saved':
          navigateTo('saved');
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
        case 'who-liked-you':
          navigateTo('see-who-liked');
          break;
        case 'pasabog': {
          const caps = resolveCapabilities(getTierOverride() ?? resolveActiveTier(currentUser));
          if (caps.emergencyBroadcast) navigateTo('pasabog-broadcast');
          else setShowUpgradeSheet(true);
          break;
        }
        case 'qr-checkin':
          setSelectedBooking(null);
          setSelectedProfile(null);
          setQrCheckinFromPicker(true);
          navigateTo('qr-checkin');
          break;
        case 'trabaho-tracker':
          setSelectedBooking(null);
          setSelectedProfile(null);
          setTrackerClientProfile(null);
          setTrackerFromPicker(true);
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
        case 'recommend':
          navigateTo('recommend-someone');
          break;
        case 'my-referrals':
          navigateTo('community-referrals');
          break;
        default:
          break;
      }
    },
    [
      accountType,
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
        // Hanap: open the unified discovery switcher (Listahan default);
        // Swipe is one tap away inside the segmented control.
        setDiscoverCategory(undefined);
        navigateTo('grid-map', { discoverMode: 'grid', replace: true, clearHistory: true });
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
      const { jobId, conversationId, senderId } = notification.metadata;
      if (
        notification.type === 'job_application' &&
        conversationId &&
        senderId
      ) {
        setSelectedConversationId(conversationId);
        setSelectedOtherUserId(senderId);
        navigateTo('chat', { conversationId, otherUserId: senderId });
        navigated = true;
        targetScreen = 'chat';
      } else if (jobId) {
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
    } else if (notification.type === 'community_referral') {
      navigateTo('community-referrals');
      navigated = true;
      targetScreen = 'community-referrals';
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
      'edit-profile',
      'recommend-someone',
      'community-referrals',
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
                onBack={goBack}
                browseOnlyMode={isBrowseOnly}
                isGuest={isGuest}
                onGuestSignUp={() => {
                  setAuthModalMode('signup');
                  setShowAuthModal(true);
                }}
                onRecommendSomeone={() => {
                  if (isGuest) {
                    handleGuestViewProfile();
                    return;
                  }
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('recommend-someone');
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
                onBook={
                  isGuest || (currentUser && canUserActAsClientForBooking(currentUser))
                    ? async (profileId) => {
                        if (isGuest) {
                          handleGuestBooking();
                          return;
                        }
                        if (isBrowseOnly) {
                          setShowCompleteProfilePrompt(true);
                          return;
                        }
                        const worker = profiles.find((p) => p.id === profileId);
                        if (!currentUser || !worker) return;
                        if (!isBookableWorkerProfile(worker)) {
                          errorToast(
                            'Booking not available',
                            'Hindi pa available para i-book ang worker na ito.',
                          );
                          return;
                        }
                        try {
                          await recordSwipe(currentUser.id, worker.id, 'like');
                          setBookingRatePrefill(null);
                          setPendingApplicationHire(null);
                          setSelectedProfile(worker);
                          navigateTo('booking', { workerId: worker.id });
                        } catch (err) {
                          console.error('Swipe Book Now redirect failed:', err);
                        }
                      }
                    : undefined
                }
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
                onSOSClick={
                  FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST
                    ? () => {
                        const caps = resolveCapabilities(
                          getTierOverride() ?? resolveActiveTier(currentUser),
                        );
                        if (caps.emergencyBroadcast) navigateTo('pasabog-broadcast');
                        else setShowUpgradeSheet(true);
                      }
                    : undefined
                }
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
              onGoHome={() =>
                navigateTo('home-dashboard', { replace: true, clearHistory: true })
              }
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
            onRequirePremium={() => setShowUpgradeSheet(true)}
            onBack={goBack}
            onGoMessages={() =>
              navigateTo('matches-list', { replace: true, clearHistory: true })
            }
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
            onViewJob={(jobId, options) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', {
                jobId,
                applicantId: options?.applicantId,
              });
            }}
            onViewPortfolio={() => {
              // Show current user's portfolio
              setIsPortfolioModalOpen(true);
            }}
            onSchedule={() => setIsScheduleModalOpen(true)}
            onShareLocation={() => {
              setIsLocationModalOpen(true);
            }}
            onOpenBooking={(prefill, hireFromApplication) => {
              if (!selectedOtherUserId) return;
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              void (async () => {
                let profile =
                  availableProfiles.find((p) => p.id === selectedOtherUserId) ??
                  (selectedProfile?.id === selectedOtherUserId ? selectedProfile : null);
                if (!profile) {
                  profile = (await getUserProfile(selectedOtherUserId)) ?? null;
                }
                if (profile) setSelectedProfile(profile);
                setBookingRatePrefill(
                  prefill
                    ? bookingPrefillFromOffer({
                        amount: prefill.amount,
                        rateUnit: prefill.rateUnit,
                      })
                    : null,
                );
                if (hireFromApplication) {
                  setPendingApplicationHire({
                    jobId: hireFromApplication.jobId,
                    applicationId: hireFromApplication.applicationId,
                    jobTitle: hireFromApplication.jobTitle,
                  });
                } else {
                  setPendingApplicationHire(null);
                }
                navigateTo('booking', { workerId: selectedOtherUserId });
              })();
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
                setQrCheckinFromPicker(false);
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
              setQrCheckinFromPicker(false);
              navigateTo('qr-checkin');
            }}
          />
        ) : (
          <div
            data-presence="focused"
            className="absolute inset-0 flex items-center justify-center bg-bg px-6 font-body"
          >
            <ErrorPanel
              showBrand
              title={t('empty.loadFailTitle')}
              description={t('messages.chatRouteMissingDesc')}
              retryLabel={t('empty.retry')}
              onRetry={() =>
                navigateTo('matches-list', { replace: true, clearHistory: true })
              }
              onBack={() =>
                navigateTo('home-dashboard', { replace: true, clearHistory: true })
              }
              backLabel={t('messages.goHome')}
            />
          </div>
        );

      case 'worker-detail':
        return selectedProfile ? (
          <PublicUserProfileScreen
            initialProfile={selectedProfile}
            currentUser={currentUser ?? null}
            viewerHasMutualMatch={profilePeekIsMatch}
            allowSkillInterestActions={!isGuest && !isBrowseOnly}
            onLiveProfileSync={(p) => setSelectedProfile(withSyncedWorkerSkills(p))}
            onBack={goBack}
            onSwipeToMatch={() => navigateTo('card-stack')}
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
            pendingApplicationJobTitle={profilePendingApplication?.jobTitle}
            onReviewPendingApplication={
              profilePendingApplication
                ? () => {
                    setSelectedJobId(profilePendingApplication.jobId);
                    navigateTo('job-detail', {
                      jobId: profilePendingApplication.jobId,
                      applicantId: selectedProfile.id,
                    });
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

                setBookingRatePrefill(null);
                setPendingApplicationHire(null);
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
            key={`booking-${selectedProfile.id}-${bookingRatePrefill?.agreedTotal ?? 'default'}-${pendingApplicationHire?.applicationId ?? 'direct'}`}
            worker={selectedProfile}
            initialAgreedTotal={bookingRatePrefill?.agreedTotal}
            initialAgreedRateUnit={bookingRatePrefill?.rateUnit}
            onBack={() => {
              setBookingRatePrefill(null);
              setPendingApplicationHire(null);
              goBack();
            }}
            onConfirmBooking={async (booking) => {
              if (!currentUser || !selectedProfile) return;
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              try {
                const hireCtx = pendingApplicationHire;
                const description =
                  booking.description.trim() ||
                  hireCtx?.jobDescription?.trim() ||
                  hireCtx?.jobTitle?.trim() ||
                  '';
                const bookingId = await createBooking({
                  client: currentUser,
                  worker: selectedProfile,
                  bookingDateKeys: booking.bookingDateKeys,
                  date: booking.date,
                  timeSlot: booking.timeSlot,
                  pricingMode: booking.pricingMode,
                  hoursPerSession: booking.hoursPerSession,
                  description:
                    description ||
                    (hireCtx?.jobTitle
                      ? `Booking for ${hireCtx.jobTitle}`
                      : booking.description),
                  location: booking.location || hireCtx?.jobLocation || '',
                  attachmentPhotoURL: booking.attachmentPhotoURL,
                  locationLat: booking.locationLat,
                  locationLng: booking.locationLng,
                  sourceListingId: booking.sourceListingId,
                  sourceJobId: hireCtx?.jobId,
                  applicationId: hireCtx?.applicationId,
                  jobTitle: booking.jobTitle || hireCtx?.jobTitle,
                  serviceCategory: booking.serviceCategory,
                  proposedTotal: booking.estimatedTotalClient,
                  proposedRate: booking.proposedRate,
                  proposedRateUnit: booking.proposedRateUnit,
                });
                if (hireCtx) {
                  try {
                    await hireApplicantForJob(
                      hireCtx.jobId,
                      currentUser.id,
                      hireCtx.applicationId,
                      { existingBookingId: bookingId },
                    );
                  } catch (hireErr) {
                    console.error('Hire after booking failed:', hireErr);
                    errorToast(
                      'Booking sent, hire incomplete',
                      hireErr instanceof Error
                        ? hireErr.message
                        : 'Booking was sent but the job hire could not be finalized.',
                    );
                  }
                }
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
                successToast(
                  hireCtx ? t('toast.hireBookedTitle') : t('toast.bookingSentTitle'),
                  hireCtx ? t('toast.hireBookedDesc') : t('toast.bookingSentDesc'),
                );
              } catch (e) {
                console.error(e);
                errorToast(
                  'Hindi na-save ang booking',
                  e instanceof Error ? e.message : 'Subukan ulit.',
                );
                return;
              }
              setBookingRatePrefill(null);
              setPendingApplicationHire(null);
              goBack();
            }}
          />
        ) : null;

      case 'booking-requests':
        return (
          <WorkerBookingRequestsScreen
            onBack={goBack}
            onOpenBooking={(booking, clientName) => {
              setSelectedBooking(booking);
              setSelectedBookingEmployerName(clientName);
              setSelectedApplication(null);
              navigateTo('worker-job-detail', { bookingId: booking.id });
            }}
            onOpenInterests={() => {
              if (accountType === 'freelancer') {
                navigateTo('skill-interest-inbox', { replace: true });
              }
            }}
          />
        );

      case 'manage-availability':
        return <ManageAvailabilityScreen onBack={goBack} />;

      case 'edit-profile':
        if (!currentUser) return null;
        return (
          <EditProfileScreen
            user={currentUser}
            initialSection={editProfileFocus?.section}
            focusField={editProfileFocus?.field}
            initialRoleTab={editProfileFocus?.roleTab}
            onBack={() => {
              setEditProfileFocus(null);
              goBack();
            }}
            onSaved={async () => {
              await refreshProfile();
            }}
          />
        );

      case 'recommend-someone':
        if (!currentUser) return null;
        return (
          <RecommendSomeoneScreen
            onBack={goBack}
            onViewList={() => navigateTo('community-referrals', { replace: true })}
          />
        );

      case 'community-referrals':
        if (!currentUser) return null;
        return (
          <CommunityReferralsScreen
            onBack={goBack}
            onRecommend={() => navigateTo('recommend-someone')}
            onOpenClaimedProfile={(userId) => {
              navigateTo('worker-detail', { profileId: userId });
            }}
          />
        );

      case 'claim-community-referral':
        if (!routeContext.claimToken) {
          return (
            <ClaimCommunityReferralScreen
              token=""
              onBack={() => navigateTo('home-dashboard', { replace: true, clearHistory: true })}
            />
          );
        }
        return (
          <ClaimCommunityReferralScreen
            token={routeContext.claimToken}
            onBack={() => navigateTo('home-dashboard', { replace: true, clearHistory: true })}
            onSignedOutNeedAuth={() => {
              setAuthModalMode('signup');
              setShowAuthModal(true);
            }}
            onOpenProfile={() => navigateTo('user-profile')}
          />
        );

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
            canEmergencyBroadcast={
              FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST &&
              resolveCapabilities(getTierOverride() ?? resolveActiveTier(currentUser))
                .emergencyBroadcast
            }
            onRequirePremium={() => setShowUpgradeSheet(true)}
            onOpenEmergencyComposer={
              FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST
                ? () => {
                    const caps = resolveCapabilities(
                      getTierOverride() ?? resolveActiveTier(currentUser),
                    );
                    if (caps.emergencyBroadcast) navigateTo('pasabog-broadcast');
                    else setShowUpgradeSheet(true);
                  }
                : undefined
            }
            onBack={goBack}
            onSubmit={async (jobData) => {
              if (!currentUser?.id) {
                errorToast(t('toast.noUser'), t('toast.noUserDesc'));
                throw new Error('No user ID');
              }

              const budget = {
                min: jobData.budgetMin,
                max: jobData.budgetMax,
                currency: 'PHP' as const,
                type: jobData.budgetType,
              };

              try {
                if (jobData.broadcastEmergency) {
                  const caps = resolveCapabilities(
                    getTierOverride() ?? resolveActiveTier(currentUser),
                  );
                  if (!caps.emergencyBroadcast) {
                    setShowUpgradeSheet(true);
                    throw new Error('Emergency broadcast requires Pro');
                  }

                  const result = await createEmergencyBroadcast({
                    hirerId: currentUser.id,
                    hirerName: currentUser.name || 'Anonymous User',
                    hirerPhoto: currentUser.photoURL,
                    hirerCompany: currentUser.name?.trim() || undefined,
                    title: jobData.title,
                    description: jobData.description || jobData.title,
                    skillsRequired: jobData.skillsRequired,
                    location: jobData.location,
                    budget,
                    radiusKm: jobData.broadcastRadiusKm ?? 3,
                    urgency: 'emergency',
                  });

                  try {
                    sessionStorage.setItem('bh_profile_focus_my_jobs', '1');
                  } catch {
                    /* private mode / quota */
                  }
                  void refreshProfile?.();
                  successToast(
                    'Emergency Job broadcast',
                    result.notifiedCount > 0
                      ? `Alert sent to ${result.notifiedCount} nearby worker${result.notifiedCount === 1 ? '' : 's'}.`
                      : 'Job posted — no workers in range yet. Keep the listing active.',
                  );
                  navigateTo('job-detail', {
                    jobId: result.jobId,
                    replace: true,
                    clearHistory: true,
                  });
                  return;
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
                  budget,
                };

                if (currentUser.photoURL) jobPayload.hirerPhoto = currentUser.photoURL;
                if (currentUser.name?.trim()) {
                  jobPayload.hirerCompany = currentUser.name.trim();
                }
                if (jobData.startDate) jobPayload.startDate = new Date(jobData.startDate);
                if (jobData.duration) jobPayload.duration = jobData.duration;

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
                if (error instanceof Error && error.message.includes('requires Pro')) {
                  return;
                }
                errorToast(
                  'Hindi na-post',
                  error instanceof Error ? error.message : 'Subukan ulit.',
                );
                throw error;
              }
            }}
            onRecommendSomeone={() => {
              if (isGuest) {
                handleGuestViewProfile();
                return;
              }
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              navigateTo('recommend-someone');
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
            focusApplicantId={routeContext.applicantId}
            activeMode={accountType}
            onSwitchToWorker={
              currentUser && isDualRoleProfile(currentUser)
                ? () => {
                    void (async () => {
                      setAccountType('freelancer');
                      apoyToast(t('settings.modeWorkerTitle'), t('settings.modeWorkerDesc'));
                      if (user?.uid) {
                        try {
                          await switchActiveView(user.uid, accountTypeToActiveView('freelancer'));
                          await refreshProfile();
                        } catch (err) {
                          console.error('Failed to switch to worker:', err);
                        }
                      }
                    })();
                  }
                : undefined
            }
            onRequirePremium={() => setShowUpgradeSheet(true)}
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
            onBookApplicant={async ({
              freelancerId,
              applicationId,
              proposedRate,
              jobTitle,
              jobDescription,
              jobLocation,
            }) => {
              if (!currentUser || !selectedJobId) return;
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              try {
                let profile =
                  availableProfiles.find((p) => p.id === freelancerId) ??
                  (selectedProfile?.id === freelancerId ? selectedProfile : null);
                if (!profile) {
                  profile = (await getUserProfile(freelancerId)) ?? null;
                }
                if (!profile) {
                  errorToast('Worker not found', 'Could not load this applicant’s profile.');
                  return;
                }
                setSelectedProfile(profile);
                setSelectedOtherUserId(freelancerId);
                setPendingApplicationHire({
                  jobId: selectedJobId,
                  applicationId,
                  jobTitle,
                  jobDescription,
                  jobLocation,
                });
                setBookingRatePrefill(
                  typeof proposedRate === 'number' && proposedRate > 0
                    ? bookingPrefillFromOffer({ amount: proposedRate })
                    : null,
                );
                navigateTo('booking', { workerId: freelancerId });
              } catch (e) {
                console.error(e);
                errorToast(
                  'Could not open booking',
                  e instanceof Error ? e.message : 'Please try again.',
                );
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
            initialFilter={routeContext.jobsFilter ?? 'all'}
            onBack={goBack}
            onPostJob={() => navigateTo('post-job')}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
          />
        );

      case 'saved':
        return (
          <SavedScreen
            initialTab={accountType === 'hiring-manager' ? 'workers' : 'jobs'}
            onBack={goBack}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail', { jobId });
            }}
            onViewWorker={(workerId) => {
              // worker-detail resolves the live profile from routeContext.profileId.
              navigateTo('worker-detail', { profileId: workerId });
            }}
          />
        );

      case 'admin':
        return <AdminReviewScreen currentUserId={currentUser?.id} onBack={goBack} />;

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
              pendingApplicationsToReview={pendingApplicationsToReview}
              isGuest={isGuest}
              onOpenNotifications={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                setDrawerOpen(true);
              }}
              onPrimaryPost={handleBottomCenterMagPost}
              onCategorySelect={(category) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                setDiscoverCategory(category === 'All' ? undefined : category);
                navigateTo('grid-map', { discoverMode: 'grid' });
              }}
              onFindWork={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                setDiscoverCategory(undefined);
                navigateTo('grid-map', { discoverMode: 'grid' });
              }}
              onFindJobs={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                setDiscoverCategory(undefined);
                navigateTo('grid-map', { discoverMode: 'feed' });
              }}
              onOpenSearch={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                setDiscoverCategory(undefined);
                navigateTo('grid-map', { discoverMode: 'grid' });
              }}
              onStartSwiping={() => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                navigateTo('card-stack');
              }}
              onOpenProfile={() => navigateTo('user-profile')}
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
                  setProfileDetailBrowseRole(
                    profile.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer',
                  );
                  setSelectedProfile(profile);
                  setShowProfileDetail(true);
                }
              }}
              onViewJob={(jobId) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                setSelectedJobId(jobId);
                navigateTo('job-detail', { jobId });
              }}
              onOpenBooking={(booking) => {
                setSelectedApplication(null);
                setSelectedBooking(booking);
                navigateTo('worker-job-detail', { bookingId: booking.id });
              }}
              onReviewApplications={() => {
                navigateTo('all-jobs', { jobsFilter: 'needs-review' });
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
              onSwitchRole={
                currentUser && isDualRoleProfile(currentUser)
                  ? (mode) => {
                      setAccountType(mode);
                      if (mode === 'hiring-manager') {
                        apoyToast(t('settings.modeClientTitle'), t('settings.modeClientDesc'));
                      } else {
                        successToast(
                          t('settings.modeWorkerTitle'),
                          t('settings.modeWorkerDesc'),
                        );
                      }
                      void (async () => {
                        if (user?.uid) {
                          try {
                            await switchActiveView(user.uid, accountTypeToActiveView(mode));
                            await refreshProfile();
                          } catch (err) {
                            console.error('Failed to persist active view:', err);
                          }
                        }
                      })();
                    }
                  : undefined
              }
              onCompletionAction={(action) => {
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }
                if (
                  isBrowseOnly &&
                  action !== 'edit-profile' &&
                  !action.startsWith('edit-')
                ) {
                  setShowCompleteProfilePrompt(true);
                  return;
                }
                switch (action) {
                  case 'edit-profile':
                    setEditProfileFocus(null);
                    navigateTo('edit-profile');
                    break;
                  case 'edit-intro':
                  case 'edit-photo':
                    setEditProfileFocus({
                      section: 'intro',
                      roleTab:
                        accountType === 'hiring-manager' ? 'employer' : 'worker',
                    });
                    navigateTo('edit-profile');
                    break;
                  case 'edit-location':
                    setEditProfileFocus({
                      section: 'location',
                      roleTab:
                        accountType === 'hiring-manager' ? 'employer' : 'worker',
                    });
                    navigateTo('edit-profile');
                    break;
                  case 'edit-skills':
                    setEditProfileFocus({ section: 'skills', roleTab: 'worker' });
                    navigateTo('edit-profile');
                    break;
                  case 'edit-phone':
                    setEditProfileFocus({
                      section: 'contact',
                      field: 'phone',
                      roleTab:
                        accountType === 'hiring-manager' ? 'employer' : 'worker',
                    });
                    navigateTo('edit-profile');
                    break;
                  case 'edit-payment':
                    setEditProfileFocus({
                      section: 'contact',
                      field: 'payment',
                      roleTab: 'employer',
                    });
                    navigateTo('edit-profile');
                    break;
                  case 'edit-address':
                    setEditProfileFocus({
                      section: 'contact',
                      field: 'address',
                      roleTab: 'employer',
                    });
                    navigateTo('edit-profile');
                    break;
                  case 'portfolio':
                    setProfileTabFocus('portfolio');
                    navigateTo('user-profile');
                    break;
                  case 'certifications':
                    setProfileTabFocus('certifications');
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
          skills: withSyncedWorkerSkills(profile).skills,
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
              initialViewMode={routeContext.discoverMode ?? 'grid'}
              initialCategory={discoverCategory}
              onViewModeChange={(mode) => {
                navigateTo('grid-map', { discoverMode: mode, replace: true });
              }}
              onEnterSwipe={() => navigateTo('card-stack')}
              onBack={goBack}
              onGuestSignUp={() => {
                setAuthModalMode('signup');
                setShowAuthModal(true);
              }}
              onUpgrade={() => setShowUpgradeSheet(true)}
              onViewOwnJob={(jobId) => {
                setSelectedJobId(jobId);
                navigateTo('job-detail', { jobId });
              }}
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
              onSOSClick={
                FEATURE_FLAGS.ENABLE_PASABOG_BROADCAST
                  ? () => {
                      if (isBrowseOnly) {
                        setShowCompleteProfilePrompt(true);
                        return;
                      }
                      const caps = resolveCapabilities(
                        getTierOverride() ?? resolveActiveTier(currentUser),
                      );
                      if (caps.emergencyBroadcast) navigateTo('pasabog-broadcast');
                      else setShowUpgradeSheet(true);
                    }
                  : undefined
              }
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
                onUpgrade={() => navigateTo('pricing')}
                onEdit={() => {
                  setEditProfileFocus(null);
                  navigateTo('edit-profile');
                }}
                initialTab={profileTabFocus ?? undefined}
                onInitialTabConsumed={clearProfileTabFocus}
                onCompletionAction={(action) => {
                  switch (action) {
                    case 'edit-profile':
                      setEditProfileFocus(null);
                      navigateTo('edit-profile');
                      break;
                    case 'edit-intro':
                    case 'edit-photo':
                      setEditProfileFocus({
                        section: 'intro',
                        roleTab:
                          profileViewRole === 'employer' ? 'employer' : 'worker',
                      });
                      navigateTo('edit-profile');
                      break;
                    case 'edit-location':
                      setEditProfileFocus({
                        section: 'location',
                        roleTab:
                          profileViewRole === 'employer' ? 'employer' : 'worker',
                      });
                      navigateTo('edit-profile');
                      break;
                    case 'edit-skills':
                      setEditProfileFocus({ section: 'skills', roleTab: 'worker' });
                      navigateTo('edit-profile');
                      break;
                    case 'edit-phone':
                      setEditProfileFocus({
                        section: 'contact',
                        field: 'phone',
                        roleTab:
                          profileViewRole === 'employer' ? 'employer' : 'worker',
                      });
                      navigateTo('edit-profile');
                      break;
                    case 'edit-payment':
                      setEditProfileFocus({
                        section: 'contact',
                        field: 'payment',
                        roleTab: 'employer',
                      });
                      navigateTo('edit-profile');
                      break;
                    case 'edit-address':
                      setEditProfileFocus({
                        section: 'contact',
                        field: 'address',
                        roleTab: 'employer',
                      });
                      navigateTo('edit-profile');
                      break;
                    case 'portfolio':
                      setProfileTabFocus('portfolio');
                      break;
                    case 'certifications':
                      setProfileTabFocus('certifications');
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
                onManageAvailability={() => navigateTo('manage-availability')}
                onManageVerification={() => navigateTo('verification')}
                onOpenMyBookings={() => navigateTo('booking-requests')}
                onOpenSaved={() => navigateTo('saved')}
                onSwitchRole={
                  isDualRoleProfile(userProfileData)
                    ? (role) => {
                        const nextType =
                          role === 'freelancer' ? 'freelancer' : 'hiring-manager';
                        setAccountType(nextType);
                        if (nextType === 'hiring-manager') {
                          apoyToast(
                            t('settings.modeClientTitle'),
                            t('settings.modeClientDesc'),
                          );
                        } else {
                          successToast(
                            t('settings.modeWorkerTitle'),
                            t('settings.modeWorkerDesc'),
                          );
                        }
                        void (async () => {
                          if (user?.uid) {
                            try {
                              await switchActiveView(
                                user.uid,
                                accountTypeToActiveView(nextType),
                              );
                              await refreshProfile();
                            } catch (err) {
                              console.error('Failed to persist active view:', err);
                            }
                          }
                        })();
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
                  setBookingRatePrefill(null);
                  setPendingApplicationHire(null);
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
            <div
              data-presence="trust"
              className="flex min-h-dvh items-center justify-center bg-d5 px-5 font-body text-base text-i2"
            >
              {t('verify.signInRequired')}
            </div>
          );
        }
        {
          const verifyProfile = authProfile ?? currentUser;
          return (
            <VerificationFlow
              userId={user.uid}
              profile={{
                name: verifyProfile?.name,
                photoURL: verifyProfile?.photoURL,
                phone: verifyProfile?.phone,
                location: verifyProfile?.location,
                verificationTier: verifyProfile?.verificationTier,
                identityVerificationStatus: verifyProfile?.identityVerificationStatus,
              }}
              onComplete={async () => {
                await refreshProfile();
                goBack();
              }}
              onSkip={() => goBack()}
              onEditProfile={() => navigateTo('edit-profile')}
            />
          );
        }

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
            profiles={profiles}
            onViewProfile={(profileId) => {
              const profile = profiles.find((p) => p.id === profileId);
              if (profile) {
                setSelectedProfile(profile);
                navigateTo('worker-detail', { profileId });
              }
            }}
            onUpgrade={() => navigateTo('pricing')}
          />
        );

      case 'pricing':
        return (
          <PricingPage
            onSelectPlan={(plan) => {
              if (plan === 'free') {
                goBack();
                return;
              }
              setShowUpgradeSheet(true);
            }}
            onClose={goBack}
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
            onOpenProfile={() => navigateTo('edit-profile')}
            onOpenAccessibility={() => navigateTo('accessibility-settings')}
            onOpenManageAvailability={() => navigateTo('manage-availability')}
            onOpenVerification={() => navigateTo('verification')}
            onOpenNotifications={() => setDrawerOpen(true)}
            onOpenPricing={() => navigateTo('pricing')}
            onOpenMatches={() => navigateTo('matches-list')}
            onOpenHome={() => navigateTo('home-dashboard', { replace: true, clearHistory: true })}
            onStartAppTour={() => {
              if (!user?.uid) return;
              clearPostSignInTourDismissed(user.uid);
              navigateTo('home-dashboard', { replace: true, clearHistory: true });
              setShowPostSignInTour(true);
                successToast(
                  t('settings.appTourStarted'),
                  t('settings.appTourStartedDesc'),
                );
              }}
            activeMode={accountType}
            onSwitchMode={(mode) => {
              setAccountType(mode);
              if (mode === 'hiring-manager') {
                apoyToast(t('settings.modeClientTitle'), t('settings.modeClientDesc'));
              } else {
                successToast(t('settings.modeWorkerTitle'), t('settings.modeWorkerDesc'));
              }
              void (async () => {
                if (user?.uid) {
                  try {
                    await switchActiveView(user.uid, accountTypeToActiveView(mode));
                    await refreshProfile();
                  } catch (err) {
                    console.error('Failed to persist active view:', err);
                  }
                }
                navigateTo('home-dashboard', { replace: true, clearHistory: true });
              })();
            }}
          />
        );

      case 'pasabog-broadcast':
        if (!currentUser) return null;
        return (
          <PasabogBroadcast
            currentUser={currentUser}
            onClose={goBack}
            onBroadcastComplete={(jobId, notifiedCount) => {
              successToast(
                'Emergency Job broadcast',
                notifiedCount > 0
                  ? `Alert sent to ${notifiedCount} nearby worker${notifiedCount === 1 ? '' : 's'}.`
                  : 'Job posted — no workers in range yet.',
              );
              navigateTo('job-detail', { jobId, replace: true, clearHistory: true });
            }}
          />
        );

      case 'trabaho-tracker': {
        if (!currentUser) {
          return (
            <div data-presence="immersive" className="flex min-h-dvh items-center justify-center bg-d90 px-5">
              <p className="font-body text-sm text-wh/70">{t('toast.noUserDesc')}</p>
            </div>
          );
        }

        if (!selectedBooking || !selectedProfile || !trackerClientProfile) {
          return (
            <TrabahoTrackerBookingPicker
              currentUser={currentUser}
              onBack={goBack}
              emptyActionIsClient={resolveActiveView(currentUser) === 'hire'}
              onPrimaryEmptyAction={() => {
                setSelectedBooking(null);
                setSelectedProfile(null);
                setQrCheckinFromPicker(true);
                navigateTo('qr-checkin', { replace: true });
              }}
              onSelect={async (booking) => {
                if (!booking.id) return;
                setTrackerFromPicker(true);
                setSelectedBooking(booking);

                const [workerProfile, clientProfile] = await Promise.all([
                  booking.workerId === currentUser.id
                    ? Promise.resolve(currentUser)
                    : getUserProfile(booking.workerId),
                  booking.clientId === currentUser.id
                    ? Promise.resolve(currentUser)
                    : getUserProfile(booking.clientId),
                ]);

                if (!workerProfile || !clientProfile) {
                  errorToast(t('toast.tryAgain'), t('toast.tryAgain'));
                  setSelectedBooking(null);
                  setTrackerFromPicker(false);
                  return;
                }

                setSelectedProfile(workerProfile);
                setTrackerClientProfile(clientProfile);
              }}
            />
          );
        }

        return (
          <TrabahoTracker
            worker={selectedProfile}
            client={trackerClientProfile}
            jobId={selectedBooking.jobId || selectedBooking.id || `booking-${Date.now()}`}
            jobTitle={selectedBooking.jobTitle}
            hourlyRate={
              selectedBooking.hourlyRateSnapshot > 0
                ? selectedBooking.hourlyRateSnapshot
                : selectedProfile.hourlyRate || 250
            }
            onClose={() => {
              if (trackerFromPicker) {
                setSelectedBooking(null);
                setSelectedProfile(null);
                setTrackerClientProfile(null);
                setTrackerFromPicker(false);
                return;
              }
              goBack();
            }}
            onComplete={(duration, totalCost, photos) => {
              console.log('Job complete:', { duration, totalCost, photos });
              setCompletedJobData({
                jobId: selectedBooking.jobId || selectedBooking.id || `booking-${Date.now()}`,
                workerId: selectedProfile.id,
                workerName: selectedProfile.name,
                workerPhoto: selectedProfile.photoURL,
                jobTitle: selectedBooking.jobTitle?.trim() || 'Job',
              });
              setTimeout(() => {
                setShowReviewPrompt(true);
              }, 2000);
              setSelectedBooking(null);
              setSelectedProfile(null);
              setTrackerClientProfile(null);
              setTrackerFromPicker(false);
              navigateTo('home-dashboard', { replace: true, clearHistory: true });
            }}
          />
        );
      }

      case 'qr-checkin': {
        if (!currentUser) {
          return (
            <div data-presence="trust" className="flex min-h-dvh items-center justify-center bg-d5 px-5">
              <p className="font-body text-sm text-i2">{t('toast.noUserDesc')}</p>
            </div>
          );
        }

        if (!selectedBooking || !selectedProfile) {
          const emptyIsClient = resolveActiveView(currentUser) === 'hire';
          return (
            <QRCheckinBookingPicker
              currentUser={currentUser}
              onBack={goBack}
              emptyActionIsClient={emptyIsClient}
              onPrimaryEmptyAction={() => {
                if (emptyIsClient) {
                  navigateTo('grid-map', { replace: true });
                } else {
                  navigateTo('card-stack', { replace: true });
                }
              }}
              onSelect={async (booking) => {
                if (!booking.id) return;
                setQrCheckinFromPicker(true);
                setSelectedBooking(booking);

                if (currentUser.id === booking.workerId) {
                  const workerProfile =
                    availableProfiles.find((p) => p.id === booking.workerId) ??
                    (selectedProfile?.id === booking.workerId ? selectedProfile : null) ??
                    (await getUserProfile(booking.workerId)) ??
                    currentUser;

                  setQrCheckinViewerRole('worker');
                  setSelectedProfile(workerProfile);
                  return;
                }

                let workerProfile =
                  availableProfiles.find((p) => p.id === booking.workerId) ??
                  (selectedProfile?.id === booking.workerId ? selectedProfile : null);

                if (!workerProfile) {
                  workerProfile = await getUserProfile(booking.workerId);
                }

                if (!workerProfile) {
                  errorToast(t('toast.tryAgain'), 'Worker profile could not be loaded for check-in.');
                  setSelectedBooking(null);
                  setQrCheckinFromPicker(false);
                  return;
                }

                setQrCheckinViewerRole('client');
                setSelectedProfile(workerProfile);
              }}
            />
          );
        }

        return (
          <QRCheckin
            profile={selectedProfile}
            bookingId={selectedBooking.id ?? ''}
            type="start"
            viewerRole={qrCheckinViewerRole}
            viewerUserId={currentUser.id}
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
              await clientVerifiedStartWorkflow({
                bookingId: selectedBooking.id ?? '',
                clientId: currentUser.id,
                checkInData,
              });
              const refreshedBooking = await fetchBooking(selectedBooking.id ?? '');
              if (refreshedBooking) {
                setSelectedBooking(refreshedBooking);
              }
              // Don't navigate away here — QRCheckin shows a persistent "work
              // started" confirmation; its Done button (onBack) closes the screen.
            }}
            onBack={() => {
              if (qrCheckinFromPicker) {
                setSelectedBooking(null);
                setSelectedProfile(null);
                setQrCheckinFromPicker(false);
                return;
              }
              goBack();
            }}
          />
        );
      }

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
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <LogoBadge size={36} className="shrink-0" />
                    <div className="min-w-0">
                      <h2 className="font-brand text-xl font-extrabold leading-tight text-i0">
                        Notifications
                      </h2>
                      <p className="mt-0.5 truncate font-body text-sm text-i2">
                        {unreadCount === 0
                          ? 'You are all caught up.'
                          : `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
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
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-colors hover:bg-bg focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-wh">
                {groupedNotificationSections.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-8 py-20 text-center">
                    <Bell className="mb-4 h-8 w-8 text-d60" strokeWidth={1.75} aria-hidden />
                    <p className="font-brand text-lg font-bold text-i0">
                      {t('empty.notificationsTitle')}
                    </p>
                    <p className="mt-2 max-w-[16rem] font-body text-sm leading-relaxed text-i2">
                      {t('empty.notificationsDesc')}
                    </p>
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
              onRequirePremium={() => setShowUpgradeSheet(true)}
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

          {showPostSignInTour && currentUser && user?.uid ? (
            <PostSignInTour
              key="post-signin-tour"
              isOpen={showPostSignInTour}
              userId={user.uid}
              profile={currentUser}
              currentScreen={currentScreen}
              onClose={() => setShowPostSignInTour(false)}
              onNavigate={(screen: AppTourNavigateTarget) => {
                if (screen === 'qr-checkin') {
                  setSelectedBooking(null);
                  setSelectedProfile(null);
                  setQrCheckinFromPicker(true);
                }
                if (screen === 'trabaho-tracker') {
                  setSelectedBooking(null);
                  setSelectedProfile(null);
                  setTrackerClientProfile(null);
                  setTrackerFromPicker(true);
                }
                navigateTo(screen, { replace: true });
              }}
            />
          ) : null}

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
              presentation="overlay"
              onClose={() => setShowAuthModal(false)}
              onSignUpWithEmail={async (email, password, name) => {
                try {
                  await signUpWithEmail(email, password, name);
                  setShowAuthModal(false);
                  clearGuestState();
                } catch (error: unknown) {
                  throw error;
                }
              }}
              onLoginWithEmail={async (email, password) => {
                try {
                  await signInWithEmail(email, password);
                  setShowAuthModal(false);
                  clearGuestState();
                } catch (error: unknown) {
                  throw error;
                }
              }}
              onGoogleAuth={async () => {
                try {
                  await signInWithGoogle();
                  setShowAuthModal(false);
                  clearGuestState();
                } catch (error: unknown) {
                  throw error;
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

      <PostTypeSheet
        isOpen={showPostSheet}
        onClose={() => setShowPostSheet(false)}
        onPostJob={() => navigateTo('post-job')}
        onOfferSkill={() => navigateTo('skill-offer-wizard')}
        onUrgent={() => {
          const caps = resolveCapabilities(getTierOverride() ?? resolveActiveTier(currentUser));
          if (caps.emergencyBroadcast) navigateTo('pasabog-broadcast');
          else setShowUpgradeSheet(true);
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
  const {
    user,
    loading,
    profile,
    refreshProfile,
    profileWizardOpen,
    closeProfileSetupWizard,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
  } = useAuth();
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

  const [browseAsGuest, setBrowseAsGuest] = useState(() => {
    try {
      return sessionStorage.getItem('bayani_browse_as_guest') === '1';
    } catch {
      return false;
    }
  });

  const [authGateMode, setAuthGateMode] = useState<'signup' | 'login'>('login');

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
      setBrowseAsGuest(false);
      try {
        sessionStorage.removeItem('bayani_post_signout_flow');
        sessionStorage.removeItem('bayani_browse_as_guest');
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
    setAuthGateMode('login');
    setBrowseAsGuest(false);
  }, []);

  const advancePostSignOutFromSplash = useCallback(() => {
    setPostSignOutPhase('welcome');
  }, []);

  const enterBrowseAsGuest = useCallback(() => {
    try {
      sessionStorage.setItem('bayani_browse_as_guest', '1');
    } catch {
      /* ignore */
    }
    setBrowseAsGuest(true);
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
    setAuthGateMode('login');
    setBrowseAsGuest(false);
    try {
      sessionStorage.removeItem('bayani_browse_as_guest');
    } catch {
      /* ignore */
    }
  };

  const handleSkipOnboarding = () => {
    markOnboardingSeen();
    setAuthGateMode('login');
    setBrowseAsGuest(false);
    try {
      sessionStorage.removeItem('bayani_browse_as_guest');
    } catch {
      /* ignore */
    }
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

    if (!browseAsGuest) {
      return (
        <React.Suspense fallback={<GlobalLoader />}>
          <AuthModal
            isOpen
            mode={authGateMode}
            presentation="fullscreen"
            onClose={() => {
              /* fullscreen gate stays until auth or browse */
            }}
            onBrowseAsGuest={enterBrowseAsGuest}
            onSwitchMode={() =>
              setAuthGateMode((prev) => (prev === 'signup' ? 'login' : 'signup'))
            }
            onSignUpWithEmail={async (email, password, name) => {
              await signUpWithEmail(email, password, name);
            }}
            onLoginWithEmail={async (email, password) => {
              await signInWithEmail(email, password);
            }}
            onGoogleAuth={async () => {
              await signInWithGoogle();
            }}
          />
        </React.Suspense>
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
