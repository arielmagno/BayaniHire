# BayaniHire - Quick Reference Guide

**Created:** May 8, 2026  
**For:** Development Team  
**Purpose:** Fast lookup of what's done, what's next, and key decisions

---

## 📊 Current Status Snapshot

### ✅ What's Working (Demo-Ready)

| Feature                 | Status  | Notes                                           |
| ----------------------- | ------- | ----------------------------------------------- |
| **UI/UX**               | ✅ 100% | All 21 screens render, smooth animations        |
| **Swipe Matching**      | ✅ 90%  | UI complete, algorithm works, needs backend     |
| **Community Dashboard** | ✅ 85%  | Grid/list views, filters, needs real map        |
| **Onboarding Flow**     | ✅ 95%  | 3 screens, needs real geolocation               |
| **Messaging UI**        | ✅ 80%  | Chat interface exists, needs backend            |
| **Profiles**            | ✅ 75%  | Display works, editing needs save functionality |
| **Accessibility**       | ✅ 100% | Text size, button mode, high contrast           |
| **Bilingual Support**   | ✅ 100% | EN/TL/CEB throughout                            |
| **Design System**       | ✅ 100% | Consistent colors, typography, components       |

### 🔴 Critical Missing (Blockers for Launch)

| Feature              | Severity     | ETA       |
| -------------------- | ------------ | --------- |
| **Authentication**   | P0 - BLOCKER | Week 1-2  |
| **Firebase Backend** | P0 - BLOCKER | Week 3-4  |
| **Real Messaging**   | P0 - BLOCKER | Week 5-6  |
| **Geolocation**      | P0 - BLOCKER | Week 7-8  |
| **Trust/Safety**     | P0 - BLOCKER | Week 9-10 |
| **Reviews**          | P1 - HIGH    | Week 11   |
| **Payments**         | P1 - HIGH    | Week 12   |

---

## 🎯 12-Week Roadmap Summary

```
WEEK 1-2   Firebase + Auth        → Users can login/signup
WEEK 3-4   Backend Integration    → Real data replaces mocks
WEEK 5-6   Messaging System       → Users can chat
WEEK 7-8   Geolocation + Safety   → Real locations, basic trust
────────────────────────────────────────────────────────────
         CLOSED BETA (50 users)
────────────────────────────────────────────────────────────
WEEK 9-10  Verification System    → ID verification, badges
WEEK 11    Review System          → Post-job ratings
WEEK 12    Payment Integration    → Subscriptions via PayMongo
────────────────────────────────────────────────────────────
         PUBLIC LAUNCH (Cebu City)
```

---

## 📁 Key Documents Reference

### 1. **REFINED_REQUIREMENTS_2026.md** (Comprehensive PRD)

**Use When:** Need to understand product strategy, gaps, competitive positioning  
**Key Sections:**

- Executive Summary (what's built vs what's missing)
- Gap Analysis (original vision vs current reality)
- Critical Missing Features (P0 blockers with severity)
- UX Refinements Needed (based on audit framework)
- AI Integration Opportunities
- Competitive Positioning
- Success Metrics (KPIs to track)
- Biggest Risks & Mitigation

**Quick Takeaway:**

> "You've built an impressive prototype (80% frontend, 20% backend). To launch, flip this: focus heavily on backend integration, trust/safety, and real user testing."

---

### 2. **IMPLEMENTATION_PLAN_Q2_2026.md** (12-Week Sprint Plan)

**Use When:** Starting a new sprint, assigning tasks, tracking progress  
**Key Sections:**

- Sprint 1: Authentication & User Management (Week 1-2)
- Sprint 2: Backend Integration (Week 3-4)
- Sprint 3: Messaging System (Week 5-6)
- Sprint 4: Geolocation & Basic Safety (Week 7-8)
- Sprint 5-7: Trust, Reviews, Payments (Week 9-12)

**Quick Takeaway:**

> "Each sprint has clear tasks, acceptance criteria, code examples, and deliverables. Follow sequentially—don't skip sprints."

---

### 3. **This File (QUICK_REFERENCE_GUIDE.md)**

**Use When:** Need fast lookup without reading 100+ pages  
**Key Sections:**

- Current status snapshot
- Next immediate actions
- Important technical decisions
- Common pitfalls to avoid

---

## 🚀 Next Immediate Actions (This Week)

### If You're a Developer Starting Today:

#### Step 1: Set Up Firebase (2 hours)

1. Go to console.firebase.google.com
2. Create project: "BayaniHire Production"
3. Enable: Authentication, Firestore, Storage, Cloud Functions
4. Copy config to `src/lib/firebase.ts`
5. Test connection: `npm run dev` (should connect without errors)

**File to Update:**

```typescript
// src/lib/firebase.ts
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_KEY",
  authDomain: "bayanihire-prod.firebaseapp.com",
  projectId: "bayanihire-prod",
  // ... rest from Firebase console
};
```

---

