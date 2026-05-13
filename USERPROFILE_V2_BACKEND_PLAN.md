# UserProfile V2 Backend Implementation Plan

**Date:** May 12, 2026  
**Scope:** Full end-to-end backend integration for UserProfile.v2.tsx with real Firestore data

---

## 📊 CURRENT STATE ANALYSIS

### What Exists (UserProfile.v2.tsx)

The component supports **dual-account** functionality (Freelancer + Hiring Manager):

#### **Freelancer Mode Features:**

1. ✅ Profile display (photo, name, age, location, verification badge)
2. ✅ Stats card (rating, completed jobs, hourly rate)
3. ✅ Availability toggle with real-time UI updates
4. ✅ Quick action cards:
   - Total Earnings → `onViewEarnings()`
   - Job Invitations (with pending count badge) → `onViewInvitations()`
   - Past Jobs → `onViewPastJobs()`
   - Manage Availability → `onManageAvailability()`
5. ✅ Three tabs:
   - **About** (bio, skills, member since)
   - **Portfolio** (grouped by skill category with portfolio items)
   - **Reviews** (testimonials with ratings)

#### **Hiring Manager Mode Features:**

1. ✅ Profile display (same as freelancer)
2. ✅ Stats card (rating, active jobs count, response time)
3. ✅ "Post a Job" CTA button → `onPostJob()`
4. ✅ Three tabs:
   - **About** (bio, looking for skills, member since)
   - **Reviews** (ratings from freelancers)
   - **Projects** (active job listings with count) → `onViewJobs()`

#### **Account Switcher:**

- ✅ Toggle between Freelancer ↔ Hiring Manager modes
- ✅ Smooth animation with `layoutId="account-switcher"`
- ✅ Toast notifications on switch

### What's Mock/Missing Backend:

Currently, the component **ONLY displays data** passed via props. There are **NO API calls** inside the component.

**Critical gaps:**

- ❌ No Firestore API to fetch user profile data
- ❌ No API to update availability toggle
- ❌ No API to fetch earnings summary
- ❌ No API to fetch job invitations
- ❌ No API to fetch past jobs
- ❌ No API to update portfolio items
- ❌ No API to fetch/update testimonials
- ❌ No API to switch account type (persist in Firestore)
- ❌ No API to fetch active jobs for hiring managers

---

## 🔄 DATA FLOW MAPPING

### 1️⃣ Profile Load Flow

```
[App Init]
  → AuthContext detects logged-in user
  → getUserProfile(userId) from userAPI.ts ✅ EXISTS
  → Load UserProfile data
  → Pass to UserProfile.v2 component
```

**Current Status:** ✅ **IMPLEMENTED** in `src/lib/userAPI.ts`

- `getUserProfile(userId)` already exists
- Returns `UserProfile` type with all fields

**Action Required:** ✅ **No action** - Already working

---

### 2️⃣ Availability Toggle Flow

```
[User toggles availability]
  → setAvailableNow(checked) (local state)
  → onToggleAvailability?.(checked) (parent callback)
  → [MISSING] Update Firestore: users/{userId}/availabilityCalendar.availableNow
  → Show success toast
```

**Current Status:** ⚠️ **PARTIALLY IMPLEMENTED**

- UI toggle works with local state
- Parent callback exists but no actual API call

**Action Required:**

- ✅ Create `updateAvailability(userId, availableNow)` in userAPI.ts
- ✅ Update `availabilityCalendar.availableNow` in Firestore
- ✅ Update `isAvailable` field (mirror for UI)

---

### 3️⃣ Earnings View Flow

```
[User clicks "Total Earnings"]
  → onViewEarnings() (parent callback)
  → [MISSING] Navigate to EarningsScreen
  → [MISSING] Fetch earnings data from Firestore
  → Display EarningsSummary + Transaction[]
```

**Current Status:** ❌ **NOT IMPLEMENTED**

- EarningsScreen.tsx exists but not connected
- No API to fetch earnings

**Action Required:**

