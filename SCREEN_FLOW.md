# BayaniHire - Screen Flow Diagram

This document visualizes the navigation flow between all screens in the BayaniHire app.

---

## 📊 Main Navigation Flow

```
┌─────────────────┐
│  Splash Screen  │  (2-3 seconds, shows logo + language selector)
└────────┬────────┘
         │
         ↓
┌──────────────────┐
│  Mode Selector   │  (First-time: Choose worker/client/both)
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│  Onboarding Flow │  (3 steps: Purpose → Skills → Location)
│  ┌─────────────┐ │
│  │ 1. Purpose  │ │
│  │ 2. Skills   │ │
│  │ 3. Location │ │
│  └─────────────┘ │
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│ Tutorial Overlay │  (First-time only: Swipe instructions)
└────────┬─────────┘
         │
         ↓
┌──────────────────────────────────────────────────────────────┐
│                   BOTTOM NAVIGATION (5 Tabs)                  │
│  ┌──────────┬────────────┬──────────┬──────────┬──────────┐  │
│  │ Para Sa  │ Komunidad  │ Matches  │ Profile  │   More   │  │
│  │   Iyo    │            │          │          │          │  │
│  └────┬─────┴──────┬─────┴────┬─────┴────┬─────┴────┬─────┘  │
└───────┼────────────┼──────────┼──────────┼──────────┼────────┘
        │            │          │          │          │
        ↓            ↓          ↓          ↓          ↓
```

---

## 1️⃣ Para Sa Iyo Tab (Card Stack)

```
┌──────────────────────┐
│   Card Stack View    │  (Main swipe interface)
│  ┌───────────────┐   │
│  │ Profile Card  │   │  ← Tap card
│  │               │   │  ← Swipe left (Pass)
│  │  [Drag me]    │   │  ← Swipe right (Like)
│  │               │   │  ← Tap Super Like button
│  └───────────────┘   │
│   ┌───┐  ⭐  ┌───┐   │
│   │ ✕ │  │   │ ♥ │   │  (Action buttons)
│   └───┘  └───┘      │
└──────┬───────────────┘
       │
       ├─────────────────┐
       │                 │
       ↓                 ↓
┌──────────────┐   ┌─────────────────┐
│ Profile      │   │ Match           │
│ Detail Modal │   │ Notification    │  (If mutual like)
│              │   │  🎉             │
│ ┌──────────┐ │   │ IT'S A MATCH!   │
│ │ About    │ │   │                 │
│ │ Portfolio│ │   │ ┌────┐   ┌────┐ │
│ │ Certs    │ │   │ │You │   │Them│ │
│ │ Reviews  │ │   │ └────┘ ❤️└────┘ │
│ └──────────┘ │   │                 │
│              │   │ [Send Message]  │
│ ┌──┐ ⭐ ┌──┐ │   │ [Keep Swiping]  │
│ │✕ │ │  │♥ │ │   └────────┬────────┘
│ └──┘ └──┘   │            │
└──────────────┘            │
                            ↓
                   ┌────────────────┐
                   │ Chat Interface │
                   │                │
                   │ [Message area] │
                   │                │
                   │ [Input field]  │
                   └────────────────┘
```

### Limit States

```
Free User reaches 10 likes
         ↓
┌──────────────────────┐
│ Daily Limit Reached  │
│                      │
│ ⚠️ 10 likes used     │
│ Resets in 8h 23m     │
│                      │
│ [See Pricing]        │ ────→ Go to Pricing Page
│ [Continue Browsing]  │ ────→ Go to Komunidad Tab
└──────────────────────┘

Card stack empty
         ↓
┌──────────────────────┐
│    Empty State       │
│                      │
│ 📭 No more profiles  │
│                      │
│ [Widen Search]       │
│ [View Komunidad]     │
│ [Refresh]            │
└──────────────────────┘
```

---

## 2️⃣ Komunidad Tab (Map/Grid View)

```
┌────────────────────────────────────────┐
│      Komunidad Dashboard               │
│  [Search bar........................]  │
│  [Map View 🗺️] [Grid View 🔲] [Filter]│
└──────┬─────────────────────────────────┘
       │
       ├─────────────────┐
       ↓                 ↓
┌──────────────┐   ┌──────────────┐
│   Map View   │   │  Grid View   │
│              │   │              │
│  🗺️ Leaflet  │   │ ┌───┐ ┌───┐  │
│  [Markers]   │   │ │ 👤│ │ 👤│  │  (2-column grid)
│              │   │ └───┘ └───┘  │
│  Tap marker  │   │ ┌───┐ ┌───┐  │
│      ↓       │   │ │ 👤│ │ 👤│  │
│  ┌────────┐  │   │ └───┘ └───┘  │
│  │ Popup  │  │   │              │
│  └────┬───┘  │   │  Tap card    │
└───────┼──────┘   └──────┬───────┘
        │                 │
        └────────┬────────┘
                 ↓
        ┌────────────────┐
        │ Profile Detail │  (Same modal as Card Stack)
        │     Modal      │
        │                │
        │ [Like button]  │
        └────────────────┘
```

