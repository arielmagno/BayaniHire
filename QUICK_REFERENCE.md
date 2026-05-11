# BayaniHire - Quick Reference Guide

**Full Documentation:** See [PRODUCT_DOCUMENTATION.md](./PRODUCT_DOCUMENTATION.md) for complete details.

---

## 🎯 30-Second Pitch

**BayaniHire** is a Tinder-style matching platform connecting Filipino skilled workers (plumbers, electricians, carpenters) with clients. Swipe right to hire, swipe left to pass. Mobile-first, trilingual (English/Tagalog/Cebuano), and built specifically for the Filipino gig economy.

**Live App:** https://bayanihire.web.app

---

## 🎨 Design at a Glance

### Colors

- **Primary:** `#16A696` (Teal)
- **Secondary:** `#FDB913` (Gold)
- **Success:** `#51CF66` (Green)
- **Error:** `#FF6B6B` (Red)
- **Background:** `#F8F9FA` (Light Gray)

### Typography

- **Font:** Inter
- **Sizes:** 32px (H1), 24px (H2), 20px (H3), 16px/14px/12px (Body)

### Spacing

- **Base Unit:** 16px
- **Scale:** 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px

### Border Radius

- **Small:** 8px (buttons)
- **Medium:** 12px (small cards)
- **Large:** 16px (standard cards)
- **XLarge:** 20px (modals)
- **Pill:** 999px (badges)

---

## 📱 Screen Summary (20 Screens)

### Core Flow

1. **Splash Screen** - App intro (2-3s)
2. **Mode Selector** - Choose worker/client/both
3. **Onboarding** - 3 steps (Purpose → Skills → Location)
4. **Tutorial Overlay** - Swipe instructions (first-time)
5. **Card Stack** - Main swipe interface (Para Sa Iyo tab)
6. **Profile Detail Modal** - Full profile view
7. **Match Notification** - Celebration modal with confetti

### Discovery & Browsing

8. **Komunidad Dashboard** - Map/Grid view of all workers
9. **Grid View** - 2-column profile grid
10. **Map View** - Interactive Leaflet map with markers

### Communication & Matches

11. **Matches List** - Inbox of mutual matches
12. **Chat Interface** - Direct messaging
13. **See Who Liked You** - Premium feature (blurred for free users)

### Limits & Upgrades

14. **Daily Limit Reached** - Free tier exhausted (10 likes/day)
15. **Empty State** - No more profiles in stack
16. **Pricing Page** - 3 tiers (Free/Pro/Premier)

### Profile & Settings

17. **User Profile** - View/edit own profile
18. **Verification Flow** - 4-tier credential verification
19. **Settings** - Account, preferences, privacy
20. **Accessibility Settings** - High contrast, large text, voice input

---

## 🎬 Key Animations

### Card Swipe

- **Rotation:** -25° to +25° (based on drag)
- **Fade:** Opacity 1 → 0 at edges
- **Physics:** Spring animation (300 stiffness, 30 damping)
- **Duration:** ~400ms

### Match Notification

- **Entry:** Scale 0.8 → 1.0 with bounce (500ms)
- **Confetti:** 50 particles fall with gravity (3s)
- **Photos:** Slide in from left/right, bounce effect

### Page Transitions

- **Type:** Slide + fade
- **Duration:** 300ms
- **Easing:** Spring physics

### List Stagger

- **Pattern:** Fade in + slide up
- **Delay:** 0.05s per item
- **Total:** 300ms per item

### Button Tap

- **Effect:** Scale down to 0.95
- **Duration:** 100ms
- **Return:** Spring back to 1.0

---

## 🔀 User Workflows (5 Key Paths)

### 1. First-Time Worker

Splash → Mode Selector → Onboarding (3 steps) → Tutorial → Profile Setup → Verification (Tier 1) → Card Stack

### 2. Client Finding Worker

Card Stack → Browse (swipe) → View Profile Detail → Like → Match! → Chat → Negotiate → Hire → Review

### 3. Worker Upgrading to Pro

Daily Limit → Pricing Page → Choose BayaniPro (₱129/month) → GCash Payment → Unlock Features

### 4. Using Komunidad Map

Komunidad Tab → Map View → Zoom to area → Tap marker → View Profile → Like → Match

### 5. Worker Verification

Profile → Get Verified → Phone (Tier 1) → ID Upload (Tier 2) → Certificates (Tier 3) → Background Check (Tier 4)

---

## 💰 Pricing Quick Reference