- ✅ Create Firestore collection: `transactions/{transactionId}`
- ✅ Create API: `getEarningsSummary(freelancerId): Promise<EarningsSummary>`
- ✅ Create API: `getTransactions(freelancerId, filter): Promise<Transaction[]>`
- ✅ Implement navigation in parent component (App.tsx)

---

### 4️⃣ Job Invitations Flow

```
[User clicks "Job Invitations"]
  → onViewInvitations() (parent callback)
  → [MISSING] Navigate to JobInvitations screen
  → [MISSING] Fetch invitations from Firestore
  → Display pending invitations with actions (Accept/Decline)
```

**Current Status:** ❌ **NOT IMPLEMENTED**

- JobInvitations.tsx screen exists
- No API to fetch invitations

**Action Required:**

- ✅ Create Firestore collection: `jobInvitations/{invitationId}`
- ✅ Create API: `getJobInvitations(freelancerId): Promise<JobInvitation[]>`
- ✅ Create API: `respondToInvitation(invitationId, action): Promise<void>`
- ✅ Implement navigation in parent component

---

### 5️⃣ Past Jobs Flow

```
[User clicks "Past Jobs"]
  → onViewPastJobs() (parent callback)
  → [MISSING] Navigate to PastJobsScreen
  → [MISSING] Fetch completed jobs from Firestore
  → Display list with ratings/reviews
```

**Current Status:** ❌ **NOT IMPLEMENTED**

- PastJobsScreen.tsx exists but not connected
- No API to fetch past jobs

**Action Required:**

- ✅ Create Firestore collection: `jobs/{jobId}` with status tracking
- ✅ Create API: `getPastJobs(userId, accountType): Promise<Job[]>`
- ✅ Filter by status: 'completed' or 'cancelled'
- ✅ Implement navigation

---

### 6️⃣ Portfolio Management Flow

```
[Display portfolio in "Portfolio" tab]
  → Fetch from user.portfolioItems (already in UserProfile)
  → [MISSING] Upload new portfolio images
  → [MISSING] Add/edit/delete portfolio items
```

**Current Status:** ⚠️ **READ-ONLY**

- Portfolio displays correctly if data exists
- No CRUD operations

**Action Required:**

- ✅ Create API: `addPortfolioItem(userId, item): Promise<void>`
- ✅ Create API: `updatePortfolioItem(userId, itemId, updates): Promise<void>`
- ✅ Create API: `deletePortfolioItem(userId, itemId): Promise<void>`
- ✅ Create API: `uploadPortfolioImage(userId, file): Promise<string>` (Firebase Storage)
- ✅ Create UI for portfolio management (edit mode)

---

### 7️⃣ Reviews/Testimonials Flow

```
[Display reviews in "Reviews" tab]
  → Fetch from user.testimonials (already in UserProfile)
  → [MISSING] Add review after job completion
  → [MISSING] Calculate overall rating
```

**Current Status:** ⚠️ **READ-ONLY**

- ReviewsTab component displays testimonials correctly
- No API to submit reviews

**Action Required:**

- ✅ Testimonials stored in UserProfile OR separate collection?
- ✅ Create API: `submitReview(jobId, reviewData): Promise<void>`
- ✅ Create API: `updateUserRating(userId): Promise<void>` (recalculate average)
- ⚠️ **DECISION NEEDED:** Store testimonials in `users/{userId}.testimonials` or `reviews/{reviewId}`?

---

### 8️⃣ Account Type Switching Flow

```
[User toggles Freelancer ↔ Hiring Manager]
  → handleSwitchAccount(type)
  → onSwitchAccountType?.(type) (parent callback)
  → [MISSING] Update Firestore: users/{userId}.accountType
  → Show info toast
```

**Current Status:** ⚠️ **LOCAL STATE ONLY**

- UI switches correctly with animation
- No persistence to backend

**Action Required:**

- ✅ Create API: `switchAccountType(userId, accountType): Promise<void>`
- ✅ Update `users/{userId}.accountType` field
- ⚠️ **DECISION NEEDED:** Should users have BOTH profiles active simultaneously? Or switch between them?

---

### 9️⃣ Post Job Flow (Hiring Manager)