#### Step 2: Create Auth Screens (8 hours)

**New Files to Create:**

- `src/components/screens/SignUpScreen.tsx`
- `src/components/screens/LoginScreen.tsx`
- `src/components/screens/PhoneVerificationScreen.tsx`

**Reference:** See Sprint 1, Task 1.2 in IMPLEMENTATION_PLAN_Q2_2026.md for full code examples

**Quick Test:**

- User can enter phone number
- OTP sent via SMS
- User redirected to onboarding (new user) or home (existing)

---

#### Step 3: Create AuthContext (4 hours)

**New File:** `src/context/AuthContext.tsx`

**Purpose:**

- Manages user authentication state globally
- Auto-fetches user profile from Firestore
- Exposes login/logout functions

**Reference:** See Sprint 1, Task 1.5 for full implementation

**Quick Test:**

- Wrap `<App>` in `<AuthProvider>`
- Use `const { user, profile } = useAuth()` in any component
- User state persists across page refreshes

---

#### Step 4: Update App.tsx with Auth Flow (3 hours)

**File to Update:** `src/App.tsx`

**Logic:**

- If not logged in → Show LoginScreen
- If logged in + new user → Show OnboardingFlow
- If logged in + existing user → Show main app

**Replace:**

```typescript
// OLD (mock data)
const mockCurrentUser = { ... };

// NEW (real auth)
const { user, profile, isNewUser } = useAuth();
```

**Quick Test:**

- Logout → See login screen
- Login → See onboarding (if new) or home (if existing)
- No flash of wrong screen

---

### By End of Week 2, You Should Have:

- [ ] Firebase project created and connected
- [ ] Users can sign up with phone number
- [ ] Users can login with existing account
- [ ] User profiles created in Firestore
- [ ] AuthContext provides user state globally
- [ ] App enforces authentication (can't use without login)

---

## 🔑 Important Technical Decisions

### 1. Data Structure: Firestore Collections

```
users/
  {userId}/
    - name, phone, email, photoURL
    - type: 'client' | 'worker'
    - skills: string[]
    - location: GeoPoint
    - verificationTier: 1-4
    - premiumTier: 'free' | 'pro' | 'premier'

likes/
  {userId}_{targetId}/
    - fromUser, toUser, mode, timestamp

matches/
  {user1Id}_{user2Id}_{mode}/
    - users: [user1Id, user2Id]
    - createdAt, unreadCount

messages/
  {matchId}_messages/
    {messageId}/
      - senderId, text, timestamp, read

cardStacks/
  {userId}_{mode}/
    - cards: [profileIds]
    - generatedAt, expiresAt

reports/
  {reportId}/
    - reportedUserId, reportedByUserId
    - reason, details, status
```

**Why This Structure:**

- Flat collections (easier to query)
- Composite IDs prevent duplicates
- Subcollections for messages (scalable)
- GeoPoint for future geoqueries

---

### 2. Authentication Flow

```
NEW USER:
1. SignUpScreen → Enter phone
2. PhoneVerificationScreen → Enter OTP
3. AuthContext creates user profile in Firestore
4. OnboardingFlow (purpose → skills → location)
5. Main app (with complete profile)

RETURNING USER:
1. LoginScreen → Enter phone
2. PhoneVerificationScreen → Enter OTP
3. AuthContext fetches existing profile
4. Main app (skip onboarding)
```

**Why Phone Auth:**

- Philippines has 70M+ mobile users
- Phone numbers more trusted than email
- Reduces fake accounts (OTP verification)

---

### 3. Matching Algorithm

**5-Factor Scoring:**

- 40% Distance (closer = better)
- 30% Skills (more matches = better)
- 15% Rating (higher = better)
- 10% Response Time (faster = better)
- 5% Recency (recent activity = better)

**Why These Weights:**

- Distance is #1 priority for local services
- Skills match ensures relevance
- Rating/Response/Recency are trust signals

**Current Implementation:**

- Algorithm works (see `src/lib/matchingAlgorithm.ts`)
- Runs client-side with mock data
- **TODO:** Move to Cloud Function for server-side generation

---

### 4. Premium Tiers (Freemium Model)

| Tier              | Price      | Features                                          |
| ----------------- | ---------- | ------------------------------------------------- |
| **Free**          | ₱0         | 10 likes/day, limited visibility                  |
| **BayaniPro**     | ₱129/month | Unlimited likes, See Who Liked You, 5x visibility |
| **BayaniPremier** | ₱219/month | Priority placement, Advanced filters, Analytics   |

**Why This Pricing:**

- Affordable for Filipino market
- ₱129 competitive with Netflix/Spotify
- Free tier drives adoption, paid tiers generate revenue
- 5% conversion target = sustainable at 10K users

**Payment Integration:**

- PayMongo (GCash, Maya, Cards)
- Setup documented in PAYMENT_INTEGRATION.md
- **TODO:** Implement in Week 12

---

## ⚠️ Common Pitfalls to Avoid

### 1. Don't Skip Authentication

**Why:** Without auth, there's no user identity. Matching, messaging, payments—everything breaks.  
**Solution:** Complete Sprint 1 fully before moving to Sprint 2.

---

### 2. Don't Use Mock Data Forever

**Why:** Mock data hides real-world problems (slow queries, missing data, edge cases).  
**Solution:** Replace mocks with Firebase by Week 4. Test with real (messy) data.

---

### 3. Don't Ignore Geolocation

**Why:** "Nearby workers" is the core value prop. Hardcoded coordinates = useless product.  
**Solution:** Implement real geolocation in Sprint 4. Test with actual device location.

---

### 4. Don't Launch Without Trust/Safety

**Why:** This is a physical services marketplace. One theft/assault incident = dead platform.  
**Solution:** Implement verification, reporting, blocking BEFORE public launch.

---

### 5. Don't Over-Engineer Too Early

**Why:** You're still validating product-market fit. Complex features can wait.  
**Solution:**

- Weeks 1-8: Focus on P0 features (auth, backend, messaging, location)
- Weeks 9-12: Add P1 features (verification, reviews, payments)
- Post-launch: Add P2 features (portfolio, certifications, AI)

---

### 6. Don't Forget Mobile UX

**Why:** Philippines is mobile-first (85% of internet users on mobile).  
**Solution:**

- Test on real phones (iOS Safari, Android Chrome)
- Optimize for slow 3G networks
- Large touch targets (44px minimum)
- Thumb-friendly navigation

---

### 7. Don't Underestimate Cold Start Problem

**Why:** No workers = no hirers. No hirers = no workers. Death spiral.  
**Solution:**

- Recruit 50-100 workers BEFORE public launch
- Seed Cebu City first (geographic density)
- Show "Coming Soon" profiles if empty
- Worker incentives (₱500 bonus for first 5 jobs)

---

## 📱 Testing Checklist (Before Each Sprint Demo)

### Functionality

- [ ] All screens render without errors
- [ ] No console errors or warnings
- [ ] Navigation works (back buttons, tab bar)
- [ ] Forms validate correctly
- [ ] API calls succeed (no 500 errors)
- [ ] Loading states visible
- [ ] Error messages clear and helpful

### Mobile UX

- [ ] Test on iOS Safari + Android Chrome
- [ ] Touch targets ≥44px
- [ ] Scrolling smooth (no janky animations)
- [ ] Text readable (≥16px for body text)
- [ ] Images load fast (<2s on 3G)
- [ ] Works offline (graceful degradation)

### Performance

- [ ] Initial load <3s (unthrottled)
- [ ] Screen transitions <200ms
- [ ] No memory leaks (test with DevTools)
- [ ] Bundle size <1MB (gzipped)

### Accessibility

- [ ] Keyboard navigation works
- [ ] Screen reader friendly (test with VoiceOver)
- [ ] Color contrast meets WCAG AA
- [ ] Works with large text size (200% zoom)

---

## 🎓 Resources for Team

### Documentation

- **Firebase:** https://firebase.google.com/docs
- **React + TypeScript:** https://react-typescript-cheatsheet.netlify.app
- **Framer Motion:** https://www.framer.com/motion/
- **Tailwind CSS:** https://tailwindcss.com/docs

### Design Inspiration

- **Tinder:** Swipe UX, match notifications
- **TaskRabbit:** Worker profiles, skill categories
- **Airbnb:** Review system, trust signals
- **Grab:** Filipino localization, GCash payments

### Market Research

- **PH Internet Usage:** https://datareportal.com/reports/digital-2024-philippines
- **GCash/Maya Adoption:** https://www.bsp.gov.ph
- **Gig Economy PH:** https://www.dole.gov.ph

---

## 🚀 Ready to Start?

1. **Read:** REFINED_REQUIREMENTS_2026.md (Executive Summary + Critical Missing Features)
2. **Follow:** IMPLEMENTATION_PLAN_Q2_2026.md (Sprint 1 tasks)
3. **Reference:** This file for quick lookups
4. **Build:** Start with Firebase setup + auth screens

**Questions? Check:**

- Milestones (MILESTONE_1_COMPLETE.md, MILESTONE_2_COMPLETE.md)
- Testing (TESTING_SUMMARY.md, TEST_REPORT.md)
- Fixes (FIXES_COMPLETE.md)

**Good luck! 🎉**

---

## 📞 Contact & Support

**Project Lead:** [Your Name]  
**Development Team:** [Team Members]  
**Timeline:** 12 weeks (May 8 - Aug 1, 2026)  
**Target Launch:** August 1, 2026 (Cebu City)

**Weekly Check-ins:**

- Every Monday 9am: Sprint planning
- Every Friday 4pm: Sprint demo + retrospective

**Communication:**

- Daily: Slack/Discord
- Blockers: Tag @lead immediately
- Questions: Check docs first, then ask

---

_Last Updated: May 8, 2026_
