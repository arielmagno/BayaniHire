# BayaniHire Screens - Complete UI Implementation

This document describes all 21 React screen components created for the BayaniHire "Tinder for skilled workers" transformation.

## 🎨 Design System

All screens use a centralized design system located at:

- **Design Tokens**: `src/styles/design-tokens.ts`
- **UI Components**: `src/components/ui/` (Button, Input, Card, Badge)

### Brand Colors

- **Primary (Teal)**: `#16A696`
- **Secondary (Yellow)**: `#FDB913`
- **Accent (Coral)**: `#FF6B6B`

### Typography

- **Font Family**: Inter
- **Mobile Base**: 393px width

## 📱 All 21 Screens

### Onboarding & Setup (Screens 1-4, 12)

#### 1. SplashScreen

- **Path**: `src/components/screens/SplashScreen.tsx`
- **Purpose**: App entry with logo animation and language selection
- **Features**: EN/TL/CEB language picker, gradient background
- **Props**: `onContinue`, `onLanguageSelect`

#### 2. OnboardingPurpose

- **Path**: `src/components/screens/OnboardingPurpose.tsx`
- **Purpose**: Select "Find Workers", "Offer Services", or "Both"
- **Features**: Large option cards, progress indicator (1 of 3)
- **Props**: `onSelect`

#### 3. OnboardingSkills

- **Path**: `src/components/screens/OnboardingSkills.tsx`
- **Purpose**: Multi-select skill categories
- **Features**: 15 skill categories, voice input button, search
- **Props**: `onContinue`, `onBack`

#### 4. OnboardingLocation

- **Path**: `src/components/screens/OnboardingLocation.tsx`
- **Purpose**: Get user location via geolocation or manual entry
- **Features**: Geolocation API, map preview, manual fallback
- **Props**: `onContinue`, `onBack`

#### 12. ModeSelector

- **Path**: `src/components/screens/ModeSelector.tsx`
- **Purpose**: Choose between Workers or Equipment Rentals mode
- **Features**: Two large mode cards, gradient background
- **Props**: `onSelectMode`

### Core Swipe Experience (Screens 5-9)

#### 5. CardStackView

- **Path**: `src/components/screens/CardStackView.tsx`
- **Purpose**: Main Tinder-style swipe interface
- **Features**: Drag gestures, stacked cards with depth, swipe indicators
- **Props**: `profiles`, `onLike`, `onPass`, `onViewProfile`

#### 6. ProfileDetailModal

- **Path**: `src/components/screens/ProfileDetailModal.tsx`
- **Purpose**: Expanded profile view in slide-up modal
- **Features**: Photo gallery, bio, skills, availability, reviews, portfolio
- **Props**: `profile`, `onClose`, `onLike`, `onPass`

#### 7. MatchNotificationModal

- **Path**: `src/components/screens/MatchNotificationModal.tsx`
- **Purpose**: "It's a Match!" celebration screen
- **Features**: Confetti animation, two profile photos, auto-dismiss
- **Props**: `yourPhoto`, `matchedUserPhoto`, `matchedUserName`, `onSendMessage`, `onKeepSwiping`

#### 8. EmptyState

- **Path**: `src/components/screens/EmptyState.tsx`
- **Purpose**: No more profiles nearby message
- **Features**: Expand distance, browse all, refresh options
- **Props**: `currentDistance`, `onExpandDistance`, `onBrowseAll`, `onRefresh`

#### 9. DailyLimitReached

- **Path**: `src/components/screens/DailyLimitReached.tsx`
- **Purpose**: Paywall modal for free tier limit
- **Features**: Countdown timer, upgrade benefits, pricing
- **Props**: `likesUsed`, `dailyLimit`, `resetHours`, `onUpgrade`, `onMaybeLater`

### Messaging & Matches (Screens 10-11)

#### 10. MatchesList

- **Path**: `src/components/screens/MatchesList.tsx`
- **Purpose**: Grid of matched profiles
- **Features**: Search, tabs (Workers/Rentals), unread badges
- **Props**: `matches`, `onMatchClick`, `currentTab`, `onTabChange`

#### 11. ChatInterface

