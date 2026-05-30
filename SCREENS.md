# BayaniHire Screens - Complete UI Implementation (v3)

This document describes all screen and workflow components implemented in the BayaniHire application. All components adhere strictly to the **May 2026 Brand Audit (Design System v3)**.

---

## 🎨 Design System Integration

All screens utilize the unified styling system:
- **CSS Variables / Theme**: Configured in [index.css](file:///Users/ariel.magno/Documents/Projects/BayaniHire-main/src/index.css)
- **TypeScript Tokens**: Configured in [design-tokens.ts](file:///Users/ariel Magno/Documents/Projects/BayaniHire-main/src/styles/design-tokens.ts)
- **Colors**: Core Dagat teal (`#12A898` / `d60`) for trust; Apoy orange (`#FF5F1F` / `a50`) for all primary conversion CTAs; Araw gold (`#F0A500` / `g50`) for achievements/earnings; Pos green (`#16A057`) for success.
- **Typography**: Dual font system with Bricolage Grotesque (`font-brand`) for headers/rates/prices and Figtree (`font-body`) for body text/inputs/buttons.

---

## 📱 Screen Directory by Module

### 1. Authentication & Onboarding

#### Splash Screen
- **Path**: `src/components/screens/SplashScreen.tsx`
- **Purpose**: App entry screen with logo animation and localization.
- **Features**: Trilingual picker (English, Tagalog, Cebuano), animated entry.

#### Auth Modal
- **Path**: `src/components/screens/AuthModal.tsx`
- **Purpose**: Login and sign-up dialog.
- **Features**: Google Sign-In and SMS OTP verification steps, with validation.

#### Onboarding Carousel
- **Path**: `src/components/screens/OnboardingCarousel.tsx`
- **Purpose**: Dynamic intro slider introducing the swipe-to-hire concept.
- **Features**: Framer Motion slider, illustrative onboarding steps.

#### Onboarding Purpose
- **Path**: `src/components/screens/OnboardingPurpose.tsx`
- **Purpose**: Prompt the user to select their role.
- **Features**: "Find Workers", "Offer Services", or "Both" option cards.

#### Onboarding Skills
- **Path**: `src/components/screens/OnboardingSkills.tsx`
- **Purpose**: Worker setup category selector.
- **Features**: 15+ skill categories, search autocomplete, voice input support.

#### Onboarding Location
- **Path**: `src/components/screens/OnboardingLocation.tsx`
- **Purpose**: Get geolocated or manual service area.
- **Features**: Geolocation API, Nominatim manual lookup integration, map preview.

#### Profile Setup Wizard
- **Path**: `src/components/screens/ProfileSetupWizard.tsx`
- **Purpose**: Progressive wizard for completing missing profile fields.
- **Features**: Dynamic steps, validation checks, skips, and saving to Firestore.

#### Guest Mode Prompt
- **Path**: `src/components/screens/GuestModePrompt.tsx`
- **Purpose**: Alert unauthenticated users that an action requires sign-in.
- **Features**: Block overlays, high-visibility CTA to open Auth Modal.

#### Tutorial Overlay
- **Path**: `src/components/screens/TutorialOverlay.tsx`
- **Purpose**: Interactive tooltips showing swipe card directions and gestures.
- **Features**: Spotlight cutout mask, multi-step onboarding prompts.

---

### 2. Core Swipe & Discovery

#### Card Stack View (Swipe Screen)
- **Path**: `src/components/screens/CardStackView.v2.tsx`
- **Purpose**: Primary Tinder-style matchmaking board for clients and workers.
- **Features**: Framer Motion drag gestures, stacked cards, visual like/pass stamps, and rate indicators.

#### Profile Detail Modal
- **Path**: `src/components/screens/ProfileDetailModal.tsx`
- **Purpose**: Detailed worker profile viewed by tapping a card in the stack.
- **Features**: Full bio, portfolio gallery grid, customer testimonials, skills checklist, availability status, and rate tags.

#### Grid Map View
- **Path**: `src/components/screens/GridMapView.v2.tsx`
- **Purpose**: Alternative grid list and map search for finding workers.
- **Features**: Leaflet.js map integration with custom HTML pins, grid toggle, quick skill tags.

#### Advanced Filters Modal
- **Path**: `src/components/screens/AdvancedFiltersModal.tsx` / `FilterBottomSheet.tsx`
- **Purpose**: Filter workers by location distance, rating, rates, and availability.
- **Features**: Slider inputs, custom pill buttons, and real-time count updating.

#### Match Celebration Modal
- **Path**: `src/components/screens/MatchNotificationModal.tsx`
- **Purpose**: Pop-up window when mutual swipe interest occurs.
- **Features**: Confetti shower animation, side-by-side profile photos, and "Send Message" prompt.

#### Empty State
- **Path**: `src/components/screens/EmptyState.tsx`
- **Purpose**: Screen showing no more profiles are nearby.
- **Features**: Expand radius button, browse all listings, refresh triggers.

#### Daily Limit Reached
- **Path**: `src/components/screens/DailyLimitReached.tsx` / `SeeWhoLikedYou.tsx`
- **Purpose**: Upgrade paywalls for free accounts.
- **Features**: Blurred image lists, countdown timers, upgrade CTAs.

#### Pricing Page
- **Path**: `src/components/screens/PricingPage.tsx`
- **Purpose**: Premium tiers selector.
- **Features**: Monthly/Yearly discount switches, comparison grids (Free, BayaniPro, BayaniPremier).

---

### 3. Messaging & Negotiation

#### Matches List
- **Path**: `src/components/screens/MatchesList.v2.tsx` (wrapped by `MatchesListWrapper.v2.tsx`)
- **Purpose**: Messaging inbox listing active conversations.
- **Features**: Active/All/Archived filter tabs, pinned chats persistent in localStorage, match quality scores, and unread badges.

#### Chat Interface
- **Path**: `src/components/screens/ChatInterface.v2.tsx` (wrapped by `ChatInterfaceWrapper.v2.tsx`)
- **Purpose**: Real-time messaging and contract agreement board.
- **Features**: Sticky header with worker details, quick action menu, rate negotiation panel, safety warning, and job tracker.

#### Rate Negotiation Widget
- **Path**: Embedded inside `ChatInterface.v2.tsx`
- **Purpose**: Slide-up rate agreement board.
- **Features**: Custom price input, currency formatter, and message card with Accept/Counter/Decline buttons.

---

### 4. Workflows & Active Job Tracking

#### Booking Wizard
- **Path**: `src/components/screens/BookingScreen.tsx` / `BookingFinalizeStep.tsx`
- **Purpose**: Progressive form for booking a matched worker.
- **Features**: Schedule selection, address input, description area, and estimated fee.

#### Worker Booking Requests Screen
- **Path**: `src/components/screens/WorkerBookingRequestsScreen.tsx`
- **Purpose**: Workers' panel for reviewing job inquiries.
- **Features**: Job details view, accept/decline action triggers.

#### QR Code Check-In
- **Path**: `src/components/screens/QRCheckin.tsx`
- **Purpose**: Proximity-locked job check-in system for fraud prevention.
- **Features**: 1-hour expiration countdown, GPS proximity validator (within 100m) with fallback 6-digit PIN code.

#### Trabaho Tracker
- **Path**: `src/components/screens/TrabahoTracker.tsx` (formerly `TrabahoTracker.v2.tsx`)
- **Purpose**: Active job timer and photo logger.
- **Features**: Real-time work timer, photo attachment limits (max 3), note inputs, and real-time cost calculation.

#### Payment Verification Screen
- **Path**: `src/components/screens/PaymentVerificationScreen.tsx`
- **Purpose**: Offline payment logger and dispute resolution screen.
- **Features**: Offline method selector (GCash, Cash, etc.), receipt photo uploader, worker verification, and 24-hour auto-escalation timer.

#### Pasabog Broadcast
- **Path**: `src/components/screens/PasabogBroadcast.tsx`
- **Purpose**: Emergency/urgent job posting system.
- **Features**: Broadcast target selection, pricing multipliers, and map coverage circle uploader.

#### Voice Search UI
- **Path**: `src/components/screens/VoiceInputUI.tsx` / `src/components/ui/MicDictationButton.tsx`
- **Purpose**: Voice-to-text service search.
- **Features**: Waveform animations, Web Speech API integration, and Tagalog fallback transcription.

---

### 5. Worker & Hirer Profiles

#### Unified Profile
- **Path**: `src/components/screens/UnifiedProfile.tsx`
- **Purpose**: Central profile dashboard.
- **Features**: Dual-role switcher (Freelancer / Hiring Manager), availability calendar calendar, verification badges, and menu links.

#### Availability Calendar Settings
- **Path**: `src/components/screens/WorkerAvailabilitySettings.tsx` / `ManageAvailabilityScreen.tsx`
- **Purpose**: Detailed worker availability calendar editor.
- **Features**: Daily slots selector, "Available Now" toggle, copy-to-all-days, and custom presets.

#### Earnings Screen
- **Path**: `src/components/screens/EarningsScreen.tsx` (wrapped by `EarningsScreenWrapper.tsx`)
- **Purpose**: Wallet and credit tracking panel for workers.
- **Features**: Golden Araw-tinted stats cards, transaction histories, and filtering.

#### Job Invitations Screen
- **Path**: `src/components/screens/JobInvitations.tsx` (wrapped by `JobInvitationsWrapper.tsx`)
- **Purpose**: Incoming work request list.
- **Features**: Accept/decline buttons, optimistic status updates, and toast messages.

#### Past Jobs Screen
- **Path**: `src/components/screens/PastJobsScreen.tsx` (wrapped by `PastJobsWrapper.tsx`)
- **Purpose**: Completed work history panel.
- **Features**: Bidirectional views (worker and employer), review prompt triggers.

---

### 6. Hiring Manager Job Board

#### Dashboard Tab
- **Path**: `src/components/screens/DashboardTab.tsx`
- **Purpose**: Employer control panel.
- **Features**: Active job posts count, applicant notifications, and quick post CTA.

#### All Jobs Screen
- **Path**: `src/components/screens/AllJobsScreen.tsx` (wrapped by `AllJobsScreenWrapper.tsx`)
- **Purpose**: Employer's active and draft job listings board.
- **Features**: List filtering, status banners, edit and delete buttons.

#### Post & Edit Job Screens
- **Path**: `src/components/screens/PostJobScreen.tsx` / `EditJobScreen.tsx`
- **Purpose**: Form wizards for creating or editing job listings.
- **Features**: Title, description, skills, location, fixed/range pricing, and priority boosts.

#### Applicant Job Posting Screen
- **Path**: `src/components/screens/ApplicantJobPostingScreen.tsx`
- **Purpose**: List of applicants who matched with or applied to a job post.
- **Features**: Fit scoring, contact unlock buttons, and quick messaging.

#### Job Detail Screen
- **Path**: `src/components/screens/JobDetailScreen.tsx` (wrapped by `JobDetailScreenWrapper.tsx`)
- **Purpose**: Detailed page for a job post viewable by applicants.
- **Features**: Required skills list, payment method tag, location map previews, and swipe card previews.

---

### 7. Skill Offerings & Feed (Experimental)

#### Skill Offering Wizard
- **Path**: `src/components/screens/SkillOfferingWizardScreen.tsx`
- **Purpose**: Wizard for publishing worker services directly to a marketplace.
- **Features**: Detailed form (service title, skills description, service area cities, pricing details fixed/hourly/daily/negotiable), and uploader.

#### Skill Interest Inbox
- **Path**: `src/components/screens/SkillInterestInboxScreen.tsx`
- **Purpose**: Inbox displaying employers interested in a worker's published service cards.
- **Features**: Client contact card lists, uploader status, and quick messages.

#### Service Offering Detail
- **Path**: `src/components/screens/ServiceOfferingDetailScreen.tsx`
- **Purpose**: Profile-style page displaying worker offerings.
- **Features**: Skills details, pricing, coverage areas, and "Express Interest" CTA.

#### Feed View & Feed Detail Modal
- **Path**: `src/components/screens/FeedView.v2.tsx` / `FeedDetailModal.tsx`
- **Purpose**: Community dashboard feed with posts and project updates.
- **Features**: Likes, comments, sharing cards, and detail modal zoom-ins.