| Tier        | Price      | Key Features                                              |
| ----------- | ---------- | --------------------------------------------------------- |
| **Free**    | ₱0         | 10 likes/day, basic profile                               |
| **Pro**     | ₱129/month | Unlimited likes, see who liked you, priority search       |
| **Premier** | ₱219/month | All Pro + 5 boosts/month, read receipts, featured profile |

**Yearly Discount:** 17% savings (Pro: ₱1,316/year, Premier: ₱2,233/year)

---

## 🛡️ Why AI Can't Replace Workers

1. **Physical presence required** - AI can't install pipes or wire houses
2. **Context-aware problem solving** - Every job site is unique
3. **Trust & personal connection** - Clients want real humans
4. **Cultural nuances** - Regional languages, local customs
5. **Pricing flexibility** - Empathy-driven negotiation
6. **Accountability** - Legal liability for work quality
7. **Last mile problem** - Human presence always needed

**BayaniHire enhances workers, never replaces them.**

---

## 🛠️ Tech Stack

### Frontend

- React 19 + TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- Framer Motion (animations)
- Leaflet.js (maps)

### Backend (Firebase)

- Firestore (database)
- Authentication (Google + SMS)
- Storage (images)
- Hosting (CDN)

### Deployment

- **Production:** https://bayanihire.web.app
- **Project ID:** bayanihire
- **Deploy:** `npm run build && firebase deploy`

---

## 📊 Matching Algorithm

**Scoring Weights:**

- **Distance:** 40% (closer = better)
- **Skills Match:** 30% (relevant skills)
- **Rating:** 15% (review score)
- **Response Time:** 10% (faster responders)
- **Recency:** 5% (recently active)

**Card Stack:**

- Generates top 50 profiles
- Filters out previous swipes
- Refreshes every 24 hours
- Stores in Firestore cache

---

## 🎯 Success Metrics (Year 1 Targets)

- **Users:** 10,000 (7,000 workers, 3,000 clients)
- **DAU:** 40% of total users
- **Match Rate:** 20% (1 match per 5 likes)
- **ARR:** ₱2.9M (subscriptions)
- **Jobs Facilitated:** 5,000+ gigs
- **Worker Income Increase:** 30%

---

## 🚀 Current Status

### ✅ Completed (v1.0 MVP)

- Core swipe matching
- Komunidad map/grid
- Profile detail modals
- Match notifications
- Basic chat
- User profiles
- 4-tier verification
- Pricing page
- Trilingual support
- Firebase backend

### 🔄 In Progress (v1.1)

- Payment integration (GCash/PayMaya)
- Job proposal system
- Advanced filters
- Push notifications
- Analytics dashboard

### 📋 Planned (v2.0)

- Video profiles
- Live video calls
- Equipment rental marketplace
- Job posting board
- Escrow payments
- Dispute resolution
- AI translation
- Offline PWA mode

---

## 📝 Key Features Unique to BayaniHire

1. **Swipe Interface for Jobs** - First in Filipino gig market
2. **4-Tier Verification** - Phone → ID → Certificates → Background check
3. **Transparent Pricing** - Workers set rates upfront, no surprises
4. **Dual-Mode Experience** - Swipe (Para Sa Iyo) + Browse (Komunidad)
5. **Portfolio Showcase** - Before/after photos, certifications, reviews
6. **Filipino-Centric** - Trilingual, GCash payments, local skills
7. **Affordable Pricing** - ₱129/month (5-20x cheaper than Upwork/Fiverr)
8. **Community-First** - Map view emphasizes real neighbors

---

## 🎓 Design Principles

1. **Mobile-First** - 393px base (iPhone 14 Pro), 95% of users on mobile
2. **Accessibility** - High contrast, large text, voice input, screen reader support
3. **Performance** - <3s load time, 60fps animations, optimized images
4. **Trust-Building** - Verification badges, reviews, real photos (no AI-generated)
5. **Cultural Respect** - Trilingual, regional skills, local payment methods
6. **Simplicity** - Familiar swipe mechanics, minimal onboarding
7. **Transparency** - No hidden fees, clear pricing, open reviews

---

## 📚 Related Documents

- **[PRODUCT_DOCUMENTATION.md](./PRODUCT_DOCUMENTATION.md)** - Full 7,000+ word documentation
- **[README.md](./README.md)** - Technical setup guide
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - QA checklist
- **[PAYMENT_INTEGRATION.md](./PAYMENT_INTEGRATION.md)** - GCash/PayMaya integration
- **[firestore.rules](./firestore.rules)** - Database security rules

---

## 🤝 Support

- **Email:** support@bayanihire.com
- **Live Chat:** In-app (settings → Help & Support)
- **Facebook:** fb.com/bayanihire (community updates)

---

**Last Updated:** May 9, 2026  
**Version:** 1.0
