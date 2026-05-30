# Screen Index (Focus: Unstaged Changes)

Updated: 2026-05-30

## 1) Active app screens (wired in `src/App.tsx`)

These are the screen keys currently handled by the main `switch (currentScreen)` flow:

- `splash`
- `mode-selector`
- `onboarding-purpose`
- `onboarding-skills`
- `onboarding-location`
- `tutorial`
- `card-stack`
- `matches-list`
- `chat`
- `worker-detail`
- `booking`
- `booking-requests`
- `manage-availability`
- `job-invitations`
- `earnings`
- `past-jobs`
- `post-job`
- `skill-offer-wizard`
- `skill-interest-inbox`
- `job-detail`
- `edit-job`
- `all-jobs`
- `komunidad`
- `grid-map`
- `user-profile`
- `verification`
- `empty-state`
- `daily-limit`
- `see-who-liked`
- `pricing`
- `voice-input`
- `accessibility-settings`
- `settings`
- `pasabog-broadcast`
- `trabaho-tracker`
- `qr-checkin`
- `service-offering-detail`
- `worker-job-detail`

## 2) Significant screen files touched in unstaged changes

Unstaged screen edits currently include:

- `src/components/screens/UnifiedProfile.tsx`
- `src/components/screens/EditProfileModal.tsx`
- `src/components/screens/ProfileDetailModal.tsx`
- `src/components/screens/PublicUserProfileScreen.tsx`
- `src/components/screens/SkillOfferingWizardScreen.tsx`
- `src/components/screens/SkillInterestInboxScreen.tsx`
- `src/components/screens/MatchesList.v2.tsx`
- `src/components/screens/MatchesListWrapper.v2.tsx`
- `src/components/screens/ChatInterface.v2.tsx`
- `src/components/screens/ChatInterfaceWrapper.v2.tsx`
- `src/components/screens/GridMapView.v2.tsx`
- `src/components/screens/CardStackView.v2.tsx`
- `src/components/screens/SwipeCard.v2.tsx`
- `src/components/screens/SwipeActions.v2.tsx`
- `src/components/screens/SwipeFilterBar.tsx`
- `src/components/screens/PostJobScreen.tsx`
- `src/components/screens/DashboardTab.tsx`
- `src/components/screens/WorkerPublicBookingsTab.tsx`

And related routing/export updates:

- `src/App.tsx`
- `src/components/screens/index.ts`

## 3) New screens added (not yet committed)

- `src/components/screens/ServiceOfferingDetailScreen.tsx`
- `src/components/screens/WorkerJobDetailScreen.tsx`
- `src/components/screens/FeedView.v2.tsx`
- `src/components/screens/FeedDetailModal.tsx`
- `src/components/screens/ClientPinVerifyModal.tsx`

## 4) Likely orphaned / duplicate / cleanup candidates

These appear removable candidates, but should be deleted only after a final pass + run:

Likely orphaned (no references found in `src/`):
- `src/components/screens/SalamatTip.tsx`
- `src/components/screens/WorkerMgaTrabahoTab.tsx` (looks superseded by `WorkerPublicBookingsTab` + newer flow)

Already being removed (staged deletions) and appear to be legacy wrappers/V1:
- `src/components/screens/AppointmentsScreen.tsx`
- `src/components/screens/BottomNavigationWrapper.tsx`
- `src/components/screens/ChatInterface.tsx`
- `src/components/screens/ChatInterfaceWrapper.tsx`
- `src/components/screens/MatchesList.tsx`
- `src/components/screens/MatchesListWrapper.tsx`
- `src/components/screens/PastJobsWrapper.tsx`
- `src/components/screens/PaymentVerificationScreen.tsx`
- `src/components/screens/WorkerDetail.v2.tsx`
- `src/components/screens/TrabahoTracker.v2.tsx`
- `src/components/screens/EquipmentRentalCard.v2.tsx`
- `src/components/screens/LoginScreen.tsx`
- `src/components/screens/LeafletMap.new.tsx`
- old profile backups (`UserProfile.OLD.tsx`, `UserProfileEnhanced.OLD.tsx`, `VisualProfile*.tsx`)

## 5) Status vs last Gemini request (quick alignment snapshot)

What looks already in-progress:
- Tagline, phone fields already exist in profile type/model and edit flow.
- Contact visibility/masking logic exists in profile display (gated by match state/privacy checks).
- Skill offering flow already supports `hourly/daily/fixed/negotiable`.
- Skills catalog exists (`skillsCatalog`) and custom skill publish-to-shared flow exists.

What still looks incomplete or needs confirmation:
- Email as private contact in profile edit/display path is not yet clearly wired.
- Tagline is still optional in `EditProfileModal` (not enforced required yet).
- Signup flow does not yet clearly enforce tagline + these expanded fields.
- Free vs Pro skill count cap (3 free / unlimited Pro) is not clearly enforced.
- Auto-collapsing section bug likely in `EditProfileModal` state behavior and still needs a direct fix.

