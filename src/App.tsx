import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X, MessageSquare, Briefcase, Clock, CheckCircle } from 'lucide-react';
import { InstallPWA } from './components/InstallPWA';
import { LocationPreviewModal } from './components/LocationPreviewModal';
import { PortfolioListModal } from './components/PortfolioListModal';
import { SchedulePickerModal } from './components/SchedulePickerModal';
import {
  BottomNavV2,
  CardStackViewV2,
  EmptyState,
  GridMapViewV2,
  SplashScreen,
} from './components/screens';

// React.lazy definitions for Code Splitting (Phase 3)
const AccessibilitySettings = React.lazy(() => import('./components/screens/AccessibilitySettings').then(m => ({ default: m.AccessibilitySettings })));
const AllJobsScreenWrapper = React.lazy(() => import('./components/screens/AllJobsScreenWrapper').then(m => ({ default: m.AllJobsScreenWrapper })));
const AuthModal = React.lazy(() => import('./components/screens/AuthModal'));
const BookingScreen = React.lazy(() => import('./components/screens/BookingScreen').then(m => ({ default: m.BookingScreen })));
const ChatInterfaceWrapperV2 = React.lazy(() => import('./components/screens/ChatInterfaceWrapper.v2').then(m => ({ default: m.ChatInterfaceWrapperV2 })));
const CommunityDashboardV2 = React.lazy(() => import('./components/screens/CommunityDashboard.v2').then(m => ({ default: m.CommunityDashboardV2 })));
const CompleteProfilePrompt = React.lazy(() => import('./components/screens/CompleteProfilePrompt').then(m => ({ default: m.CompleteProfilePrompt })));
const DailyLimitReached = React.lazy(() => import('./components/screens/DailyLimitReached').then(m => ({ default: m.DailyLimitReached })));
const EarningsScreenWrapper = React.lazy(() => import('./components/screens/EarningsScreenWrapper').then(m => ({ default: m.EarningsScreenWrapper })));
const EditJobScreenWrapper = React.lazy(() => import('./components/screens/EditJobScreenWrapper').then(m => ({ default: m.EditJobScreenWrapper })));
const GuestModePrompt = React.lazy(() => import('./components/screens/GuestModePrompt'));
const JobDetailScreenWrapper = React.lazy(() => import('./components/screens/JobDetailScreenWrapper').then(m => ({ default: m.JobDetailScreenWrapper })));
const JobInvitations = React.lazy(() => import('./components/screens/JobInvitations').then(m => ({ default: m.JobInvitations })));
const JobSelectionModal = React.lazy(() => import('./components/screens/JobSelectionModal').then(m => ({ default: m.JobSelectionModal })));
const ManageAvailabilityScreen = React.lazy(() => import('./components/screens/ManageAvailabilityScreen').then(m => ({ default: m.ManageAvailabilityScreen })));
const MatchesListWrapperV2 = React.lazy(() => import('./components/screens/MatchesListWrapper.v2').then(m => ({ default: m.MatchesListWrapperV2 })));
const MatchNotificationModal = React.lazy(() => import('./components/screens/MatchNotificationModal'));
const ModeSelector = React.lazy(() => import('./components/screens/ModeSelector').then(m => ({ default: m.ModeSelector })));
const OnboardingCarousel = React.lazy(() => import('./components/screens/OnboardingCarousel'));
const OnboardingLocation = React.lazy(() => import('./components/screens/OnboardingLocation').then(m => ({ default: m.OnboardingLocation })));
const OnboardingPurpose = React.lazy(() => import('./components/screens/OnboardingPurpose').then(m => ({ default: m.OnboardingPurpose })));
const OnboardingSkills = React.lazy(() => import('./components/screens/OnboardingSkills').then(m => ({ default: m.OnboardingSkills })));
const PasabogBroadcast = React.lazy(() => import('./components/screens/PasabogBroadcast').then(m => ({ default: m.PasabogBroadcast })));
const PastJobsScreen = React.lazy(() => import('./components/screens/PastJobsScreen').then(m => ({ default: m.PastJobsScreen })));
const PostJobScreen = React.lazy(() => import('./components/screens/PostJobScreen').then(m => ({ default: m.PostJobScreen })));
const SkillOfferingWizardScreen = React.lazy(() => import('./components/screens/SkillOfferingWizardScreen').then(m => ({ default: m.SkillOfferingWizardScreen })));
const SkillInterestInboxScreen = React.lazy(() => import('./components/screens/SkillInterestInboxScreen').then(m => ({ default: m.SkillInterestInboxScreen })));
const ServiceOfferingDetailScreen = React.lazy(() => import('./components/screens/ServiceOfferingDetailScreen').then(m => ({ default: m.ServiceOfferingDetailScreen })));
const WorkerJobDetailScreen = React.lazy(() => import('./components/screens/WorkerJobDetailScreen').then(m => ({ default: m.WorkerJobDetailScreen })));
const PricingPage = React.lazy(() => import('./components/screens/PricingPage').then(m => ({ default: m.PricingPage })));
const ProfileDetailModal = React.lazy(() => import('./components/screens/ProfileDetailModal').then(m => ({ default: m.ProfileDetailModal })));
const ProfileSetupDeferredBanner = React.lazy(() => import('./components/screens/ProfileSetupDeferredBanner').then(m => ({ default: m.ProfileSetupDeferredBanner })));
const ProfileSetupWizard = React.lazy(() => import('./components/screens/ProfileSetupWizard'));
const PublicUserProfileScreen = React.lazy(() => import('./components/screens/PublicUserProfileScreen').then(m => ({ default: m.PublicUserProfileScreen })));
const QRCheckin = React.lazy(() => import('./components/screens/QRCheckin').then(m => ({ default: m.QRCheckin })));
const ReviewPromptModal = React.lazy(() => import('./components/screens/ReviewPromptModal').then(m => ({ default: m.ReviewPromptModal })));
const RoleSelectionScreen = React.lazy(() => import('./components/screens/RoleSelectionScreen'));
const SeeWhoLikedYou = React.lazy(() => import('./components/screens/SeeWhoLikedYou').then(m => ({ default: m.SeeWhoLikedYou })));
const SettingsScreen = React.lazy(() => import('./components/screens/SettingsScreen').then(m => ({ default: m.SettingsScreen })));
const TrabahoTracker = React.lazy(() => import('./components/screens/TrabahoTracker').then(m => ({ default: m.TrabahoTracker })));
const TutorialOverlay = React.lazy(() => import('./components/screens/TutorialOverlay').then(m => ({ default: m.TutorialOverlay })));
const UnifiedProfile = React.lazy(() => import('./components/screens/UnifiedProfile').then(m => ({ default: m.UnifiedProfile })));
const VerificationFlow = React.lazy(() => import('./components/screens/VerificationFlow').then(m => ({ default: m.VerificationFlow })));
const VoiceInputUI = React.lazy(() => import('./components/screens/VoiceInputUI').then(m => ({ default: m.VoiceInputUI })));
const WorkerBookingRequestsScreen = React.lazy(() => import('./components/screens/WorkerBookingRequestsScreen').then(m => ({ default: m.WorkerBookingRequestsScreen })));

