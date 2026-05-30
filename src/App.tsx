import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InstallPWA } from './components/InstallPWA';
import { LocationPreviewModal } from './components/LocationPreviewModal';
import { PortfolioListModal } from './components/PortfolioListModal';
import { SchedulePickerModal } from './components/SchedulePickerModal';
import {
  AccessibilitySettings,
  AllJobsScreenWrapper,
  AuthModal,
  BookingScreen,
  BottomNavV2,
  CardStackViewV2,
  ChatInterfaceWrapperV2,
  CommunityDashboardV2,
  CompleteProfilePrompt,
  DailyLimitReached,
  EarningsScreenWrapper,
  EditJobScreenWrapper,
  EmptyState,
  GridMapViewV2,
  GuestModePrompt,
  JobDetailScreenWrapper,
  JobInvitations,
  JobSelectionModal,
  ManageAvailabilityScreen,
  MatchesListWrapperV2,
  MatchNotificationModal,
  ModeSelector,
  OnboardingCarousel,
  OnboardingLocation,
  OnboardingPurpose,
  OnboardingSkills,
  PasabogBroadcast,
  PastJobsScreen,
  PostJobScreen,
  SkillOfferingWizardScreen,
  SkillInterestInboxScreen,
  PricingPage,
  ProfileDetailModal,
  ProfileSetupDeferredBanner,
  ProfileSetupWizard,
  PublicUserProfileScreen,
  QRCheckin,
  ReviewPromptModal,
  RoleSelectionScreen,
  SeeWhoLikedYou,
  SettingsScreen,
  SplashScreen,
  TrabahoTracker,
  TutorialOverlay,
  UnifiedProfile,
  VerificationFlow,
  VoiceInputUI,
} from './components/screens';
import { WorkerBookingRequestsScreen } from './components/screens/WorkerBookingRequestsScreen';
import { GlobalLoader, useErrorToast, useSuccessToast, useToast } from './components/ui';
import type { UserMode } from './components/screens/ModeToggle';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import { isProfileComplete, needsRoleSelection } from './lib/authGuards';
import { FEATURE_FLAGS } from './lib/featureFlags';
import { isBookingSyntheticLedgerId } from './lib/bookingEarnings';
import { effectiveOpenForWorkToday } from './lib/availabilityTodaySync';
import { pingWorkerChatForNewBooking } from './lib/bookingChatNotifications';
import {
  canUserActAsClientForBooking,
  createBooking,
  isBookableWorkerProfile,
} from './lib/bookingAPI';
import {
  clearGuestState,
  getRemainingSwipes,
  incrementProfileView,
  recordPromptShown,
} from './lib/guestMode';
import { applyToJob, createJobPosting } from './lib/jobAPI';
import { createSkillOffering, updateSkillOffering } from './lib/skillOfferingAPI';
import { formatSkillOfferingRate } from './lib/skillOfferingFormat';
import { calculateDistance, getMatchedProfileIds, getAlreadySeenIds } from './lib/matchingAlgorithm';
import { formatPublicDisplayName } from './lib/profileDisplayName';
import { fetchCandidates, getUserMatches, getUserLikes } from './lib/matchingAPI';
import {
  getConversation,
  getOrCreateConversation,
  sendMessage,
  subscribeToConversationCount,
} from './lib/messagingAPI';
import { submitReview } from './lib/reviewAPI';
import { MOCK_USER_PROFILES } from './MockData';
import type { AccountType, JobPosting, SkillOffering, UserProfile } from './types/matching';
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
  | 'all-jobs';