### Filters Panel

```
Tap [Filter] button
         ↓
┌──────────────────────┐
│   Filters Panel      │  (Slides in from right)
│                      │
│ Skills:              │
│ ☑️ Plumbing          │
│ ☑️ Electrical        │
│ ☐ Carpentry          │
│                      │
│ Distance: [===○-] 25km│
│                      │
│ Min Rating: ⭐⭐⭐⭐☆  │
│                      │
│ ☑️ Available now     │
│ ☑️ Verified only     │
│                      │
│ Sort: [Nearest ▼]    │
│                      │
│ [Apply Filters]      │
└──────────────────────┘
```

---

## 3️⃣ Matches Tab (Inbox)

```
┌────────────────────────────┐
│      Matches List          │
│ [Search matches......]     │
│                            │
│ ┌───────────────────────┐  │
│ │ 👤 Juan Santos        │  │  ← Tap to open chat
│ │ "Thanks! See you..."  │  │
│ │ 2h ago            🔵  │  │  (Unread badge)
│ └───────────────────────┘  │
│                            │
│ ┌───────────────────────┐  │
│ │ 👤 Maria Garcia       │  │
│ │ Last message...       │  │
│ │ Yesterday             │  │
│ └───────────────────────┘  │
│                            │
│     [Long press or swipe   │
│      for options menu]     │
└──────────┬─────────────────┘
           │
           ↓
┌──────────────────────┐
│  Chat Interface      │
│                      │
│ ┌──────────────────┐ │
│ │ Juan Santos   🟢 │ │  (Header)
│ └──────────────────┘ │
│                      │
│ ┌──────────────────┐ │
│ │ Message from them│ │  (Received)
│ └──────────────────┘ │
│    ┌──────────────┐  │
│    │ My message   │  │  (Sent)
│    └──────────────┘  │
│                      │
│ ┌──────────────────┐ │
│ │ Type message... │ │  (Input)
│ │ [📎][🎤][Send]  │ │
│ └──────────────────┘ │
└──────────────────────┘
```

### Match Options Menu

```
Long press match card
         ↓
┌──────────────────────┐
│   Options Menu       │
│                      │
│ 📌 Pin Conversation  │
│ 🔕 Mute              │
│ 📥 Archive           │
│ 💔 Unmatch           │
│ 🚫 Block             │
│ ⚠️ Report            │
│                      │
│ [Cancel]             │
└──────────────────────┘
```

---

## 4️⃣ Profile Tab (Own Profile)

```
┌────────────────────────────┐
│    User Profile            │
│  ┌──────────────────────┐  │
│  │ [Cover photo]        │  │
│  │      👤              │  │  (Profile photo)
│  │    ✅ Verified       │  │
│  └──────────────────────┘  │
│                            │
│ [✏️ Edit Profile]          │  (Large button)
│                            │
│ Stats: 12 Matches          │
│        425 Views           │
│                            │
│ ┌────┬────────┬──────┬───┐│
│ │About│Portfolio│Certs│...││  (Tabs)
│ └────┴────────┴──────┴───┘│
│                            │
│ Bio: "20 years master..."  │
│ Skills: [Plumbing] [...]   │
│                            │
└──────────┬─────────────────┘
           │
           ├──────────────────┐
           │                  │
           ↓                  ↓
┌──────────────────┐   ┌──────────────────┐
│ Edit Profile     │   │ Verification     │
│                  │   │     Flow         │
│ [Name field]     │   │                  │
│ [Bio field]      │   │ ┌──────────────┐ │
│ [Skills picker]  │   │ │ Tier 1: SMS  │ │
│ [Location]       │   │ └──────────────┘ │
│ [Pricing]        │   │ ┌──────────────┐ │
│ [Photos]         │   │ │ Tier 2: ID   │ │
│                  │   │ └──────────────┘ │
│ [Save Changes]   │   │ ┌──────────────┐ │
└──────────────────┘   │ │ Tier 3: Cert │ │
                       │ └──────────────┘ │
                       │ ┌──────────────┐ │
                       │ │ Tier 4: Check│ │
                       │ └──────────────┘ │
                       └──────────────────┘
```

---

## 5️⃣ More Tab (Settings & Menu)

