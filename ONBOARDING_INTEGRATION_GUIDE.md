# Onboarding & Authentication Integration Guide
## Step-by-Step Implementation for App.tsx

**Created:** May 14, 2026  
**Status:** Ready for Integration

---

## 📦 What We've Built

### New Components
1. ✅ **OnboardingCarousel** - 3-slide splash screens
2. ✅ **AuthModal** - Email/password + Google authentication
3. ✅ **RoleSelectionScreen** - Worker/Employer/Both selection
4. ✅ **ProfileSetupWizard** - Multi-step profile form
5. ✅ **GuestModePrompt** - Conversion modal for guests

### New Utilities
1. ✅ **guestMode.ts** - Guest state management
2. ✅ **authGuards.ts** - Protection helpers
3. ✅ **AuthContext** - Updated with email/password methods

---

## 🔧 Integration Steps

### Step 1: Import New Components in App.tsx

Add these imports at the top of App.tsx:

```typescript
import {
  OnboardingCarousel,
  AuthModal,
  RoleSelectionScreen,
  ProfileSetupWizard,
  GuestModePrompt,
  // ... existing imports
} from './components/screens';

import {
  getGuestState,
  incrementProfileView,
  hasReachedSwipeLimit,
  getRemainingSwipes,
  recordPromptShown,
  clearGuestState,
  isGuestMode,
} from './lib/guestMode';

import {
  isProfileComplete,
  needsRoleSelection,
  canAccessFeature,
} from './lib/authGuards';
```

### Step 2: Add New Screen Types

Update the Screen type union:

```typescript
type Screen =
  | 'onboarding-carousel'  // NEW
  | 'auth-modal'           // NEW
  | 'role-selection'       // NEW
  | 'profile-setup'        // NEW
  | 'splash'
  | 'mode-selector'
  // ... existing screens
```

### Step 3: Add New State Variables

Add these state variables to App component:

```typescript
function App({ currentUser }: AppProps) {
  // ... existing state

  // Guest mode state
  const [isGuest, setIsGuest] = useState(isGuestMode());
  const [guestSwipeCount, setGuestSwipeCount] = useState(0);
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [guestPromptTrigger, setGuestPromptTrigger] = useState<
    'swipe-limit' | 'view-profile' | 'message' | 'booking' | 'post-job'
  >('swipe-limit');

  // Auth modal state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'login'>('signup');

  // Onboarding state
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(
    localStorage.getItem('bayani_seen_onboarding') === 'true'
  );
  const [selectedRole, setSelectedRole] = useState<AccountType | 'both' | null>(null);

  // ... rest of existing state
}
```

### Step 4: Add Initial Screen Logic

Replace the splash screen initial logic with onboarding detection:

```typescript
// Determine initial screen based on user state
const getInitialScreen = (): Screen => {
  const { user, profile } = useAuth();

  // 1. First time users see onboarding carousel
  if (!hasSeenOnboarding && !user) {
    return 'onboarding-carousel';
  }

  // 2. Authenticated but no profile -> show role selection
  if (user && !profile) {
    return 'role-selection';
  }

  // 3. Has profile but incomplete -> show profile setup
  if (user && profile && !isProfileComplete(profile)) {
    return 'profile-setup';
  }

  // 4. Authenticated and complete -> show main app (card-stack or grid-map)
  if (user && profile && isProfileComplete(profile)) {
    return activeTab === 'tahanan' ? 'card-stack' : 'grid-map';
  }

  // 5. Guest mode -> show main app with limits
  return 'card-stack';
};

const [currentScreen, setCurrentScreen] = useState<Screen>(getInitialScreen());
```

### Step 5: Add Auth Handler Functions

Add these handler functions before the return statement:

```typescript
// ============= AUTH HANDLERS =============

const handleOnboardingComplete = () => {
  localStorage.setItem('bayani_seen_onboarding', 'true');
  setHasSeenOnboarding(true);
  // Show auth modal for signup
  setAuthModalMode('signup');
  setShowAuthModal(true);
};

const handleSkipOnboarding = () => {
  localStorage.setItem('bayani_seen_onboarding', 'true');
  setHasSeenOnboarding(true);
  // Allow guest browsing
  setIsGuest(true);
  setCurrentScreen('card-stack');
};

const handleSignUpWithEmail = async (
  email: string,
  password: string,
  name: string
) => {
  await signUpWithEmail(email, password, name);
  // After signup, show role selection
  setShowAuthModal(false);
  setCurrentScreen('role-selection');
};

const handleLoginWithEmail = async (email: string, password: string) => {
  await signInWithEmail(email, password);
  setShowAuthModal(false);
  
  // Check if profile is complete
  if (profile && isProfileComplete(profile)) {
    setCurrentScreen('card-stack');
  } else if (profile && needsRoleSelection(profile)) {
    setCurrentScreen('role-selection');
  } else {
    setCurrentScreen('profile-setup');
  }
};

const handleGoogleAuth = async () => {
  await signInWithGoogle();
  setShowAuthModal(false);
  
  // Check if profile is complete
  if (profile && isProfileComplete(profile)) {
    setCurrentScreen('card-stack');
  } else if (profile && needsRoleSelection(profile)) {
    setCurrentScreen('role-selection');
  } else {
    setCurrentScreen('profile-setup');
  }
};

const handleRoleSelected = (role: AccountType | 'both') => {
  setSelectedRole(role);
  setCurrentScreen('profile-setup');
};

const handleProfileSetupComplete = async (profileData: Partial<UserProfile>) => {
  // Save profile data to Firestore
  await updateUserProfile(user!.uid, profileData);
  
  // Clear guest state if was browsing as guest
  clearGuestState();
  setIsGuest(false);
  
  // Refresh profile and go to main app
  await refreshProfile();
  setCurrentScreen('card-stack');
};

// ============= GUEST MODE HANDLERS =============

const handleGuestSwipe = (direction: 'left' | 'right') => {
  if (!isGuest) return;

  const limitReached = incrementProfileView();
  setGuestSwipeCount(getRemainingSwipes());

  if (limitReached) {
    setGuestPromptTrigger('swipe-limit');
    setShowGuestPrompt(true);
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

const handleGuestSignUp = () => {
  setShowGuestPrompt(false);
  setAuthModalMode('signup');
  setShowAuthModal(true);
};

const handleGuestLogin = () => {
  setShowGuestPrompt(false);
  setAuthModalMode('login');
  setShowAuthModal(true);
};
```

### Step 6: Add Screen Rendering

Add these new screens to the render section:

```typescript
{currentScreen === 'onboarding-carousel' && (
  <OnboardingCarousel
    onComplete={handleOnboardingComplete}
    onSkip={handleSkipOnboarding}
  />
)}

{currentScreen === 'role-selection' && (
  <RoleSelectionScreen
    onSelect={handleRoleSelected}
    userName={user?.displayName || ''}
  />
)}

{currentScreen === 'profile-setup' && (
  <ProfileSetupWizard
    accountType={selectedRole || 'freelancer'}
    userId={user!.uid}
    initialName={user?.displayName || ''}
    initialEmail={user?.email || ''}
    initialPhotoURL={user?.photoURL || ''}
    onComplete={handleProfileSetupComplete}
  />
)}

{/* Auth Modal - Global */}
<AuthModal
  isOpen={showAuthModal}
  mode={authModalMode}
  onClose={() => setShowAuthModal(false)}
  onSignUpWithEmail={handleSignUpWithEmail}
  onLoginWithEmail={handleLoginWithEmail}
  onGoogleAuth={handleGoogleAuth}
  onSwitchMode={() =>
    setAuthModalMode(authModalMode === 'signup' ? 'login' : 'signup')
  }
/>

{/* Guest Mode Prompt - Global */}
<GuestModePrompt
  isOpen={showGuestPrompt}
  trigger={guestPromptTrigger}
  remainingSwipes={getRemainingSwipes()}
  onSignUp={handleGuestSignUp}
  onLogin={handleGuestLogin}
  onClose={() => setShowGuestPrompt(false)}
/>
```

### Step 7: Update Existing Screens with Auth Guards

Wrap protected features with auth checks:

```typescript
// Example: In CardStackView onSwipe handler
const handleSwipe = (direction: 'left' | 'right') => {
  if (isGuest) {
    handleGuestSwipe(direction);
    return;
  }
  
  // Normal swipe logic
  // ...
};

// Example: In WorkerDetailV2
const handleViewFullProfile = () => {
  if (isGuest) {
    handleGuestViewProfile();
    return;
  }
  
  setCurrentScreen('worker-detail');
};

// Example: In messaging
const handleMessage = () => {
  if (isGuest) {
    handleGuestMessage();
    return;
  }
  
  // Open chat
  setCurrentScreen('chat');
};

// Example: In booking
const handleBook = () => {
  if (isGuest) {
    handleGuestBooking();
    return;
  }
  
  setCurrentScreen('booking');
};
```

### Step 8: Add Profile Completion Banner (Optional)

Add a profile completion nudge in the user profile screen:

```typescript
{currentScreen === 'user-profile' && profile && (
  <>
    {/* Profile completion banner */}
    {calculateProfileCompletion(profile) < 100 && (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-g10 border-l-4 border-g50 p-4 mx-4 mt-4 rounded-lg"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-body font-semibold text-sm text-i0">
              Complete your profile
            </p>
            <p className="font-body text-xs text-i2 mt-0.5">
              {calculateProfileCompletion(profile)}% complete
            </p>
          </div>
          <button
            onClick={() => setCurrentScreen('profile-setup')}
            className="bg-g50 hover:bg-g60 text-wh px-4 py-2 rounded-xl font-body font-semibold text-sm transition-colors"
          >
            Continue
          </button>
        </div>
      </motion.div>
    )}

    <UnifiedProfile
      profile={profile}
      // ... other props
    />
  </>
)}
```

---

## 🎯 Testing Checklist

After integration, test these flows:

### New User Flow
- [ ] See onboarding carousel (3 slides)
- [ ] Click "Simulan Ngayon" on last slide
- [ ] See auth modal
- [ ] Sign up with email (receive verification)
- [ ] See role selection screen
- [ ] Choose "Worker" → see worker profile setup
- [ ] Choose "Employer" → see employer profile setup
- [ ] Choose "Both" → see combined profile setup
- [ ] Complete profile → enter main app

### Guest Mode Flow
- [ ] Skip onboarding
- [ ] Browse map as guest
- [ ] Swipe up to 10 profiles
- [ ] See "swipe limit" prompt on 11th swipe
- [ ] Click "View Profile" → see prompt
- [ ] Click message → see prompt
- [ ] Sign up from prompt → complete flow

### Returning User Flow
- [ ] Already logged in → go straight to main app
- [ ] Logged in but incomplete profile → see profile setup
- [ ] Complete profile → access all features

### Auth Methods
- [ ] Email/password signup works
- [ ] Email verification sent
- [ ] Email/password login works
- [ ] Google OAuth signup works
- [ ] Google OAuth login works
- [ ] Password validation works
- [ ] Error messages display correctly

---

## 🚀 Launch Checklist

Before deploying to production:

- [ ] All TypeScript errors resolved
- [ ] All auth flows tested on mobile
- [ ] Email verification template configured in Firebase
- [ ] Google OAuth configured in Firebase Console
- [ ] Guest mode limits work correctly
- [ ] Profile completion calculation accurate
- [ ] All brand colors used correctly
- [ ] All icons are Lucide React (no emoji)
- [ ] Animations smooth on low-end devices
- [ ] Error handling covers edge cases
- [ ] Loading states for all async operations

---

## 📝 Notes

- **Guest State**: Stored in localStorage, cleared on signup
- **Profile Completion**: Calculated in real-time, 0-100%
- **Auth Guards**: Protect messaging, booking, job posting
- **Role Selection**: Can be changed later in profile settings
- **Dual Roles**: "Both" creates two profiles (toggle in UI)

---

## 🔗 Related Files

- `src/components/screens/OnboardingCarousel.tsx`
- `src/components/screens/AuthModal.tsx`
- `src/components/screens/RoleSelectionScreen.tsx`
- `src/components/screens/ProfileSetupWizard.tsx`
- `src/components/screens/GuestModePrompt.tsx`
- `src/lib/guestMode.ts`
- `src/lib/authGuards.ts`
- `src/context/AuthContext.tsx`

---

**Next Step:** Integrate these changes into App.tsx following the steps above.
