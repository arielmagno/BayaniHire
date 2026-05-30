# BayaniHire

<div align="center">
  <h3>🤝 Empowering the Filipino Workforce, One Swipe at a Time</h3>
  <p>A mobile-first Tinder-style matching platform connecting skilled blue-collar workers with immediate local opportunities.</p>
  
  <p>
    <a href="https://bayanihire.web.app"><strong>Live Demo</strong></a> •
    <a href="./PRODUCT_DOCUMENTATION.md"><strong>Full Documentation</strong></a> •
    <a href="./SCREENS.md"><strong>Complete Screens Directory</strong></a> •
    <a href="./.github/design/DESIGN_SYSTEM.md"><strong>Design System v3 Spec</strong></a>
  </p>
</div>

---

## 🎯 What is BayaniHire?

**BayaniHire** is a mobile-first matching platform designed specifically for the Filipino blue-collar workforce (plumbers, electricians, cleaners, technicians). By introducing familiar swipe mechanics and robust local security features, we make gig discovery, rate agreement, and service delivery **fast, transparent, and trustworthy**.

---

## 🔥 Key App Modules & Features

### 1. Core Matchmaking & Discovery
* **👆 swipe-to-Hire (Para Sa Iyo)**: Tinder-style worker discovery cards using drag gestures and visual status stamps.
* **🗺️ Komunidad Map**: Interactive Leaflet.js local map search mapping active workers near the client using lightweight geolocated coordinates.
* **🔍 Fit-Score Matching**: Real-time match quality scores (e.g. "95% Match") calculated using distance, rating thresholds, and skill tags compatibility.

### 2. Messaging & Contract Negotiation (Chat V2)
* **💬 Rich Chat Interface**: Sticky worker header, safety banners, typing presence, and scrollable quick action menu (portfolio links, calendar, sharing location).
* **💰 Rate Negotiation Widget**: Slide-up rate negotiation panel allowing workers and clients to counter-offer and agree on pricing with interactive accepting cards.
* **📌 Conversation Pinning**: Persistent pinning of critical client conversations, auto-sorted at the top of the matches list (stored in `localStorage`).

### 3. Structured Work Verification (Trabaho Tracker)
* **📍 Geolocation QR Check-In**: High-security check-in validation. Requires client to scan worker's expiring QR code while checking that both devices are within **100 meters** of the workspace using the Haversine formula (with a 6-digit backup PIN).
* **⏱️ Active Job Timer**: Real-time timer log tracking duration, pauses, and current costs.
* **📸 Photo Verification**: Upload limit of **3 photos** per job to verify work completion while optimizing Firebase storage consumption.

### 4. Offline Payment Verification
* **💸 Offline Payment Logging**: Support for local payment methods (GCash, Cash, Bank Transfer) with receipt/screenshot proof attachment uploads.
* **⏳ 24h Auto-Escalation**: Countdown timers that auto-escalate unresolved payment disputes to admin review.
* **⚠️ Strict Disclaimers**: Legal and security disclosures warnings for bad actors attempting false payment confirmations.

### 5. Profile Management & Offerings
* **🔄 Dual-Account Toggle**: Unified profile dashboard allowing users to switch dynamically between Freelancer and Hiring Manager modes.
* **📅 Availability Planner**: Daily schedule builder, available-now toggles, and copy-slots presets.
* **🛍️ Skill Offerings Marketplace**: Skill Wizard for workers to publish standalone service listings and a Client Interest inbox tracker.
* **📢 Pasabog Broadcast**: Local broadcast system for employer emergency/urgent hiring posts.

---

## 🎨 Design System (v3 May 2026 Audit)

BayaniHire implements a strict, accessible design language tailored to mobile-first devices:

* **Fonts**: 
  * **Bricolage Grotesque** (`font-brand`): Headings, prices, card titles, rates (bold and expressive).
  * **Figtree** (`font-body`): Body text, inputs, button labels (clean and highly legible).
* **Core Brand Colors**:
  * **Dagat Teal** (`#12A898` / `d60`): Trust signals, online indicators, verification checkmarks, and active navigation.
  * **Apoy Orange** (`#FF5F1F` / `a50`): Reserved **exclusively** for primary conversion actions (Book Now, Post Job, Unlock, Agree).
  * **Araw Gold** (`#F0A500` / `g50`): Ratings, achievements, credits balance, and wallet earnings.
  * **Pos Green** (`#16A057`) / **Neg Red** (`#D93025`): Status alerts and critical error notices.
