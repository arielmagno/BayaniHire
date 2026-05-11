# BayaniHire - Implementation Plan Q2-Q3 2026

**Created:** May 8, 2026  
**Target Launch:** August 1, 2026 (12 weeks)  
**Methodology:** 2-week sprints, Agile approach

---

## 🎯 Mission: Transform Demo → Production-Ready MVP

### Current State

- ✅ Beautiful UI with 21 screens
- ✅ Smooth animations and interactions
- ✅ Smart matching algorithm (5-factor scoring)
- ✅ Mock data with 60+ profiles
- ❌ **NO backend, NO auth, NO real data**

### Target State (Aug 1, 2026)

- ✅ 1,000+ real users in Cebu City
- ✅ Working backend (Firebase)
- ✅ Real authentication
- ✅ Real messaging
- ✅ Verification system (Tier 1-3)
- ✅ Review system
- ✅ Payment processing (subscriptions)
- ✅ Trust & safety features

---

## 📅 12-Week Sprint Plan

```
WEEK 1-2  → Sprint 1: Authentication & User Management
WEEK 3-4  → Sprint 2: Backend Integration
WEEK 5-6  → Sprint 3: Messaging System
WEEK 7-8  → Sprint 4: Geolocation & Basic Safety
───────────────────────────────────────────────────
         → CLOSED BETA (50 users)
───────────────────────────────────────────────────
WEEK 9-10 → Sprint 5: Verification & Trust
WEEK 11   → Sprint 6: Reviews & Ratings
WEEK 12   → Sprint 7: Payment Integration
───────────────────────────────────────────────────
         → PUBLIC LAUNCH (Cebu City only)
```

---

## 🚀 SPRINT 1: Authentication & User Management

**Duration:** Week 1-2 (May 8-22, 2026)  
**Goal:** Users can create accounts, login, and edit profiles

### 📋 Tasks

#### 1.1 Firebase Setup (2 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**Steps:**

1. Create Firebase project at console.firebase.google.com
   - Project name: "BayaniHire Production"
   - Enable Google Analytics
   - Choose Philippines as region

2. Enable Authentication providers:
   - ✅ Phone (OTP via SMS)
   - ✅ Google
   - ✅ Facebook (optional for MVP)

3. Enable Firestore Database
   - Start in test mode (will secure later)
   - Region: asia-southeast1 (Singapore, closest to PH)

4. Enable Cloud Storage
   - Default bucket: gs://bayanihire.appspot.com
   - CORS config: Allow images from localhost + production domain

5. Update `src/lib/firebase.ts` with real config:
   ```typescript
   const firebaseConfig = {
     apiKey: "AIza...", // From Firebase console
     authDomain: "bayanihire.firebaseapp.com",
     projectId: "bayanihire-prod",
     storageBucket: "bayanihire.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123",
   };
   ```

**Acceptance Criteria:**

- [ ] Firebase project visible in console
- [ ] `npm run dev` connects to Firebase (no errors)
- [ ] Can manually create test user in Firebase console

---

#### 1.2 Create Authentication Screens (8 hours)

**Assignee:** Frontend Dev  
**Priority:** P0

**New Files to Create:**

##### `src/components/screens/SignUpScreen.tsx`

```typescript
Features:
- Name input
- Phone number input (with country code +63)
- Google Sign-In button
- Terms & Conditions checkbox
- "Already have account? Login" link
- Loading state during signup
- Error handling (duplicate phone, invalid number)

Design:
- Match splash screen aesthetic (gradient bg)
- Large input fields (56px height)
- Clear CTA: "Create Account" button (teal)

Validation:
- Name: 2-50 characters
- Phone: Must be valid PH number (09XXXXXXXXX or +639XXXXXXXXX)
- Must accept T&C
```

##### `src/components/screens/LoginScreen.tsx`

```typescript
Features:
- Phone number input OR Google Sign-In
- "Forgot Password?" link (future)
- "New user? Sign Up" link
- Remember me checkbox (optional)

Flow:
1. User enters phone
2. Click "Send Code"
3. Navigate to PhoneVerificationScreen
4. Enter OTP
5. Login success → navigate to onboarding (new user) or home (existing)
```

##### `src/components/screens/PhoneVerificationScreen.tsx`

```typescript
Features:
- 6-digit OTP input (large boxes)
- Auto-focus on first box
- Auto-submit when 6 digits entered
- "Didn't receive? Resend" button (60s cooldown)
- Timer countdown: "Resend in 59s"
- Error handling (wrong code, expired)

UX:
- Use native iOS/Android OTP autofill (SMS code detector)
- Haptic feedback on wrong code
- Success animation on correct code
```

**Acceptance Criteria:**

- [ ] Can create account with phone number
- [ ] Can login with existing account
- [ ] OTP sent via SMS (test with real PH number)
- [ ] Google Sign-In works
- [ ] Error messages clear and helpful
- [ ] Redirects to onboarding for new users
- [ ] Redirects to home for existing users

---

#### 1.3 User Profile CRUD (6 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**New File:** `src/lib/userAPI.ts`

```typescript
// Firestore operations for user profiles

/**
 * Create new user profile after signup
 */
export async function createUserProfile(
  userId: string,
  data: {
    name: string;
    phone: string;
    email?: string;
    photoURL?: string;
    type: "client" | "worker";
  },
): Promise<void> {
  // Write to Firestore: users/{userId}
  // Initialize default fields:
  // - createdAt: serverTimestamp()
  // - skills: []
  // - location: null (set during onboarding)
  // - verificationTier: 1 (phone verified)
  // - rating: null
  // - completionRate: null
}

/**
 * Get user profile by ID
 */
export async function getUserProfile(
  userId: string,
): Promise<UserProfile | null> {
  // Read from Firestore: users/{userId}
  // Return null if not found
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>,
): Promise<void> {
  // Update Firestore: users/{userId}
  // Use merge: true to preserve other fields
}

/**
 * Upload profile photo
 */
export async function uploadProfilePhoto(
  userId: string,
  file: File,
): Promise<string> {
  // 1. Compress image (max 1MB, 800x800px)
  // 2. Upload to Storage: profilePhotos/{userId}.jpg
  // 3. Get download URL
  // 4. Update user profile with photoURL
  // 5. Return download URL
}

/**
 * Update user location
 */
export async function updateUserLocation(
  userId: string,
  location: { lat: number; lng: number; address?: string },
): Promise<void> {
  // Update Firestore: users/{userId}
  // Store as GeoPoint for future geoqueries
}

/**
 * Update user skills
 */
export async function updateUserSkills(
  userId: string,
  skills: string[],
): Promise<void> {
  // Update Firestore: users/{userId}
  // Validate skills against allowed list (from design-tokens.ts)
}
```

**Acceptance Criteria:**

- [ ] Can create user profile in Firestore
- [ ] Can read user profile
- [ ] Can update profile fields
- [ ] Can upload profile photo (max 1MB)
- [ ] Photo compressed before upload
- [ ] Location stored as GeoPoint
- [ ] Skills validated against allowed list

