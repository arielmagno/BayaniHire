# BayaniHire

<div align="center">
  <h3>🤝 Connecting Filipino Workers with Opportunities</h3>
  <p>A Tinder-style matching platform for the Filipino blue-collar workforce</p>
  
  <p>
    <a href="https://bayanihire.web.app"><strong>Live Demo</strong></a> •
    <a href="./PRODUCT_DOCUMENTATION.md"><strong>Full Documentation</strong></a> •
    <a href="./QUICK_REFERENCE.md"><strong>Quick Reference</strong></a>
  </p>
</div>

---

## 🎯 What is BayaniHire?

**BayaniHire** is a mobile-first matching platform that connects skilled Filipino workers (plumbers, electricians, carpenters, etc.) with clients seeking their services. Using familiar swipe mechanics (like Tinder), we make gig work discovery **simple, trustworthy, and fun**.

**Key Features:**

- 👆 **Swipe to Hire** - Right for like, left for pass
- 🗺️ **Komunidad Map** - Browse all workers in your area
- ✅ **4-Tier Verification** - Phone, ID, certificates, background checks
- 💰 **Transparent Pricing** - Workers set rates upfront
- 🌏 **Trilingual** - English, Tagalog, Cebuano support
- 📱 **Mobile-First** - Optimized for Filipino smartphones

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Firebase CLI (`npm install -g firebase-tools`)
- Firebase project (or use existing `bayanihire` project)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd BayaniHire-main
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Update `src/lib/firebase.ts` with your Firebase config
   - Or use the existing `bayanihire` project credentials

4. **Run development server**

   ```bash
   npm run dev
   ```

   App will open at `http://localhost:5173`

5. **Seed test data** (optional)
   ```bash
   npm run seed
   ```
   This creates 12 test profiles in Firestore

---

## 📦 Available Scripts

| Command                                    | Description                       |
| ------------------------------------------ | --------------------------------- |
| `npm run dev`                              | Start Vite dev server (port 5173) |
| `npm run build`                            | Build production bundle           |
| `npm run preview`                          | Preview production build locally  |
| `npm run seed`                             | Populate Firestore with test data |
| `firebase deploy`                          | Deploy to Firebase Hosting        |
| `firebase deploy --only firestore:indexes` | Deploy database indexes           |

---

## 🛠️ Tech Stack

### Frontend

- **React 19** - Latest React with new features
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first styling with custom design tokens
- **Framer Motion** - Smooth 60fps animations
- **Leaflet.js** - Interactive maps (no Google Maps API costs)

### Backend (Firebase)

- **Firestore** - NoSQL database with real-time sync
- **Authentication** - Google Sign-In + SMS verification
- **Storage** - Profile photos, portfolios, certificates
- **Hosting** - CDN-backed hosting with auto-HTTPS

---

## 📁 Project Structure

```
BayaniHire-main/
├── src/
│   ├── components/
│   │   ├── screens/          # 20+ screen components
│   │   │   ├── CardStackView.tsx
│   │   │   ├── CommunityDashboard.tsx
│   │   │   ├── MatchNotificationModal.tsx
│   │   │   └── ...
│   │   └── ui/                # Reusable UI components
│   ├── context/               # React Context providers
│   │   ├── MatchContext.tsx   # Matching logic & state
│   │   ├── AuthContext.tsx    # Authentication
│   │   └── TranslationContext.tsx
│   ├── lib/
│   │   ├── matchingAlgorithm.ts  # Scoring & ranking
│   │   ├── matchingAPI.ts        # Firestore operations
│   │   ├── safetyFeatures.ts     # Reports, blocks, reviews
│   │   └── firebase.ts           # Firebase configuration
│   ├── styles/
│   │   └── design-tokens.ts   # Color palette, typography
│   ├── types/
│   │   └── matching.ts        # TypeScript interfaces
│   └── locales/
│       └── translations.ts    # English/Tagalog/Cebuano
├── scripts/
│   └── seedFirestore.ts       # Test data generator
├── firestore.rules            # Database security rules
├── firestore.indexes.json     # Composite indexes
├── firebase.json              # Firebase config
└── PRODUCT_DOCUMENTATION.md   # Complete product docs (7,000+ words)
```

---

## 📚 Documentation

