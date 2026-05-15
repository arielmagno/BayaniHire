import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { InstallPWA } from './components/InstallPWA';
import { LocationPreviewModal } from './components/LocationPreviewModal';
import { PortfolioListModal } from './components/PortfolioListModal';
import { SchedulePickerModal } from './components/SchedulePickerModal';
import {
  AccessibilitySettings,
  AllJobsScreenWrapper,
  AuthModal,
  AvailabilityCalendar,
  BookingScreen,
  BottomNavV2,
  CardStackViewV2,
  ChatInterfaceWrapperV2,
  CommunityDashboardV2,
  DailyLimitReached,
  EarningsScreen,
  EditJobScreenWrapper,
  EmptyState,
  GridMapViewV2,
  GuestModePrompt,
  JobDetailScreenWrapper,
  JobInvitations,
  JobSelectionModal,
  MatchesListWrapperV2,
  MatchNotificationModal,
  ModeSelector,
  OnboardingLocation,
  OnboardingPurpose,
  OnboardingSkills,
  PasabogBroadcast,
  PastJobsScreen,
  PostJobScreen,
  PricingPage,
  ProfileDetailModal,
  ProfileSetupWizard,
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
  WorkerDetailV2,
} from './components/screens';
import type { UserMode } from './components/screens/ModeToggle';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import { isProfileComplete, needsRoleSelection } from './lib/authGuards';
import {
  clearGuestState,
  getRemainingSwipes,
  incrementProfileView,
  recordPromptShown,
} from './lib/guestMode';
import { createJobPosting } from './lib/jobAPI';
import { calculateDistance, getMatchedProfileIds } from './lib/matchingAlgorithm';
import { fetchCandidates, getUserMatches } from './lib/matchingAPI';
import {
  getConversation,
  getOrCreateConversation,
  sendMessage,
  subscribeToConversationCount,
} from './lib/messagingAPI';
import { submitReview } from './lib/reviewAPI';
import { MOCK_USER_PROFILES } from './MockData';
import { UserProfile } from './types/matching';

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
  | 'manage-availability'
  | 'job-invitations'
  | 'earnings'
  | 'past-jobs'
  | 'post-job'
  | 'edit-job'
  | 'job-detail'
  | 'all-jobs';

// ✅ REVAMP 2026: New 5-tab navigation (Taglish)
type Tab = 'tahanan' | 'mapa' | 'mag-post' | 'mensahe' | 'profile';

interface Match {
  id: string;
  name: string;
  photo: string;
  lastMessage?: string;
  unread: number;
  matchedAt: string;
  skills: string[];
  rating?: number;
  distance?: string;
  location: { lat: number; lng: number; address?: string };
  availability?: { availableNow: boolean };
}

interface AppProps {
  currentUser: UserProfile | null; // null for guest users
  availableProfiles?: UserProfile[]; // Profiles loaded from Firestore
}