---

#### 1.4 Complete Profile Editing (6 hours)

**Assignee:** Frontend Dev  
**Priority:** P1

**File to Update:** `src/components/screens/UserProfileEnhanced.tsx`

**Current Issue:**

```typescript
// Line 46: TODO: Save to backend
setIsEditingName(false);

// Line 51: TODO: Save to backend
setIsEditingBio(false);
```

**Implementation:**

```typescript
import { updateUserProfile, uploadProfilePhoto } from "../../lib/userAPI";
import { useAuth } from "../../context/AuthContext"; // Need to create

// Edit name handler
const handleSaveName = async () => {
  try {
    setIsSaving(true);
    await updateUserProfile(currentUser.id, { name: userName });
    setIsEditingName(false);
    toast.success("Name updated"); // Add toast library
  } catch (error) {
    console.error("Failed to update name:", error);
    toast.error("Failed to update name");
  } finally {
    setIsSaving(false);
  }
};

// Edit bio handler
const handleSaveBio = async () => {
  try {
    setIsSaving(true);
    await updateUserProfile(currentUser.id, { bio: userBio });
    setIsEditingBio(false);
    toast.success("Bio updated");
  } catch (error) {
    console.error("Failed to update bio:", error);
    toast.error("Failed to update bio");
  } finally {
    setIsSaving(false);
  }
};

// Photo upload handler
const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // Validate file type
  if (!file.type.startsWith("image/")) {
    toast.error("Please select an image file");
    return;
  }

  // Validate file size (max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    toast.error("Image must be less than 5MB");
    return;
  }

  try {
    setIsUploadingPhoto(true);
    const photoURL = await uploadProfilePhoto(currentUser.id, file);
    await updateUserProfile(currentUser.id, { photoURL });
    toast.success("Photo updated");
    // Update local state
    setUserPhoto(photoURL);
  } catch (error) {
    console.error("Failed to upload photo:", error);
    toast.error("Failed to upload photo");
  } finally {
    setIsUploadingPhoto(false);
  }
};
```

**Additional Features:**

- Add loading spinners during save
- Add success/error toast notifications
- Add photo crop modal (optional but nice)
- Add "Discard Changes" confirmation if user navigates away

**Acceptance Criteria:**

- [ ] Can edit name and save to Firestore
- [ ] Can edit bio and save to Firestore
- [ ] Can upload photo and save to Storage
- [ ] Loading states visible during save
- [ ] Toast notifications show success/error
- [ ] Changes persist after app refresh

---

#### 1.5 AuthContext Provider (4 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**New File:** `src/context/AuthContext.tsx`

```typescript
import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  User
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { getUserProfile, createUserProfile } from '../lib/userAPI';
import { UserProfile } from '../types/matching';

interface AuthContextType {
  user: User | null; // Firebase auth user
  profile: UserProfile | null; // Firestore user profile
  loading: boolean;
  signInWithPhone: (phoneNumber: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  isNewUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(false);

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Fetch user profile from Firestore
        const userProfile = await getUserProfile(firebaseUser.uid);

        if (!userProfile) {
          // New user - create profile
          setIsNewUser(true);
          await createUserProfile(firebaseUser.uid, {
            name: firebaseUser.displayName || 'User',
            phone: firebaseUser.phoneNumber || '',
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            type: 'client', // Default, can change in onboarding
          });
          const newProfile = await getUserProfile(firebaseUser.uid);
          setProfile(newProfile);
        } else {
          setProfile(userProfile);
          setIsNewUser(false);
        }
      } else {
        setProfile(null);
        setIsNewUser(false);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signInWithPhone = async (phoneNumber: string) => {
    // Implement phone auth with reCAPTCHA
    // (See Firebase docs for full implementation)
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      signInWithPhone,
      signInWithGoogle,
      logout,
      isNewUser,
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

**Acceptance Criteria:**

- [ ] AuthContext provides user state globally
- [ ] Auto-fetches user profile on login
- [ ] Detects new vs returning users
- [ ] Exposes login/logout functions
- [ ] Loading state prevents flash of content

---

#### 1.6 Update App.tsx with Auth Flow (3 hours)

**Assignee:** Frontend Dev  
**Priority:** P0

**File to Update:** `src/App.tsx`

**Changes:**

1. Wrap app in `<AuthProvider>`
2. Add route logic:
   - Not logged in → Show LoginScreen
   - Logged in + new user → Show OnboardingFlow
   - Logged in + existing user → Show main app
3. Replace mock `mockCurrentUser` with `profile` from `useAuth()`

```typescript
import { AuthProvider, useAuth } from './context/AuthContext';

