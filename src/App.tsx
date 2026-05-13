import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { InstallPWA } from './components/InstallPWA';
import {
  AccessibilitySettings,
  AllJobsScreenWrapper,
  AvailabilityCalendar,
  BookingScreen,
  BottomNavigation,
  BottomNavV2,
  CardStackView,
  CardStackViewV2,
  ChatInterfaceWrapper,
  CommunityDashboard,
  DailyLimitReached,
  EarningsScreen,
  EditJobScreenWrapper,
  EmptyState,
  GridMapViewV2,
  JobDetailScreenWrapper,
  JobInvitations,
  LoginScreen,
  MatchesListWrapper,
  MatchNotificationModal,
  ModeSelector,
  ModeToggle,
  OnboardingLocation,
  OnboardingPurpose,
  OnboardingSkills,
  PasabogBroadcast,
  PastJobsScreen,
  PostJobScreen,
  PricingPage,
  ProfileDetailModal,
  QRCheckin,
  SalamatTip,
  SeeWhoLikedYou,
  SettingsScreen,
  SplashScreen,
  TrabahoTracker,
  TutorialOverlay,
  UIVersionToggle,
  UserProfileEnhanced,
  UserProfileV2,
  VerificationFlow,
  VoiceInputUI,
  WorkerDetailV2,
} from './components/screens';
import type { UserMode } from './components/screens/ModeToggle';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MatchProvider, useMatch } from './context/MatchContext';
import { getUIVersion } from './lib/featureFlags';
import { createJobPosting } from './lib/jobAPI';
import { calculateDistance, getMatchedProfileIds } from './lib/matchingAlgorithm';
import { fetchCandidates, getUserMatches } from './lib/matchingAPI';
import { getConversation, subscribeToConversationCount } from './lib/messagingAPI';
import { MOCK_USER_PROFILES } from './MockData';
import { UserProfile } from './types/matching';

type Screen =
  | 'splash'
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
  | 'salamat-tip'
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

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile' | 'more';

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
  currentUser: UserProfile | null;
  availableProfiles?: UserProfile[]; // Profiles loaded from Firestore
}

