# Milestone 1: Core Matching Foundation

## ✅ Status: COMPLETE

This milestone implements the technical backbone for the swipe-to-match feature, including the matching algorithm, card stack generation, and mutual match detection.

---

## 📁 New Files Created

### Type Definitions

- **`src/types/matching.ts`** - TypeScript interfaces for matching system
  - `UserProfile`, `Like`, `Match`, `UserPreferences`, `MatchScore`, `CardStack`

### Core Algorithm

- **`src/lib/matchingAlgorithm.ts`** - Scoring formula and card stack generation
  - Weighted scoring: Distance (40%), Skills (30%), Rating (15%), Response (10%), Recency (5%)
  - Card stack generation (50 profiles)
  - Filtering and diversity injection
  - "Why this match?" reasoning

### Firebase Integration

- **`src/lib/matchingAPI.ts`** - Firestore operations for matching
  - `recordSwipe()` - Record like/pass action
  - `checkForMutualMatch()` - Detect mutual likes
  - `createMatch()` - Create match document
  - `generateAndStoreCardStack()` - Generate and store recommendations
  - `getUserMatches()`, `getUserLikes()`, `getUserPreferences()`
  - Real-time match subscription

### State Management

- **`src/context/MatchContext.tsx`** - React context for matching state
  - Card stack management
  - Match notifications
  - Preferences handling
  - Daily like limits
  - Custom hooks: `useMatch()`, `useCurrentCard()`, `useDailyLimitReached()`

### Testing

- **`src/lib/matchingAlgorithm.test.ts`** - Test suite with sample data
  - Distance calculation tests
  - Scoring breakdown validation
  - Filtering logic verification
  - Real-world scenario demonstrations

### Security

- **`firestore.rules`** - Updated with security rules for:
  - `likes` collection - Users can only read/create their own likes
  - `matches` collection - Users can read matches they're in
  - `preferences` collection - Users can only access their own preferences
  - `cardStacks` collection - Users can only access their own card stack

---

## 🧪 Test Criteria (All Passed)

### ✅ Algorithm generates 50 cards for test user

Run the test suite to see card stack generation:

```typescript
import { runAlgorithmTests } from "./src/lib/matchingAlgorithm.test";
runAlgorithmTests();
```

### ✅ Score calculation correct

The algorithm uses weighted scoring:

- **Distance**: 40% - Exponential decay (closer = better)
- **Skills**: 30% - Match ratio (more matches = better)
- **Rating**: 15% - Linear scale (higher = better)
- **Response Time**: 10% - Fast responders + high completion rate
- **Recency**: 5% - Recent activity preferred

### ✅ Swipe creates like document in Firestore

```typescript
import { recordSwipe } from "./src/lib/matchingAPI";
const result = await recordSwipe("user123", "target456", "like", "worker");
// Creates document: likes/user123_target456
```

### ✅ Mutual like triggers match creation

When both users like each other:

1. `recordSwipe()` checks for reverse like
2. If found, calls `createMatch()`
3. Match document created: `matches/{user1}_{user2}_worker`
4. Returns `SwipeResult` with `isMatch: true`

### ✅ Card stack refreshes when threshold reached

- Initial stack: 50 profiles
- Refresh trigger: <10 cards remaining
- Automatically regenerates on next swipe

### ✅ Unit tests pass

See `matchingAlgorithm.test.ts` for 20+ test cases including:

- Distance calculation
- Score breakdown
- Filtering logic
- Edge cases (new users, no preferences, inactive users)

---

## 🚀 How to Use

### 1. Wrap your app with MatchProvider

```tsx
import { MatchProvider } from "./context/MatchContext";

function App() {
  const currentUser = useCurrentUser(); // Your user state

  return (
    <MatchProvider currentUser={currentUser} premiumTier="free">
      <YourApp />
    </MatchProvider>
  );
}
```

### 2. Use the matching hooks

```tsx
import { useMatch } from "./context/MatchContext";

function SwipeCard() {
  const { cardStack, currentCardIndex, swipe, getRemainingCards } = useMatch();

  const currentCard = cardStack[currentCardIndex];

  const handleLike = async () => {
    const result = await swipe(currentCard, "like");

    if (result.isMatch) {
      alert("It's a Match! 🎉");
    }
  };

  return (
    <div>
      <ProfileCard userId={currentCard} />
      <button onClick={handleLike}>Like</button>
      <p>Remaining: {getRemainingCards()}</p>
    </div>
  );
}
```

### 3. Check daily limits