function AppContent() {
  const { user, profile, isNewUser } = useAuth();

  // Not authenticated
  if (!user) {
    return <LoginScreen />;
  }

  // New user (just signed up)
  if (isNewUser || !profile?.location) {
    return <OnboardingFlow onComplete={() => {
      // Refresh profile after onboarding
      window.location.reload();
    }} />;
  }

  // Existing user with complete profile
  return (
    <MatchProvider currentUser={profile} premiumTier="free">
      <AccessibilityProvider>
        {/* ... existing app UI ... */}
      </AccessibilityProvider>
    </MatchProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
```

**Acceptance Criteria:**

- [ ] Unauthenticated users see login screen
- [ ] New users see onboarding flow
- [ ] Existing users see main app
- [ ] No flash of wrong screen
- [ ] currentUser pulled from AuthContext (not mock)

---

### 🎯 Sprint 1 Deliverables

**By end of Week 2:**

- [ ] Users can sign up with phone number
- [ ] Users can login with phone or Google
- [ ] Users can edit profile (name, bio, photo)
- [ ] User data persists in Firestore
- [ ] App enforces authentication (can't use without login)
- [ ] Onboarding flow integrated with auth

**Success Metrics:**

- 10 test users created and verified
- 0 authentication errors in logs
- Profile edits save successfully 100% of time

---

## 🔧 SPRINT 2: Backend Integration

**Duration:** Week 3-4 (May 22 - June 5, 2026)  
**Goal:** Replace mock data with real Firestore data

### 📋 Tasks

#### 2.1 Firestore Data Schema (2 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**Collections to Create:**

##### `users/{userId}`

```typescript
{
  id: string; // Same as auth UID
  name: string;
  phone: string;
  email?: string;
  photoURL?: string;
  type: 'client' | 'worker';
  skills: string[];
  location: GeoPoint { lat, lng };
  address?: string;
  bio?: string;
  tagline?: string;
  yearsOfExperience?: number;

  // Stats
  rating?: number; // Average from reviews
  totalReviews?: number;
  responseTime?: number; // Minutes (average)
  completionRate?: number; // Percentage

  // Trust
  verificationTier: 1 | 2 | 3 | 4;
  verifiedPhone: boolean;
  verifiedID: boolean;
  verifiedSelfie: boolean;

  // Timestamps
  createdAt: Timestamp;
  lastActive: Timestamp;

  // Premium
  premiumTier: 'free' | 'pro' | 'premier';
  premiumExpiresAt?: Timestamp;

  // Availability
  availableNow: boolean;
  availability?: {
    days: string[]; // ['Monday', 'Tuesday', ...]
    hours: string; // '9am-5pm'
  };
}
```

##### `likes/{userId}_{targetUserId}`

```typescript
{
  id: string; // Auto-generated
  fromUser: string; // User who liked
  toUser: string; // User who was liked
  mode: "worker" | "rental";
  timestamp: Timestamp;
  seen: boolean; // Has toUser seen this like?
}
```

##### `matches/{user1Id}_{user2Id}_{mode}`

```typescript
{
  id: string; // Auto-generated
  users: string[]; // [user1Id, user2Id]
  mode: 'worker' | 'rental';
  createdAt: Timestamp;
  lastMessageAt?: Timestamp;
  unreadCount: { [userId: string]: number }; // Per-user unread
}
```

##### `cardStacks/{userId}_{mode}`

```typescript
{
  id: string; // userId_mode (e.g., 'abc123_worker')
  userId: string;
  mode: 'worker' | 'rental';
  cards: string[]; // Array of profile IDs
  generatedAt: Timestamp;
  expiresAt: Timestamp; // Refresh after 24h
  preferences: {
    skills: string[];
    maxDistance: number;
    minRating?: number;
  };
}
```

##### `preferences/{userId}`

```typescript
{
  userId: string;
  role: 'client' | 'worker';
  lookingFor: string[]; // Skills needed (if client) or offered (if worker)
  maxDistance: number; // km
  minRating?: number;
  availableNow?: boolean;
  verified: boolean;
  updatedAt: Timestamp;
}
```

**Acceptance Criteria:**

- [ ] All collections created in Firestore console
- [ ] Sample documents added for testing
- [ ] Indexes created for common queries:
  - `users` by location (GeoPoint)
  - `likes` by fromUser, toUser, timestamp
  - `matches` by users (array-contains)

---

#### 2.2 Complete matchingAPI.ts Implementation (10 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**File to Update:** `src/lib/matchingAPI.ts`

**Current State:** Mostly console.logs, not actually writing to Firestore

**Implementation:**

```typescript
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  increment,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Record a swipe action (like or pass)
 */
export async function recordSwipe(
  userId: string,
  targetId: string,
  action: "like" | "pass",
  mode: "worker" | "rental",
): Promise<SwipeResult> {
  if (action === "pass") {
    // Don't store passes (saves storage)
    return { success: true, isMatch: false };
  }

  // Create like document
  const likeId = `${userId}_${targetId}`;
  const likeRef = doc(db, "likes", likeId);

  await setDoc(likeRef, {
    fromUser: userId,
    toUser: targetId,
    mode,
    timestamp: serverTimestamp(),
    seen: false,
  });

  // Check for mutual match
  const reverseLikeId = `${targetId}_${userId}`;
  const reverseLikeRef = doc(db, "likes", reverseLikeId);
  const reverseLikeSnap = await getDoc(reverseLikeRef);

  if (reverseLikeSnap.exists()) {
    // MUTUAL MATCH!
    await createMatch(userId, targetId, mode);
    return { success: true, isMatch: true };
  }

  return { success: true, isMatch: false };
}

/**
 * Create a match document
 */
async function createMatch(
  user1Id: string,
  user2Id: string,
  mode: "worker" | "rental",
): Promise<void> {
  const matchId = `${user1Id}_${user2Id}_${mode}`;
  const matchRef = doc(db, "matches", matchId);

  await setDoc(matchRef, {
    users: [user1Id, user2Id],
    mode,
    createdAt: serverTimestamp(),
    unreadCount: { [user1Id]: 0, [user2Id]: 0 },
  });

  // Mark likes as seen
  await markLikeAsSeen(user1Id, user2Id);
  await markLikeAsSeen(user2Id, user1Id);
}

/**
 * Get user's matches
 */
export async function getUserMatches(userId: string): Promise<Match[]> {
  const matchesRef = collection(db, "matches");
  const q = query(
    matchesRef,
    where("users", "array-contains", userId),
    orderBy("createdAt", "desc"),
  );

  const snapshot = await getDocs(q);
  const matches: Match[] = [];

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const otherUserId = data.users.find((id: string) => id !== userId);

    // Fetch other user's profile
    const otherUserProfile = await getUserProfile(otherUserId);

    if (otherUserProfile) {
      matches.push({
        id: docSnap.id,
        matchedUser: otherUserProfile,
        matchedAt: data.createdAt.toDate(),
        unreadCount: data.unreadCount[userId] || 0,
      });
    }
  }

  return matches;
}

/**
 * Subscribe to new matches (real-time)
 */
export function subscribeToMatches(
  userId: string,
  onMatchCreated: (match: Match) => void,
): () => void {
  const matchesRef = collection(db, "matches");
  const q = query(
    matchesRef,
    where("users", "array-contains", userId),
    orderBy("createdAt", "desc"),
    limit(1), // Only listen for new matches
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") {
        const data = change.doc.data();
        const otherUserId = data.users.find((id: string) => id !== userId);

        // Fetch other user and trigger callback
        getUserProfile(otherUserId).then((profile) => {
          if (profile) {
            onMatchCreated({
              id: change.doc.id,
              matchedUser: profile,
              matchedAt: data.createdAt.toDate(),
              unreadCount: data.unreadCount[userId] || 0,
            });
          }
        });
      }
    });
  });

  return unsubscribe;
}

/**
 * Generate card stack for user (called from Cloud Function ideally)
 */