```
[User clicks "Post a Job"]
  → onPostJob() (parent callback)
  → Navigate to PostJobScreen
  → User fills job form
  → [MISSING] Submit job to Firestore
  → [MISSING] Create notifications for matching freelancers
```

**Current Status:** ⚠️ **UI EXISTS, NO BACKEND**

- PostJobScreen.tsx exists with full form
- No API to create job postings

**Action Required:**

- ✅ Create Firestore collection: `jobs/{jobId}`
- ✅ Create API: `createJobPosting(hirerId, jobData): Promise<string>`
- ✅ Create API: `getJobPostings(hirerId): Promise<JobPosting[]>`
- ✅ Create API: `updateJobStatus(jobId, status): Promise<void>`
- ✅ Implement job matching/notification logic

---

### 🔟 Active Jobs View (Hiring Manager)

```
[User clicks "View All Jobs" in Projects tab]
  → onViewJobs() (parent callback)
  → [MISSING] Navigate to AllJobsScreen
  → [MISSING] Fetch active job postings
  → Display with applicant counts
```

**Current Status:** ❌ **NOT IMPLEMENTED**

- AllJobsScreen.tsx exists
- No API to fetch hiring manager's jobs

**Action Required:**

- ✅ Create API: `getMyJobPostings(hirerId): Promise<JobPosting[]>`
- ✅ Include applicants count and views count
- ✅ Implement navigation

---

## 🗄️ REQUIRED FIRESTORE COLLECTIONS

### 1. `users` Collection ✅ EXISTS

**Structure:**

```typescript
users/{userId} {
  // Basic info
  id: string
  name: string
  email: string
  photoURL?: string
  age?: number
  location: { lat, lng, address, city }

  // Account type
  accountType: 'freelancer' | 'hiring-manager'

  // Freelancer fields
  skills: string[]
  hourlyRate?: number
  bio?: string
  portfolioItems?: PortfolioItem[]
  certifications?: Certification[]
  testimonials?: Testimonial[]
  availabilityCalendar?: {
    availableNow: boolean
    blockedDates: string[]
    weeklySchedule: {...}
  }

  // Hiring Manager fields
  companyInfo?: {
    companyName: string
    industry: string
    companySize: string
  }
  activeJobsCount?: number
  totalJobsPosted?: number

  // Stats
  rating?: number
  reviewCount?: number
  completedJobs?: number
  totalEarnings?: number
  pendingInvitations?: number

  // Metadata
  verified: boolean
  verificationTier?: 1 | 2 | 3 | 4
  createdAt: Date
  lastActive: Date
  memberSince?: Date
}
```

**Actions:**

- ✅ Ensure all fields are in schema
- ✅ Add indexes for queries (location, skills, accountType)

---

### 2. `jobs` Collection ❌ NEEDS CREATION

**Structure:**

```typescript
jobs/{jobId} {
  // Job details
  id: string
  hirerId: string
  hirerName: string
  hirerPhoto?: string
  title: string
  description: string
  skillsRequired: string[]

  // Location & timing
  location: { lat, lng, address, city }
  startDate?: Date
  duration?: string

  // Budget
  budget: { min, max, currency: 'PHP', type: 'hourly' | 'fixed' | 'daily' }

  // Status
  status: 'active' | 'filled' | 'expired' | 'cancelled' | 'completed'
  postedAt: Date
  expiresAt?: Date

  // Applicants & hired
  applicantsCount?: number
  viewsCount?: number
  hiredFreelancerId?: string
  completedAt?: Date

  // Rating (after completion)
  ratingFromHirer?: number
  ratingFromFreelancer?: number
  reviewFromHirer?: string
  reviewFromFreelancer?: string
}
```

**Actions:**

- ✅ Create collection with proper indexes
- ✅ Add security rules for read/write permissions
- ✅ Implement job expiration logic (Cloud Function?)

---

### 3. `jobInvitations` Collection ❌ NEEDS CREATION

**Structure:**

```typescript
jobInvitations/{invitationId} {
  id: string
  jobId: string
  jobTitle: string
  hirerId: string
  hirerName: string
  freelancerId: string

  // Invitation details
  skillsRequired: string[]
  location: { lat, lng, address, city }
  budget: { min, max, currency, type }
  message?: string

  // Status
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  invitedAt: Date
  respondedAt?: Date
}
```