import { GlobalLoader, useErrorToast, useSuccessToast, useToast } from './components/ui';
import type { UserMode } from './components/screens/ModeToggle';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import { isProfileComplete, needsRoleSelection, isProfileActuallyComplete } from './lib/authGuards';
import { FEATURE_FLAGS } from './lib/featureFlags';
import { isBookingSyntheticLedgerId } from './lib/bookingEarnings';
import { effectiveOpenForWorkToday } from './lib/availabilityTodaySync';
import { pingWorkerChatForNewBooking } from './lib/bookingChatNotifications';
import {
  canUserActAsClientForBooking,
  createBooking,
  isBookableWorkerProfile,
  type BookingRecord,
} from './lib/bookingAPI';
import {
  clearGuestState,
  getRemainingSwipes,
  incrementProfileView,
  recordPromptShown,
} from './lib/guestMode';
import { applyToJob, createJobPosting, getJobApplication, getJobPosting } from './lib/jobAPI';
import { subscribeToNotifications, markNotificationAsRead, markAllNotificationsAsRead, InAppNotification } from './lib/notificationAPI';
import { cn } from './lib/utils';
import { createSkillOffering, updateSkillOffering, deleteSkillOffering, getSkillOfferingsForWorker, recordSkillOfferingInterest } from './lib/skillOfferingAPI';
import { formatSkillOfferingRate } from './lib/skillOfferingFormat';
import { calculateDistance, getMatchedProfileIds, getAlreadySeenIds } from './lib/matchingAlgorithm';
import { formatPublicDisplayName } from './lib/profileDisplayName';
import { fetchCandidates, getUserMatches, getUserLikes, recordSwipe } from './lib/matchingAPI';
import {
  getConversation,
  getOrCreateConversation,
  sendMessage,
  subscribeToConversationCount,
} from './lib/messagingAPI';
import { submitReview } from './lib/reviewAPI';
import type { AccountType, JobApplication, JobPosting, SkillOffering, UserProfile } from './types/matching';
import type { Message } from './types/messaging';
import { getUserProfile, updateUserProfile, updateUserRoleSelection } from './lib/userAPI';