export async function generateAndStoreCardStack(
  userId: string,
  mode: "worker" | "rental",
): Promise<void> {
  // Fetch user's preferences
  const prefsSnap = await getDoc(doc(db, "preferences", userId));
  const prefs = prefsSnap.data() as UserPreferences;

  // Fetch candidate profiles
  const usersRef = collection(db, "users");
  const q = query(
    usersRef,
    where("type", "==", mode === "worker" ? "worker" : "client"), // Opposite type
    limit(100), // Pre-filter
  );

  const snapshot = await getDocs(q);
  const profiles: UserProfile[] = snapshot.docs.map(
    (doc) =>
      ({
        id: doc.id,
        ...doc.data(),
      }) as UserProfile,
  );

  // Fetch current user profile
  const currentUserSnap = await getDoc(doc(db, "users", userId));
  const currentUser = { id: userId, ...currentUserSnap.data() } as UserProfile;

  // Generate card stack using algorithm
  const cardStack = generateCardStack(currentUser, profiles, prefs);

  // Store in Firestore
  const cardStackId = `${userId}_${mode}`;
  await setDoc(doc(db, "cardStacks", cardStackId), {
    userId,
    mode,
    cards: cardStack.map((c) => c.profile.id),
    generatedAt: serverTimestamp(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h from now
    preferences: prefs,
  });
}

/**
 * Get card stack for user
 */
export async function getCardStack(
  userId: string,
  mode: "worker" | "rental",
): Promise<UserProfile[]> {
  const cardStackId = `${userId}_${mode}`;
  const cardStackSnap = await getDoc(doc(db, "cardStacks", cardStackId));

  if (!cardStackSnap.exists()) {
    // Generate new card stack
    await generateAndStoreCardStack(userId, mode);
    return getCardStack(userId, mode); // Recursive call
  }

  const data = cardStackSnap.data();

  // Check if expired
  if (data.expiresAt.toDate() < new Date()) {
    await generateAndStoreCardStack(userId, mode);
    return getCardStack(userId, mode);
  }

  // Fetch profiles for card IDs
  const profileIds = data.cards as string[];
  const profiles: UserProfile[] = [];

  for (const profileId of profileIds) {
    const profileSnap = await getDoc(doc(db, "users", profileId));
    if (profileSnap.exists()) {
      profiles.push({ id: profileId, ...profileSnap.data() } as UserProfile);
    }
  }

  return profiles;
}
```

**Acceptance Criteria:**

- [ ] `recordSwipe()` writes to Firestore
- [ ] Mutual likes create match documents
- [ ] `getUserMatches()` fetches from Firestore
- [ ] `subscribeToMatches()` triggers real-time updates
- [ ] Card stacks generated and stored
- [ ] Expired card stacks auto-refresh

---

#### 2.3 Cloud Functions for Server-Side Logic (8 hours)

**Assignee:** Backend Dev  
**Priority:** P1

**New Folder:** `functions/` (Firebase Cloud Functions)

**Setup:**

```bash
cd /path/to/BayaniHire-main
firebase init functions
# Choose TypeScript
# Install dependencies
```

**Functions to Create:**

##### `functions/src/index.ts`

```typescript
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

/**
 * Trigger: When a like is created, check for mutual match
 * (More reliable than client-side check)
 */
export const onLikeCreated = functions.firestore
  .document("likes/{likeId}")
  .onCreate(async (snapshot, context) => {
    const like = snapshot.data();
    const { fromUser, toUser, mode } = like;

    // Check for reverse like
    const reverseLikeId = `${toUser}_${fromUser}`;
    const reverseLikeSnap = await db.doc(`likes/${reverseLikeId}`).get();

    if (reverseLikeSnap.exists()) {
      // Create match
      const matchId = `${fromUser}_${toUser}_${mode}`;
      await db.doc(`matches/${matchId}`).set({
        users: [fromUser, toUser],
        mode,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        unreadCount: { [fromUser]: 0, [toUser]: 0 },
      });

      // Send push notifications to both users
      await sendMatchNotification(fromUser, toUser);
      await sendMatchNotification(toUser, fromUser);
    }
  });

/**
 * Trigger: Generate card stack daily for each user
 * (Scheduled function, runs at midnight)
 */
export const generateDailyCardStacks = functions.pubsub
  .schedule("0 0 * * *") // Every day at midnight
  .timeZone("Asia/Manila")
  .onRun(async (context) => {
    // Fetch all users
    const usersSnap = await db.collection("users").get();

    // Generate card stacks for each user
    const promises = usersSnap.docs.map(async (userDoc) => {
      const userId = userDoc.id;
      await generateCardStackForUser(userId, "worker");
      // Add 'rental' mode later
    });

    await Promise.all(promises);
    console.log(`Generated card stacks for ${usersSnap.size} users`);
  });

/**
 * Trigger: Update user's last active timestamp
 */
export const updateLastActive = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "Must be logged in",
      );
    }

    const userId = context.auth.uid;
    await db.doc(`users/${userId}`).update({
      lastActive: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  },
);

/**
 * Trigger: Increment daily like counter
 */
export const incrementLikeCounter = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "Must be logged in",
      );
    }

    const userId = context.auth.uid;
    const date = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const counterId = `${userId}_${date}`;

    await db.doc(`likeCounters/${counterId}`).set(
      {
        userId,
        date,
        count: admin.firestore.FieldValue.increment(1),
      },
      { merge: true },
    );

    // Check if exceeded limit
    const counterSnap = await db.doc(`likeCounters/${counterId}`).get();
    const count = counterSnap.data()?.count || 0;

    // Get user's premium tier
    const userSnap = await db.doc(`users/${userId}`).get();
    const premiumTier = userSnap.data()?.premiumTier || "free";

    const limit = premiumTier === "free" ? 10 : 999999;

    return { count, limit, exceeded: count >= limit };
  },
);

// Helper: Send push notification
async function sendMatchNotification(userId: string, matchedUserId: string) {
  // Get user's FCM token
  const userSnap = await db.doc(`users/${userId}`).get();
  const fcmToken = userSnap.data()?.fcmToken;

  if (!fcmToken) return;

  // Get matched user's name
  const matchedUserSnap = await db.doc(`users/${matchedUserId}`).get();
  const matchedUserName = matchedUserSnap.data()?.name || "Someone";

  // Send notification
  await admin.messaging().send({
    token: fcmToken,
    notification: {
      title: "It's a Match! 🎉",
      body: `You and ${matchedUserName} liked each other!`,
    },
    data: {
      type: "match",
      matchedUserId,
    },
  });
}

// Helper: Generate card stack for user
async function generateCardStackForUser(
  userId: string,
  mode: "worker" | "rental",
) {
  // ... (Same logic as client-side generateAndStoreCardStack)
}
```

**Deploy:**

```bash
firebase deploy --only functions
```

**Acceptance Criteria:**

- [ ] `onLikeCreated` function creates matches
- [ ] `generateDailyCardStacks` runs at midnight daily
- [ ] `updateLastActive` callable from app
- [ ] `incrementLikeCounter` tracks daily limits
- [ ] Push notifications sent on match

---

#### 2.4 Update MatchContext to Use Real Data (6 hours)

**Assignee:** Frontend Dev  
**Priority:** P0

**File to Update:** `src/context/MatchContext.tsx`

**Changes:**

1. Remove mock data
2. Fetch card stack from `getCardStack()`
3. Subscribe to matches with `subscribeToMatches()`
4. Track like count with Cloud Function

```typescript
import {
  getCardStack,
  subscribeToMatches,
  recordSwipe,
} from "../lib/matchingAPI";
import { useAuth } from "./AuthContext";

// Inside MatchProvider
useEffect(() => {
  if (!currentUser) return;

  // Fetch card stack
  const fetchCards = async () => {
    setLoading(true);
    const cards = await getCardStack(currentUser.id, currentMode);
    setCardStack(cards);
    setLoading(false);
  };

  fetchCards();

  // Subscribe to new matches
  const unsubscribe = subscribeToMatches(currentUser.id, (newMatch) => {
    setRecentMatch(newMatch);
    setShowMatchNotification(true);
    // Play sound, vibrate
  });

  return unsubscribe;
}, [currentUser, currentMode]);