* **Accessibility Standards**:
  * Minimum **44px × 44px** touch hit targets for all interactive actions.
  * Opaque white card overlays (`bg-wh`) with dark backdrop scrim overlays (`bg-black/50`) to enforce WCAG readability over lists.
  * Minimum **16px** input text fields to prevent iOS automatic font zoom.

---

## 🛠️ Technology Stack

* **Frontend**: React 19.0.0, TypeScript, Vite, Framer Motion (60fps animations), Leaflet.js
* **Styling**: Tailwind CSS v4.0 (configured in `src/index.css` via CSS variables)
* **Backend (Firebase)**: 
  * **Firestore**: Real-time NoSQL document databases
  * **Authentication**: SMS verification OTP + Google OAuth
  * **Storage**: Image/receipt attachments with CORS security headers
  * **Hosting**: CDN-backed hosting with auto-renewing SSL

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Firebase CLI (`npm install -g firebase-tools`)

### Installation & Run

1. **Clone & install dependencies**
   ```bash
   git clone <repository-url>
   cd BayaniHire-main
   npm install
   ```

2. **Configure Firebase**
   Ensure your credentials are set up in `src/lib/firebase.ts`.

3. **Seed Firestore database data**
   ```bash
   npm run seed
   ```
   This generates mock user profiles, reviews, and transaction records.

4. **Launch development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` to test the application.

---

## 📁 Directory Structure

```
BayaniHire-main/
├── .github/
│   └── design/
│       └── DESIGN_SYSTEM.md   # Design System v3 Specifications
├── src/
│   ├── components/
│   │   ├── screens/           # Redesigned Screen Components
│   │   │   ├── CardStackView.v2.tsx
│   │   │   ├── ChatInterface.v2.tsx
│   │   │   ├── ChatInterfaceWrapper.v2.tsx
│   │   │   ├── MatchesList.v2.tsx
│   │   │   ├── MatchesListWrapper.v2.tsx
│   │   │   ├── QRCheckin.tsx
│   │   │   ├── TrabahoTracker.tsx
│   │   │   ├── UnifiedProfile.tsx
│   │   │   ├── SkillOfferingWizardScreen.tsx
│   │   │   └── ...
│   │   └── ui/                # Core brand components (Toast, Button, Card)
│   ├── context/               # Auth, Match, and Translations contexts
│   ├── lib/                   # API utilities (Matching, Messaging, Geolocation)
│   ├── styles/
│   │   └── design-tokens.ts   # Design Tokens in TypeScript
│   └── index.css              # Main tailwind settings & CSS variables
├── firestore.rules            # Firestore security rules
├── firestore.indexes.json     # Custom composite database indexes
├── firebase.json              # Firebase project settings
├── SCREENS.md                 # Complete application screens directory
└── PRODUCT_DOCUMENTATION.md   # Extensive product documentation
```

---

## 📊 Project Roadmap & Completion Status

### ✅ Complete (v2.5)
- [x] Dual-font Bricolage & Figtree theme integration
- [x] Expanded semantic palette (Dagat, Apoy, Araw, Pos, Neg)
- [x] Tinder swiping, grid & Leaflet map directory search
- [x] Chat V2 with Rate Negotiation and sticky previews
- [x] QR check-in with GPS verification (100m threshold)
- [x] Trabaho tracker with 3-photo lock and cost calculation
- [x] Payment verification with dispute panels and auto-escalation
- [x] Skill offerings publisher wizard and interest tracker
- [x] Stackable glassmorphic Toast notification system
- [x] Full Firestore security rules and index definitions

### 🔄 In Progress (v2.6)
- [ ] Transitioning all wrapper components from 30s polling to real-time Firestore listeners (`onSnapshot`)
- [ ] Calendar day-picker interface expansions (for non-fixed hour slots)
- [ ] Media uploader indicators (upload progress bars for photo attachments)

### 📋 Planned (v3.0)
- [ ] PWA offline support with offline data synchronization
- [ ] Twilio/Agora live video consultations
- [ ] AI real-time Tagalog-to-English message translator
- [ ] Escrow wallet system integration (direct GCash APIs)