// ✅ REVAMP 2026: New 5-tab navigation (Taglish)
type Tab = 'home' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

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
    if (devMockDeck) return Object.values(MOCK_USER_PROFILES);
    if (loadingProfiles) return [];
    return firestoreProfiles;
  }, [devMockDeck, loadingProfiles, firestoreProfiles]);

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
      alert('Failed to share location. Please try again.');
    }
  };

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
                    setProfileDetailBrowseRole(
                      profile.accountType === 'hiring-manager' || profile.type === 'client'
                        ? 'hiring-manager'
                        : 'freelancer',
                    );
                    setSelectedProfile(profile);
                    setShowProfileDetail(true);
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
                onOpenChat={async (otherUserId) => {
                  if (isGuest) {
                    handleGuestMessage();
                    return;
                  }
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }

                  // Create or get conversation and open chat directly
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
                    setSelectedConversationId(conversationId);
                    setSelectedOtherUserId(otherUserId);
                    navigateTo('chat');
                  } catch (error) {
                    console.error('Error opening chat:', error);
                    alert('Failed to open chat. Please try again.');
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
              />

              <BottomNavV2
                centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
                active="mapa"
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'home') {
                    clearScreenHistory();
                    setCurrentScreen('grid-map');
                  } else if (tab === 'mag-post') {
                    handleBottomCenterMagPost();
                  } else if (tab === 'mensahe') {
                    // Guest mode check: prompt to sign up when accessing messages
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
                    // Guest mode check: prompt to sign up when accessing profile
                    if (isGuest) {
                      setGuestPromptTrigger('view-profile');
                      setShowGuestPrompt(true);
                      recordPromptShown();
                      return;
                    }
                    clearScreenHistory();
                    setCurrentScreen('user-profile');
                  }
                }}
                messageCount={conversationCount}
                mensaheDisabled={blockMensaheWhilePeeking}
                onMensaheBlocked={() =>
                  errorToast(
                    'Mag-match muna',
                    'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                  )
                }
              />

              {/* Floating Action Button for Pasabog Broadcast */}
              <button
                onClick={() => {
                  if (isBrowseOnly) {
                    setShowCompleteProfilePrompt(true);
                    return;
                  }
                  navigateTo('pasabog-broadcast');
                }}
                className="absolute bottom-24 right-5 w-14 h-14 bg-gradient-to-br from-a50 to-a60 rounded-full shadow-[0_4px_20px_rgba(229,77,13,0.4)] flex items-center justify-center z-40 hover:scale-105 active:scale-95 transition-transform"
                aria-label="Broadcast Job"
              >
                <svg
                  className="w-7 h-7 text-wh"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
              </button>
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
                  alert('Failed to open chat. Please try again.');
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
            <BottomNavV2
              centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
              active="mensahe"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'home') {
                  clearScreenHistory();
                  setCurrentScreen('grid-map');
                } else if (tab === 'mapa') {
                  clearScreenHistory();
                  setCurrentScreen('card-stack');
                } else if (tab === 'mag-post') {
                  handleBottomCenterMagPost();
                } else if (tab === 'profile') {
                  // Guest mode check: prompt to sign up when accessing profile
                  if (isGuest) {
                    setGuestPromptTrigger('view-profile');
                    setShowGuestPrompt(true);
                    recordPromptShown();
                    return;
                  }
                  clearScreenHistory();
                  setCurrentScreen('user-profile');
                }
              }}
              messageCount={conversationCount}
              mensaheDisabled={blockMensaheWhilePeeking}
              onMensaheBlocked={() =>
                errorToast(
                  'Mag-match muna',
                  'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                )
              }
            />
          </div>
        );

      case 'chat':
        return selectedConversationId && selectedOtherUserId ? (
          <ChatInterfaceWrapperV2
            conversationId={selectedConversationId}
            otherUserId={selectedOtherUserId}
            allowLegacyJobShortcuts={accountType === 'hiring-manager'}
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
            onSchedule={
              accountType === 'hiring-manager' ? () => setIsScheduleModalOpen(true) : undefined
            }
            onShareLocation={() => {
              setIsLocationModalOpen(true);
            }}
            onCall={() => alert('☎️ Calling feature coming soon')}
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
              if (!profilePeekIsMatch) {
                errorToast('Mag-match muna', 'Kailangan mag-swipe pareho toward bago mag-mensahe.');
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
                setSelectedConversationId(conversationId);
                setSelectedOtherUserId(otherId);
                navigateTo('chat');
              } catch (err) {
                console.error('Open chat failed:', err);
              }
            }}
            onBook={() => {
              if (isGuest) {
                handleGuestBooking();
                return;
              }
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              if (!profilePeekIsMatch) {
                errorToast(
                  'Mag-match muna',
                  'Parehong mag-swipe toward sa Swipe tab bago mag-book o mag-apply.',
                );
                return;
              }
              if (
                !currentUser ||
                !canUserActAsClientForBooking(currentUser) ||
                !isBookableWorkerProfile(selectedProfile)
              ) {
                errorToast(
                  'Booking not available',
                  'Employers lamang ang puwedeng mag-book ng worker.',
                );
                return;
              }
              navigateTo('booking');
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
            <BottomNavV2
              centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
              active="home"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'mapa') {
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
              }}
              messageCount={conversationCount}
              mensaheDisabled={blockMensaheWhilePeeking}
              onMensaheBlocked={() =>
                errorToast(
                  'Mag-match muna',
                  'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                )
              }
            />
          </div>
        );

      case 'grid-map':
        // Discoverable markers from browse stack (Firestore; dev mock deck only under VITE dev flags)
        const userLat = 10.3157; // Lahug, Cebu City
        const userLng = 123.8854;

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
              userLocation={{ lat: userLat, lng: userLng }}
            />
            <BottomNavV2
              centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
              active="home"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'mapa') {
                  clearScreenHistory();
                  setCurrentScreen('card-stack');
                } else if (tab === 'mag-post') {
                  handleBottomCenterMagPost();
                } else if (tab === 'mensahe') {
                  // Guest mode check: prompt to sign up when accessing messages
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
                  // Guest mode check: prompt to sign up when accessing profile
                  if (isGuest) {
                    setGuestPromptTrigger('view-profile');
                    setShowGuestPrompt(true);
                    recordPromptShown();
                    return;
                  }
                  clearScreenHistory();
                  setCurrentScreen('user-profile');
                }
              }}
              messageCount={conversationCount}
              mensaheDisabled={blockMensaheWhilePeeking}
              onMensaheBlocked={() =>
                errorToast(
                  'Mag-match muna',
                  'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                )
              }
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
                refreshProfile={refreshProfile}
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
              <BottomNavV2
                centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
                active="profile"
                onNavigate={(tab) => {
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
                  }
                }}
                messageCount={conversationCount}
                mensaheDisabled={blockMensaheWhilePeeking}
                onMensaheBlocked={() =>
                  errorToast(
                    'Mag-match muna',
                    'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                  )
                }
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
            <BottomNavV2
              centerMode={isGuest || accountType === 'hiring-manager' ? 'hirer' : 'worker'}
              active="profile"
              onNavigate={(tab) => {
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
                }
              }}
              messageCount={conversationCount}
              mensaheDisabled={blockMensaheWhilePeeking}
              onMensaheBlocked={() =>
                errorToast(
                  'Mag-match muna',
                  'Kailangan mag-swipe pareho toward bago buksan ang Mensahe.',
                )
              }
            />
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
          {renderScreen()}
        </motion.div>
      </AnimatePresence>

      {/* Modals */}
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
              alert(`You have unmatched with ${selectedProfile.name}`);
            }}
          />
        )}

        {showMatchNotification && selectedProfile && (
          <MatchNotificationModal
            key="match-notification"
            yourPhoto={currentUser.photoURL || ''}
            matchedUserPhoto={selectedProfile.photoURL || ''}
            matchedUserName={selectedProfile.name}
            onSendMessage={() => {
              setShowMatchNotification(false);
              if (isBrowseOnly) {
                setShowCompleteProfilePrompt(true);
                return;
              }
              setCurrentScreen('chat');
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
                alert('Failed to share schedule. Please try again.');
              }
            }}
          />
        )}
      </AnimatePresence>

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
      title: 'Tapos na ang profile!',
      message:
        'Welcome sa BayaniHire — puwede mo nang lubos na gamitin ang mapa, swipe, pag-post, at iba pa.',
      duration: 8000,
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

  if (user && profile && (!isProfileComplete(profile) || profileWizardOpen)) {
    return (
      <ProfileSetupWizard
        accountType={wizardAccountType(profile)}
        userId={user.uid}
        initialName={user.displayName || profile.name || ''}
        initialEmail={user.email || ''}
        initialPhotoURL={user.photoURL || profile.photoURL || ''}
        onComplete={handleProfileSetupComplete}
        onDeferSetup={handleProfileSetupDefer}
      />
    );
  }

  if (user && profile && isProfileComplete(profile)) {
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