// Swipe handler
const handleSwipe = async (action: "like" | "pass") => {
  const currentCard = cardStack[0];
  if (!currentCard) return;

  // Record swipe
  const result = await recordSwipe(
    currentUser.id,
    currentCard.id,
    action,
    currentMode,
  );

  // Remove card from stack
  setCardStack((prev) => prev.slice(1));

  // Handle match
  if (result.isMatch) {
    setRecentMatch(currentCard);
    setShowMatchNotification(true);
  }

  // Check daily limit (call Cloud Function)
  const limitResult = await httpsCallable(functions, "incrementLikeCounter")();
  if (limitResult.data.exceeded) {
    setDailyLimitReached(true);
  }
};
```

**Acceptance Criteria:**

- [ ] Card stack fetched from Firestore (not mock)
- [ ] Swipes recorded to Firestore
- [ ] Match notifications triggered real-time
- [ ] Daily limit enforced by Cloud Function
- [ ] Loading states during fetch

---

### 🎯 Sprint 2 Deliverables

**By end of Week 4:**

- [ ] All user data stored in Firestore
- [ ] Matching algorithm runs on real profiles
- [ ] Swipes recorded and mutual matches created
- [ ] Real-time match notifications
- [ ] Daily like limits enforced server-side
- [ ] Cloud Functions deployed and running

**Success Metrics:**

- 0 mock data remaining in app
- 10 test users can match with each other
- Match notifications appear within 3 seconds

---

## 💬 SPRINT 3: Messaging System

**Duration:** Week 5-6 (June 5-19, 2026)  
**Goal:** Users can chat after matching

### 📋 Tasks

#### 3.1 Messages Collection Schema (1 hour)

**Assignee:** Backend Dev  
**Priority:** P0

##### `messages/{matchId}_messages/{messageId}`

```typescript
// Subcollection under each match
{
  id: string; // Auto-generated
  matchId: string; // Parent match ID
  senderId: string;
  text: string;
  imageURL?: string; // Optional image attachment
  timestamp: Timestamp;
  read: boolean;
  readAt?: Timestamp;
}
```

**Indexes:**

- `messages/{matchId}_messages` ordered by `timestamp` (ascending)

---

#### 3.2 Messaging API (6 hours)

**Assignee:** Backend Dev  
**Priority:** P0

**New File:** `src/lib/messagingAPI.ts`

```typescript
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import { db } from "./firebase";

/**
 * Send a text message
 */
export async function sendMessage(
  matchId: string,
  senderId: string,
  text: string,
): Promise<void> {
  const messagesRef = collection(db, `messages/${matchId}_messages`);

  await addDoc(messagesRef, {
    matchId,
    senderId,
    text,
    timestamp: serverTimestamp(),
    read: false,
  });

  // Update match's lastMessageAt
  await updateDoc(doc(db, "matches", matchId), {
    lastMessageAt: serverTimestamp(),
    [`unreadCount.${getOtherUserId(matchId, senderId)}`]: increment(1),
  });
}

/**
 * Send an image message
 */
export async function sendImageMessage(
  matchId: string,
  senderId: string,
  imageFile: File,
): Promise<void> {
  // 1. Upload image to Storage
  const imageURL = await uploadMessageImage(matchId, imageFile);

  // 2. Send message with image URL
  const messagesRef = collection(db, `messages/${matchId}_messages`);

  await addDoc(messagesRef, {
    matchId,
    senderId,
    imageURL,
    timestamp: serverTimestamp(),
    read: false,
  });

  // Update match
  await updateDoc(doc(db, "matches", matchId), {
    lastMessageAt: serverTimestamp(),
    [`unreadCount.${getOtherUserId(matchId, senderId)}`]: increment(1),
  });
}

/**
 * Subscribe to messages (real-time)
 */
export function subscribeToMessages(
  matchId: string,
  onMessageReceived: (messages: Message[]) => void,
): () => void {
  const messagesRef = collection(db, `messages/${matchId}_messages`);
  const q = query(messagesRef, orderBy("timestamp", "asc"));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const messages: Message[] = snapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate() || new Date(),
        }) as Message,
    );

    onMessageReceived(messages);
  });

  return unsubscribe;
}

/**
 * Mark messages as read
 */
export async function markMessagesAsRead(
  matchId: string,
  userId: string,
): Promise<void> {
  // Reset unread counter for this user
  await updateDoc(doc(db, "matches", matchId), {
    [`unreadCount.${userId}`]: 0,
  });

  // Mark individual messages as read (optional, for read receipts)
  const messagesRef = collection(db, `messages/${matchId}_messages`);
  const q = query(
    messagesRef,
    where("read", "==", false),
    where("senderId", "!=", userId),
  );

  const snapshot = await getDocs(q);
  const promises = snapshot.docs.map((docSnap) =>
    updateDoc(docSnap.ref, { read: true, readAt: serverTimestamp() }),
  );

  await Promise.all(promises);
}

// Helper: Upload image to Storage
async function uploadMessageImage(
  matchId: string,
  file: File,
): Promise<string> {
  const storageRef = ref(
    storage,
    `messageImages/${matchId}/${Date.now()}_${file.name}`,
  );

  // Compress image first
  const compressedFile = await compressImage(file, {
    maxWidth: 1200,
    quality: 0.8,
  });

  await uploadBytes(storageRef, compressedFile);
  const downloadURL = await getDownloadURL(storageRef);

  return downloadURL;
}

// Helper: Get other user ID from match ID
function getOtherUserId(matchId: string, currentUserId: string): string {
  const parts = matchId.split("_");
  const user1Id = parts[0];
  const user2Id = parts[1];
  return user1Id === currentUserId ? user2Id : user1Id;
}
```

**Acceptance Criteria:**

- [ ] Can send text messages
- [ ] Can send image messages
- [ ] Real-time message subscription works
- [ ] Unread counts updated correctly
- [ ] Messages marked as read

---

#### 3.3 Update ChatInterface Component (8 hours)

**Assignee:** Frontend Dev  
**Priority:** P0

**File to Update:** `src/components/screens/ChatInterface.tsx`

**Current State:** Mock messages, no send functionality

**Implementation:**

```typescript
import { useEffect, useState, useRef } from 'react';
import { sendMessage, sendImageMessage, subscribeToMessages, markMessagesAsRead } from '../../lib/messagingAPI';