type Screen =
  | 'splash'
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
  | 'service-offering-detail'
  | 'worker-job-detail';

// ✅ REVAMP 2026: New 5-tab navigation (Taglish)
type Tab = 'home' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

const SCREENS_WITH_NAV: Screen[] = [
  'grid-map',
  'card-stack',
  'matches-list',
  'user-profile',
  'accessibility-settings',
  'komunidad',
];

const screenToTabMap: Record<string, Tab> = {
  'grid-map': 'home',
  'komunidad': 'home',
  'card-stack': 'mapa',
  'matches-list': 'mensahe',
  'user-profile': 'profile',
  'accessibility-settings': 'profile',
};

interface AppProps {
  currentUser: UserProfile | null; // null for guest users
  availableProfiles?: UserProfile[]; // Profiles loaded from Firestore
}

function App({ currentUser }: AppProps) {
  // Guest mode check - allow browsing without authentication
  const isGuestUser = !currentUser;
  const { user: authUser } = useAuth();

  const devMockDeck =
    import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_PROFILES === 'true';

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
        try {
          console.log('📥 Loading profiles for guest user...');
          const [workers, employers] = await Promise.all([
            fetchCandidates('worker'),
            fetchCandidates('employer'),
          ]);
          const dedupe = new Set<string>();
          const profiles = [...workers, ...employers].filter((p) => {
            if (dedupe.has(p.id)) return false;
            dedupe.add(p.id);
            return true;
          });
          console.log('✅ Loaded profiles:', profiles.length);
          setFirestoreProfiles(profiles);
        } catch (error) {
          console.error('❌ Error loading profiles:', error);
        } finally {
          setLoadingProfiles(false);
        }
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
    '🎭 Profile source:',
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
        premiumTier="free"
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
    setAccountType(
      currentUser.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer',
    );
  }, [currentUser?.id, currentUser?.accountType]);



  // Full candidate list (swipe stack + lookups). Home/map hide passed & matched via excludedBrowseIds.
  const profiles = availableProfiles;

  const browseProfiles = useMemo(() => {
    if (isGuest || !currentUser?.id) return profiles;
    return profiles.filter((p) => !excludedBrowseIds.has(p.id));
  }, [profiles, isGuest, currentUser?.id, excludedBrowseIds]);

  const browseProfileById = useMemo(
    () => Object.fromEntries(browseProfiles.map((p) => [p.id, p] as const)),
    [browseProfiles],
  );

  const mutualMatchIds = useMemo(() => {
    if (!currentUser?.id || currentUser.id === 'guest') return new Set<string>();
    return new Set(getMatchedProfileIds(contextMatches, currentUser.id));
  }, [contextMatches, currentUser?.id]);

  const browseIdsSyncKey = useMemo(() => browseProfiles.map((p) => p.id).join(','), [browseProfiles]);

  useEffect(() => {
    if (isLoadingStack) return;
    syncBrowseStack(browseProfiles.map((p) => p.id));
  }, [browseIdsSyncKey, syncBrowseStack, browseProfiles, isLoadingStack]);

  const profileSourceLabel =
    import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_PROFILES === 'true'
      ? 'dev-mock-deck'
      : 'firestore';

  console.log(
    '📊 Using profiles:',
    profiles.length,
    'browse:',
    browseProfiles.length,
    '(',
    profileSourceLabel,
    ')',
  );

  const [currentScreen, setCurrentScreen] = useState<Screen>(
    isGuest ? 'grid-map' : 'grid-map',
  );
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [skillOfferingEdit, setSkillOfferingEdit] = useState<SkillOffering | null>(null);
  const [offeringsRefreshTick, setOfferingsRefreshTick] = useState(0);
  const [selectedSkillOffering, setSelectedSkillOffering] = useState<SkillOffering | null>(null);
  const [selectedSkillOfferingInterest, setSelectedSkillOfferingInterest] = useState<number>(0);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [selectedBookingEmployerName, setSelectedBookingEmployerName] = useState<string>('Employer');
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const screenHistoryRef = useRef<Screen[]>([]);

  const clearScreenHistory = useCallback(() => {
    screenHistoryRef.current = [];
  }, []);

  const navigateTo = useCallback((next: Screen, options?: { replace?: boolean }) => {
    setCurrentScreen((prev) => {
      if (!options?.replace) {
        screenHistoryRef.current.push(prev);
      }
      return next;
    });
  }, []);

  const goBack = useCallback(() => {
    const prev = screenHistoryRef.current.pop();
    if (prev !== undefined) {
      setCurrentScreen(prev);
    } else {
      setCurrentScreen('grid-map');
    }
  }, []);

  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;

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

  const [activeTab, setActiveTab] = useState<Tab>('home');

  // Watcher effect: Auto-redirect on Profile Setup Completion from EditProfileModal
  useEffect(() => {
    if (!currentUser || isGuest) return;

    if (currentUser.profileSetupDeferred === true && isProfileActuallyComplete(currentUser)) {
      const completeProfile = async () => {
        try {
          console.log('🔄 Profile actually complete! Updating profileSetupDeferred to false...');
          await updateUserProfile(currentUser.id, { profileSetupDeferred: false });
          await refreshProfile?.();
          setCurrentScreen('grid-map');
          setActiveTab('home');
          successToast(
            'Kumpleto na ang Profile!',
            'Maligayang pagdating! Pwede mo nang magamit ang lahat ng features ng BayaniHire.',
          );
        } catch (error) {
          console.error('Error completing profile setup deferred:', error);
          errorToast('Hindi ma-update ang profile', 'Subukan muli.');
        }
      };
      void completeProfile();
    }
  }, [currentUser, isGuest, refreshProfile, successToast, errorToast]);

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

  const handleNavNavigate = useCallback((tab: Tab) => {
    setActiveTab(tab);
    if (tab === 'home') {
      clearScreenHistory();
      setCurrentScreen('grid-map');
    } else if (tab === 'mapa') {
      clearScreenHistory();
      setCurrentScreen('card-stack');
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
      clearScreenHistory();
      setCurrentScreen('matches-list');
    } else if (tab === 'profile') {
      if (isGuest) {
        setGuestPromptTrigger('view-profile');
        setShowGuestPrompt(true);
        recordPromptShown();
        return;
      }
      clearScreenHistory();
      setCurrentScreen('user-profile');
    }
  }, [isGuest, isBrowseOnly, clearScreenHistory, handleBottomCenterMagPost, handleGuestMessage, handleGuestViewProfile]);

  const [showProfileDetail, setShowProfileDetail] = useState(false);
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

  // Real-time Notifications state and listeners
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const notificationsLoadedRef = useRef(false);
  const prevNotificationsRef = useRef<InAppNotification[]>([]);

  useEffect(() => {
    if (!currentUser?.id) {
      setNotifications([]);
      notificationsLoadedRef.current = false;
      prevNotificationsRef.current = [];
      return;
    }

    const unsubscribe = subscribeToNotifications(currentUser.id, (list) => {
      if (notificationsLoadedRef.current) {
        // Find any new unread notifications that were not present in previous list
        const prevIds = new Set(prevNotificationsRef.current.map((n) => n.id));
        const newUnread = list.filter((n) => !n.isRead && !prevIds.has(n.id));

        if (newUnread.length > 0) {
          // Trigger toast for the first new notification
          const newest = newUnread[0];
          showToast({
            type: 'info',
            title: newest.title,
            message: newest.body,
            duration: 6000,
          });
        }
      } else {
        notificationsLoadedRef.current = true;
      }
      prevNotificationsRef.current = list;
      setNotifications(list);
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser?.id]);

  // Listen to CustomEvent for opening notifications drawer
  useEffect(() => {
    const handleOpen = () => setShowNotificationsDrawer(true);
    window.addEventListener('open-notifications', handleOpen);
    return () => window.removeEventListener('open-notifications', handleOpen);
  }, []);

  const handleNotificationClick = async (notification: InAppNotification) => {
    setShowNotificationsDrawer(false);

    try {
      await markNotificationAsRead(notification.id);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }

    if (notification.type === 'message') {
      const { conversationId, senderId } = notification.metadata;
      if (conversationId && senderId) {
        setSelectedConversationId(conversationId);
        setSelectedOtherUserId(senderId);
        navigateTo('chat');
      }
    } else if (notification.type === 'application_update') {
      const { applicationId } = notification.metadata;
      if (applicationId) {
        try {
          const app = await getJobApplication(applicationId);
          if (app) {
            setSelectedApplication(app);
            setSelectedBooking(null);
            navigateTo('worker-job-detail');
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
    } else if (notification.type === 'worker_interest') {
      navigateTo('skill-interest-inbox');
    }
  };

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
      setCurrentScreen('grid-map');
      setShowCompleteProfilePrompt(true);
    }
  }, [isBrowseOnly, currentScreen]);

  useEffect(() => {
    if (
      (currentScreen === 'job-detail' || currentScreen === 'edit-job') &&
      !selectedJobId
    ) {
      goBack();
    }
  }, [currentScreen, selectedJobId, goBack]);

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

  // Location sharing modal state
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Portfolio list modal state
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);

  // Schedule picker modal state
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  /** Mga Trabaho → open earnings scrolled to completed booking ledger row */
  const [earningsHighlightBookingId, setEarningsHighlightBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (currentScreen !== 'earnings') setEarningsHighlightBookingId(null);
  }, [currentScreen]);

  // Handler for sharing location in chat
  const handleShareLocation = async (latitude: number, longitude: number, address: string) => {
    if (!currentUser || !selectedConversationId || !selectedOtherUserId) {
      console.error('Missing required data for sharing location');
      return;
    }

    try {
      const locationMessage = `📍 ${address}`;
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
      errorToast('Hindi maibahagi', 'Subukan muli ang pag-share ng lokasyon.');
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
              setCurrentScreen('grid-map');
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
            onComplete={() => setCurrentScreen('grid-map')}
            onSkip={() => setCurrentScreen('grid-map')}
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
                onRequireCompleteProfile={() => setShowCompleteProfilePrompt(true)}
                allowJobApply={
                  Boolean(
                    currentUser &&
                      !isBrowseOnly &&
                      !isGuest &&
                      accountType === 'freelancer',
                  )
                }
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
                    navigateTo('worker-detail');
                  }
                }}
                onNavigateToMatches={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  clearScreenHistory();
                  setCurrentScreen('matches-list');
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
                      await sendMessage(conversationId, currentUser.id, otherUserId, firstMessage.trim());
                    }
                    setSelectedConversationId(conversationId);
                    setSelectedOtherUserId(otherUserId);
                    navigateTo('chat');
                  } catch (error) {
                    console.error('Error opening chat:', error);
                    errorToast('Hindi mabuksan ang chat', 'Subukan muli.');
                  }
                }}
                onUpgrade={() => setCurrentScreen('pricing')}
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
              onApply={async (jobId) => {
                if (isBrowseOnly) {
                  setShowCompleteProfilePrompt(true);
                  setShowJobSelectionModal(false);
                  setSelectedEmployer(null);
                  return;
                }
                if (!currentUser?.id) return;
                try {
                  await applyToJob(jobId, currentUser.id, 'Applied via BayaniHire swipe match.');
                  successToast('Application sent', 'The employer will see your application.');
                } catch (e) {
                  console.error(e);
                  const detail =
                    e instanceof Error && e.message
                      ? e.message
                      : 'Please try again in a moment.';
                  errorToast('Application failed', detail);
                } finally {
                  setShowJobSelectionModal(false);
                  setSelectedEmployer(null);
                }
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
                      navigateTo('chat');
                    }
                  }
                } catch (error) {
                  console.error('Error loading conversation:', error);
                  errorToast('Hindi mabuksan ang chat', 'Subukan muli.');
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
                    navigateTo('worker-detail');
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
            allowLegacyJobShortcuts={accountType === 'hiring-manager'}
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
                navigateTo('worker-detail');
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
            onCall={() => errorToast('Paparating na!', 'Ang tawag feature ay darating sa susunod na update.')}
            onStartJob={() => navigateTo('qr-checkin')}
          />
        ) : (
          <div className="absolute inset-0 bg-green flex items-center justify-center">
            <div className="text-center">
              <p className="text-[#7A6E63] font-body">Loading chat...</p>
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
                      currentUser.name || 'Client'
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
                navigateTo('chat');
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
                      currentUser.name || 'Client'
                    );
                  }
                } catch (interestErr) {
                  console.warn('Failed to record automatic skill interest:', interestErr);
                }

                navigateTo('booking');
              } catch (err) {
                console.error('Auto-swipe & booking redirect failed:', err);
              }
            }}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail');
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
                navigateTo('chat');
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
                navigateTo('chat');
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
                successToast('Naipadala na', 'Magre-respond ang manggagawa sa iyong kahilingan.');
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
        return (
          <JobInvitations
            invitations={[]} // Mock empty for now
            onBack={goBack}
            onAccept={(id) => {
              console.log('Accepted invitation:', id);
            }}
            onDecline={(id) => {
              console.log('Declined invitation:', id);
            }}
            onViewDetails={(id) => {
              console.log('View invitation details:', id);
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
            jobs={[]} // Mock empty for now
            onBack={goBack}
            onViewDetails={(jobId) => {
              console.log('View job details:', jobId);
            }}
            onContactClient={(clientId) => {
              console.log('Contact client:', clientId);
              navigateTo('chat');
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
                errorToast('Walang user', 'Mag-sign in ulit at subukan.');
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
                successToast('Nai-post na ang trabaho', 'Nasa My Jobs mo na — active hanggang mag-expire.');
                clearScreenHistory();
                setCurrentScreen('user-profile');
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
                navigateTo('chat');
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
              navigateTo('edit-job');
            }}
            onViewApplicantProfile={async (freelancerId) => {
              try {
                const p = await getUserProfile(freelancerId);
                if (p) {
                  setSelectedProfile(p);
                  navigateTo('worker-detail');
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
                navigateTo('chat');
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
                navigateTo('chat');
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
        return (
          <EditJobScreenWrapper
            jobId={selectedJobId}
            onBack={goBack}
          />
        );

      case 'all-jobs':
        return (
          <AllJobsScreenWrapper
            onBack={goBack}
            onPostJob={() => navigateTo('post-job')}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail');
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
              onUpgrade={() => setCurrentScreen('pricing')}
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
                  navigateTo('worker-detail');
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
              base.createdAt instanceof Date ? base.createdAt : new Date(base.createdAt ?? Date.now()),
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
                  navigateTo('worker-job-detail');
                }}
                onViewApplicationDetail={(app) => {
                  setSelectedApplication(app);
                  setSelectedBooking(null);
                  navigateTo('worker-job-detail');
                }}
                onViewJob={(jobId) => {
                  setSelectedJobId(jobId);
                  navigateTo('job-detail');
                }}
                onViewAllJobs={() => navigateTo('all-jobs')}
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
                      targetProfile.accountType === 'hiring-manager' ? 'hiring-manager' : 'freelancer',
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
                    navigateTo('chat');
                  } catch (err) {
                    console.error('Open chat failed:', err);
                  }
                }}
                onOpenExistingChat={(conversationId, otherUserId) => {
                  setSelectedConversationId(conversationId);
                  setSelectedOtherUserId(otherUserId);
                  navigateTo('chat');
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
            onUpgrade={() => setCurrentScreen('pricing')}
            onKeepSwiping={() => setCurrentScreen('card-stack')}
          />
        );

      case 'see-who-liked':
        return (
          <SeeWhoLikedYou
            likeCount={12}
            blurredPhotos={Array(12).fill('https://picsum.photos/300/400?random=40')}
            onUpgrade={() => setCurrentScreen('pricing')}
          />
        );

      case 'pricing':
        return (
          <PricingPage
            onSelectPlan={(plan, period) => {
              console.log('Selected:', plan, period);
              setCurrentScreen('card-stack');
            }}
            onClose={() => setCurrentScreen('card-stack')}
          />
        );

      case 'voice-input':
        return (
          <VoiceInputUI
            onTranscript={(text) => console.log('Voice:', text)}
            onClose={() => setCurrentScreen('card-stack')}
            language="en"
          />
        );

      case 'accessibility-settings':
        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center">
              <button
                onClick={goBack}
                className="text-[#16A696] font-medium"
              >
                ← Back
              </button>
            </div>
            <AccessibilitySettings />
          </div>
        );

      case 'settings':
        return (
          <SettingsScreen
            onClose={goBack}
          />
        );

      case 'pasabog-broadcast':
        return (
          <PasabogBroadcast
            currentUser={currentUser}
            onClose={goBack}
            onBroadcastComplete={(broadcastId) => {
              console.log('Broadcast complete:', broadcastId);
              clearScreenHistory();
              setCurrentScreen('matches-list');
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
        return selectedProfile ? (
          <QRCheckin
            profile={selectedProfile}
            jobId={`demo-job-${Date.now()}`}
            appointmentId={`demo-appointment-${Date.now()}`}
            type="start"
            expectedLocation={selectedProfile.location}
            onSuccess={(checkInData) => {
              console.log('QR check-in successful:', checkInData);
              navigateTo('trabaho-tracker');
            }}
            onBack={goBack}
          />
        ) : (
          <div>No profile selected</div>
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
              setOfferingsRefreshTick(prev => prev + 1);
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
                  }
                );
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherUserId);
                navigateTo('chat');
              } catch (e) {
                console.error(e);
              }
            }}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              navigateTo('job-detail');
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
    <div className="relative min-h-screen bg-gray-50">
      {isBrowseOnly && currentUser && (
        <ProfileSetupDeferredBanner onPress={() => openProfileSetupWizard()} />
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <React.Suspense fallback={<GlobalLoader />}>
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
        {showNotificationsDrawer && currentUser && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotificationsDrawer(false)}
              className="fixed inset-0 bg-black z-[100] cursor-pointer"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed inset-y-0 right-0 w-full max-w-[400px] bg-wh shadow-2xl border-l border-line z-[101] flex flex-col h-screen"
            >
              {/* Header */}
              <div className="px-5 pt-[52px] pb-4 border-b border-line flex items-center justify-between shrink-0 bg-bg">
                <div>
                  <h2 className="font-brand font-black text-xl text-i0 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-d60" />
                    Notifications
                  </h2>
                  <p className="font-body text-xs text-i2 mt-0.5">
                    {notifications.filter(n => !n.isRead).length} unread notifications
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {notifications.some(n => !n.isRead) && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead(currentUser.id, notifications)}
                      className="font-body text-xs font-semibold text-d60 hover:text-d70 bg-d5 border border-d20 px-3 py-1.5 rounded-full transition-all active:scale-95 cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNotificationsDrawer(false)}
                    className="w-9 h-9 rounded-full border border-line flex items-center justify-center bg-wh hover:bg-d5 transition-colors cursor-pointer text-i1"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Notification List */}
              <div className="flex-1 overflow-y-auto divide-y divide-line/60 bg-wh">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full px-6 text-center py-20">
                    <div className="w-16 h-16 bg-bg border border-line rounded-full flex items-center justify-center mb-4 text-i3">
                      <Bell className="w-8 h-8" />
                    </div>
                    <h3 className="font-brand font-bold text-base text-i0 mb-1">
                      No notifications yet
                    </h3>
                    <p className="font-body text-sm text-i2 leading-relaxed max-w-[260px]">
                      We will notify you here when you receive new messages or updates on jobs.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => {
                    let iconNode = <Bell className="w-5 h-5 text-i2" />;
                    let iconBg = 'bg-bg border border-line';
                    
                    if (notification.type === 'message') {
                      iconNode = <MessageSquare className="w-5 h-5 text-d60" />;
                      iconBg = 'bg-d5 border border-d20';
                    } else if (notification.type === 'application_update') {
                      const isAccepted = notification.title.toLowerCase().includes('accept');
                      iconNode = isAccepted ? (
                        <CheckCircle className="w-5 h-5 text-pos" />
                      ) : (
                        <Briefcase className="w-5 h-5 text-a50" />
                      );
                      iconBg = isAccepted ? 'bg-pos/10 border border-pos/20' : 'bg-a5/80 border border-a50/20';
                    } else if (notification.type === 'worker_interest') {
                      iconNode = <Briefcase className="w-5 h-5 text-d60" />;
                      iconBg = 'bg-d5 border border-d20';
                    }

                    const timeAgo = () => {
                      const diffMs = Date.now() - new Date(notification.createdAt).getTime();
                      const diffMins = Math.floor(diffMs / 60000);
                      const diffHrs = Math.floor(diffMins / 60);
                      const diffDays = Math.floor(diffHrs / 24);

                      if (diffMins < 1) return 'Just now';
                      if (diffMins < 60) return `${diffMins}m ago`;
                      if (diffHrs < 24) return `${diffHrs}h ago`;
                      return `${diffDays}d ago`;
                    };

                    return (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => handleNotificationClick(notification)}
                        className={cn(
                          'w-full flex items-start gap-4 px-5 py-4 text-left transition-colors relative cursor-pointer',
                          notification.isRead ? 'bg-white hover:bg-bg/40' : 'bg-d5/20 hover:bg-d5/45'
                        )}
                      >
                        {!notification.isRead && (
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-d60" />
                        )}

                        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm', iconBg)}>
                          {iconNode}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className={cn('font-brand text-sm leading-tight truncate', !notification.isRead ? 'font-bold text-i0' : 'font-semibold text-i1')}>
                              {notification.title}
                            </h4>
                            <span className="font-body text-[10px] text-i3 shrink-0 mt-0.5 tabular-nums flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {timeAgo()}
                            </span>
                          </div>
                          <p className="font-body text-xs text-i2 mt-1 leading-normal">
                            {notification.body}
                          </p>
                        </div>
                      </button>
                    );
                  })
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
            allowJobApply={
              Boolean(
                currentUser &&
                  !isBrowseOnly &&
                  !isGuest &&
                  accountType === 'freelancer',
              )
            }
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
              successToast('Na-unmatch', `Na-unmatch ka na kay ${selectedProfile.name}.`);
            }}
          />
        )}

        {showMatchNotification && selectedProfile && (
          <MatchNotificationModal
            key="match-notification"
            yourPhoto={currentUser.photoURL || ''}
            yourName={currentUser.name || 'Ikaw'}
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
                navigateTo('chat');
              } catch (err) {
                console.error('Match modal: open chat failed:', err);
                // Fallback — navigate to chat screen without pre-send
                navigateTo('chat');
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
              availableProfiles.find((p) => p.id === selectedOtherUserId)?.availabilityCalendar || {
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

                const scheduleMessage = `📅 Work Scheduled\n\nDate: ${new Date(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}\nTime: ${timeSlot.startTime} - ${timeSlot.endTime}\nLocation: ${location}${notes ? `\n\nNotes: ${notes}` : ''}`;

                await sendMessage(
                  selectedConversationId,
                  currentUser.id,
                  selectedOtherUserId,
                  scheduleMessage,
                );

                console.log('✅ Schedule shared successfully');
              } catch (error) {
                console.error('❌ Error sharing schedule:', error);
                errorToast('Hindi maibahagi', 'Subukan muli ang pag-share ng schedule.');
              }
            }}
          />
        )}
      </AnimatePresence>
     </React.Suspense>

      <InstallPWA />
    </div>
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
        message:
          'Pumili ng Worker o Hiring, o gumawa ng hiwalay na account para sa kabila.',
        duration: 7000,
      });
      return;
    }
    try {
      await updateUserRoleSelection(user.uid, role);
      await refreshProfile();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Hindi na-save ang role. Subukan ulit.';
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
      title: 'Basic info setup completed!',
      message:
        'Welcome sa BayaniHire! Kumpleto na ang basic info mo. Upang makakuha ng tiwala at maximum visibility, i-add ang iyong portfolio, certifications, at i-verify ang iyong account sa Profile tab.',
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
    return <App currentUser={profile} />;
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
        <OnboardingCarousel
          onComplete={handleOnboardingFinish}
          onSkip={handleSkipOnboarding}
        />
      );
    }

    return <App currentUser={null} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
        <p className="text-white font-semibold">Routing...</p>
      </div>
    </div>
  );
}

export default AppWithAuth;