```
┌────────────────────────────┐
│       Settings Menu        │
│                            │
│ Account                    │
│  ├─ Edit Profile           │ ────→ Same as Profile tab
│  ├─ Change Password        │
│  └─ Phone & Email          │
│                            │
│ Preferences                │
│  ├─ Language               │ ────→ EN/TL/CEB selector
│  ├─ Notifications          │
│  └─ Privacy                │
│                            │
│ Subscription               │
│  ├─ Current Plan: Free     │
│  ├─ Upgrade to Pro         │ ────→ Pricing Page
│  └─ Billing History        │
│                            │
│ Safety & Privacy           │
│  ├─ Blocked Users          │
│  ├─ Report History         │
│  └─ Privacy Policy         │
│                            │
│ Accessibility              │ ────→ Accessibility Settings
│                            │
│ About                      │
│  ├─ Help & Support         │
│  ├─ Rate App               │
│  └─ App Version: 1.0       │
│                            │
│ Danger Zone                │
│  ├─ Deactivate Account     │
│  ├─ Delete Account         │
│  └─ Log Out                │
└────────────────────────────┘
```

### Accessibility Settings

```
┌────────────────────────────┐
│  Accessibility Settings    │
│                            │
│ High Contrast Mode    [○]  │  (Toggle)
│ Large Text            [●]  │  (Toggle ON)
│ Reduce Motion         [○]  │  (Toggle)
│ Color Blind Mode      [○]  │  (Toggle)
│ Voice Input           [●]  │  (Toggle ON)
│ Screen Reader         [○]  │  (Toggle)
│                            │
│ [Reset to Defaults]        │
└────────────────────────────┘
```

---

## 💰 Pricing Flow

```
From any screen with "Upgrade" CTA
         ↓
┌────────────────────────────┐
│      Pricing Page          │
│  [Monthly] [Yearly -17%]   │  (Billing toggle)
│                            │
│ ┌────────────────────────┐ │
│ │ ✨ BayaniFree  ₱0     │ │
│ │ 10 likes/day           │ │
│ │ [Continue Free]        │ │
│ └────────────────────────┘ │
│                            │
│ ┌────────────────────────┐ │
│ │ ⚡ BayaniPro  ₱129    │ │  🏆 MOST POPULAR
│ │ Unlimited likes        │ │
│ │ See who liked you      │ │
│ │ [Choose Pro]           │ │
│ └────────────────────────┘ │
│                            │
│ ┌────────────────────────┐ │
│ │ 👑 BayaniPremier ₱219 │ │  ⭐ BEST VALUE
│ │ Everything + boosts    │ │
│ │ [Choose Premier]       │ │
│ └────────────────────────┘ │
│                            │
│ [Not now]                  │
└──────────┬─────────────────┘
           │
           ↓ (Choose plan)
┌────────────────────────────┐
│   Payment Method           │
│                            │
│ ○ GCash                    │  (Primary)
│ ○ PayMaya                  │
│ ○ Credit/Debit Card        │
│                            │
│ Total: ₱129/month          │
│                            │
│ [Confirm Payment]          │
└──────────┬─────────────────┘
           │
           ↓ (Redirect to payment provider)
           │
           ↓ (Return to app)
┌────────────────────────────┐
│   Success Modal            │
│                            │
│ ✅ You're now BayaniPro!   │
│                            │
│ [Explore Features]         │
└────────────────────────────┘
```

---

## 🔍 Premium Feature: See Who Liked You

```
Pro/Premier user taps "See Who Liked You"
         ↓
┌────────────────────────────┐
│  See Who Liked You         │
│  "8 people liked you"      │
│                            │
│ ┌────┐ ┌────┐ ┌────┐      │
│ │ 👤│ │ 👤│ │ 👤│      │  (Clear photos)
│ │Juan│ │Anna│ │Mike│      │
│ │92% │ │85% │ │78% │      │  (Match %)
│ └──┬─┘ └──┬─┘ └──┬─┘      │
│    │      │      │         │
│  [Like]  [Pass]  [View]    │
└────┼──────┼──────┼─────────┘
     │      │      │
     ↓      ↓      └─→ Opens Profile Detail
  Match!  Removed
```

### Free User (Paywall)

```
Free user taps "See Who Liked You"
         ↓
┌────────────────────────────┐
│  See Who Liked You         │
│  "8 people liked you"      │
│                            │
│ ┌────┐ ┌────┐ ┌────┐      │
│ │ 🔒│ │ 🔒│ │ 🔒│      │  (Blurred)
│ │ ?? │ │ ?? │ │ ?? │      │
│ └────┘ └────┘ └────┘      │
│                            │
│ Unlock with BayaniPro      │
│                            │
│ [Upgrade to Pro - ₱129]    │ ────→ Pricing Page
└────────────────────────────┘
```

---

## 🎯 Complete User Journey Example

**Scenario:** New worker signs up, gets verified, upgrades to Pro, and gets hired