export function ChatInterface({ matchId, currentUserId, otherUser }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to messages
  useEffect(() => {
    const unsubscribe = subscribeToMessages(matchId, (newMessages) => {
      setMessages(newMessages);
      // Auto-scroll to bottom
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });

    // Mark as read when opening chat
    markMessagesAsRead(matchId, currentUserId);

    return unsubscribe;
  }, [matchId, currentUserId]);

  // Send text message
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    setIsSending(true);
    try {
      await sendMessage(matchId, currentUserId, inputText.trim());
      setInputText(''); // Clear input
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  // Send image
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setIsUploadingImage(true);
    try {
      await sendImageMessage(matchId, currentUserId, file);
    } catch (error) {
      console.error('Failed to send image:', error);
      toast.error('Failed to send image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-white border-b p-4">
        <div className="flex items-center gap-3">
          <button onClick={onBack}>←</button>
          <img src={otherUser.photoURL} className="w-10 h-10 rounded-full" />
          <div>
            <h3>{otherUser.name}</h3>
            <p className="text-sm text-gray-500">
              {otherUser.lastActive && 'Active 2h ago'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                msg.senderId === currentUserId
                  ? 'bg-teal-500 text-white'
                  : 'bg-gray-200 text-black'
              }`}
            >
              {msg.text && <p>{msg.text}</p>}
              {msg.imageURL && (
                <img src={msg.imageURL} className="rounded-lg max-w-full" />
              )}
              <span className="text-xs opacity-70">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t p-4 flex gap-2">
        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          id="image-upload"
        />
        <label htmlFor="image-upload" className="cursor-pointer">
          <ImageIcon className={isUploadingImage ? 'animate-spin' : ''} />
        </label>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Type a message..."
          className="flex-1 border rounded-full px-4 py-2"
          disabled={isSending}
        />

        <button
          onClick={handleSendMessage}
          disabled={!inputText.trim() || isSending}
          className="bg-teal-500 text-white px-6 py-2 rounded-full"
        >
          {isSending ? 'Sending...' : 'Send'}
        </button>
      </div>
    </div>
  );
}
```

**Additional Features:**

- Typing indicators (see who's typing)
- Read receipts (show when message was read)
- Message reactions (heart, thumbs up)
- Report/block user button in header

**Acceptance Criteria:**

- [ ] Can send text messages
- [ ] Can send images
- [ ] Messages appear real-time
- [ ] Auto-scrolls to new messages
- [ ] Shows message timestamp
- [ ] Different styles for sent/received messages
- [ ] Input clears after sending
- [ ] Loading states during send/upload

---

#### 3.4 Push Notifications (6 hours)

**Assignee:** Backend Dev  
**Priority:** P1

**Setup Firebase Cloud Messaging:**

1. **Add FCM to Firebase project:**
   - Go to Project Settings → Cloud Messaging
   - Generate new key pair for Web Push certificates

2. **Request notification permission:**

**New File:** `src/lib/notifications.ts`

```typescript
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app } from "./firebase";
import { updateDoc, doc } from "firebase/firestore";
import { db } from "./firebase";

const messaging = getMessaging(app);

/**
 * Request notification permission and get FCM token
 */
export async function requestNotificationPermission(
  userId: string,
): Promise<boolean> {
  try {
    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      const token = await getToken(messaging, {
        vapidKey: "YOUR_VAPID_KEY", // From Firebase console
      });

      // Save token to user document
      await updateDoc(doc(db, "users", userId), {
        fcmToken: token,
      });

      console.log("FCM token saved:", token);
      return true;
    }

    return false;
  } catch (error) {
    console.error("Failed to get FCM token:", error);
    return false;
  }
}

/**
 * Listen for foreground messages
 */
export function listenForMessages(onMessageReceived: (payload: any) => void) {
  onMessage(messaging, (payload) => {
    console.log("Message received in foreground:", payload);

    // Show in-app notification or toast
    onMessageReceived(payload);
  });
}
```

3. **Add Cloud Function to send notifications:**

Already created in Sprint 2! `sendMatchNotification()` function.

4. **Add notification for new messages:**

**Update:** `functions/src/index.ts`

```typescript
export const onMessageCreated = functions.firestore
  .document("messages/{matchId}_messages/{messageId}")
  .onCreate(async (snapshot, context) => {
    const message = snapshot.data();
    const { matchId, senderId, text } = message;

    // Get match details
    const matchSnap = await db.doc(`matches/${matchId}`).get();
    const match = matchSnap.data();

    if (!match) return;

    // Get recipient ID
    const recipientId = match.users.find((id: string) => id !== senderId);

    // Get recipient's FCM token
    const recipientSnap = await db.doc(`users/${recipientId}`).get();
    const fcmToken = recipientSnap.data()?.fcmToken;

    if (!fcmToken) return;

    // Get sender's name
    const senderSnap = await db.doc(`users/${senderId}`).get();
    const senderName = senderSnap.data()?.name || "Someone";

    // Send notification
    await admin.messaging().send({
      token: fcmToken,
      notification: {
        title: senderName,
        body: text || "Sent an image",
      },
      data: {
        type: "message",
        matchId,
        senderId,
      },
    });
  });
```

**Acceptance Criteria:**

- [ ] App requests notification permission on first launch
- [ ] FCM token saved to user document
- [ ] Push notifications sent for new messages
- [ ] Notifications clickable (opens chat)
- [ ] Works on iOS Safari (if using PWA)

---

### 🎯 Sprint 3 Deliverables

**By end of Week 6:**

- [ ] Users can send/receive messages
- [ ] Real-time chat works
- [ ] Image attachments supported
- [ ] Push notifications for new messages
- [ ] Unread message counters accurate

**Success Metrics:**

- 10 test users exchange 100+ messages
- Message delivery < 1 second
- Push notifications received within 5 seconds

---

## 📍 SPRINT 4: Geolocation & Basic Safety

**Duration:** Week 7-8 (June 19 - July 3, 2026)  
**Goal:** Real location-based matching and basic safety features

### 📋 Tasks

#### 4.1 Google Maps API Setup (1 hour)

**Assignee:** Backend Dev  
**Priority:** P0

1. **Get API key:**
   - Go to console.cloud.google.com
   - Enable APIs: Maps JavaScript API, Geocoding API, Places API
   - Create API key
   - Restrict key to your domain (for production)

2. **Add to environment:**

**Update:** `.env`

```env
VITE_GOOGLE_MAPS_API_KEY=AIza...
```

---

#### 4.2 Implement Real Geolocation (6 hours)

**Assignee:** Frontend Dev  
**Priority:** P0

**File to Update:** `src/components/screens/OnboardingLocation.tsx`

**Current State:** Mock location, doesn't actually capture user's location

**Implementation:**

```typescript
import { useState, useEffect } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';

export function OnboardingLocation({ onContinue }: Props) {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [manualEntry, setManualEntry] = useState(false);

  // Auto-detect location
  const handleAutoDetect = () => {
    setLoading(true);
    setError('');

    if (!navigator.geolocation) {
      setError('Geolocation not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });

        // Reverse geocode to get address
        const address = await reverseGeocode(latitude, longitude);
        setAddress(address);
        setLoading(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        setError('Unable to detect location. Please enter manually.');
        setManualEntry(true);
        setLoading(false);
      }
    );
  };

  // Manual address entry with autocomplete
  const handleManualAddress = async (addressInput: string) => {
    setAddress(addressInput);

    // Geocode address to coordinates
    try {
      const coords = await geocodeAddress(addressInput);
      setLocation(coords);
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  };

  // Continue to app
  const handleContinue = async () => {
    if (!location) {
      setError('Please set your location');
      return;
    }

    // Save location to user profile
    await updateUserLocation(currentUser.id, { ...location, address });

    onContinue();
  };

  return (
    <div className="flex flex-col h-screen">
      <h1>Where are you located?</h1>
      <p>We'll show you nearby workers</p>

      {!manualEntry && (
        <button
          onClick={handleAutoDetect}
          disabled={loading}
          className="btn-primary"
        >
          {loading ? 'Detecting...' : '📍 Use My Current Location'}
        </button>
      )}

      <button onClick={() => setManualEntry(!manualEntry)}>
        {manualEntry ? 'Use auto-detect' : 'Enter address manually'}
      </button>

      {manualEntry && (
        <PlacesAutocomplete
          value={address}
          onChange={handleManualAddress}
          placeholder="Enter your address..."
        />
      )}

      {location && (
        <>
          <LoadScript googleMapsApiKey={process.env.VITE_GOOGLE_MAPS_API_KEY!}>
            <GoogleMap
              center={location}
              zoom={15}
              mapContainerStyle={{ height: '300px', width: '100%' }}
            >
              <Marker position={location} />
            </GoogleMap>
          </LoadScript>

          <p className="text-sm text-gray-600">{address}</p>
        </>
      )}

      {error && <p className="text-red-500">{error}</p>}

      <button
        onClick={handleContinue}
        disabled={!location}
        className="btn-primary"
      >
        Continue
      </button>
    </div>
  );
}

// Helper: Reverse geocode (lat/lng → address)
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${process.env.VITE_GOOGLE_MAPS_API_KEY}`
  );
  const data = await response.json();

  if (data.results[0]) {
    return data.results[0].formatted_address;
  }

  return 'Unknown location';
}

// Helper: Geocode (address → lat/lng)
async function geocodeAddress(address: string): Promise<{ lat: number; lng: number }> {
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${process.env.VITE_GOOGLE_MAPS_API_KEY}`
  );
  const data = await response.json();

  if (data.results[0]) {
    const { lat, lng } = data.results[0].geometry.location;
    return { lat, lng };
  }

  throw new Error('Address not found');
}
```

**Acceptance Criteria:**

- [ ] Auto-detects user location (browser permission)
- [ ] Shows map preview of location
- [ ] Reverse geocodes to address
- [ ] Manual address entry with autocomplete
- [ ] Saves location to Firestore
- [ ] Graceful error handling (permission denied)

---

#### 4.3 Update CommunityDashboard Map (4 hours)

**Assignee:** Frontend Dev  
**Priority:** P1

**File to Update:** `src/components/screens/CommunityDashboard.tsx`

**Current State:** Map view is placeholder

**Implementation:**

```typescript
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';

// Inside CommunityDashboard component
const [selectedMarker, setSelectedMarker] = useState<UserProfile | null>(null);

return (
  <div>
    {/* Toggle between List/Grid/Map */}
    <div className="flex gap-2">
      <button onClick={() => setViewMode('list')}>List</button>
      <button onClick={() => setViewMode('grid')}>Grid</button>
      <button onClick={() => setViewMode('map')}>Map</button> {/* NEW */}
    </div>

    {viewMode === 'map' && (
      <LoadScript googleMapsApiKey={process.env.VITE_GOOGLE_MAPS_API_KEY!}>
        <GoogleMap
          center={currentUser.location}
          zoom={12}
          mapContainerStyle={{ height: '600px', width: '100%' }}
        >
          {/* Current user marker (blue) */}
          <Marker
            position={currentUser.location}
            icon={{
              url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
            }}
          />

          {/* Worker markers (red) */}
          {filteredProfiles.map(profile => (
            <Marker
              key={profile.id}
              position={profile.location}
              onClick={() => setSelectedMarker(profile)}
              icon={{
                url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
              }}
            />
          ))}

          {/* Info window on marker click */}
          {selectedMarker && (
            <InfoWindow
              position={selectedMarker.location}
              onCloseClick={() => setSelectedMarker(null)}
            >
              <div className="p-2">
                <img
                  src={selectedMarker.photoURL}
                  className="w-16 h-16 rounded-full mb-2"
                />
                <h3 className="font-bold">{selectedMarker.name}</h3>
                <p className="text-sm">{selectedMarker.skills.join(', ')}</p>
                <p className="text-sm text-gray-600">
                  {calculateDistance(currentUser.location, selectedMarker.location).toFixed(1)} km away
                </p>
                <button
                  onClick={() => viewProfile(selectedMarker)}
                  className="mt-2 bg-teal-500 text-white px-4 py-1 rounded"
                >
                  View Profile
                </button>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </LoadScript>
    )}

    {/* ... existing list/grid views ... */}
  </div>
);
```

**Acceptance Criteria:**

- [ ] Map view shows current user + nearby workers
- [ ] Markers clickable (shows info window)
- [ ] Info window shows worker name, skills, distance
- [ ] Can view full profile from info window
- [ ] Map centers on user's location

---

#### 4.4 Basic Safety Features (8 hours)

**Assignee:** Full Stack  
**Priority:** P0

##### A. Report User (3 hours)

**New File:** `src/components/screens/ReportModal.tsx`

```typescript
export function ReportModal({
  reportedUserId,
  reportedByUserId,
  onClose
}: Props) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reportReasons = [
    'Fake profile',
    'Harassment',
    'Inappropriate photos',
    'Scam or fraud',
    'Safety concern',
    'Other',
  ];

  const handleSubmit = async () => {
    if (!reason) {
      toast.error('Please select a reason');
      return;
    }

    setSubmitting(true);
    try {
      await submitReport({
        reportedUserId,
        reportedByUserId,
        reason,
        details,
        timestamp: new Date(),
      });

      toast.success('Report submitted. We will review it shortly.');
      onClose();
    } catch (error) {
      console.error('Failed to submit report:', error);
      toast.error('Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h2>Report User</h2>
      <p className="text-sm text-gray-600">
        Your report is anonymous and will be reviewed by our team.
      </p>

      {/* Reason selector */}
      <div className="space-y-2 mt-4">
        {reportReasons.map(r => (
          <label key={r} className="flex items-center gap-2">
            <input
              type="radio"
              name="reason"
              value={r}
              checked={reason === r}
              onChange={(e) => setReason(e.target.value)}
            />
            {r}
          </label>
        ))}
      </div>

      {/* Additional details */}
      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Additional details (optional)..."
        className="w-full border rounded p-2 mt-4"
        rows={4}
      />

      <div className="flex gap-2 mt-4">
        <button onClick={onClose} className="btn-secondary">
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={!reason || submitting}
          className="btn-primary"
        >
          {submitting ? 'Submitting...' : 'Submit Report'}
        </button>
      </div>
    </Modal>
  );
}
```

**Backend:** `src/lib/safetyAPI.ts`

```typescript
export async function submitReport(report: {
  reportedUserId: string;
  reportedByUserId: string;
  reason: string;
  details: string;
  timestamp: Date;
}): Promise<void> {
  await addDoc(collection(db, "reports"), {
    ...report,
    status: "pending", // pending, reviewed, actioned
    reviewedAt: null,
    reviewedBy: null,
    action: null, // warning, suspension, ban
  });

  // If user has 3+ reports, auto-flag for review
  const reportsSnap = await getDocs(
    query(
      collection(db, "reports"),
      where("reportedUserId", "==", report.reportedUserId),
      where("status", "==", "pending"),
    ),
  );

  if (reportsSnap.size >= 3) {
    // Send alert to admin (email, Slack, etc.)
    console.warn(`User ${report.reportedUserId} has 3+ reports!`);
  }
}
```

**Acceptance Criteria:**

- [ ] Can report user from profile or chat
- [ ] Report reasons selectable
- [ ] Report saved to Firestore
- [ ] Admin notified if 3+ reports

---

##### B. Block/Unmatch User (2 hours)

**New Functions:** `src/lib/safetyAPI.ts`

```typescript
export async function blockUser(
  blockerId: string,
  blockedId: string,
): Promise<void> {
  // Add to blocks collection
  await setDoc(doc(db, "blocks", `${blockerId}_${blockedId}`), {
    blockerId,
    blockedId,
    timestamp: serverTimestamp(),
  });

  // Delete match if exists
  const matchId = `${blockerId}_${blockedId}_worker`;
  const matchRef = doc(db, "matches", matchId);
  const matchSnap = await getDoc(matchRef);

  if (matchSnap.exists()) {
    await deleteDoc(matchRef);
  }

  // Remove from card stacks (future)
}

export async function isUserBlocked(
  userId1: string,
  userId2: string,
): Promise<boolean> {
  const blockDoc1 = await getDoc(doc(db, "blocks", `${userId1}_${userId2}`));
  const blockDoc2 = await getDoc(doc(db, "blocks", `${userId2}_${userId1}`));

  return blockDoc1.exists() || blockDoc2.exists();
}
```

**UI:** Add "Block User" button in:

- Profile detail modal
- Chat interface header

**Acceptance Criteria:**

- [ ] Can block user from profile/chat
- [ ] Blocked user removed from matches
- [ ] Blocked user never shown in card stack
- [ ] Can view blocked users list (settings)
- [ ] Can unblock users

---

##### C. Privacy Controls (3 hours)

**New Settings Screen:** `src/components/screens/PrivacySettings.tsx`

```typescript
export function PrivacySettings({ userId }: Props) {
  const [settings, setSettings] = useState({
    showLocation: true, // Show city vs exact location
    invisibleMode: false, // Don't appear in searches/card stacks
    onlyVerified: false, // Only match with verified users
    blockNewAccounts: false, // Only match with accounts >7 days old
  });

  const handleSave = async () => {
    await updateDoc(doc(db, 'users', userId), {
      privacySettings: settings,
    });
    toast.success('Privacy settings updated');
  };

  return (
    <div className="p-4">
      <h1>Privacy & Safety</h1>

      <div className="space-y-4 mt-4">
        <label className="flex items-center justify-between">
          <span>Show exact location</span>
          <Switch
            checked={settings.showLocation}
            onChange={(val) => setSettings({ ...settings, showLocation: val })}
          />
        </label>

        <label className="flex items-center justify-between">
          <span>Invisible mode (don't appear in searches)</span>
          <Switch
            checked={settings.invisibleMode}
            onChange={(val) => setSettings({ ...settings, invisibleMode: val })}
          />
        </label>

        <label className="flex items-center justify-between">
          <span>Only match with verified users (Tier 2+)</span>
          <Switch
            checked={settings.onlyVerified}
            onChange={(val) => setSettings({ ...settings, onlyVerified: val })}
          />
        </label>

        <label className="flex items-center justify-between">
          <span>Block new accounts (< 7 days old)</span>
          <Switch
            checked={settings.blockNewAccounts}
            onChange={(val) => setSettings({ ...settings, blockNewAccounts: val })}
          />
        </label>
      </div>

      <button onClick={handleSave} className="btn-primary mt-6">
        Save Settings
      </button>
    </div>
  );
}
```

**Acceptance Criteria:**

- [ ] Privacy settings saved to Firestore
- [ ] Invisible mode hides user from searches
- [ ] "Only verified" filter works
- [ ] "Block new accounts" enforced in matching

---

### 🎯 Sprint 4 Deliverables

**By end of Week 8:**

- [ ] Real geolocation captured and stored
- [ ] Map view shows real workers nearby
- [ ] Users can report other users
- [ ] Users can block/unmatch
- [ ] Privacy settings functional
- [ ] Location stored as GeoPoint for future geoqueries

**Success Metrics:**

- 100% of users have real location (not mock)
- 0 reports of fake locations
- Block functionality works 100% of time

---

## 🎉 CLOSED BETA MILESTONE (After Sprint 4)

**Target:** 50 users (25 workers, 25 hirers) in Cebu City  
**Duration:** 1 week  
**Goal:** Validate product-market fit, identify critical bugs

### Recruitment Strategy

1. **Workers:**
   - Facebook groups: "Trabaho Cebu", "Freelance PH"
   - University campus flyering (vocational schools)
   - Referrals from existing contacts
   - Incentive: ₱500 bonus after 5 completed jobs

2. **Hirers:**
   - Friends, family, coworkers
   - Facebook ads (targeted to Cebu City, age 25-45)
   - Community bulletin boards

### Testing Checklist

- [ ] All 50 users complete onboarding
- [ ] At least 20 matches created
- [ ] At least 10 jobs completed (tracked via post-job survey)
- [ ] Collect qualitative feedback (interviews)
- [ ] Track metrics: DAU, retention, match rate, message rate

### Expected Learnings

- **Is swipe UX actually preferred?** Or do users prefer Komunidad browse mode?
- **What's the average time to first match?** (Target: < 1 day)
- **What's the match-to-job conversion rate?** (Target: > 20%)
- **What are the top complaints?** (Fix before public launch)
- **Which skills are most in-demand?** (Focus recruitment on those)

---

## ✅ Conclusion

This implementation plan transforms BayaniHire from a **beautiful demo** to a **production-ready MVP** in 12 weeks.

**Key Priorities:**

1. **Weeks 1-2:** Authentication (users can create accounts)
2. **Weeks 3-4:** Backend (real data replaces mocks)
3. **Weeks 5-6:** Messaging (users can communicate)
4. **Weeks 7-8:** Geolocation + Safety (real locations, basic trust)
5. **Week 8:** Closed beta (50 real users)
6. **Weeks 9-12:** Verification, reviews, payments (trust + monetization)
7. **Week 12:** Public launch (Cebu City only)

**Next Step:** Start Sprint 1 this week. Set up Firebase project and create authentication screens.

Good luck! 🚀