function App({ currentUser }: AppProps) {
  // Guest mode check - allow browsing without authentication
  const isGuestUser = !currentUser;
  const { user: authUser } = useAuth();

  // Load profiles from Firestore
  const [firestoreProfiles, setFirestoreProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  useEffect(() => {
    const loadProfiles = async () => {
      // For guest users, load profiles without user-specific matching
      if (isGuestUser) {
        try {
          console.log('📥 Loading profiles for guest user...');
          const profiles = await fetchCandidates('worker');
          console.log('✅ Loaded profiles:', profiles.length);
          setFirestoreProfiles(profiles);
        } catch (error) {
          console.error('❌ Error loading profiles:', error);
        } finally {
          setLoadingProfiles(false);
        }
        return;
      }

      // For authenticated users, load profiles with matching logic
      try {
        console.log('📥 Loading profiles from Firestore...');
        const [profiles, matches] = await Promise.all([
          fetchCandidates('worker'),
          getUserMatches(currentUser!.id),
        ]);
        console.log('✅ Loaded profiles:', profiles.length);
        console.log('🤝 User matches:', matches.length);

        // Get IDs of matched users to exclude them
        const matchedUserIds = getMatchedProfileIds(matches, currentUser!.id);
        console.log('🚫 Excluding matched users:', matchedUserIds);

        // TODO: Re-enable filtering once card stack refresh logic is fixed
        // For now, show all profiles to ensure cards appear
        // const filteredProfiles = profiles.filter(
        //   (profile) => !matchedUserIds.includes(profile.id)
        // );
        console.log('✅ Available profiles (unfiltered):', profiles.length);

        setFirestoreProfiles(profiles);
      } catch (error) {
        console.error('❌ Error loading profiles:', error);
      } finally {
        setLoadingProfiles(false);
      }
    };

    loadProfiles();
  }, [currentUser, isGuestUser]);

  // ✅ TESTING MODE: Force use of comprehensive mock data (75 profiles) for testing
  // Set to false to use real Firestore profiles instead
  const USE_MOCK_DATA_FOR_TESTING = true;

  // Use mock profiles for testing, or Firestore profiles for production
  const availableProfiles = USE_MOCK_DATA_FOR_TESTING
    ? Object.values(MOCK_USER_PROFILES) // 75 comprehensive mock profiles
    : firestoreProfiles.length > 0
      ? firestoreProfiles // Real Firestore profiles
      : Object.values(MOCK_USER_PROFILES); // Fallback to mock if no Firestore data

  console.log(
    '🎭 Profile source:',
    USE_MOCK_DATA_FOR_TESTING
      ? 'MOCK DATA (75 profiles)'
      : `FIRESTORE (${firestoreProfiles.length} profiles)`,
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
        demoMode={true}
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
  // Get swipe function from MatchContext (now inside MatchProvider)
  const { swipe: matchContextSwipe } = useMatch();
  const {
    user,
    profile: authProfile,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
  } = useAuth();

  // Guest mode state
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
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

  // Account type state: 'freelancer' = offers services, 'hiring-manager' = posts jobs
  const [accountType, setAccountType] = useState<'freelancer' | 'hiring-manager'>('freelancer');

  // Use profiles passed from parent
  const profiles =
    availableProfiles.length > 0 ? availableProfiles : Object.values(MOCK_USER_PROFILES);
  console.log(
    '📊 Using profiles:',
    profiles.length,
    '(from',
    availableProfiles.length > 0 ? 'Firestore' : 'MockData',
    ')',
  );

  // Use comprehensive mock profiles from MockData for backwards compatibility
  const mockProfiles = MOCK_USER_PROFILES;

  const mockMessages = [
    {
      id: '1',
      text: 'Hi! I saw your profile and I need help with carpentry work.',
      sender: 'me' as const,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      read: true,
    },
    {
      id: '2',
      text: 'Hello! Yes, I can help. What kind of work do you need?',
      sender: 'them' as const,
      timestamp: new Date(Date.now() - 3000000).toISOString(),
    },
  ];

  const [currentScreen, setCurrentScreen] = useState<Screen>(isGuest ? 'card-stack' : 'card-stack');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('tahanan');
  const [showProfileDetail, setShowProfileDetail] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [selectedProfileTab, setSelectedProfileTab] = useState<string>('overview');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedOtherUserId, setSelectedOtherUserId] = useState<string | null>(null);
  const [showMatchNotification, setShowMatchNotification] = useState(false);
  const [userMode, setUserMode] = useState<UserMode>('client');
  const [viewedProfiles, setViewedProfiles] = useState(0);
  const [isViewingMatchedProfile, setIsViewingMatchedProfile] = useState(false);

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

  const [matches, setMatches] = useState<Match[]>([
    {
      id: '1',
      name: mockProfiles['1'].name,
      photo: mockProfiles['1'].photoURL || undefined,
      lastMessage: 'Thanks! See you tomorrow.',
      unread: 0,
      matchedAt: '2 days ago',
      skills: mockProfiles['1'].skills,
      rating: mockProfiles['1'].rating,
      distance: '0.8 km',
      location: mockProfiles['1'].location,
      availability: mockProfiles['1'].availability,
    },
    {
      id: '2',
      name: mockProfiles['2'].name,
      photo: mockProfiles['2'].photoURL || undefined,
      unread: 2,
      matchedAt: '1 hour ago',
      skills: mockProfiles['2'].skills,
      rating: mockProfiles['2'].rating,
      distance: '1.2 km',
      location: mockProfiles['2'].location,
      availability: mockProfiles['2'].availability,
    },
  ]);

  // Initialize demo mode - populate card stack with all mock profile IDs
  React.useEffect(() => {
    // This would normally be handled by MatchContext, but for demo we'll pass profiles directly
    console.log('Demo mode: Using mock profiles directly');
  }, []);

  // Handler for sharing location in chat
  const handleShareLocation = async (latitude: number, longitude: number, address: string) => {
    if (!currentUser || !selectedConversationId || !selectedOtherUserId) {
      console.error('Missing required data for sharing location');
      return;
    }

    try {
      const locationMessage = `📍 ${address}`;
      const locationMetadata = {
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

  const renderScreen = () => {
    switch (currentScreen) {
      case 'splash':
        return (
          <SplashScreen
            onContinue={() => {
              // ✅ REVAMP 2026: Go directly to card stack as home
              setCurrentScreen('card-stack');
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
            onComplete={() => setCurrentScreen('card-stack')}
            onSkip={() => setCurrentScreen('card-stack')}
          />
        );

      case 'card-stack':
        const profilesMap =
          profiles.length > 0
            ? profiles.reduce(
                (acc, p) => ({ ...acc, [p.id]: p }),
                {} as Record<string, UserProfile>,
              )
            : mockProfiles;

        return (
          <>
            <div className="h-screen flex flex-col pb-16">
              {/* Added pb-16 for bottom nav space */}
              <CardStackViewV2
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
                  // Guest mode check: prompt to sign up when viewing full profile
                  if (isGuest) {
                    handleGuestViewProfile();
                    return;
                  }

                  const profile = profiles.find((p) => p.id === id) || mockProfiles[id];
                  if (profile) {
                    setSelectedProfile(profile);
                    setShowProfileDetail(true);
                  }
                }}
                onNavigateToMatches={() => {
                  // Navigate to Mensahe (messages) tab after match
                  setCurrentScreen('matches-list');
                }}
                onOpenChat={async (otherUserId) => {
                  // Guest mode check: prompt to sign up when trying to message
                  if (isGuest) {
                    handleGuestMessage();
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
                    const otherUser =
                      profiles.find((p) => p.id === otherUserId) || mockProfiles[otherUserId];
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
                    setCurrentScreen('chat');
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

                  // CASE 2: Employer likes Worker → Create match + show match notification (Tinder-style)
                  if (userAccountType === 'hiring-manager' && matchedAccountType === 'freelancer') {
                    console.log('🤝 Employer liked worker - creating match');
                    // Calculate distance from current user
                    const distance =
                      currentUser?.location?.lat && matchedProfile?.location?.lat
                        ? Math.sqrt(
                            Math.pow(currentUser.location.lat - matchedProfile.location.lat, 2) +
                              Math.pow(currentUser.location.lng - matchedProfile.location.lng, 2),
                          ) * 111
                        : 0;

                    // Add to matches list
                    const newMatch: Match = {
                      id: matchedProfile.id,
                      name: matchedProfile.name,
                      photo: matchedProfile.photoURL || undefined,
                      unread: 1,
                      matchedAt: 'Just now',
                      skills: matchedProfile.skills,
                      rating: matchedProfile.rating,
                      distance: `${distance.toFixed(1)} km`,
                      location: matchedProfile.location,
                      availability: matchedProfile.availability,
                    };
                    setMatches((prev) => [newMatch, ...prev]);
                    setSelectedProfile(matchedProfile);
                    setShowMatchNotification(true);
                    return;
                  }

                  // CASE 3: Fallback - same role matching (shouldn't happen with opposite-role filtering)
                  console.warn('⚠️ Same role match detected:', userAccountType, matchedAccountType);
                }}
              />

              <BottomNavV2
                active="mapa"
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'tahanan') {
                    setCurrentScreen('grid-map');
                  } else if (tab === 'mag-post') {
                    // Guest mode check: prompt to sign up when posting jobs
                    if (isGuest) {
                      handleGuestPostJob();
                      return;
                    }
                    setCurrentScreen('post-job');
                  } else if (tab === 'mensahe') {
                    // Guest mode check: prompt to sign up when accessing messages
                    if (isGuest) {
                      handleGuestMessage();
                      return;
                    }
                    setCurrentScreen('matches-list');
                  } else if (tab === 'profile') {
                    // Guest mode check: prompt to sign up when accessing profile
                    if (isGuest) {
                      setGuestPromptTrigger('view-profile');
                      setShowGuestPrompt(true);
                      recordPromptShown();
                      return;
                    }
                    setCurrentScreen('user-profile');
                  }
                }}
                messageCount={conversationCount}
              />

              {/* Floating Action Button for Pasabog Broadcast */}
              <button
                onClick={() => setCurrentScreen('pasabog-broadcast')}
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
              onApply={(jobId) => {
                console.log('🎯 Applying to job:', jobId);
                // TODO: Implement job application logic
                setShowJobSelectionModal(false);
                setSelectedEmployer(null);
                // Show success message or navigate to applications
                alert('Application submitted successfully!');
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
                      setCurrentScreen('chat');
                    }
                  }
                } catch (error) {
                  console.error('Error loading conversation:', error);
                  alert('Failed to open chat. Please try again.');
                }
              }}
              onProfileClick={async (userId) => {
                // Show worker detail profile
                try {
                  // Load the user's profile directly
                  const otherUserProfile = availableProfiles.find((p) => p.id === userId);
                  if (otherUserProfile) {
                    setSelectedProfile(otherUserProfile);
                    setSelectedOtherUserId(userId);
                    setCurrentScreen('worker-detail');
                  } else {
                    console.warn('Profile not found for user:', userId);
                  }
                } catch (error) {
                  console.error('Error loading profile:', error);
                }
              }}
            />
            <BottomNavV2
              active="mensahe"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'tahanan') {
                  setCurrentScreen('grid-map');
                } else if (tab === 'mapa') {
                  setCurrentScreen('card-stack');
                } else if (tab === 'mag-post') {
                  // Guest mode check: prompt to sign up when posting jobs
                  if (isGuest) {
                    handleGuestPostJob();
                    return;
                  }
                  setCurrentScreen('post-job');
                } else if (tab === 'profile') {
                  // Guest mode check: prompt to sign up when accessing profile
                  if (isGuest) {
                    setGuestPromptTrigger('view-profile');
                    setShowGuestPrompt(true);
                    recordPromptShown();
                    return;
                  }
                  setCurrentScreen('user-profile');
                }
              }}
              messageCount={conversationCount}
            />
          </div>
        );

      case 'chat':
        return selectedConversationId && selectedOtherUserId ? (
          <ChatInterfaceWrapperV2
            conversationId={selectedConversationId}
            otherUserId={selectedOtherUserId}
            onBack={() => setCurrentScreen('matches-list')}
            onViewProfile={() => {
              if (selectedOtherUserId) {
                const profile = availableProfiles.find((p) => p.id === selectedOtherUserId);
                if (profile) {
                  setSelectedProfile(profile);
                  setCurrentScreen('worker-detail');
                }
              }
            }}
            onViewPortfolio={() => {
              // Show current user's portfolio
              setIsPortfolioModalOpen(true);
            }}
            onSchedule={() => {
              setIsScheduleModalOpen(true);
            }}
            onShareLocation={() => {
              setIsLocationModalOpen(true);
            }}
            onCall={() => alert('☎️ Calling feature coming soon')}
            onStartJob={() => setCurrentScreen('qr-checkin')}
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
          <WorkerDetailV2
            worker={selectedProfile}
            onBack={() => setCurrentScreen('grid-map')}
            onMessage={() => {
              // Guest mode check: prompt to sign up when trying to message
              if (isGuest) {
                handleGuestMessage();
                return;
              }
              setCurrentScreen('chat');
            }}
            onBook={() => {
              // Guest mode check: prompt to sign up when trying to book
              if (isGuest) {
                handleGuestBooking();
                return;
              }
              setCurrentScreen('booking');
            }}
          />
        ) : null;

      case 'booking':
        return selectedProfile ? (
          <BookingScreen
            worker={selectedProfile}
            onBack={() => setCurrentScreen('worker-detail')}
            onConfirmBooking={(booking) => {
              console.log('Booking confirmed:', booking);
              // After booking, go to QR check-in to start the job
              setCurrentScreen('qr-checkin');
            }}
          />
        ) : null;

      case 'manage-availability':
        return (
          <AvailabilityCalendar
            availability={{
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
              availableNow: true,
              lastUpdated: new Date(),
            }}
            isEditable={true}
            onChange={(availability) => {
              console.log('Availability updated:', availability);
            }}
            onBack={() => setCurrentScreen('user-profile')}
          />
        );

      case 'job-invitations':
        return (
          <JobInvitations
            invitations={[]} // Mock empty for now
            onBack={() => setCurrentScreen('user-profile')}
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
          <EarningsScreen
            summary={{
              totalEarnings: 45000,
              pendingPayments: 5000,
              confirmedPayments: 40000,
              thisMonth: 12000,
              thisWeek: 3500,
              byMonth: [
                { month: 'May 2026', earnings: 12000 },
                { month: 'April 2026', earnings: 15000 },
                { month: 'March 2026', earnings: 18000 },
              ],
              bySkill: [
                { skill: 'Electrical', earnings: 25000, jobCount: 15 },
                { skill: 'Plumbing', earnings: 12000, jobCount: 8 },
                { skill: 'General Repair', earnings: 8000, jobCount: 10 },
              ],
            }}
            transactions={[]} // Mock empty for now
            onBack={() => setCurrentScreen('user-profile')}
            onViewTransaction={(id) => {
              console.log('View transaction:', id);
            }}
          />
        );

      case 'past-jobs':
        return (
          <PastJobsScreen
            jobs={[]} // Mock empty for now
            onBack={() => setCurrentScreen('user-profile')}
            onViewDetails={(jobId) => {
              console.log('View job details:', jobId);
            }}
            onContactClient={(clientId) => {
              console.log('Contact client:', clientId);
              setCurrentScreen('chat');
            }}
          />
        );

      case 'post-job':
        return (
          <PostJobScreen
            onBack={() => setCurrentScreen('user-profile')}
            onSubmit={async (jobData) => {
              try {
                if (!currentUser?.id) {
                  console.error('No user ID found');
                  return;
                }

                // Prepare job data, filtering out undefined values for optional fields
                const jobPayload: any = {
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

                // Add optional fields only if they have values
                if (currentUser.photoURL) jobPayload.hirerPhoto = currentUser.photoURL;
                if (currentUser.companyInfo?.companyName)
                  jobPayload.hirerCompany = currentUser.companyInfo.companyName;
                if (jobData.startDate) jobPayload.startDate = new Date(jobData.startDate);
                if (jobData.duration) jobPayload.duration = jobData.duration;
                if (jobData.yearsOfExperienceRequired)
                  jobPayload.yearsOfExperienceRequired = jobData.yearsOfExperienceRequired;
                if (jobData.certificationsRequired && jobData.certificationsRequired.length > 0) {
                  jobPayload.certificationsRequired = jobData.certificationsRequired;
                }

                // Create the job posting in Firestore
                const jobId = await createJobPosting(currentUser.id, jobPayload);

                console.log('✅ Job posted successfully with ID:', jobId);
                setCurrentScreen('all-jobs');
              } catch (error) {
                console.error('❌ Failed to post job:', error);
                // You might want to show an error toast here
              }
            }}
          />
        );

      case 'job-detail':
        if (!selectedJobId) {
          // If no job selected, redirect back to all jobs
          setCurrentScreen('all-jobs');
          return null;
        }
        return (
          <JobDetailScreenWrapper
            jobId={selectedJobId}
            onBack={() => setCurrentScreen('all-jobs')}
            onEdit={(jobId) => {
              setSelectedJobId(jobId);
              setCurrentScreen('edit-job');
            }}
            onViewApplicantProfile={(freelancerId) => {
              // TODO: Navigate to freelancer profile
              console.log('View applicant profile:', freelancerId);
            }}
            onMessageApplicant={(freelancerId) => {
              // TODO: Open chat with freelancer
              console.log('Message applicant:', freelancerId);
              setCurrentScreen('chat');
            }}
          />
        );

      case 'edit-job':
        if (!selectedJobId) {
          // If no job selected, redirect back to all jobs
          setCurrentScreen('all-jobs');
          return null;
        }
        return (
          <EditJobScreenWrapper
            jobId={selectedJobId}
            onBack={() => setCurrentScreen('job-detail')}
          />
        );

      case 'all-jobs':
        return (
          <AllJobsScreenWrapper
            onBack={() => setCurrentScreen('user-profile')}
            onPostJob={() => setCurrentScreen('post-job')}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              setCurrentScreen('job-detail');
            }}
          />
        );

      case 'komunidad':
        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <CommunityDashboardV2
              profiles={profiles}
              currentUser={currentUser}
              onProfileClick={(id) => {
                const profile = profiles.find((p) => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  setShowProfileDetail(true);
                  setViewedProfiles((prev) => prev + 1);
                }
              }}
              onUpgrade={() => setCurrentScreen('pricing')}
            />
            <BottomNavV2
              active="tahanan"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'mapa') setCurrentScreen('card-stack');
                if (tab === 'mag-post') setCurrentScreen('post-job');
                if (tab === 'mensahe') setCurrentScreen('matches-list');
                if (tab === 'profile') setCurrentScreen('user-profile');
              }}
              messageCount={conversationCount}
            />
          </div>
        );

      case 'grid-map':
        // Transform mockProfiles to GridMapViewV2 format
        const userLat = 10.3157; // Lahug, Cebu City
        const userLng = 123.8854;

        const gridMapProfiles = Object.values(mockProfiles).map((profile) => ({
          id: profile.id,
          name: profile.name,
          photo: profile.photoURL || undefined,
          distance: calculateDistance(userLat, userLng, profile.location.lat, profile.location.lng),
          rating: profile.rating || 0,
          hourlyRate: profile.hourlyRate,
          dailyRate: 0, // Not available in UserProfile
          skills: profile.skills,
          available: profile.availability?.availableNow || false,
          yearsOfExperience: profile.yearsOfExperience,
          lat: profile.location.lat,
          lng: profile.location.lng,
        }));

        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <GridMapViewV2
              profiles={gridMapProfiles}
              onProfileClick={(id) => {
                // Guest mode check: prompt to sign up when viewing full profile
                if (isGuest) {
                  handleGuestViewProfile();
                  return;
                }

                const profile = Object.values(mockProfiles).find((p) => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  setCurrentScreen('worker-detail');
                }
              }}
              onSOSClick={() => setCurrentScreen('pasabog-broadcast')}
              userLocation={{ lat: userLat, lng: userLng }}
            />
            <BottomNavV2
              active="tahanan"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'mapa') {
                  setCurrentScreen('card-stack');
                } else if (tab === 'mag-post') {
                  // Guest mode check: prompt to sign up when posting jobs
                  if (isGuest) {
                    handleGuestPostJob();
                    return;
                  }
                  setCurrentScreen('post-job');
                } else if (tab === 'mensahe') {
                  // Guest mode check: prompt to sign up when accessing messages
                  if (isGuest) {
                    handleGuestMessage();
                    return;
                  }
                  setCurrentScreen('matches-list');
                } else if (tab === 'profile') {
                  // Guest mode check: prompt to sign up when accessing profile
                  if (isGuest) {
                    setGuestPromptTrigger('view-profile');
                    setShowGuestPrompt(true);
                    recordPromptShown();
                    return;
                  }
                  setCurrentScreen('user-profile');
                }
              }}
              messageCount={conversationCount}
            />
          </div>
        );

      case 'user-profile':
        const userProfileData: UserProfile = {
          id: currentUser.id, // Use actual Firebase Auth user ID
          name: currentUser.name || 'You',
          age: 28,
          photoURL: authProfile?.photoURL || currentUser.photoURL || user?.photoURL || undefined,
          location: {
            lat: 10.3157,
            lng: 123.8854,
            address: 'Cebu City, Philippines',
            city: 'Cebu City',
          },
          bio:
            accountType === 'freelancer'
              ? 'Experienced electrician with 10+ years in residential and commercial work. Licensed and TESDA certified. Available for emergency repairs and installations.'
              : 'Looking for skilled workers for home renovation projects. Fair pay, flexible schedule, long-term opportunities available.',
          skills:
            accountType === 'freelancer'
              ? [
                  'Electrician',
                  'Wiring',
                  'CCTV Installation',
                  'Solar Panel',
                  'A/C Repair',
                  'General Repair',
                ]
              : ['Electrician', 'Carpenter', 'Painter'],
          verificationTier: accountType === 'freelancer' ? 3 : 1,
          rating: 4.9,
          reviewCount: 15,
          responseTime: 1,
          completionRate: 95,
          accountType: accountType === 'freelancer' ? 'freelancer' : 'hiring-manager',
          createdAt: new Date('2024-01-15'),
          memberSince: new Date('2024-01-15'),
          languages: ['Cebuano', 'Tagalog', 'English'],
          // Portfolio Items categorized by skill
          portfolioItems:
            accountType === 'freelancer'
              ? [
                  {
                    id: '1',
                    skillCategory: 'Electrician',
                    title: 'Home Rewiring Project',
                    description: 'Complete electrical rewiring for a 3-bedroom house',
                    images: ['https://picsum.photos/400/400?random=1'],
                    completedDate: new Date('2024-02-15'),
                  },
                  {
                    id: '2',
                    skillCategory: 'Electrician',
                    title: 'Solar Panel Installation',
                    description: 'Installed 8kW solar panel system',
                    images: ['https://picsum.photos/400/400?random=2'],
                    completedDate: new Date('2024-03-10'),
                  },
                  {
                    id: '3',
                    skillCategory: 'CCTV Installation',
                    title: 'Security Camera Setup',
                    description: '8-camera CCTV system for commercial building',
                    images: ['https://picsum.photos/400/400?random=3'],
                    completedDate: new Date('2024-01-20'),
                  },
                  {
                    id: '4',
                    skillCategory: 'A/C Repair',
                    title: 'Aircon Maintenance',
                    description: 'Cleaning and maintenance for split-type AC',
                    images: ['https://picsum.photos/400/400?random=4'],
                    completedDate: new Date('2024-04-05'),
                  },
                ]
              : undefined,
          // Testimonials/Reviews
          testimonials:
            accountType === 'freelancer'
              ? [
                  {
                    id: '1',
                    clientId: 'client1',
                    clientName: 'Maria Santos',
                    rating: 5,
                    comment:
                      'Excellent work! Very professional and finished on time. Highly recommended!',
                    workType: 'Electrical Wiring',
                    completedDate: new Date('2024-02-15'),
                    wouldHireAgain: true,
                  },
                  {
                    id: '2',
                    clientId: 'client2',
                    clientName: 'Juan Dela Cruz',
                    rating: 5,
                    comment: 'Great service! Fixed our electrical issues quickly and efficiently.',
                    workType: 'Emergency Repair',
                    completedDate: new Date('2024-03-20'),
                    wouldHireAgain: true,
                  },
                  {
                    id: '3',
                    clientId: 'client3',
                    clientName: 'Pedro Garcia',
                    rating: 4,
                    comment:
                      'Good quality work. Minor delays but overall satisfied with the result.',
                    workType: 'Solar Panel Installation',
                    completedDate: new Date('2024-03-10'),
                    wouldHireAgain: true,
                  },
                ]
              : undefined,
          // Freelancer-specific fields
          availabilityCalendar:
            accountType === 'freelancer'
              ? {
                  availableNow: true,
                  blockedDates: [],
                  weeklySchedule: {
                    monday: [{ startTime: '09:00', endTime: '17:00' }],
                    tuesday: [{ startTime: '09:00', endTime: '17:00' }],
                    wednesday: [{ startTime: '09:00', endTime: '17:00' }],
                    thursday: [{ startTime: '09:00', endTime: '17:00' }],
                    friday: [{ startTime: '09:00', endTime: '17:00' }],
                    saturday: [{ startTime: '09:00', endTime: '13:00' }],
                    sunday: [],
                  },
                  lastUpdated: new Date(),
                }
              : undefined,
          hourlyRate: accountType === 'freelancer' ? 500 : undefined,
          // Hiring Manager-specific fields
          activeJobsCount: accountType === 'hiring-manager' ? 3 : undefined,
          totalJobsPosted: accountType === 'hiring-manager' ? 8 : undefined,
          totalHires: accountType === 'hiring-manager' ? 5 : undefined,
          companyInfo:
            accountType === 'hiring-manager'
              ? {
                  companyName: 'Magno Construction Co.',
                  industry: 'Construction',
                  companySize: '11-50',
                }
              : undefined,
        };

        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            <UnifiedProfile
              profile={userProfileData}
              currentRole={accountType === 'freelancer' ? 'freelancer' : 'employer'}
              isOwnProfile={true}
              onEdit={() => alert('Edit profile - Coming soon!')}
              onSettings={() => setCurrentScreen('settings')}
              onManageAvailability={() => setCurrentScreen('manage-availability')}
              onAddPortfolio={() => alert('Add portfolio - Coming soon!')}
              onAddCertification={() => alert('Add certification - Coming soon!')}
              onSwitchRole={(role) => {
                setAccountType(role === 'freelancer' ? 'freelancer' : 'hiring-manager');
              }}
              onPostJob={() => setCurrentScreen('post-job')}
              onViewJob={(jobId) => console.log('View job:', jobId)}
              onViewAllJobs={() => setCurrentScreen('all-jobs')}
              onMessage={() => setCurrentScreen('matches-list')}
              onBook={() => setCurrentScreen('booking')}
              onViewEarnings={() => setCurrentScreen('earnings')}
              onViewPastJobs={() => setCurrentScreen('past-jobs')}
            />
            <BottomNavV2
              active="profile"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'tahanan') {
                  setCurrentScreen('grid-map');
                } else if (tab === 'mapa') {
                  setCurrentScreen('card-stack');
                } else if (tab === 'mag-post') {
                  // Guest mode check: prompt to sign up when posting jobs
                  if (isGuest) {
                    handleGuestPostJob();
                    return;
                  }
                  setCurrentScreen('post-job');
                } else if (tab === 'mensahe') {
                  // Guest mode check: prompt to sign up when accessing messages
                  if (isGuest) {
                    handleGuestMessage();
                    return;
                  }
                  setCurrentScreen('matches-list');
                }
              }}
              messageCount={conversationCount}
            />
          </div>
        );

      case 'verification':
        return (
          <VerificationFlow
            onComplete={() => setCurrentScreen('user-profile')}
            onSkip={() => setCurrentScreen('user-profile')}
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
                onClick={() => setCurrentScreen('card-stack')}
                className="text-[#16A696] font-medium"
              >
                ← Back
              </button>
            </div>
            <AccessibilitySettings />
            <BottomNavV2
              active="profile"
              onNavigate={(tab) => {
                setActiveTab(tab);
                if (tab === 'tahanan') setCurrentScreen('grid-map');
                if (tab === 'mapa') setCurrentScreen('card-stack');
                if (tab === 'mag-post') setCurrentScreen('post-job');
                if (tab === 'mensahe') setCurrentScreen('matches-list');
              }}
              messageCount={conversationCount}
            />
          </div>
        );

      case 'settings':
        return <SettingsScreen onClose={() => setCurrentScreen('user-profile')} />;

      case 'pasabog-broadcast':
        return (
          <PasabogBroadcast
            currentUser={currentUser}
            onClose={() => setCurrentScreen('card-stack')}
            onBroadcastComplete={(broadcastId) => {
              console.log('Broadcast complete:', broadcastId);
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
            onClose={() => setCurrentScreen('chat')}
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
              // After successful QR check-in, start time tracking
              setCurrentScreen('trabaho-tracker');
            }}
            onBack={() => setCurrentScreen('booking')}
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
            profile={selectedProfile}
            currentUser={currentUser}
            defaultTab={selectedProfileTab}
            onClose={() => {
              setShowProfileDetail(false);
              setIsViewingMatchedProfile(false);
              setSelectedProfileTab('overview'); // Reset to default
            }}
            onLike={async () => {
              try {
                const result = await matchContextSwipe(selectedProfile.id, 'like');
                setShowProfileDetail(false);
                setIsViewingMatchedProfile(false);
                console.log('✅ Like from modal:', result.isMatch ? 'MATCH!' : 'liked');
              } catch (error) {
                console.error('❌ Error liking from modal:', error);
                setShowProfileDetail(false);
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
              setIsViewingMatchedProfile(false);
            }}
            isMatched={isViewingMatchedProfile}
            onUnmatch={() => {
              setMatches((prev) =>
                prev.filter((m) => m.id !== selectedProfile.id && m.name !== selectedProfile.name),
              );
              setShowProfileDetail(false);
              setIsViewingMatchedProfile(false);
              alert(`You have unmatched with ${selectedProfile.name}`);
            }}
          />
        )}

        {showMatchNotification && selectedProfile && (
          <MatchNotificationModal
            yourPhoto={currentUser.photoURL || ''}
            matchedUserPhoto={selectedProfile.photoURL || ''}
            matchedUserName={selectedProfile.name}
            onSendMessage={() => {
              setShowMatchNotification(false);
              setCurrentScreen('chat');
            }}
            onKeepSwiping={() => setShowMatchNotification(false)}
          />
        )}

        {/* ✅ REVAMP 2026 Phase 2.3: Review Prompt Modal */}
        {showReviewPrompt && completedJobData && currentUser && (
          <ReviewPromptModal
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

        {/* Guest Mode Prompt */}
        {showGuestPrompt && (
          <GuestModePrompt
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
            isOpen={isPortfolioModalOpen}
            onClose={() => setIsPortfolioModalOpen(false)}
            portfolioItems={currentUser.portfolioItems || []}
            userName={currentUser.name}
          />
        )}

        {/* Schedule Picker Modal */}
        {selectedOtherUserId && (
          <SchedulePickerModal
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
  const { user, loading, profile, signUpWithEmail, signInWithEmail, signInWithGoogle } = useAuth();

  // Debug logging
  console.log('🎯 AppContent state:', {
    user: user?.email || null,
    loading,
    profile: profile?.name || null,
    hasUser: !!user,
    hasProfile: !!profile,
  });

  // Onboarding state
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(
    localStorage.getItem('bayani_seen_onboarding') === 'true',
  );
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'login'>('signup');
  const [selectedRole, setSelectedRole] = useState<'freelancer' | 'hiring-manager' | 'both' | null>(
    null,
  );
  const [onboardingScreen, setOnboardingScreen] = useState<
    'carousel' | 'auth' | 'role' | 'profile-setup' | 'complete'
  >('carousel');

  // Show loading spinner while checking auth state or loading profile
  if (loading || (user && !profile)) {
    console.log(
      '⏳ Showing loading screen - loading:',
      loading,
      'user:',
      !!user,
      'profile:',
      !!profile,
    );
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
          <p className="text-white font-semibold">Loading BayaniHire...</p>
        </div>
      </div>
    );
  }

  // ========== ONBOARDING HANDLERS ==========

  const handleOnboardingComplete = () => {
    localStorage.setItem('bayani_seen_onboarding', 'true');
    setHasSeenOnboarding(true);
    setAuthModalMode('signup');
    setShowAuthModal(true);
  };

  const handleSkipOnboarding = () => {
    localStorage.setItem('bayani_seen_onboarding', 'true');
    setHasSeenOnboarding(true);
    // Allow guest browsing - will be handled by guest mode in main app
  };

  const handleSignUpWithEmail = async (email: string, password: string, name: string) => {
    try {
      await signUpWithEmail(email, password, name);
      setShowAuthModal(false);
      setOnboardingScreen('role');
    } catch (error: any) {
      throw error; // Let AuthModal handle the error display
    }
  };

  const handleLoginWithEmail = async (email: string, password: string) => {
    try {
      await signInWithEmail(email, password);
      setShowAuthModal(false);
      // After login, user will be authenticated and App will load
    } catch (error: any) {
      throw error; // Let AuthModal handle the error display
    }
  };

  const handleGoogleAuth = async () => {
    try {
      await signInWithGoogle();
      setShowAuthModal(false);
      // After Google auth, user will be authenticated and App will load
    } catch (error: any) {
      throw error; // Let AuthModal handle the error display
    }
  };

  const handleRoleSelected = (role: 'freelancer' | 'hiring-manager' | 'both') => {
    setSelectedRole(role);
    setOnboardingScreen('profile-setup');
  };

  const handleProfileSetupComplete = async () => {
    setOnboardingScreen('complete');
    // Profile setup wizard handles saving to Firestore, so just wait for auth to refresh
  };

  // ========== ROUTING LOGIC ==========

  console.log('🔍 Checking routing conditions:', {
    hasUser: !!user,
    hasProfile: !!profile,
    profileName: profile?.name,
    accountType: profile?.accountType,
    needsRole: user && profile ? needsRoleSelection(profile) : 'N/A',
    isComplete: user && profile ? isProfileComplete(profile) : 'N/A',
    selectedRole,
  });

  // Authenticated user with incomplete profile
  if (user && profile && needsRoleSelection(profile)) {
    console.log('➡️ Showing RoleSelectionScreen');
    return (
      <RoleSelectionScreen
        onSelect={handleRoleSelected}
        userName={user.displayName || profile.name || ''}
      />
    );
  }

  if (user && profile && !isProfileComplete(profile) && selectedRole) {
    console.log('➡️ Showing ProfileSetupWizard');
    return (
      <ProfileSetupWizard
        accountType={selectedRole === 'both' ? 'freelancer' : selectedRole}
        userId={user.uid}
        initialName={user.displayName || profile.name || ''}
        initialEmail={user.email || ''}
        initialPhotoURL={user.photoURL || profile.photoURL || ''}
        onComplete={handleProfileSetupComplete}
      />
    );
  }

  // Authenticated user with complete profile - show main app
  if (user && profile && isProfileComplete(profile)) {
    console.log('✅ Showing main App with profile:', profile.name);
    return <App currentUser={profile} />;
  }

  // Not logged in - go directly to guest mode
  if (!user) {
    console.log('👤 No user - showing guest mode App');
    return <App currentUser={null as any} />;
  }

  // Fallback
  console.log('⚠️ Fell through to fallback - showing loading');
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
        <p className="text-white font-semibold">Routing...</p>
      </div>
    </div>
  );

  // Fallback - show loading
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
        <p className="text-white font-semibold">Loading...</p>
      </div>
    </div>
  );
}

export default AppWithAuth;