**Actions:**

- ✅ Create collection
- ✅ Add compound index: (freelancerId, status)
- ✅ Security rules: freelancers can read their own, hirers can create

---

### 4. `transactions` Collection ❌ NEEDS CREATION

**Structure:**

```typescript
transactions/{transactionId} {
  id: string
  jobId: string
  jobTitle: string
  hirerId: string
  freelancerId: string

  // Payment
  amount: number
  currency: 'PHP'
  paymentMethod: 'gcash' | 'bank' | 'cash'

  // Status tracking
  status: 'pending' | 'paid' | 'confirmed' | 'disputed'
  initiatedAt: Date
  paidAt?: Date
  confirmedAt?: Date

  // Notes
  hirerNotes?: string
  freelancerNotes?: string
  isCashPayment: boolean
}
```

**Actions:**

- ✅ Create collection
- ✅ Add compound indexes: (freelancerId, status), (hirerId, status)
- ✅ Security rules: both parties can read, only hirer can create/update to 'paid', only freelancer can confirm

---

### 5. `portfolioImages` Storage Bucket ❌ NEEDS CREATION

**Structure:**

```
/portfolio-images/{userId}/{timestamp}_{filename}
```

**Actions:**

- ✅ Configure Firebase Storage rules
- ✅ Implement image upload API with size limits (max 5MB per image)
- ✅ Generate thumbnails using Cloud Functions (optional)

---

## 🛠️ REQUIRED API FUNCTIONS

### File: `src/lib/userAPI.ts` (Extend existing)

#### ✅ **Already Exist:**

- `createUserProfile(userId, data)`
- `getUserProfile(userId)`
- `updateUserProfile(userId, updates)`
- `updateUserLocation(userId, location)`
- `updateUserSkills(userId, skills)`
- `uploadProfilePhoto(userId, file)`
- `searchUsersBySkills(skills)`
- `getNearbyUsers(location, radius, filters)`

#### ❌ **Need to Create:**

```typescript
// Availability management
export async function updateAvailability(userId: string, availableNow: boolean): Promise<void>;

export async function updateAvailabilityCalendar(
  userId: string,
  calendar: AvailabilityCalendar,
): Promise<void>;

// Account type switching
export async function switchAccountType(userId: string, accountType: AccountType): Promise<void>;

// Portfolio management
export async function addPortfolioItem(
  userId: string,
  item: Omit<PortfolioItem, 'id'>,
): Promise<string>;

export async function updatePortfolioItem(
  userId: string,
  itemId: string,
  updates: Partial<PortfolioItem>,
): Promise<void>;

export async function deletePortfolioItem(userId: string, itemId: string): Promise<void>;

export async function uploadPortfolioImage(userId: string, file: File): Promise<string>;

// Stats update (internal use)
export async function incrementJobCount(userId: string, accountType: AccountType): Promise<void>;

export async function updateTotalEarnings(userId: string, amount: number): Promise<void>;
```

---

### File: `src/lib/jobAPI.ts` ❌ **NEW FILE**

```typescript
// Job posting management
export async function createJobPosting(
  hirerId: string,
  jobData: Omit<JobPosting, 'id' | 'hirerId' | 'postedAt' | 'status'>,
): Promise<string>;

export async function getJobPosting(jobId: string): Promise<JobPosting | null>;

export async function getMyJobPostings(
  hirerId: string,
  statusFilter?: JobPosting['status'],
): Promise<JobPosting[]>;

export async function updateJobStatus(jobId: string, status: JobPosting['status']): Promise<void>;

export async function deleteJobPosting(jobId: string): Promise<void>;

export async function searchJobs(filters: {
  skills?: string[];
  location?: { lat: number; lng: number; radius: number };
  budgetRange?: { min: number; max: number };
}): Promise<JobPosting[]>;

// Job applications
export async function applyToJob(
  jobId: string,
  freelancerId: string,
  message?: string,
): Promise<string>;

export async function getJobApplications(jobId: string): Promise<JobApplication[]>;

// Job completion
export async function markJobAsCompleted(jobId: string, hiredFreelancerId: string): Promise<void>;
```