function App({ currentUser }: AppProps) {
  // Safety check: ensure profile is loaded
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
          <p className="text-white font-semibold">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Load profiles from Firestore
  const [firestoreProfiles, setFirestoreProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  useEffect(() => {
    const loadProfiles = async () => {
      try {
        console.log('📥 Loading profiles from Firestore...');
        const [profiles, matches] = await Promise.all([
          fetchCandidates('worker'),
          getUserMatches(currentUser.id),
        ]);
        console.log('✅ Loaded profiles:', profiles.length);
        console.log('🤝 User matches:', matches.length);

        // Get IDs of matched users to exclude them
        const matchedUserIds = getMatchedProfileIds(matches, currentUser.id);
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
  }, [currentUser.id]);

  // Use Firestore profiles if available, otherwise fallback to mock profiles
  const availableProfiles =
    firestoreProfiles.length > 0 ? firestoreProfiles : Object.values(MOCK_USER_PROFILES);

  return (
    <AccessibilityProvider>
      <MatchProvider
        currentUser={currentUser}
        premiumTier="free"
        demoMode={false}
        availableProfiles={availableProfiles}
      >
        <AppInner currentUser={currentUser} availableProfiles={availableProfiles} />
      </MatchProvider>
    </AccessibilityProvider>
  );
}

// Inner App component that uses MatchContext
interface AppInnerProps {
  currentUser: UserProfile;
  availableProfiles: UserProfile[];
}

function AppInner({ currentUser, availableProfiles = [] }: AppInnerProps) {
  // Get swipe function from MatchContext (now inside MatchProvider)
  const { swipe: matchContextSwipe } = useMatch();
  const { user } = useAuth();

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

  const [currentScreen, setCurrentScreen] = useState<Screen>('splash');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('for-you');
  const [showProfileDetail, setShowProfileDetail] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedOtherUserId, setSelectedOtherUserId] = useState<string | null>(null);
  const [showMatchNotification, setShowMatchNotification] = useState(false);
  const [showDevNav, setShowDevNav] = useState(true);
  const [userMode, setUserMode] = useState<UserMode>('client');
  const [viewedProfiles, setViewedProfiles] = useState(0);
  const [isViewingMatchedProfile, setIsViewingMatchedProfile] = useState(false);
  const [matches, setMatches] = useState<Match[]>([
    {
      id: '1',
      name: mockProfiles['1'].name,
      photo: mockProfiles['1'].photoURL || 'https://via.placeholder.com/400',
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
      photo: mockProfiles['2'].photoURL || 'https://via.placeholder.com/400',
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

  const renderScreen = () => {
    const uiVersion = getUIVersion();

    switch (currentScreen) {
      case 'splash':
        return (
          <SplashScreen
            onContinue={() => setCurrentScreen('mode-selector')}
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
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            {/* Conditionally render v1 or v2 UI */}
            {uiVersion === 'v2' ? (
              <CardStackViewV2
                currentUser={currentUser}
                profiles={profilesMap}
                onViewProfile={(id) => {
                  const profile = profiles.find((p) => p.id === id) || mockProfiles[id];
                  if (profile) {
                    setSelectedProfile(profile);
                    setShowProfileDetail(true);
                  }
                }}
                onUpgrade={() => setCurrentScreen('pricing')}
                onMatchFound={(matchedProfile) => {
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
                    photo: matchedProfile.photoURL || 'https://via.placeholder.com/400',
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
                }}
              />
            ) : (
              <>
                {/* Header with Mode Toggle */}
                <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
                  <h1 className="text-xl font-bold text-gray-900">BayaniHire</h1>
                  <ModeToggle currentMode={userMode} onChange={setUserMode} />
                </div>

                <CardStackView
                  currentUser={currentUser}
                  profiles={profilesMap}
                  onViewProfile={(id) => {
                    const profile = profiles.find((p) => p.id === id) || mockProfiles[id];
                    if (profile) {
                      setSelectedProfile(profile);
                      setShowProfileDetail(true);
                    }
                  }}
                  onUpgrade={() => setCurrentScreen('pricing')}
                  onMatchFound={(matchedProfile) => {
                    // Calculate distance from current user (with safety check)
                    const distance =
                      currentUser?.location?.lat && matchedProfile?.location?.lat
                        ? Math.sqrt(
                            Math.pow(currentUser.location.lat - matchedProfile.location.lat, 2) +
                              Math.pow(currentUser.location.lng - matchedProfile.location.lng, 2),
                          ) * 111 // Rough conversion to km
                        : 0; // Default to 0 if location data is missing

                    // Add to matches list
                    const newMatch: Match = {
                      id: matchedProfile.id,
                      name: matchedProfile.name,
                      photo: matchedProfile.photoURL || 'https://via.placeholder.com/400',
                      unread: 1,
                      matchedAt: 'Just now',
                      skills: matchedProfile.skills,
                      rating: matchedProfile.rating,
                      distance: `${distance.toFixed(1)} km`,
                      location: matchedProfile.location,
                      availability: matchedProfile.availability,
                    };
                    setMatches((prev) => [newMatch, ...prev]);

                    // Show match notification
                    setSelectedProfile(matchedProfile);
                    setShowMatchNotification(true);
                  }}
                />
                <BottomNavigation
                  activeTab={activeTab}
                  onTabChange={(tab) => {
                    setActiveTab(tab);
                    if (tab === 'matches') setCurrentScreen('matches-list');
                    if (tab === 'komunidad') setCurrentScreen('komunidad');
                    if (tab === 'profile') setCurrentScreen('user-profile');
                    if (tab === 'more') setCurrentScreen('accessibility-settings');
                  }}
                  matchesCount={conversationCount}
                />
              </>
            )}

            {/* V2 UI includes bottom nav in CardStackViewV2 */}
            {uiVersion === 'v2' && (
              <>
                <BottomNavV2
                  active={activeTab as 'for-you' | 'komunidad' | 'matches' | 'profile'}
                  onNavigate={(tab) => {
                    setActiveTab(tab);
                    if (tab === 'matches') setCurrentScreen('matches-list');
                    if (tab === 'komunidad') setCurrentScreen('komunidad');
                    if (tab === 'profile') setCurrentScreen('user-profile');
                  }}
                  matchCount={conversationCount}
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
              </>
            )}
          </div>
        );

      case 'matches-list':
        return (
          <div className="h-screen flex flex-col relative">
            <MatchesListWrapper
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
              onProfileClick={async (conversationId) => {
                // Show worker detail profile
                try {
                  const conversation = await getConversation(conversationId);
                  if (conversation && currentUser) {
                    const otherUserId = conversation.participants.find(
                      (id) => id !== currentUser.id,
                    );
                    if (otherUserId) {
                      // Load the other user's profile
                      const otherUserProfile = availableProfiles.find((p) => p.id === otherUserId);
                      if (otherUserProfile) {
                        setSelectedProfile(otherUserProfile);
                        setSelectedOtherUserId(otherUserId);
                        setCurrentScreen('worker-detail');
                      }
                    }
                  }
                } catch (error) {
                  console.error('Error loading profile:', error);
                }
              }}
            />
            {uiVersion === 'v2' && (
              <BottomNavV2
                active="matches"
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'for-you') setCurrentScreen('card-stack');
                  if (tab === 'komunidad') setCurrentScreen('komunidad');
                  if (tab === 'profile') setCurrentScreen('user-profile');
                }}
                matchCount={conversationCount}
              />
            )}
            {uiVersion === 'v1' && (
              <BottomNavigation
                activeTab="matches"
                onTabChange={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'for-you') setCurrentScreen('card-stack');
                  if (tab === 'komunidad') setCurrentScreen('komunidad');
                  if (tab === 'profile') setCurrentScreen('user-profile');
                  if (tab === 'more') setCurrentScreen('accessibility-settings');
                }}
                matchesCount={conversationCount}
              />
            )}
          </div>
        );

      case 'chat':
        return selectedConversationId && selectedOtherUserId ? (
          <ChatInterfaceWrapper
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
            onCall={() => alert('Calling feature coming soon')}
            onTracker={() => setCurrentScreen('trabaho-tracker')}
            onStartJob={() => setCurrentScreen('qr-checkin')}
            onSendTip={() => setCurrentScreen('salamat-tip')}
          />
        ) : (
          <div className="absolute inset-0 bg-[#F5F2EE] flex items-center justify-center">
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
              setCurrentScreen('chat');
            }}
            onBook={() => {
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
            <CommunityDashboard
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
              viewedToday={viewedProfiles}
              dailyLimit={10}
            />
            <BottomNavigation
              activeTab="komunidad"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'profile') setCurrentScreen('user-profile');
                if (tab === 'more') setCurrentScreen('accessibility-settings');
              }}
              matchesCount={conversationCount}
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
          photo: profile.photoURL || 'https://via.placeholder.com/400',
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
                const profile = Object.values(mockProfiles).find((p) => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  setCurrentScreen('worker-detail');
                }
              }}
              userLocation={{ lat: userLat, lng: userLng }}
            />
            <BottomNavigation
              activeTab="komunidad"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'profile') setCurrentScreen('user-profile');
                if (tab === 'more') setCurrentScreen('accessibility-settings');
              }}
              matchesCount={conversationCount}
            />
          </div>
        );

      case 'user-profile':
        const userProfileData = {
          id: currentUser.id, // Use actual Firebase Auth user ID
          name: currentUser.name || 'You',
          age: 28,
          photo: 'https://picsum.photos/300/400?random=30',
          location: 'Cebu City, Philippines',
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
          verified: accountType === 'freelancer',
          rating: 4.9,
          reviewCount: 15,
          completedJobs: accountType === 'freelancer' ? 48 : 12,
          responseTime: '1 hour',
          memberSince: 'January 2024',
          portfolio:
            accountType === 'freelancer'
              ? [
                  'https://picsum.photos/400/400?random=1',
                  'https://picsum.photos/400/400?random=2',
                  'https://picsum.photos/400/400?random=3',
                ]
              : [],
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
          availableNow: accountType === 'freelancer' ? true : undefined,
          hourlyRate: accountType === 'freelancer' ? 500 : undefined,
          totalEarnings: accountType === 'freelancer' ? 45000 : undefined,
          pendingInvitations: accountType === 'freelancer' ? 2 : undefined,
          // Hiring Manager-specific fields
          activeJobsCount: accountType === 'hiring-manager' ? 3 : undefined,
          companyName: accountType === 'hiring-manager' ? 'Magno Construction Co.' : undefined,
        };

        return (
          <div className="h-screen flex flex-col pb-16">
            {/* Added pb-16 for bottom nav space */}
            {uiVersion === 'v2' ? (
              <UserProfileV2
                user={userProfileData}
                isOwnProfile={true}
                currentAccountType={accountType}
                onEdit={() => alert('Edit profile - Coming soon!')}
                onSettings={() => setCurrentScreen('settings')}
                onVerify={() => setCurrentScreen('verification')}
                onSwitchAccountType={(type) => {
                  setAccountType(type);
                  // Silently switch - better UX than alert
                }}
                onToggleAvailability={(available) => {
                  // Just log for debugging - no alert for better UX
                  console.log('Availability toggled:', available);
                }}
                onManageAvailability={() => setCurrentScreen('manage-availability')}
                onViewEarnings={() => setCurrentScreen('earnings')}
                onViewPastJobs={() => setCurrentScreen('past-jobs')}
                onViewInvitations={() => setCurrentScreen('job-invitations')}
                onPostJob={() => setCurrentScreen('post-job')}
                onViewJobs={() => setCurrentScreen('all-jobs')}
              />
            ) : (
              <UserProfileEnhanced
                user={userProfileData}
                isOwnProfile={true}
                currentAccountType={accountType}
                onEdit={() => alert('Edit profile - Coming soon!')}
                onSettings={() => setCurrentScreen('settings')}
                onVerify={() => setCurrentScreen('verification')}
                onSwitchAccountType={(type) => {
                  setAccountType(type);
                  // Silently switch - better UX than alert
                }}
              />
            )}
            {uiVersion === 'v2' ? (
              <BottomNavV2
                active="profile"
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'for-you') setCurrentScreen('card-stack');
                  if (tab === 'matches') setCurrentScreen('matches-list');
                  if (tab === 'komunidad') setCurrentScreen('komunidad');
                }}
                matchCount={conversationCount}
              />
            ) : (
              <BottomNavigation
                activeTab="profile"
                onTabChange={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'for-you') setCurrentScreen('card-stack');
                  if (tab === 'matches') setCurrentScreen('matches-list');
                  if (tab === 'komunidad') setCurrentScreen('komunidad');
                  if (tab === 'more') setCurrentScreen('accessibility-settings');
                }}
                matchesCount={matches.length}
              />
            )}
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
            <BottomNavigation
              activeTab="more"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'komunidad') setCurrentScreen('komunidad');
                if (tab === 'profile') setCurrentScreen('user-profile');
              }}
              matchesCount={conversationCount}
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

      case 'salamat-tip':
        return selectedProfile ? (
          <SalamatTip
            worker={selectedProfile}
            jobId={`demo-job-${Date.now()}`}
            onClose={() => setCurrentScreen('matches-list')}
            onTipComplete={(amount, message) => {
              console.log('Tip sent:', amount, message);
              alert(`Sent ${amount} PHP tip to ${selectedProfile.name}!`);
              // Return to matches list after sending tip
              setCurrentScreen('matches-list');
            }}
          />
        ) : (
          <div>No profile selected</div>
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
              // After job completion, offer to send a tip
              setCurrentScreen('salamat-tip');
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
            type="start"
            onSuccess={() => {
              console.log('QR check-in successful');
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
            onClose={() => {
              setShowProfileDetail(false);
              setIsViewingMatchedProfile(false);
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
      </AnimatePresence>

      {/* Developer Navigation */}
      {showDevNav ? (
        <div className="fixed bottom-24 right-4 bg-white rounded-lg shadow-2xl p-4 w-64 max-h-96 overflow-y-auto z-50 border-2 border-[#16A696]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-gray-900 text-sm">🧪 Dev Navigation</h3>
            <button
              onClick={() => setShowDevNav(false)}
              className="text-gray-500 hover:text-gray-700 text-xs px-2 py-1 rounded hover:bg-gray-100"
            >
              Hide
            </button>
          </div>
          <div className="space-y-1">
            {[
              'splash',
              'mode-selector',
              'onboarding-purpose',
              'onboarding-skills',
              'onboarding-location',
              'tutorial',
              'card-stack',
              'komunidad',
              'accessibility-settings',
              'empty-state',
              'daily-limit',
              'matches-list',
              'chat',
              'see-who-liked',
              'pricing',
              'user-profile',
              'verification',
              'grid-map',
              'voice-input',
              'pasabog-broadcast',
              'salamat-tip',
              'trabaho-tracker',
              'qr-checkin',
            ].map((screen) => (
              <button
                key={screen}
                onClick={() => setCurrentScreen(screen as Screen)}
                className={`w-full text-left px-3 py-1.5 text-xs rounded transition-colors ${currentScreen === screen ? 'bg-[#16A696] text-white font-medium' : 'text-gray-700 hover:bg-gray-100'}`}
              >
                {screen
                  .split('-')
                  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                  .join(' ')}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowDevNav(true)}
          className="fixed bottom-20 right-4 bg-white rounded-full shadow-xl p-3 z-50 hover:bg-gray-50 transition-colors"
          title="Show Dev Navigation (Cmd+D)"
        >
          <span className="text-sm font-bold text-[#16A696]">🧪</span>
        </button>
      )}

      {/* UI Version Toggle - Switch between v1 and v2 designs */}
      <UIVersionToggle />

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
  const { user, loading, profile } = useAuth();

  // Show loading spinner while checking auth state or loading profile
  if (loading || (user && !profile)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4"></div>
          <p className="text-white font-semibold">Loading BayaniHire...</p>
        </div>
      </div>
    );
  }

  // Not logged in - show login screen
  if (!user) {
    return <LoginScreen />;
  }

  // Logged in with profile loaded - show main app
  return <App currentUser={profile} />;
}

export default AppWithAuth;
