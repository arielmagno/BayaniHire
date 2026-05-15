# BayaniHire Onboarding & Authentication Plan

## Product Manager: Implementation Roadmap

**Date:** May 14, 2026  
**Status:** In Development  
**Priority:** P0 - Critical for Launch

---

## 🎯 Executive Summary

Implement a comprehensive onboarding and authentication experience that:

- Allows guest exploration with strategic conversion prompts
- Showcases BayaniHire's unique value propositions
- Collects necessary profile data for optimal matching
- Aligns 100% with brand guidelines (Dagat 60 teal, Apoy 50 orange, Araw gold)

---

## 📊 User Journey Map

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. APP LAUNCH → Splash Screens (3 slides)                      │
│    • What BayaniHire is                                         │
│    • Unique features (QR codes, no fees, direct contact)       │
│    • Who it's for (Filipino workers & employers)               │
├─────────────────────────────────────────────────────────────────┤
│ 2. GUEST MODE → Browse without commitment                      │
│    ✅ View Tahanan map (all workers visible)                   │
│    ✅ Limited swipe (10 profiles max)                          │
│    ✅ View worker cards (no contact info)                      │
│    ❌ Cannot message/book/match                                │
│    ❌ Cannot see full contact details                          │
├─────────────────────────────────────────────────────────────────┤
│ 3. CONVERSION TRIGGER → Prompt signup                          │
│    • When clicking "View Profile" (full details)               │
│    • When swiping past 10 profiles                             │
│    • When attempting to message/book                           │
├─────────────────────────────────────────────────────────────────┤
│ 4. AUTHENTICATION → Multi-method signup                        │
│    • Email & Password (with verification)                      │
│    • Google OAuth (existing)                                   │
├─────────────────────────────────────────────────────────────────┤
│ 5. ROLE SELECTION → Worker / Employer / Both                  │
│    • Clear value props for each role                           │
│    • Visual examples of what each can do                       │
├─────────────────────────────────────────────────────────────────┤
│ 6. PROFILE SETUP → Guided wizard with progress                │
│    WORKER: Name, photo, skills, bio, location, hourly rate    │
│    EMPLOYER: Name, photo, company info, location              │
│    BOTH: Combined fields with toggle                           │
├─────────────────────────────────────────────────────────────────┤
│ 7. MAIN APP → Full access with gentle completion nudges       │
│    • Progress bar in profile (non-blocking)                    │
│    • Occasional tips to complete profile                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎨 Design Specifications

### Splash Screens (3 Slides)

#### Slide 1: "Trabaho Dito, Bayani Rito"

**Hero Message:** What BayaniHire Is