---

### File: `src/lib/invitationAPI.ts` ❌ **NEW FILE**

```typescript
// Job invitations
export async function createJobInvitation(
  jobId: string,
  freelancerId: string,
  message?: string,
): Promise<string>;

export async function getJobInvitations(
  freelancerId: string,
  statusFilter?: JobInvitation['status'],
): Promise<JobInvitation[]>;

export async function respondToInvitation(
  invitationId: string,
  action: 'accepted' | 'declined',
): Promise<void>;

export async function getPendingInvitationsCount(freelancerId: string): Promise<number>;
```

---

### File: `src/lib/earningsAPI.ts` ❌ **NEW FILE**

```typescript
// Earnings & transactions
export async function getEarningsSummary(freelancerId: string): Promise<EarningsSummary>;

export async function getTransactions(
  userId: string,
  filters?: {
    timeFilter?: 'week' | 'month' | 'all';
    status?: Transaction['status'];
  },
): Promise<Transaction[]>;

export async function createTransaction(
  jobId: string,
  amount: number,
  paymentMethod: Transaction['paymentMethod'],
): Promise<string>;

export async function markTransactionAsPaid(
  transactionId: string,
  hirerNotes?: string,
): Promise<void>;

export async function confirmTransactionReceipt(
  transactionId: string,
  freelancerNotes?: string,
): Promise<void>;

export async function disputeTransaction(transactionId: string, reason: string): Promise<void>;
```

---

### File: `src/lib/reviewAPI.ts` ❌ **NEW FILE**

```typescript
// Reviews & testimonials
export async function submitReview(
  jobId: string,
  reviewerId: string,
  revieweeId: string,
  rating: number,
  comment: string,
  workType: string,
  wouldHireAgain?: boolean,
): Promise<string>;

export async function getReviews(userId: string, accountType: AccountType): Promise<Testimonial[]>;

export async function updateUserRating(userId: string): Promise<void>;

export async function getOverallRating(userId: string): Promise<number>;
```

---

## 🔒 FIRESTORE SECURITY RULES

Update `firestore.rules`:

```javascript
// Jobs collection
match /jobs/{jobId} {
  allow read: if isSignedIn();
  allow create: if isSignedIn() && request.auth.uid == incoming().hirerId;
  allow update: if isSignedIn() && (
    request.auth.uid == existing().hirerId ||
    request.auth.uid == existing().hiredFreelancerId
  );
  allow delete: if isSignedIn() && request.auth.uid == existing().hirerId;
}

// Job invitations
match /jobInvitations/{invitationId} {
  allow read: if isSignedIn() && (
    request.auth.uid == resource.data.freelancerId ||
    request.auth.uid == resource.data.hirerId
  );
  allow create: if isSignedIn() && request.auth.uid == incoming().hirerId;
  allow update: if isSignedIn() && request.auth.uid == resource.data.freelancerId;
}

// Transactions
match /transactions/{transactionId} {
  allow read: if isSignedIn() && (
    request.auth.uid == resource.data.freelancerId ||
    request.auth.uid == resource.data.hirerId
  );
  allow create: if isSignedIn() && request.auth.uid == incoming().hirerId;
  allow update: if isSignedIn() && (
    (request.auth.uid == resource.data.hirerId && incoming().status == 'paid') ||
    (request.auth.uid == resource.data.freelancerId && incoming().status == 'confirmed')
  );
}

// Portfolio images in Storage
match /portfolio-images/{userId}/{imageId} {
  allow read: if true; // Public read
  allow write: if request.auth != null && request.auth.uid == userId;
}
```

---

## 📋 IMPLEMENTATION CHECKLIST

### Phase 1: Core Profile Data (Week 1)

- [ ] Verify all UserProfile fields in Firestore
- [ ] Add missing fields to seed data
- [ ] Test profile loading with real data
- [ ] Implement account type switching with persistence
- [ ] Add availability toggle with Firestore update
- [ ] Test dual-account switching flow

