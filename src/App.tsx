import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MatchProvider, useMatch } from './context/MatchContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserProfile } from './types/matching';
import { MOCK_USER_PROFILES } from './MockData';
import { calculateDistance } from './lib/matchingAlgorithm';
import { fetchCandidates } from './lib/matchingAPI';
import {
  SplashScreen,
  LoginScreen,
  SettingsScreen,
  OnboardingPurpose,
  OnboardingSkills,
  OnboardingLocation,
  CardStackView,
  ProfileDetailModal,
  MatchNotificationModal,
  EmptyState,
  DailyLimitReached,
  MatchesList,
  ChatInterface,
  ModeSelector,
  BottomNavigation,
  EquipmentRentalCard,
  SeeWhoLikedYou,
  PricingPage,
  UserProfileEnhanced,
  VerificationFlow,
  GridMapView,
  TutorialOverlay,
  VoiceInputUI,
  CommunityDashboard,
  ModeToggle,
  AccessibilitySettings,
} from './components/screens';
import { InstallPWA } from './components/InstallPWA';
import type { UserMode } from './components/screens/ModeToggle';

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
  | 'accessibility-settings';

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile' | 'more';

interface Match {
  id: string;
  name: string;
  photo: string;
  lastMessage?: string;
  unread: boolean;
  matchedAt: string;
  skills: string[];
  rating?: number;
  distance: number;
  location: { lat: number; lng: number; address?: string };
  availability?: { availableNow: boolean };
}

interface AppProps {
  currentUser: UserProfile | null;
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

  return (
    <AccessibilityProvider>
      <MatchProvider currentUser={currentUser} premiumTier="free" demoMode={false}>
        <AppInner currentUser={currentUser} />
      </MatchProvider>
    </AccessibilityProvider>
  );
}