- **Path**: `src/components/screens/ChatInterface.tsx`
- **Purpose**: One-on-one messaging
- **Features**: Real-time messages, safety banner, date dividers, read receipts
- **Props**: `matchName`, `matchPhoto`, `messages`, `onSendMessage`, `onBack`, `onViewProfile`, `onReport`, `onBlock`

### Navigation (Screen 13)

#### 13. BottomNavigation

- **Path**: `src/components/screens/BottomNavigation.tsx`
- **Purpose**: Main app navigation bar
- **Features**: 5 tabs (For You, Browse, Matches, Profile, More), badge counts
- **Props**: `activeTab`, `onTabChange`, `matchesCount`

### Dual-Mode Features (Screen 14)

#### 14. EquipmentRentalCard

- **Path**: `src/components/screens/EquipmentRentalCard.tsx`
- **Purpose**: Variant of worker card for equipment rentals
- **Features**: Daily/weekly rates, availability, condition badges, specifications
- **Props**: `equipment`, `style`, `isDragging`, `dragX`

### Premium Features (Screens 15-16)

#### 15. SeeWhoLikedYou

- **Path**: `src/components/screens/SeeWhoLikedYou.tsx`
- **Purpose**: Blurred grid showing users who liked you
- **Features**: Blurred photos, lock overlay, upgrade CTA
- **Props**: `likeCount`, `blurredPhotos`, `onUpgrade`

#### 16. PricingPage

- **Path**: `src/components/screens/PricingPage.tsx`
- **Purpose**: 3-tier subscription comparison
- **Features**: Monthly/yearly toggle, feature lists, save 17% badge
- **Tiers**: Free, BayaniPro (₱199/mo), BayaniPremier (₱499/mo)
- **Props**: `onSelectPlan`, `onClose`

### Profile & Trust (Screens 17-18)

#### 17. UserProfile

- **Path**: `src/components/screens/UserProfile.tsx`
- **Purpose**: User's own profile or viewing others
- **Features**: Stats grid, tabs (About/Portfolio), edit mode, verification CTA
- **Props**: `user`, `isOwnProfile`, `onEdit`, `onSettings`, `onVerify`

#### 18. VerificationFlow

- **Path**: `src/components/screens/VerificationFlow.tsx`
- **Purpose**: Progressive 4-tier verification wizard
- **Levels**:
  - Level 1: Phone verification (+20% visibility)
  - Level 2: Phone + Email (+50% visibility)
  - Level 3: Level 2 + Government ID (+100% visibility + Blue checkmark)
  - Level 4: Level 3 + Background check (Featured + Gold checkmark)
- **Props**: `onComplete`, `onSkip`

### Browse & Discovery (Screens 19-21)

#### 19. GridMapView

- **Path**: `src/components/screens/GridMapView.tsx`
- **Purpose**: Alternative browse interface (Grid/Map toggle)
- **Features**: View mode switch, filter button, profile cards
- **Props**: `profiles`, `onProfileClick`, `onFilterClick`

#### 20. TutorialOverlay

- **Path**: `src/components/screens/TutorialOverlay.tsx`
- **Purpose**: 5-step contextual onboarding tooltips
- **Features**: Spotlight effect, progress dots, skip option
- **Steps**: Swipe, View Profile, Filters, Matches, Browse
- **Props**: `onComplete`, `onSkip`

#### 21. VoiceInputUI

- **Path**: `src/components/screens/VoiceInputUI.tsx`
- **Purpose**: Voice search for skills/services
- **Features**: Waveform visualization, multi-language, transcript display
- **Props**: `onTranscript`, `onClose`, `language`, `onLanguageChange`

## 🚀 Testing the Screens

### Method 1: Demo App (Recommended)

```bash
# Replace main App.tsx temporarily
cp src/App.demo.tsx src/App.tsx

# Start dev server
npm run dev
```

The demo app includes:

- Navigation between all screens
- Mock data for testing
- Dev navigation panel (bottom-right) to jump to any screen

### Method 2: Individual Component Testing

```tsx
import { CardStackView } from "./components/screens";

// Use in your component
<CardStackView
  profiles={mockProfiles}
  onLike={(id) => console.log("Liked:", id)}
  onPass={(id) => console.log("Passed:", id)}
  onViewProfile={(id) => console.log("View:", id)}
/>;
```