### Phase 2: Portfolio & Reviews (Week 2)

- [ ] Create portfolio image upload API
- [ ] Implement portfolio CRUD operations
- [ ] Add portfolio management UI (edit mode)
- [ ] **DECISION:** Testimonials storage location
- [ ] Implement review submission API
- [ ] Create rating calculation logic
- [ ] Test portfolio & reviews with real data

### Phase 3: Jobs & Invitations (Week 3)

- [ ] Create `jobs` collection schema
- [ ] Implement jobAPI.ts functions
- [ ] Create `jobInvitations` collection
- [ ] Implement invitationAPI.ts functions
- [ ] Connect PostJobScreen to backend
- [ ] Connect JobInvitations screen
- [ ] Test job posting → invitation → acceptance flow

### Phase 4: Earnings & Transactions (Week 4)

- [ ] Create `transactions` collection schema
- [ ] Implement earningsAPI.ts functions
- [ ] Connect EarningsScreen to backend
- [ ] Implement payment marking flow
- [ ] Implement receipt confirmation flow
- [ ] Add dispute handling
- [ ] Test full payment cycle

### Phase 5: Integration & Testing (Week 5)

- [ ] Update Firestore security rules
- [ ] Add proper error handling
- [ ] Implement loading states
- [ ] Add offline support (caching)
- [ ] End-to-end testing
- [ ] Performance optimization
- [ ] Deploy to production

---

## ✅ CONFIRMED DECISIONS (May 12, 2026)

Based on project requirements, the following architecture decisions have been confirmed:

1. **Account Type Behavior:** ✅ **DUAL PROFILE (Option A)**
   - Users maintain BOTH freelancer and hiring manager profiles simultaneously
   - Switching just changes the UI view - all data persists
   - `accountType` field tracks current active view only

2. **Testimonials Storage:** ✅ **SEPARATE COLLECTION (Option B)**
   - Create new `reviews/{reviewId}` collection with `revieweeId` field
   - Better scalability and queryability
   - Supports pagination for large review counts

3. **Job Expiration:** ✅ **AUTO-EXPIRE (Option B)**
   - Cloud Function runs daily to auto-expire jobs after 30 days
   - Hiring managers can manually close jobs earlier
   - Simple implementation without extension logic

4. **Payment Verification:** ✅ **HONOR SYSTEM (Option A)**
   - Hirer marks transaction as 'paid' with optional notes
   - Freelancer confirms receipt to mark as 'confirmed'
   - Dispute option available for both parties
   - Future: Plan for PayMongo/GCash escrow integration

5. **Availability Calendar:** ✅ **SIMPLE TOGGLE (Option A)**
   - Start with `availableNow` boolean flag only
   - Fast to implement and test
   - Full calendar with time slots deferred to Phase 2

6. **Job Matching Strategy:** ✅ **MANUAL BROWSE & INVITE (Option B)**
   - Hiring managers browse freelancer profiles
   - Manual invitation system only
   - No auto-matching algorithms in Phase 1
   - Future: Add smart recommendations

7. **Real-time Updates:** ✅ **POLLING (Phase 1)**
   - Start with simple polling every 30 seconds
   - Upgrade to Firestore listeners in Phase 2
   - Push notifications (FCM) in Phase 3

8. **Data Seeding:** ✅ **YES**
   - Create comprehensive `scripts/seedFullData.ts`
   - 50+ user profiles (freelancers + hiring managers)
   - 20+ job postings with varied statuses
   - 10+ pending invitations
   - Sample transactions, reviews, and portfolio items

---

## ❓ CRITICAL QUESTIONS FOR CLARIFICATION

### 1. **Account Type Behavior**

**Question:** Should users maintain BOTH freelancer and hiring manager profiles simultaneously, or switch between them exclusively?

**Options:**

- **A) Dual Profile (Recommended):** User has both profiles, switch just changes UI view. All data persists.
- **B) Exclusive Profile:** Switching changes `accountType` and shows/hides relevant data.

**Impact:** Affects data structure and UI logic.

---

### 2. **Testimonials Storage**

**Question:** Where should testimonials be stored?

