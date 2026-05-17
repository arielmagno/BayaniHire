// Export all screen components

// Authentication & Onboarding
export { default as AuthModal } from './AuthModal';
export { default as GuestModePrompt } from './GuestModePrompt';
export { default as OnboardingCarousel } from './OnboardingCarousel';
export { default as ProfileSetupWizard } from './ProfileSetupWizard';
export { default as RoleSelectionScreen } from './RoleSelectionScreen';

export { AccessibilitySettings } from './AccessibilitySettings';
// ❌ V1 removed: export { BottomNavigation } from './BottomNavigation';
// ❌ V1 removed: export { CardStackView } from './CardStackView';
export { CertificationsTab } from './CertificationsTab';
export { ChatInterface } from './ChatInterface';
export { ChatInterfaceWrapper } from './ChatInterfaceWrapper';
// ❌ V1 removed: export { CommunityDashboard } from './CommunityDashboard';
export { DailyLimitReached } from './DailyLimitReached';
export { EmptyState } from './EmptyState';
// ❌ V1 removed: export { EquipmentRentalCard } from './EquipmentRentalCard';
// ❌ V1 removed: export { GridMapView } from './GridMapView';
// ❌ V1 removed: export { ListingMap } from './ListingMap'; // Old map component - use GridMapViewV2
export { LoginScreen } from './LoginScreen';
export { MatchesList } from './MatchesList';
export { MatchNotificationModal } from './MatchNotificationModal';
export { ModeSelector } from './ModeSelector';
export { ModeToggle } from './ModeToggle';
export {
  onboardingDataToPreferences,
  onboardingDataToUserProfile,
  OnboardingFlow,
} from './OnboardingFlow';
export { OnboardingLocation } from './OnboardingLocation';
export { OnboardingPurpose } from './OnboardingPurpose';
export { OnboardingSkills } from './OnboardingSkills';
export { PaymentMethodSelector } from './PaymentMethodSelector';
export { PortfolioTab } from './PortfolioTab';
export { PricingPage } from './PricingPage';
export { ProfileDetailModal } from './ProfileDetailModal';
export { ProfileSetupDeferredBanner } from './ProfileSetupDeferredBanner';
export { ReviewPromptModal } from './ReviewPromptModal';
export { ReviewsTab } from './ReviewsTab';
export { SeeWhoLikedYou } from './SeeWhoLikedYou';
export { SettingsScreen } from './SettingsScreen';
export { SkillsSection } from './SkillsSection';
export { SplashScreen } from './SplashScreen';
export { TutorialOverlay } from './TutorialOverlay';
// ❌ REMOVED: Old profile components - Use UnifiedProfile instead
// export { UserProfile } from './UserProfile';
// export { UserProfileEnhanced } from './UserProfileEnhanced';
export { VerificationFlow } from './VerificationFlow';
export { VoiceInputUI } from './VoiceInputUI';

// V2 Components (Redesigned UI)
export { AdvancedFiltersModal } from './AdvancedFiltersModal';
export { BookingScreen } from './BookingScreen';
export { BookingFinalizeStep } from './BookingFinalizeStep';
export { WorkerBookingRequestsScreen } from './WorkerBookingRequestsScreen';
export { BottomNavV2 } from './BottomNavigation.v2';
export { BottomNavigationWrapper } from './BottomNavigationWrapper';
export { CompleteProfilePrompt } from './CompleteProfilePrompt';
export { CardStackViewV2 } from './CardStackView.v2';
export { ChatInterfaceV2 } from './ChatInterface.v2';
export { ChatInterfaceWrapperV2 } from './ChatInterfaceWrapper.v2';
export { CommunityDashboardV2 } from './CommunityDashboard.v2';
export { EditProfileModal } from './EditProfileModal';
export { EquipmentRentalCardV2 } from './EquipmentRentalCard.v2';
export { FilterBottomSheet } from './FilterBottomSheet';
export { GridMapViewV2 } from './GridMapView.v2';
export { JobSelectionModal } from './JobSelectionModal';
export { MatchesListV2 } from './MatchesList.v2';
export { MatchesListWrapper } from './MatchesListWrapper';
export { MatchesListWrapperV2 } from './MatchesListWrapper.v2';
export { PasabogBroadcast } from './PasabogBroadcast';
export { PhotoUploadModal } from './PhotoUploadModal';
export { QRCheckin } from './QRCheckin';
export { SwipeActions } from './SwipeActions.v2';
export { SwipeCard } from './SwipeCard.v2';
export { SwipeFilterBar } from './SwipeFilterBar';
export { TrabahoTracker } from './TrabahoTracker';
export { TrabahoTrackerV2 } from './TrabahoTracker.v2';
export { UnifiedProfile } from './UnifiedProfile';
export { PublicUserProfileScreen } from './PublicUserProfileScreen';
// ❌ V1 removed: export { UIVersionRouter, WithUIVersion } from './UIVersionRouter';
// ❌ V1 removed: export { UIVersionToggle } from './UIVersionToggle';
export { WorkerDetailV2 } from './WorkerDetail.v2';

// New Account Type Components
export { AppointmentsScreen } from './AppointmentsScreen';
export { AvailabilityCalendar } from './AvailabilityCalendar';
export { ManageAvailabilityScreen } from './ManageAvailabilityScreen';
export { WorkerAvailabilitySettings } from './WorkerAvailabilitySettings';

// Freelancer Screens
export { EarningsScreen } from './EarningsScreen';
export { EarningsScreenWrapper } from './EarningsScreenWrapper';
export { JobInvitations } from './JobInvitations';
export { JobInvitationsWrapper } from './JobInvitationsWrapper';
export { PastJobsScreen } from './PastJobsScreen';
export { PastJobsWrapper } from './PastJobsWrapper';
export { PaymentVerificationScreen } from './PaymentVerificationScreen';

// Hiring Manager Screens
export { AllJobsScreen } from './AllJobsScreen';
export { AllJobsScreenWrapper } from './AllJobsScreenWrapper';
export { ApplicationsTab } from './ApplicationsTab';
export { DashboardTab } from './DashboardTab';
export { WorkerPublicBookingsTab } from './WorkerPublicBookingsTab';
export { EditJobScreen } from './EditJobScreen';
export { EditJobScreenWrapper } from './EditJobScreenWrapper';
export { JobDetailScreen } from './JobDetailScreen';
export { JobDetailScreenWrapper } from './JobDetailScreenWrapper';
export { ApplicantJobPostingScreen } from './ApplicantJobPostingScreen';
export { PostJobScreen } from './PostJobScreen';