// Inner App component that uses MatchContext
function AppInner({ currentUser }: AppProps) {
  // Get swipe function from MatchContext (now inside MatchProvider)
  const { swipe: matchContextSwipe } = useMatch();

  // Profile type state: 'provider' = worker offering services, 'seeker' = client looking for services
  const [profileType, setProfileType] = useState<'seeker' | 'provider'>('seeker');
  
  // Load profiles from Firestore
  const [firestoreProfiles, setFirestoreProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  
  useEffect(() => {
    const loadProfiles = async () => {
      try {
        console.log('📥 Loading profiles from Firestore...');
        const profiles = await fetchCandidates('worker');
        console.log('✅ Loaded profiles:', profiles.length);
        setFirestoreProfiles(profiles);
      } catch (error) {
        console.error('❌ Error loading profiles:', error);
      } finally {
        setLoadingProfiles(false);
      }
    };
    
    loadProfiles();
  }, []);
  
  // Use Firestore profiles if available, otherwise fallback to mock profiles
  const profiles = firestoreProfiles.length > 0 ? firestoreProfiles : Object.values(MOCK_USER_PROFILES);
  console.log('📊 Using profiles:', profiles.length, '(from', firestoreProfiles.length > 0 ? 'Firestore' : 'MockData', ')');
  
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
  const [activeTab, setActiveTab] = useState<Tab>('for-you');
  const [showProfileDetail, setShowProfileDetail] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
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
      unread: false,
      matchedAt: '2 days ago',
      skills: mockProfiles['1'].skills,
      rating: mockProfiles['1'].rating,
      distance: 0.8,
      location: mockProfiles['1'].location,
      availability: mockProfiles['1'].availability,
    },
    {
      id: '2',
      name: mockProfiles['2'].name,
      photo: mockProfiles['2'].photoURL || 'https://via.placeholder.com/400',
      unread: true,
      matchedAt: '1 hour ago',
      skills: mockProfiles['2'].skills,
      rating: mockProfiles['2'].rating,
      distance: 1.2,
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
            onContinue={(location) => {
              console.log('Location:', location);
              setCurrentScreen('tutorial');
            }}
            onBack={() => setCurrentScreen('onboarding-skills')}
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
        return (
          <div className="h-screen flex flex-col">
            {/* Header with Mode Toggle */}
            <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">BayaniHire</h1>
              <ModeToggle currentMode={userMode} onChange={setUserMode} />
            </div>
            
            <CardStackView
              currentUser={currentUser}
              profiles={profiles.length > 0 ? profiles.reduce((acc, p) => ({ ...acc, [p.id]: p }), {} as Record<string, UserProfile>) : mockProfiles}
              onViewProfile={(id) => {
                const profile = profiles.find(p => p.id === id) || mockProfiles[id];
                if (profile) {
                  setSelectedProfile(profile);
                  setShowProfileDetail(true);
                }
              }}
              onUpgrade={() => setCurrentScreen('pricing')}
              onMatchFound={(matchedProfile) => {
                // Calculate distance from current user (with safety check)
                const distance = (currentUser?.location?.lat && matchedProfile?.location?.lat)
                  ? Math.sqrt(
                      Math.pow(currentUser.location.lat - matchedProfile.location.lat, 2) +
                      Math.pow(currentUser.location.lng - matchedProfile.location.lng, 2)
                    ) * 111 // Rough conversion to km
                  : 0; // Default to 0 if location data is missing
                
                // Add to matches list
                const newMatch: Match = {
                  id: matchedProfile.id,
                  name: matchedProfile.name,
                  photo: matchedProfile.photoURL || 'https://via.placeholder.com/400',
                  unread: true,
                  matchedAt: 'Just now',
                  skills: matchedProfile.skills,
                  rating: matchedProfile.rating,
                  distance: distance,
                  location: matchedProfile.location,
                  availability: matchedProfile.availability,
                };
                setMatches(prev => [newMatch, ...prev]);
                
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
              matchesCount={matches.length}
            />
          </div>
        );

      case 'matches-list':
        return (
          <div className="h-screen flex flex-col">
            <MatchesList
              matches={matches}
              onMatchClick={(id) => {
                // Show profile detail modal for matched user
                const matchedProfile = matches.find(m => m.id === id);
                if (matchedProfile) {
                  // For demo, map match ID to profile ID
                  // In real app, fetch the actual profile data from matches collection
                  const profile = Object.values(mockProfiles).find(p => p.name === matchedProfile.name || p.id === id);
                  if (profile) {
                    setSelectedProfile(profile);
                    setIsViewingMatchedProfile(true);
                    setShowProfileDetail(true);
                  }
                }
              }}
              currentTab="workers"
            />
            <BottomNavigation
              activeTab="matches"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'komunidad') setCurrentScreen('komunidad');
                if (tab === 'profile') setCurrentScreen('user-profile');
                if (tab === 'more') setCurrentScreen('accessibility-settings');
              }}
              matchesCount={matches.length}
            />
          </div>
        );

      case 'chat':
        return (
          <ChatInterface
            matchName="Pedro Cruz"
            matchPhoto="https://picsum.photos/300/400?random=20"
            messages={mockMessages}
            onSendMessage={(text) => console.log('Send:', text)}
            onBack={() => setCurrentScreen('matches-list')}
            onViewProfile={() => setShowProfileDetail(true)}
            onReport={() => alert('Report')}
            onBlock={() => alert('Block')}
          />
        );

      case 'komunidad':
        return (
          <div className="h-screen flex flex-col">
            <CommunityDashboard
              profiles={profiles}
              currentUser={currentUser}
              onProfileClick={(id) => {
                const profile = profiles.find(p => p.id === id);
                if (profile) {
                  setSelectedProfile(profile);
                  setShowProfileDetail(true);
                  setViewedProfiles(prev => prev + 1);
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
              matchesCount={matches.length}
            />
          </div>
        );

      case 'grid-map':
        return (
          <div className="h-screen flex flex-col">
            <GridMapView
              profiles={Object.values(mockProfiles)}
              onProfileClick={(id) => setShowProfileDetail(true)}
              onFilterClick={() => alert('Filters')}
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
              matchesCount={matches.length}
            />
          </div>
        );

      case 'user-profile':
        return (
          <div className="h-screen flex flex-col">
            <UserProfileEnhanced
              user={{
                id: '1',
                name: 'You',
                age: 28,
                photo: 'https://picsum.photos/300/400?random=30',
                location: 'Cebu City, Philippines',
                bio: profileType === 'provider' 
                  ? 'Experienced electrician with 10+ years in residential and commercial work. Licensed and TESDA certified. Available for emergency repairs and installations.'
                  : 'Seeking opportunities as an electrician. TESDA certified with 3 years experience. Looking to grow my skills and build a strong reputation.',
                skills: profileType === 'provider'
                  ? ['Electrician', 'Wiring', 'CCTV Installation', 'Solar Panel', 'A/C Repair', 'General Repair']
                  : ['Electrician', 'Wiring', 'Basic Plumbing'],
                verified: profileType === 'provider',
                rating: 4.9,
                reviewCount: 15,
                completedJobs: profileType === 'provider' ? 48 : 8,
                responseTime: '1 hour',
                memberSince: 'January 2024',
                portfolio: profileType === 'provider' 
                  ? ['https://picsum.photos/400/400?random=1', 'https://picsum.photos/400/400?random=2', 'https://picsum.photos/400/400?random=3']
                  : [],
              }}
              isOwnProfile={true}
              currentProfileType={profileType}
              onEdit={() => alert('Edit profile - Coming soon!')}
              onSettings={() => setCurrentScreen('settings')}
              onVerify={() => setCurrentScreen('verification')}
              onSwitchProfileType={(type) => {
                setProfileType(type);
                alert(`Switched to ${type === 'provider' ? 'Service Provider' : 'Job Seeker'} mode`);
              }}
            />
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
        return (
          <EmptyState
            currentDistance={10}
            onExpandDistance={() => alert('Expand distance')}
            onBrowseAll={() => setCurrentScreen('grid-map')}
            onRefresh={() => setCurrentScreen('card-stack')}
          />
        );

      case 'daily-limit':
        return (
          <DailyLimitReached
            likesUsed={10}
            dailyLimit={10}
            resetHours={8}
            onUpgrade={() => setCurrentScreen('pricing')}
            onSeeAllFeatures={() => setCurrentScreen('pricing')}
            onMaybeLater={() => setCurrentScreen('card-stack')}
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
          <div className="h-screen flex flex-col">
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
              matchesCount={matches.length}
            />
          </div>
        );

      case 'settings':
        return <SettingsScreen onClose={() => setCurrentScreen('user-profile')} />;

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
              setMatches(prev => prev.filter(m => m.id !== selectedProfile.id && m.name !== selectedProfile.name));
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
            <button onClick={() => setShowDevNav(false)} className="text-gray-500 hover:text-gray-700 text-xs px-2 py-1 rounded hover:bg-gray-100">
              Hide
            </button>
          </div>
          <div className="space-y-1">
            {['splash','mode-selector','onboarding-purpose','onboarding-skills','onboarding-location','tutorial','card-stack','komunidad','accessibility-settings','empty-state','daily-limit','matches-list','chat','see-who-liked','pricing','user-profile','verification','grid-map','voice-input',].map((screen) => (
              <button
                key={screen}
                onClick={() => setCurrentScreen(screen as Screen)}
                className={`w-full text-left px-3 py-1.5 text-xs rounded transition-colors ${currentScreen === screen ? 'bg-[#16A696] text-white font-medium' : 'text-gray-700 hover:bg-gray-100'}`}
              >
                {screen.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button onClick={() => setShowDevNav(true)} className="fixed bottom-20 right-4 bg-white rounded-full shadow-xl p-3 z-50 hover:bg-gray-50 transition-colors" title="Show Dev Navigation (Cmd+D)">
          <span className="text-sm font-bold text-[#16A696]">🧪</span>
        </button>
      )}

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