- **[PRODUCT_DOCUMENTATION.md](./PRODUCT_DOCUMENTATION.md)** - Complete product guide (7,000+ words)
  - Value proposition & problem statement
  - All 20 screens with detailed descriptions
  - User workflows & feature explanations
  - Design system (colors, typography, spacing, animations)
  - Why AI can't replace workers
  - Pricing & revenue model
  - Technical architecture

- **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** - TL;DR version (1,500 words)
  - 30-second pitch
  - Design at a glance
  - Screen summary
  - Key animations
  - User workflows
  - Pricing quick reference

- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - QA checklist
- **[PAYMENT_INTEGRATION.md](./PAYMENT_INTEGRATION.md)** - GCash/PayMaya integration

---

## 🎨 Design System

### Colors

```css
Primary Teal:    #16A696
Secondary Gold:  #FDB913
Success Green:   #51CF66
Error Red:       #FF6B6B
Background:      #F8F9FA
```

### Typography

- **Font:** Inter
- **Scale:** 32px (H1), 24px (H2), 20px (H3), 16px/14px/12px (Body)

### Spacing

- **Base:** 16px
- **Scale:** 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px

See [design-tokens.ts](./src/styles/design-tokens.ts) for complete system.

---

## 🔥 Firebase Setup

### Firestore Collections

- **users** - User profiles (workers & clients)
- **likes** - Swipe actions (like/superlike/pass)
- **matches** - Mutual matches
- **cardStacks** - Personalized profile queues
- **preferences** - User filter settings
- **reviews** - Client testimonials
- **reports** - Safety reports
- **blocks** - Blocked users

### Security Rules

```bash
firebase deploy --only firestore:rules
```

### Composite Indexes

```bash
firebase deploy --only firestore:indexes
```

Required indexes are defined in [firestore.indexes.json](./firestore.indexes.json).

---

## 🌐 Deployment

### Deploy to Firebase Hosting

```bash
# Build production bundle
npm run build

# Deploy to Firebase
firebase deploy --only hosting

# Deploy everything (hosting + indexes + rules)
firebase deploy
```

**Live Site:** https://bayanihire.web.app

---

## 💰 Pricing Tiers

| Tier              | Price   | Key Features                                              |
| ----------------- | ------- | --------------------------------------------------------- |
| **BayaniFree**    | ₱0      | 10 likes/day, basic profile                               |
| **BayaniPro**     | ₱129/mo | Unlimited likes, see who liked you, priority search       |
| **BayaniPremier** | ₱219/mo | All Pro + 5 boosts/month, read receipts, featured profile |

See [PricingPage.tsx](./src/components/screens/PricingPage.tsx) for implementation.

---

## 🤝 Contributing

We welcome contributions! Areas needing help:

- **Payment Integration** - GCash/PayMaya via PayMongo
- **Push Notifications** - Firebase Cloud Messaging
- **Video Profiles** - 30-second intro videos
- **Offline Mode** - PWA with local storage
- **Testing** - Unit tests for matching algorithm

---

## 📊 Current Status

### ✅ Completed (v1.0 MVP)

- Core swipe matching (Para Sa Iyo tab)
- Komunidad map/grid view
- Profile detail modals
- Match notifications
- Basic chat interface
- User profiles (view/edit)
- 4-tier verification flow
- Pricing page
- Trilingual support (English/Tagalog/Cebuano)
- Firebase backend integration

### 🔄 In Progress (v1.1)

- Payment integration (GCash/PayMaya)
- Job proposal system
- Advanced filters
- Push notifications
- Analytics dashboard

### 📋 Planned (v2.0)

- Video profiles & live video calls
- Equipment rental marketplace
- Job posting board
- Escrow payment system
- Dispute resolution center
- AI translation (real-time messages)
- Offline PWA mode

---

## 📝 License

Proprietary - All rights reserved

---

## 🙏 Acknowledgments

- **TESDA** - Skills certification data
- **Filipino Community** - User research participants
- **Leaflet.js** - Free mapping library
- **Framer Motion** - Animation framework
- **Firebase** - Backend infrastructure

---

## 📧 Contact

- **Support:** support@bayanihire.com
- **Facebook:** fb.com/bayanihire
- **Live Chat:** In-app (Settings → Help & Support)

---

<div align="center">
  <p><strong>Made with ❤️ for Filipino Workers</strong></p>
  <p><em>"Empowering the backbone of our nation, one swipe at a time."</em></p>
</div>
