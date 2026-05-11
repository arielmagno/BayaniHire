import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  SplashScreen,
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
  UserProfile,
  VerificationFlow,
  GridMapView,
  TutorialOverlay,
  VoiceInputUI,
} from './components/screens';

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
  | 'voice-input';

type Tab = 'for-you' | 'browse' | 'matches' | 'profile' | 'more';

// Mock data
const mockProfiles = [
  {
    id: '1',
    name: 'Juan Santos',
    age: 32,
    photos: ['https://picsum.photos/400/600?random=1', 'https://picsum.photos/400/600?random=2'],
    distance: 2.5,
    rating: 4.8,
    reviewCount: 127,
    skills: ['Carpentry', 'Welding', 'Construction'],
    verified: true,
    bio: 'Experienced carpenter with 10+ years in residential and commercial projects.',
    availability: ['Mon', 'Tue', 'Wed', 'Fri'],
    responseTime: '2 hours',
    completionRate: 98,
    wouldHireAgain: 96,
    reviews: [
      {
        id: '1',
        author: 'Maria Garcia',
        rating: 5,
        text: 'Excellent work! Very professional and completed on time.',
        date: '2 weeks ago',
      },
    ],
    portfolio: ['https://picsum.photos/300/300?random=10', 'https://picsum.photos/300/300?random=11'],
    lat: 14.5995,
    lng: 120.9842,
    available: true,
    hourlyRate: 350,
  },
  // Add more profiles as needed
];

const mockMatches = [
  {
    id: '1',
    name: 'Pedro Cruz',
    photo: 'https://picsum.photos/300/400?random=20',
    lastMessage: 'Thanks! See you tomorrow.',
    unread: false,
    matchedAt: '2 days ago',
  },
  {
    id: '2',
    name: 'Ana Reyes',
    photo: 'https://picsum.photos/300/400?random=21',
    unread: true,
    matchedAt: '1 hour ago',
  },
];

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

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('splash');
  const [activeTab, setActiveTab] = useState<Tab>('for-you');
  const [showProfileDetail, setShowProfileDetail] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(mockProfiles[0]);
  const [showMatchNotification, setShowMatchNotification] = useState(false);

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
            <CardStackView
              profiles={mockProfiles}
              onLike={(id) => {
                console.log('Liked:', id);
                setShowMatchNotification(true);
              }}
              onPass={(id) => console.log('Passed:', id)}
              onViewProfile={(id) => {
                setShowProfileDetail(true);
              }}
            />
            <BottomNavigation
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'browse') setCurrentScreen('grid-map');
                if (tab === 'profile') setCurrentScreen('user-profile');
              }}
              matchesCount={2}
            />
          </div>
        );

      case 'matches-list':
        return (
          <div className="h-screen flex flex-col">
            <MatchesList
              matches={mockMatches}
              onMatchClick={(id) => setCurrentScreen('chat')}
              currentTab="workers"
            />
            <BottomNavigation
              activeTab="matches"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'browse') setCurrentScreen('grid-map');
                if (tab === 'profile') setCurrentScreen('user-profile');
              }}
              matchesCount={2}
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

      case 'grid-map':
        return (
          <div className="h-screen flex flex-col">
            <GridMapView
              profiles={mockProfiles}
              onProfileClick={(id) => setShowProfileDetail(true)}
              onFilterClick={() => alert('Filters')}
            />
            <BottomNavigation
              activeTab="browse"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'profile') setCurrentScreen('user-profile');
              }}
              matchesCount={2}
            />
          </div>
        );

      case 'user-profile':
        return (
          <div className="h-screen flex flex-col">
            <UserProfile
              user={{
                id: '1',
                name: 'You',
                age: 28,
                photo: 'https://picsum.photos/300/400?random=30',
                location: 'Manila, Philippines',
                bio: 'Looking for skilled workers for home renovation projects.',
                skills: ['Project Management', 'Design'],
                verified: false,
                rating: 4.9,
                reviewCount: 15,
                completedJobs: 8,
                responseTime: '1 hour',
                memberSince: 'January 2024',
                portfolio: [],
              }}
              isOwnProfile={true}
              onEdit={() => alert('Edit profile')}
              onSettings={() => alert('Settings')}
              onVerify={() => setCurrentScreen('verification')}
            />
            <BottomNavigation
              activeTab="profile"
              onTabChange={(tab) => {
                setActiveTab(tab);
                if (tab === 'for-you') setCurrentScreen('card-stack');
                if (tab === 'matches') setCurrentScreen('matches-list');
                if (tab === 'browse') setCurrentScreen('grid-map');
              }}
              matchesCount={2}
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

      default:
        return <div>Screen not found</div>;
    }
  };

  return (
    <div className="relative min-h-screen bg-gray-50">
      {renderScreen()}

      {/* Modals */}
      <AnimatePresence>
        {showProfileDetail && (
          <ProfileDetailModal
            profile={selectedProfile}
            onClose={() => setShowProfileDetail(false)}
            onLike={() => {
              setShowProfileDetail(false);
              setShowMatchNotification(true);
            }}
            onPass={() => setShowProfileDetail(false)}
          />
        )}

        {showMatchNotification && (
          <MatchNotificationModal
            yourPhoto="https://picsum.photos/200/200?random=100"
            matchedUserPhoto={selectedProfile.photos[0]}
            matchedUserName={selectedProfile.name}
            onSendMessage={() => {
              setShowMatchNotification(false);
              setCurrentScreen('chat');
            }}
            onKeepSwiping={() => setShowMatchNotification(false)}
          />
        )}
      </AnimatePresence>

      {/* Dev Navigation */}
      <div className="fixed bottom-20 right-4 bg-white rounded-xl shadow-2xl p-4 max-h-96 overflow-y-auto z-50 opacity-80 hover:opacity-100">
        <h3 className="text-xs font-bold mb-2 text-gray-900">Dev Navigation</h3>
        <div className="space-y-1">
          {[
            'splash',
            'mode-selector',
            'onboarding-purpose',
            'onboarding-skills',
            'onboarding-location',
            'tutorial',
            'card-stack',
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
          ].map((screen) => (
            <button
              key={screen}
              onClick={() => setCurrentScreen(screen as Screen)}
              className={`w-full text-left px-3 py-1.5 text-xs rounded hover:bg-gray-100 ${
                currentScreen === screen ? 'bg-[#16A696] text-white' : 'text-gray-700'
              }`}
            >
              {screen}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