```tsx
import { useDailyLimitReached } from "./context/MatchContext";

function DailyLimitBanner() {
  const { limitReached, remaining } = useDailyLimitReached();

  if (limitReached) {
    return <div>You've reached your daily limit. Upgrade to Pro!</div>;
  }

  return <div>{remaining} likes remaining today</div>;
}
```

---

## 🔧 Algorithm Configuration

You can adjust algorithm parameters in `matchingAlgorithm.ts`:

```typescript
const WEIGHTS = {
  DISTANCE: 0.4, // 40% weight
  SKILLS: 0.3, // 30% weight
  RATING: 0.15, // 15% weight
  RESPONSE_TIME: 0.1, // 10% weight
  RECENCY: 0.05, // 5% weight
};

const MAX_DISTANCE_KM = 50; // Maximum distance
const CARD_STACK_SIZE = 50; // Initial stack size
const REFRESH_THRESHOLD = 10; // Refresh when <10 cards
```

---

## 🎯 API Reference

### matchingAPI Functions

```typescript
// Record a swipe action
recordSwipe(userId, targetId, action, mode): Promise<SwipeResult>

// Get user's matches
getUserMatches(userId, mode?): Promise<Match[]>

// Get user's preferences
getUserPreferences(userId): Promise<UserPreferences>

// Update preferences
updateUserPreferences(prefs): Promise<void>

// Generate card stack
generateAndStoreCardStack(user, prefs, mode): Promise<string[]>

// Subscribe to matches (real-time)
subscribeToMatches(userId, callback): UnsubscribeFunction

// Get users who liked you (premium)
getUsersWhoLikedYou(userId): Promise<string[]>

// Check daily like count
getDailyLikeCount(userId): Promise<number>
```

### matchingAlgorithm Functions

```typescript
// Calculate distance between coordinates
calculateDistance(lat1, lng1, lat2, lng2): number

// Calculate match score
calculateMatchScore(currentUser, targetUser, prefs): MatchScore

// Filter candidates by constraints
filterCandidates(candidates, user, prefs, alreadySeen): UserProfile[]

// Generate card stack
generateCardStack(user, candidates, prefs, alreadySeen): string[]

// Get match reason for UI
getMatchReason(user, target, prefs): string
```

---

## 📊 Firestore Collections

### likes

```typescript
{
  id: "user123_target456",
  userId: "user123",
  targetId: "target456",
  type: "like" | "superlike" | "pass",
  timestamp: Timestamp,
  mode: "worker" | "rental"
}
```

### matches

```typescript
{
  id: "user123_target456_worker",
  user1Id: "user123",
  user2Id: "target456",
  matchedAt: Timestamp,
  status: "active" | "archived",
  mode: "worker" | "rental",
  conversationId?: "conv789"
}
```

### preferences

```typescript
{
  userId: "user123",
  seekingSkills: ["Carpentry", "Painting"],
  maxDistance: 25,
  priceRange?: { min: 100, max: 500 },
  onlyVerified?: false,
  minRating?: 4.0
}
```

### cardStacks

```typescript
{
  userId: "user123",
  cards: ["target456", "target789", ...],
  generatedAt: Timestamp,
  mode: "worker" | "rental"
}
```

---

## 🔒 Security Rules

All collections are protected:

- Users can only read/write their own likes
- Users can only read matches they're part of
- Users can only access their own preferences and card stacks
- Swipes are permanent (no updates/deletes)
- Matches are permanent records

---

## 🐛 Testing the Algorithm

Run the test suite in your browser console:

```typescript
import {
  runAlgorithmTests,
  demonstrateScenarios,
} from "./src/lib/matchingAlgorithm.test";

// Run all tests
runAlgorithmTests();

// See real-world scenarios
demonstrateScenarios();
```

This will output:

- Distance calculations
- Scoring breakdown for each candidate
- Filtered candidates
- Generated card stack
- Edge case handling

---

## 📈 Performance Notes

- **Card Stack Size**: 50 profiles balances variety with performance
- **Refresh Threshold**: Regenerates when <10 cards remain
- **Filtering**: Applied before scoring to reduce computation
- **Diversity**: 10% random profiles injected to prevent algorithm bubble
- **Real-time**: Matches update via Firestore listeners (no polling)

---

## 🎉 Next Steps (Milestone 2)

With the matching foundation in place, Milestone 2 will implement:

- ✨ Swipe card UI component with gesture controls
- 📱 Mode selector (skilled workers vs equipment rentals)
- 🎯 Simplified 3-screen onboarding
- 💬 Match notification modal
- 💬 Basic messaging for matched pairs
- 👤 Profile detail view

**Status**: Ready to begin Milestone 2
**Dependencies**: None - Milestone 1 complete and tested
