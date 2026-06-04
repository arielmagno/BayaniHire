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
// ❌ V1 removed: export { CommunityDashboard } from './CommunityDashboard';
export { DailyLimitReached } from './DailyLimitReached';
export { EmptyState } from './EmptyState';
// ❌ V1 removed: export { EquipmentRentalCard } from './EquipmentRentalCard';
// ❌ V1 removed: export { GridMapView } from './GridMapView';
// ❌ V1 removed: export { ListingMap } from './ListingMap'; // Old map component - use GridMapViewV2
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
export { BookingFinalizeStep } from './BookingFinalizeStep';
export { BookingScreen } from './BookingScreen';
export { BottomNavV2 } from './BottomNavigation.v2';
export { CardStackViewV2 } from './CardStackView.v2';
export { ChatInterfaceV2 } from './ChatInterface.v2';
export { ChatInterfaceWrapperV2 } from './ChatInterfaceWrapper.v2';
export { ClientPinVerifyModal } from './ClientPinVerifyModal';
export { CommunityDashboardV2 } from './CommunityDashboard.v2';
export { CompleteProfilePrompt } from './CompleteProfilePrompt';
export { EditProfileModal } from './EditProfileModal';
export { FilterBottomSheet } from './FilterBottomSheet';
export { GridMapViewV2 } from './GridMapView.v2';
export { JobSelectionModal } from './JobSelectionModal';
export { MatchesListV2 } from './MatchesList.v2';
export { MatchesListWrapperV2 } from './MatchesListWrapper.v2';
export { PasabogBroadcast } from './PasabogBroadcast';
export { PhotoUploadModal } from './PhotoUploadModal';
export { PublicUserProfileScreen } from './PublicUserProfileScreen';
export { QRCheckin } from './QRCheckin';
export { SwipeActions } from './SwipeActions.v2';
export { SwipeCard } from './SwipeCard.v2';
export { SwipeFilterBar } from './SwipeFilterBar';
export { TrabahoTracker } from './TrabahoTracker';
export { UnifiedProfile } from './UnifiedProfile';
export { WorkerBookingRequestsScreen } from './WorkerBookingRequestsScreen';
// ❌ V1 removed: export { UIVersionRouter, WithUIVersion } from './UIVersionRouter';
// ❌ V1 removed: export { UIVersionToggle } from './UIVersionToggle';

// New Account Type Components
export { AvailabilityCalendar } from './AvailabilityCalendar';
export { ManageAvailabilityScreen } from './ManageAvailabilityScreen';
export { WorkerAvailabilitySettings } from './WorkerAvailabilitySettings';

// Freelancer Screens
export { EarningsScreen } from './EarningsScreen';
export { EarningsScreenWrapper } from './EarningsScreenWrapper';
export { JobInvitations } from './JobInvitations';
export { PastJobsScreen } from './PastJobsScreen';

// Hiring Manager Screens
export { AllJobsScreen } from './AllJobsScreen';
export { AllJobsScreenWrapper } from './AllJobsScreenWrapper';
export { ApplicantJobPostingScreen } from './ApplicantJobPostingScreen';
export { ApplicationsTab } from './ApplicationsTab';
export { DashboardTab } from './DashboardTab';
export { EditJobScreen } from './EditJobScreen';
export { EditJobScreenWrapper } from './EditJobScreenWrapper';
export { JobDetailScreen } from './JobDetailScreen';
export { JobDetailScreenV2 } from './JobDetailScreen.v2';
export { JobDetailScreenWrapper } from './JobDetailScreenWrapper';
export { PostJobScreen } from './PostJobScreen.v2';
export type { JobFormData } from './PostJobScreen.v2';
export { ServiceOfferingDetailScreen } from './ServiceOfferingDetailScreen';
export { SkillInterestInboxScreen } from './SkillInterestInboxScreen';
export { SkillOfferingWizardScreenV2 as SkillOfferingWizardScreen } from './SkillOfferingWizardScreen.v2';
export { WorkerJobDetailScreen } from './WorkerJobDetailScreen';
export { WorkerPublicBookingsTab } from './WorkerPublicBookingsTab';

// Feed View (Experimental)
export { FeedDetailModal } from './FeedDetailModal';
export type { FeedItemData } from './FeedDetailModal';
export { FeedView } from './FeedView.v2';