- **Visual:** Illustrated Filipino worker + employer shaking hands
- **Colors:** Gradient from Dagat 60 (#12A898) to Dagat 80 (#08574D)
- **Typography:**
  - Headline: Bricolage Grotesque Bold, 32px, text-wh
  - Body: Figtree Regular, 16px, text-wh/80
- **Content:**
  - "Direktang koneksyon sa skilled Filipino workers"
  - "Find carpenters, plumbers, electricians in your area"
  - "Walang middleman, walang komisyon"

#### Slide 2: "What Makes Us Different"

**Hero Message:** Unique Features

- **Visual:** QR code scan animation + ₱ symbols
- **Colors:** Apoy 50 (#FF5F1F) accents on white background
- **Icon Grid (Lucide React only):**
  - 🔍 **QR Code Verification** - Scan to verify worker identity
  - 💰 **Zero Commission** - Keep 100% of your earnings
  - 💬 **Direct Messaging** - Talk straight to the person
  - 📊 **Track Earnings** - Monitor all your payments
  - ⚡ **You Set the Price** - Control your hourly rate
  - 🤝 **Community Trust** - Real reviews from real people

#### Slide 3: "Join the Bayani Community"

**Hero Message:** Who It's For

- **Visual:** Split screen - Worker on left, Employer on right
- **Colors:** Gradient from Araw 50 (#F0A500) to Dagat 60
- **Content:**
  - Left: "Mag-alok ng serbisyo" + worker benefits
  - Right: "Humanap ng tulong" + employer benefits
  - CTA: "Simulan Ngayon" (bg-a50, huge button)

---

## 🔐 Authentication Specifications

### Email & Password Signup

```typescript
// New fields to add to UserProfile
interface SignupData {
  email: string;
  password: string; // min 8 chars, 1 uppercase, 1 number
  name: string;
  agreedToTerms: boolean;
}

// Firebase Auth flow
1. createUserWithEmailAndPassword()
2. sendEmailVerification()
3. Show "Check your email" screen
4. On verification, redirect to role selection
```

### Google OAuth (Existing)

- Keep current implementation
- After Google auth, still show role selection

---

## 👤 Profile Fields Audit

### Worker Profile (Required Fields)

Based on `UnifiedProfile.tsx` and `UserProfile` interface:

#### Critical (Block app access if missing):

- ✅ `name` - Full name
- ✅ `photoURL` - Profile photo
- ✅ `skills` - Array of skills (min 1)
- ✅ `location` - { lat, lng, address, city }
- ✅ `accountType` - Set to 'freelancer'

#### Important (Nudge completion to 50%+):

- ⚠️ `bio` - Personal description (min 50 chars)
- ⚠️ `hourlyRate` - Price per hour (number)
- ⚠️ `yearsOfExperience` - Number of years
- ⚠️ `tagline` - Short catchphrase (e.g., "20 Years Master Electrician")

#### Optional (Increase to 100%):

- 📋 `portfolioItems` - Work samples
- 📋 `certifications` - TESDA, licenses
- 📋 `languages` - ['Tagalog', 'Cebuano', 'English']
- 📋 `serviceAreas` - ['Cebu City', 'Mandaue']
- 📋 `availabilityCalendar` - Weekly schedule

### Employer Profile (Required Fields)

#### Critical (Block app access if missing):

- ✅ `name` - Full name or company name
- ✅ `photoURL` - Profile/company logo
- ✅ `location` - { lat, lng, address, city }
- ✅ `accountType` - Set to 'hiring-manager'

#### Important (Nudge completion):

- ⚠️ `companyInfo.companyName` - Business name
- ⚠️ `companyInfo.industry` - Type of business
- ⚠️ `companyInfo.description` - About the company

#### Optional:

- 📋 `companyInfo.companySize` - '2-10', '11-50', etc.
- 📋 `companyInfo.website` - Company website URL

---

## 🚧 Guest Mode Implementation

### Storage Strategy

```typescript
// Use localStorage to track guest state
interface GuestState {
  isGuest: boolean;
  profilesViewed: number; // Max 10
  firstVisit: string; // ISO date
  conversionPromptShown: number; // Count prompts
}

// Example
localStorage.setItem(
  'bayani_guest_state',
  JSON.stringify({
    isGuest: true,
    profilesViewed: 7,
    firstVisit: '2026-05-14T10:30:00Z',
    conversionPromptShown: 2,
  }),
);
```

### Blocked Actions (Show signup prompt)

1. **View Full Profile** - When clicking "View Profile" from card
2. **Message Worker** - Any messaging attempt
3. **Book/Hire** - Any booking action
4. **Match/Swipe Right** - After 10 swipes
5. **Post Job** - Employers only feature

### Allowed Actions (No signup needed)

1. ✅ Browse Tahanan map
2. ✅ See worker cards (limited info)
3. ✅ Swipe up to 10 profiles
4. ✅ Read job descriptions
5. ✅ View ratings (aggregate only)

---

## 📐 Profile Completion Tracking

### Calculation Logic (Upwork-style)

```typescript
function calculateProfileCompletion(profile: UserProfile): number {
  let score = 0;

  // Photo (20 points)
  if (profile.photoURL) score += 20;

  // Bio (20 points)
  if (profile.bio && profile.bio.length > 50) score += 20;

  // Skills (15 points)
  if (profile.skills && profile.skills.length >= 3) score += 15;

  // Hourly Rate (15 points) - Workers only
  if (profile.hourlyRate) score += 15;

  // Portfolio (15 points) - Workers only
  if (profile.portfolioItems && profile.portfolioItems.length > 0) score += 15;

  // Verification (15 points)
  if (profile.verificationTier && profile.verificationTier >= 2) score += 15;

  return score; // Max 100
}
```

### UI Display

- **Progress bar** in profile header (0-100%)
- **Color coding:**
  - 0-30%: text-neg (red)
  - 31-70%: text-g50 (gold)
  - 71-100%: text-pos (green)
- **Completion tips:** "Add portfolio to reach 85%"

---

## 🎨 Brand Compliance Checklist

- ✅ Primary CTA buttons: bg-a50 (Apoy Orange)
- ✅ Trust signals: bg-d60 (Dagat Teal)
- ✅ Earnings/rewards: text-g50 (Araw Gold)
- ✅ Success states: bg-pos (Green)
- ✅ Errors: bg-neg (Red)
- ✅ Headings: font-brand (Bricolage Grotesque)
- ✅ Body text: font-body (Figtree)
- ✅ Icons: Lucide React only (NO emoji in UI chrome)
- ✅ Animations: Framer Motion throughout

---

## 🔧 Technical Implementation

### New Components to Create

1. **`OnboardingCarousel.tsx`** - 3-slide splash screens
2. **`AuthModal.tsx`** - Email/password + Google signup
3. **`RoleSelectionScreen.tsx`** - Worker/Employer/Both
4. **`ProfileSetupWizard.tsx`** - Multi-step profile form
5. **`GuestModePrompt.tsx`** - Conversion modal
6. **`ProfileCompletionBanner.tsx`** - Progress nudge

### Updated Components

1. **`App.tsx`** - Add guest mode routing
2. **`AuthContext.tsx`** - Add email/password methods
3. **`UnifiedProfile.tsx`** - Add completion progress
4. **`CardStackViewV2.tsx`** - Add guest swipe limit
5. **`WorkerDetailV2.tsx`** - Add auth check on view

---

## 📊 Success Metrics

### Conversion Targets

- **Guest → Signup:** 30% within 7 days
- **Signup → Profile 50%:** 70% within 24 hours
- **Profile 50% → 100%:** 40% within 30 days

### User Experience Metrics

- **Time to First Swipe:** < 30 seconds (guest)
- **Time to Signup:** < 5 minutes from prompt
- **Profile Setup Completion:** < 10 minutes
- **Drop-off Rate:** < 15% during onboarding

---

## ✅ Testing Checklist

- [ ] Guest can view map without signup
- [ ] Guest can swipe 10 profiles maximum
- [ ] Guest is prompted at 11th swipe
- [ ] Guest cannot message without signup
- [ ] Email signup sends verification
- [ ] Google signup works seamlessly
- [ ] Role selection saves correctly
- [ ] Worker profile wizard collects all fields
- [ ] Employer profile wizard collects all fields
- [ ] Progress bar updates in real-time
- [ ] All brand colors used correctly
- [ ] All icons are Lucide React (no emoji)
- [ ] Animations smooth on mobile

---

## 🚀 Launch Sequence

1. **Phase 1:** Splash screens + guest mode (Days 1-2)
2. **Phase 2:** Email/password auth + role selection (Days 3-4)
3. **Phase 3:** Profile setup wizard (Days 5-6)
4. **Phase 4:** Auth guards + testing (Day 7)
5. **Phase 5:** Polish + QA (Day 8)

---

**Next Step:** Begin implementation starting with splash screens and guest mode foundation.