**Options:**

- **A) Embedded in UserProfile:** `users/{userId}.testimonials[]` (current structure)
  - ✅ Pros: Fast reads, no extra queries
  - ❌ Cons: Document size limits, hard to query all reviews
- **B) Separate Collection:** `reviews/{reviewId}` with `revieweeId` field
  - ✅ Pros: Scalable, queryable, can paginate
  - ❌ Cons: Requires extra query on profile load

**Recommendation:** Option B (separate collection) for scalability.

---

### 3. **Job Expiration**

**Question:** How should job postings expire?

**Options:**

- **A) Manual:** Hiring manager marks job as expired/filled
- **B) Automatic:** Cloud Function runs daily to expire jobs after X days
- **C) Hybrid:** Auto-expire after 30 days unless hiring manager extends

**Recommendation:** Option C (hybrid approach).

---

### 4. **Payment Verification**

**Question:** How should payment confirmation work?

**Options:**

- **A) Honor System:** Hirer marks paid → Freelancer confirms → Money considered received
- **B) Escrow (Future):** Integrate PayMongo/GCash API for actual payments
- **C) Admin Mediation:** Disputes go to admin for review

**Recommendation:** Start with Option A (honor system), plan for Option B in future.

---

### 5. **Availability Calendar Granularity**

**Question:** Should freelancers manage availability at the date level or time-slot level?

**Current Structure:** Both supported (blockedDates + weeklySchedule with time slots)

**Question:** Should we implement FULL Airbnb-style calendar now, or start with simple on/off toggle?

**Recommendation:** Start with simple toggle (`availableNow`), add calendar later in Phase 2.

---

### 6. **Matching Algorithm**

**Question:** When a hiring manager posts a job, should we:

- \*\*A) Send invitations to top N matching freelancers automatically?
- \*\*B) Let hiring manager browse and manually invite freelancers?
- \*\*C) Show job in feed for freelancers to apply?

**Recommendation:** Implement all three:

- Auto-suggest top 5 matches when posting
- Allow manual browsing and inviting
- Show in "All Jobs" feed for applications

---

### 7. **Notification System**

**Question:** How should real-time updates work?

**Options:**

- **A) Firestore listeners:** Real-time updates via onSnapshot()
- **B) Polling:** Refresh data every N seconds
- **C) Push notifications:** Firebase Cloud Messaging (FCM)

**Recommendation:**

- Phase 1: Polling (simple)
- Phase 2: Firestore listeners (real-time)
- Phase 3: FCM (mobile push)

---

### 8. **Data Seeding**

**Question:** Should we create a comprehensive seed script for testing?

**Recommendation:** Yes! Create `scripts/seedFullData.ts` with:

- 50+ user profiles (mix of freelancers & hiring managers)
- 20+ active job postings
- 10+ pending invitations
- Sample transactions & reviews
- Portfolio items with images

---

## 🎯 NEXT STEPS

1. **Answer the 8 critical questions above** ⚠️
2. Choose implementation phases priority
3. Set up Firestore collections and indexes
4. Create API functions (start with userAPI extensions)
5. Connect UserProfile.v2 to real data
6. Implement end-to-end flows one by one
7. Add comprehensive error handling
8. Write tests

---

## 📊 ESTIMATED TIMELINE

| Phase                          | Tasks                           | Estimated Time |
| ------------------------------ | ------------------------------- | -------------- |
| Phase 1: Core Profile          | Account switching, availability | 3-5 days       |
| Phase 2: Portfolio/Reviews     | CRUD + uploads                  | 5-7 days       |
| Phase 3: Jobs/Invitations      | Full job lifecycle              | 7-10 days      |
| Phase 4: Earnings/Transactions | Payment tracking                | 5-7 days       |
| Phase 5: Testing & Polish      | E2E tests, optimization         | 5-7 days       |
| **TOTAL**                      |                                 | **4-6 weeks**  |

---

## 🚀 READY TO START?

Once you answer the critical questions, I can immediately begin implementing:

1. Firestore schema setup
2. API function creation
3. Backend integration
4. Real data connection

**Which phase should we prioritize first?**