```
1. Download app
   ↓
2. Splash Screen (3s)
   ↓
3. Mode Selector → "I offer services"
   ↓
4. Onboarding → Skills (Plumbing) → Location (Cebu)
   ↓
5. Tutorial (swipe instructions)
   ↓
6. Card Stack → Empty (no matches yet)
   ↓
7. Profile Tab → Edit Profile
   ↓
8. Add bio, photos, pricing (₱350/hr)
   ↓
9. Get Verified → Tier 1 (SMS) ✅
   ↓
10. Tier 2 (ID upload) → Under review
    ↓
11. [1 day later] Notification: "You're verified!"
    ↓
12. Return to Card Stack → Browse clients
    ↓
13. Swipe right on 8 clients → Daily limit reached
    ↓
14. Daily Limit Screen → "See Pricing"
    ↓
15. Pricing Page → Choose BayaniPro (₱129/month)
    ↓
16. Payment → GCash → Confirm
    ↓
17. Success! "You're now BayaniPro!"
    ↓
18. See Who Liked You → 3 clients already liked profile
    ↓
19. Like back → Instant match! 🎉
    ↓
20. Chat Interface → Negotiate job details
    ↓
21. Complete job → Client leaves 5-star review
    ↓
22. Rating increases → More matches!
```

---

## 📊 Navigation Tree Summary

```
App Root
├─ Splash Screen (entry point)
├─ Mode Selector (first-time)
├─ Onboarding Flow (first-time)
│  ├─ Purpose
│  ├─ Skills
│  └─ Location
├─ Tutorial Overlay (first-time)
└─ Bottom Navigation (persistent)
   ├─ Para Sa Iyo Tab
   │  ├─ Card Stack View
   │  ├─ Profile Detail Modal
   │  ├─ Match Notification Modal
   │  ├─ Daily Limit Screen
   │  └─ Empty State
   ├─ Komunidad Tab
   │  ├─ Map View
   │  ├─ Grid View
   │  ├─ Filters Panel
   │  └─ Profile Detail Modal
   ├─ Matches Tab
   │  ├─ Matches List
   │  ├─ Chat Interface
   │  └─ Match Options Menu
   ├─ Profile Tab
   │  ├─ User Profile
   │  ├─ Edit Profile
   │  ├─ Verification Flow
   │  │  ├─ Tier 1: Phone
   │  │  ├─ Tier 2: ID
   │  │  ├─ Tier 3: Certificates
   │  │  └─ Tier 4: Background Check
   │  └─ See Who Liked You (Premium)
   └─ More Tab
      ├─ Settings
      ├─ Accessibility Settings
      ├─ Pricing Page
      │  └─ Payment Flow
      └─ About/Help

Global Modals (can appear from anywhere):
├─ Profile Detail Modal
├─ Match Notification Modal
├─ Daily Limit Reached
├─ Empty State
└─ Voice Input UI (if accessibility enabled)
```

---

## 🔀 State-Based Navigation

### Authentication States

```
Not Logged In → Splash → Login (Google Sign-In)
                  ↓
              Logged In → Check if profile exists
                  ↓
         ┌────────┴────────┐
         │                 │
    Profile Exists    No Profile
         │                 │
         ↓                 ↓
    Card Stack      Mode Selector → Onboarding
```

### Profile Completion States

```
Incomplete Profile → Banner: "Complete your profile"
                     ├─ Add photos
                     ├─ Add bio
                     ├─ Add skills
                     └─ Set pricing

Complete Profile → Full visibility in matches
```

### Subscription States

```
Free Tier → Daily limits apply
            ├─ 10 likes/day
            ├─ 5 Komunidad views/day
            └─ Blurred "See Who Liked You"

Pro Tier → Most limits removed
           ├─ Unlimited likes
           ├─ 25 Komunidad views/day
           └─ Unlocked "See Who Liked You"

Premier Tier → All limits removed
               └─ Unlimited everything
```

---

## 🎨 Animation Transitions Between Screens

### Page Transitions

- **Forward:** Slide left + fade in (300ms)
- **Back:** Slide right + fade out (300ms)
- **Modal Up:** Slide up from bottom (350ms)
- **Modal Down:** Slide down to bottom (350ms)

### Tab Switching

- **Transition:** Cross-fade (200ms)
- **Active Indicator:** Slides horizontally to new tab (200ms)

### Card Stack Flow

```
Card 1 (front) → Swipe → Exit with physics
                         ↓
Card 2 (behind) → Scale up 0.95 → 1.0 (250ms)
                         ↓
Card 3 (behind) → Scale up 0.90 → 0.95 (250ms)
```

---

**Related Documents:**

- [PRODUCT_DOCUMENTATION.md](./PRODUCT_DOCUMENTATION.md) - Complete feature documentation
- [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - Quick reference guide
- [README.md](./README.md) - Technical setup guide

---

**Last Updated:** May 9, 2026  
**Version:** 1.0