## 📦 Dependencies

All screens use these dependencies (already in package.json):

- **React 19.0.0**: Core framework
- **Framer Motion 12.23.4**: Animations and gestures
- **Lucide React 0.469.0**: Icons (500+ available)
- **Tailwind CSS 4.1.0**: Styling

## 🎯 Next Steps

### Milestone 1: Matching Foundation (Next)

1. **Connect to Firebase**: Replace mock data with Firestore queries
2. **Implement Auth**: Google OAuth via Firebase
3. **Matching Algorithm**: Create basic compatibility scoring
4. **Real-time Updates**: Add Firestore listeners for new matches

### Test Checklist

- [ ] All screens render without errors
- [ ] Transitions between screens work smoothly
- [ ] Gestures (swipe, tap, drag) function correctly
- [ ] Responsive on mobile (393px) and tablet
- [ ] Color scheme matches brand guidelines
- [ ] Animations are smooth (60fps)

## 📁 File Structure

```
src/
├── styles/
│   └── design-tokens.ts          # Central design system
├── components/
│   ├── ui/
│   │   ├── Button.tsx            # 5 variants, 3 sizes
│   │   ├── Input.tsx             # Form input with states
│   │   ├── Card.tsx              # Card + Badge components
│   │   └── index.ts
│   └── screens/
│       ├── SplashScreen.tsx      # Screen 1
│       ├── OnboardingPurpose.tsx # Screen 2
│       ├── OnboardingSkills.tsx  # Screen 3
│       ├── OnboardingLocation.tsx# Screen 4
│       ├── CardStackView.tsx     # Screen 5
│       ├── ProfileDetailModal.tsx# Screen 6
│       ├── MatchNotificationModal.tsx # Screen 7
│       ├── EmptyState.tsx        # Screen 8
│       ├── DailyLimitReached.tsx # Screen 9
│       ├── MatchesList.tsx       # Screen 10
│       ├── ChatInterface.tsx     # Screen 11
│       ├── ModeSelector.tsx      # Screen 12
│       ├── BottomNavigation.tsx  # Screen 13
│       ├── EquipmentRentalCard.tsx # Screen 14
│       ├── SeeWhoLikedYou.tsx    # Screen 15
│       ├── PricingPage.tsx       # Screen 16
│       ├── UserProfile.tsx       # Screen 17
│       ├── VerificationFlow.tsx  # Screen 18
│       ├── GridMapView.tsx       # Screen 19
│       ├── TutorialOverlay.tsx   # Screen 20
│       ├── VoiceInputUI.tsx      # Screen 21
│       └── index.ts
└── App.demo.tsx                  # Demo app with all screens
```

## 🎨 Design Decisions

### Why These Components?

1. **Tinder-Style Swipe**: Core mechanic for quick matching decisions
2. **Progressive Disclosure**: Profile cards → Detail modal for efficiency
3. **Trust Signals**: 4-tier verification system builds confidence
4. **Dual-Mode**: Workers + Equipment Rentals in one app (unique value prop)
5. **Voice Search**: Reduces friction for Filipino users (multi-language support)
6. **Freemium Model**: Clear upgrade path with 3 tiers

### Mobile-First

All screens are optimized for mobile (393px base) with:

- Touch-friendly tap targets (44px minimum)
- Thumb-zone navigation (bottom tabs)
- Swipe gestures over complex controls
- Progressive web app (PWA) ready

## 💡 Tips

1. **Routing**: Add React Router for production navigation
2. **State Management**: Consider Zustand or Context for global state
3. **Image Optimization**: Use Next.js Image or similar for production
4. **Accessibility**: Add ARIA labels and keyboard navigation
5. **Analytics**: Track swipe patterns, match rates, conversion funnels

## 🐛 Known Limitations

- Map view uses placeholder (integrate Pigeon Maps)
- Voice input simulated (integrate Web Speech API)
- Mock data only (connect to Firebase)
- No persistence (add localStorage/Firebase)
- Static images (use CDN or Firebase Storage)

---

**All 21 screens complete!** Ready for Milestone 1: Matching Foundation implementation.
