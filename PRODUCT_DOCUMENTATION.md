# BayaniHire - Complete Product Documentation

## 🎯 Executive Summary

**BayaniHire** is a mobile-first, Tinder-style matching platform designed specifically for the Filipino blue-collar workforce. The app bridges the gap between skilled workers (plumbers, electricians, carpenters, etc.) and clients seeking their services through an intuitive swipe-based interface, making gig work discovery as simple and enjoyable as social media.

**Live App:** https://bayanihire.web.app  
**Tech Stack:** React 19, TypeScript, Firebase (Firestore, Auth, Storage, Hosting), Framer Motion

---

## 🌏 The Problem We're Solving

### For Workers:

1. **Limited Digital Presence** - Most Filipino skilled workers rely on word-of-mouth and physical flyers, missing online opportunities
2. **Pricing Transparency Challenges** - Workers struggle to communicate their rates clearly upfront
3. **Trust Issues** - Clients often hesitate to hire unknown workers without verification or reviews
4. **Geographic Limitations** - Workers can't easily discover clients beyond their immediate neighborhood
5. **No Portfolio Showcase** - Workers lack professional platforms to display their work and certifications

### For Clients:

1. **Finding Reliable Workers is Hard** - Traditional methods (asking neighbors, Facebook groups) are time-consuming and unreliable
2. **No Verification System** - Difficult to know if a worker is skilled and trustworthy
3. **Price Negotiation Friction** - Awkward conversations about pricing, often leading to misunderstandings
4. **Limited Choices** - Only aware of workers in their immediate area
5. **No Review System** - Can't check previous client experiences before hiring

---

## ✨ What Makes BayaniHire Unique

### 1. **Tinder-Style Swipe Interface**

Unlike traditional job boards or service marketplaces, BayaniHire uses familiar swipe mechanics:

- **Right swipe (Like)** - Interested in hiring this worker
- **Left swipe (Pass)** - Not interested right now
- **Super Like** - Priority interest (featured in worker's notifications)
- Makes job discovery **fun and non-intimidating** for both workers and clients

### 2. **Mobile-First & Filipino-Centric Design**

- Optimized for affordable smartphones (393px base width)
- **Trilingual support**: English, Tagalog, Cebuano
- Default location: Cebu City (expandable to all Filipino regions)
- Designed for areas with inconsistent internet (offline capabilities coming)

### 3. **Transparent Pricing Display**

Workers set their rates directly on their profiles:

- Hourly rates (₱200-₱500/hr)
- Project-based pricing (₱5,000-₱50,000)
- Day rates (₱1,000-₱3,000/day)
- Clients see pricing **before matching**, eliminating awkward negotiations

### 4. **4-Tier Verification System**

- **Tier 1:** Phone verified (SMS)
- **Tier 2:** Government ID verified (NBI, Police Clearance)
- **Tier 3:** TESDA/CHED certification verified
- **Tier 4:** Background check + in-person verification
- Builds trust and helps workers stand out from competitors

### 5. **Intelligent Matching Algorithm**

Uses a weighted scoring system:

- **40% Distance** - Proximity to client (up to 50km radius)
- **30% Skills Match** - Relevant skills for client's needs
- **15% Rating** - Worker's review score (0-5 stars)
- **10% Response Time** - How quickly worker responds
- **5% Recency** - Recently active profiles prioritized

### 6. **Dual-Mode Experience**

- **Para Sa Iyo (For You)** - Personalized swipe deck of workers
- **Komunidad (Community)** - Map/grid view of all nearby workers
- Both modes work together for maximum discovery

### 7. **Portfolio & Credential System**

Workers can showcase:

- **Before/after photos** of completed projects
- **TESDA certifications** (e.g., NC II Electrical Installation)
- **Client testimonials** with ratings
- **Work history** (years of experience, previous employers)
- **Languages spoken** (important for diverse Filipino regions)

---

## 👥 Target Users

### Primary: Service Providers (Workers)

- **Demographics:** Ages 25-55, blue-collar workers, 70% male
- **Skills:** Plumbing, electrical work, carpentry, masonry, aircon repair, welding, painting, gardening, house cleaning, driving
- **Pain Points:** Limited online visibility, difficulty finding consistent work, pricing communication challenges
- **Value Prop:** Get discovered by more clients, showcase your skills professionally, transparent pricing eliminates awkward negotiations

### Secondary: Service Seekers (Clients)

- **Demographics:** Ages 30-60, homeowners, small business owners, property managers
- **Needs:** Reliable workers for home repairs, renovations, installations, maintenance
- **Pain Points:** Can't verify worker credentials, waste time searching, price surprises
- **Value Prop:** Discover verified workers nearby, see portfolios and reviews before hiring, transparent pricing

---

## 📱 Complete Screen Inventory

### 1. **Splash Screen**

- **Purpose:** App loading + brand introduction
- **Duration:** 2-3 seconds
- **Elements:**
  - BayaniHire logo with animated entrance
  - Tagline: "Connecting Filipino Workers with Opportunities"
  - Language selector (English/Tagalog/Cebuano)
- **Animations:**
  - Logo scales from 0.5 to 1.0 with spring bounce
  - Gradient background shifts from teal to blue
- **Transition:** Fades to Mode Selector (first-time users) or Card Stack (returning users)

---

### 2. **Mode Selector**

- **Purpose:** Choose user type during first login
- **Options:**
  - 🔍 **I need help** (Client) - Blue gradient card
  - 🔧 **I offer services** (Worker) - Teal gradient card
  - 🤝 **Both** - Yellow gradient card (dual profile)
- **Animations:**
  - Cards slide in from left with 0.1s stagger
  - Selected card scales to 1.05 and adds teal border
- **Next:** Onboarding flow (3 steps)

---

### 3. **Onboarding Flow** (3 Steps)

#### Step 1: **Onboarding Purpose**

- **Purpose:** Confirm user intent
- **Elements:**
  - Progress dots (step 1 of 3)
  - Large icons for each option (UserCircle, Wrench, Handshake)
  - Descriptive text under each option
- **Animations:**
  - Cards slide in with staggered delay (0.1s each)
  - Selection triggers scale + color change
- **Next:** Auto-advances to Step 2 after 300ms

#### Step 2: **Onboarding Skills**

- **Purpose:** Select skills to offer (workers) or needed skills (clients)
- **Elements:**
  - Searchable skill picker
  - Popular skills as quick-select chips
  - Categories: Plumbing, Electrical, Carpentry, Construction, Home Services, Automotive, etc.
- **Animations:**
  - Skill chips bounce in on mount
  - Selected chips change color (teal) and scale up slightly
- **Next:** Continue button → Step 3

#### Step 3: **Onboarding Location**

- **Purpose:** Set user location for matching
- **Elements:**
  - Map view (Leaflet) centered on user's location
  - "Use Current Location" button (GPS)
  - Manual address entry field
  - Default: Cebu City, Philippines (10.3157, 123.8854)
- **Animations:**
  - Map marker drops from top with bounce
  - Location confirmation button slides up from bottom
- **Next:** Tutorial Overlay (first-time) or Card Stack (returning)

---

### 4. **Tutorial Overlay**

- **Purpose:** Teach swipe mechanics (first-time users only)
- **Elements:**
  - Semi-transparent dark overlay
  - Animated hand icon demonstrating swipes
  - Text instructions: "Swipe right to like, left to pass"
  - "Super Like" button explanation
  - "Got It!" button to dismiss
- **Animations:**
  - Hand icon continuously swipes right/left
  - Pulse animation on Super Like button
- **Next:** Dismissed → Card Stack View

---

### 5. **Card Stack View** (Main Screen - Para Sa Iyo Tab)

- **Purpose:** Core swipe experience - discover workers
- **Layout:**
  - Stacked cards (up to 3 visible)
  - Top card is interactive (draggable)
  - Cards below are scaled down (95%, 90%)
  - Bottom action buttons (Pass, Super Like, Like)
- **Card Content:**
  - Full-height profile photo with gradient overlay
  - Name, age, location (bottom overlay)
  - Skills badges (top-left)
  - Verification badge (top-right, if verified)
  - Rating stars + review count
  - Distance indicator (e.g., "1.2 km away")
  - "Available Now" badge (green, if online)
  - Match reason snippet (e.g., "Great plumbing skills!")
- **Swipe Mechanics:**
  - **Drag right (>100px offset)** → Like
  - **Drag left (<-100px offset)** → Pass
  - **Tap card** → Open Profile Detail Modal
  - **Tap Super Like button** → Super Like (costs 1 daily use)
- **Visual Feedback:**
  - Card rotates ±25° based on drag direction
  - "LIKE" indicator (green) appears on right swipe
  - "PASS" indicator (red) appears on left swipe
  - Card opacity fades during drag
- **Animations:**
  - Card exits with spring physics (velocity-based)
  - Next card scales up from 95% to 100%
  - Match notification modal slides up if mutual match
- **Empty State:**
  - Shows when card stack is empty
  - Message: "No more profiles nearby"
  - Button: "Adjust Filters" or "Check Back Later"

---

### 6. **Profile Detail Modal**

- **Purpose:** View full profile before swiping
- **Trigger:** Tap on card in stack or click profile in Komunidad
- **Layout:** Full-screen modal with vertical scroll
- **Sections:**
  - **Hero Section:**
    - Large profile photo (full-width)
    - Gradient overlay with name, age, location
    - Verification badge (top-right corner)
    - Rating (stars) + review count
  - **About Section:**
    - Bio/tagline (e.g., "20 Years Master Electrician")
    - Skills badges (interactive, clickable)
    - Years of experience
    - Languages spoken (Cebuano, Tagalog, English)
    - Service areas (Cebu City, Mandaue, Lapu-Lapu)
    - Response time (e.g., "Responds within 2 hours")
  - **Pricing Section:**
    - Hourly rate (e.g., "₱350/hour")
    - Day rate (e.g., "₱2,000/day")
    - Project-based pricing range (e.g., "₱10,000-₱30,000")
  - **Portfolio Tab:**
    - Before/after photo grid (2 columns)
    - Tap photo → Full-screen gallery view
    - Project details: title, description, completion date, budget range
  - **Certifications Tab:**
    - TESDA certificates (NC II, NC III, etc.)
    - Issuer, issue date, expiry date, credential ID
    - "Verified by BayaniHire" badge (admin-approved)
  - **Reviews Tab:**
    - Client testimonials (scrollable list)
    - Rating breakdown (5-star, 4-star, etc.)
    - Review details: client name, project type, date, comment, photos
    - "Would hire again" percentage
  - **Work History:**
    - Previous employers/projects (if any)
    - Role, duration, description
- **Actions (Bottom Fixed Bar):**
  - **Pass** button (left, red X icon)
  - **Super Like** button (center, yellow star icon)
  - **Like** button (right, green heart icon)
- **Animations:**
  - Modal slides up from bottom with spring physics
  - Tabs fade in/out on switch
  - Image gallery uses shared element transition
- **Close:** Swipe down or tap X button (top-left)

---

### 7. **Match Notification Modal**

- **Purpose:** Celebrate mutual match
- **Trigger:** Appears when swipe creates a match
- **Design:**
  - Vibrant gradient background (teal to blue)
  - "It's a Match!" headline (large, bold)
  - Both profile photos side-by-side (connected by heart icon)
  - Confetti animation (raining from top)
  - Matched worker's name and top skill
- **Actions:**
  - **"Send Message"** button (primary, teal) → Opens Chat Interface
  - **"Keep Swiping"** button (secondary, white outline) → Returns to Card Stack
- **Animations:**
  - Modal scales in from center (0.8 to 1.0)
  - Confetti particles (50+ elements) fall with physics
  - Profile photos bounce in from sides
  - Heart icon pulses continuously
- **Auto-dismiss:** After 10 seconds if no action

---

### 8. **Daily Limit Reached Screen**

- **Purpose:** Notify free users they've exhausted daily likes
- **Trigger:** After 10 likes in 24 hours (free tier)
- **Design:**
  - Centered card with warning icon
  - Message: "You've used all 10 daily likes"
  - Countdown timer: "Resets in 8h 23m"
  - Upgrade CTA: "Get unlimited likes with BayaniPro"
- **Actions:**
  - **"See Pricing"** button → Pricing Page
  - **"Continue Browsing"** button → Switch to Komunidad tab (no like limit)
- **Animations:**
  - Warning icon rotates on mount
  - Timer updates every minute
- **Bypass:** Premium users (Pro/Premier) never see this

---

### 9. **Empty State Screen**

- **Purpose:** Shown when card stack is depleted
- **Variations:**
  - **"No more profiles nearby"** - All profiles in area viewed
  - **"Adjust your preferences"** - Filters too restrictive
  - **"Check back soon"** - New profiles being added
- **Design:**
  - Centered illustration (empty deck of cards)
  - Headline and explanatory text
  - Action buttons
- **Actions:**
  - **"Widen Search Radius"** → Opens filter settings
  - **"View All in Komunidad"** → Switches to map tab
  - **"Refresh"** → Regenerates card stack
- **Animations:**
  - Illustration fades in with scale effect
  - Buttons stagger in from bottom

---

### 10. **Komunidad Dashboard** (Map/Grid Toggle)

- **Purpose:** Browse all workers in area (alternative to swiping)
- **Layout:**
  - Top bar with toggle (Map view ⛰️ / Grid view 🔲)
  - Search bar ("Search for services...")
  - Filter button (opens filter modal)
  - Worker count indicator (e.g., "47 workers nearby")
- **Map View:**
  - Leaflet.js interactive map
  - Markers for each worker (color-coded by skill category)
  - Cluster groups for dense areas (e.g., "15+ workers")
  - Tap marker → Profile summary popup
  - Tap popup → Opens Profile Detail Modal
  - Zoom controls (+ / -)
  - "My Location" button (re-centers map)
- **Grid View:**
  - 2-column responsive grid of profile cards
  - Compact card design:
    - Profile photo (square, 150px)
    - Name, age, top skill
    - Rating stars
    - Distance badge
    - Verification badge (if applicable)
  - Tap card → Opens Profile Detail Modal
  - Infinite scroll (loads 20 at a time)
- **Filters Panel:**
  - Skills (multi-select checkboxes)
  - Max distance slider (1-50 km)
  - Min rating (1-5 stars)
  - Availability toggle ("Available now only")
  - Verification toggle ("Verified only")
  - Sort by: Nearest / Farthest / Highest Rated / Most Reviewed
- **Premium Limits:**
  - Free users: View 5 profiles per day in Komunidad
  - Pro users: View 25 profiles per day
  - Premier users: Unlimited views
  - Lock icon on cards after limit reached
- **Animations:**
  - Map markers drop with bounce on load
  - Grid cards stagger in with fade (0.05s delay each)
  - Filter panel slides in from right

---

### 11. **Matches List**

- **Purpose:** View all mutual matches (like a DM inbox)
- **Layout:**
  - Header: "Your Matches" + count badge
  - Search bar ("Search matches...")
  - Scrollable list of match cards
- **Match Card Design:**
  - Profile photo (circular, 60px)
  - Name + top skill
  - Last message preview (if any)
  - Timestamp ("2 hours ago", "Yesterday")
  - Unread badge (red dot) if new message
  - "Available Now" indicator (green dot)
- **Actions:**
  - Tap match → Opens Chat Interface
  - Swipe left on card → "Archive Match" option
  - Long press → Options menu (Unmatch, Block, Report)
- **Empty State:**
  - Message: "No matches yet"
  - CTA: "Keep swiping to find matches!"
  - Button: "Browse Profiles"
- **Animations:**
  - Cards fade in with staggered delay
  - Unread badge pulses gently
  - Swipe gesture reveals archive button

---

### 12. **Chat Interface**

- **Purpose:** Direct messaging between matched users
- **Layout:**
  - Header: Match's name, photo, online status
  - Message area (scrollable, reverse chronological)
  - Input bar (bottom, fixed)
- **Message Types:**
  - Text messages (sent/received)
  - Images (before/after photos, location, etc.)
  - Quick replies ("What's your availability?", "Can you share your rate?")
  - Job proposal cards (structured job details, price, timeline)
- **Header Actions:**
  - Back button (returns to Matches List)
  - Video call button (future feature)
  - Options menu (Report, Block, Unmatch)
- **Input Bar:**
  - Text field with placeholder ("Type a message...")
  - Emoji picker button
  - Photo attachment button
  - Voice message button (if accessibility enabled)
  - Send button (teal, disabled if empty)
- **Read Receipts:**
  - Double checkmark (✓✓) when read (Premier only)
  - Single checkmark (✓) when delivered
  - Clock icon when sending
- **Typing Indicators:**
  - "Juan is typing..." appears below last message
- **Animations:**
  - Messages slide in from bottom
  - Sent messages have slight bounce effect
  - Typing indicator has animated dots (...)

---

### 13. **See Who Liked You** (Premium Feature)

- **Purpose:** View profiles who liked you before matching
- **Access:** Pro/Premier tier only, free users see paywall
- **Layout:**
  - Grid of blurred profile cards (free tier)
  - Clear profile cards (Pro/Premier)
  - "X people liked you" counter at top
- **Card Design:**
  - Profile photo (blurred for free, clear for premium)
  - Name, age, top skill
  - Like timestamp ("Liked you 2 hours ago")
  - Match score percentage ("92% match")
- **Actions:**
  - Tap card → Opens Profile Detail Modal
  - Like button (green heart) → Instant match
  - Pass button (red X) → Remove from list
- **Paywall (Free Users):**
  - Blurred cards with "Unlock with Pro" overlay
  - "Upgrade to see who likes you" CTA
  - Pricing info (₱129/month for Pro)
- **Animations:**
  - Cards un-blur with smooth transition (premium)
  - Match celebration when liking back

---

### 14. **Pricing Page**

- **Purpose:** Display subscription tiers and features
- **Access:** From profile, daily limit screen, or "See Who Liked You"
- **Header:**
  - Gradient background (teal to dark teal)
  - "Choose Your Plan" headline
  - Billing toggle (Monthly / Yearly) - yearly saves 17%
- **Tiers:**

#### **BayaniFree** (Free Forever)

- **Icon:** Sparkles ✨
- **Price:** ₱0
- **Features:**
  - ✅ 10 likes per day
  - ✅ Basic profile
  - ✅ Match notifications
  - ❌ See who liked you
  - ❌ Unlimited likes
  - ❌ Priority in search
  - ❌ Undo swipes
  - ❌ Advanced filters

#### **BayaniPro** (₱129/month) - MOST POPULAR

- **Icon:** Zap ⚡
- **Price:** ₱129/month or ₱1,316/year
- **Badge:** "Most Popular" (teal)
- **Features:**
  - ✅ Unlimited likes
  - ✅ See who liked you
  - ✅ Priority in search
  - ✅ Undo swipes
  - ✅ 1 free boost/month
  - ✅ Advanced filters
  - ❌ Read receipts
  - ❌ Exclusive support

#### **BayaniPremier** (₱219/month) - BEST VALUE

- **Icon:** Crown 👑
- **Price:** ₱219/month or ₱2,233/year
- **Badge:** "Best Value" (yellow)
- **Features:**
  - ✅ Everything in Pro
  - ✅ 5 free boosts/month
  - ✅ Priority recommendations
  - ✅ Read receipts
  - ✅ Exclusive support
  - ✅ Featured profile
  - ✅ Unlimited rewinds
  - ✅ Super likes (5/day)

- **Payment Methods:**
  - GCash (primary for Filipino users)
  - PayMaya
  - Credit/Debit cards (via PayMongo)
- **Actions:**
  - "Choose Plan" button for each tier
  - "Not now" or "Continue with Free" option
- **Animations:**
  - Plan cards slide up with stagger
  - Selected plan highlights with teal border
  - Billing toggle has smooth switch animation

---

### 15. **User Profile (Own Profile)**

- **Purpose:** View and edit your own profile
- **Header:**
  - Cover photo (gradient teal-to-blue)
  - Profile photo (circular, 128px)
  - Camera icon overlay (for editing)
  - Verification badge (if verified)
  - Settings gear icon (top-right)
- **Profile Type Switcher:**
  - Current mode display: "Service Provider" or "Looking for Work"
  - Switch button to toggle between worker/client modes
- **Stats Section:**
  - Total matches
  - Profile views (Pro+ only)
  - Response rate percentage
  - Member since date
- **About Section:**
  - Name, age, location
  - Bio/tagline (editable)
  - Skills (editable, max 10)
  - Languages spoken
  - Service areas
- **Tabs:**
  - **About** - Bio, skills, basic info
  - **Portfolio** - Project photos, descriptions
  - **Certifications** - TESDA, ID verifications
  - **Reviews** - Client testimonials
- **Edit Profile Button:**
  - Large, prominent button at top
  - Opens profile editor modal
- **Actions Menu:**
  - Edit Profile
  - Verification Flow
  - Settings
  - Help & Support
  - Log Out
- **Animations:**
  - Profile photo loads with fade
  - Stats count up on mount (from 0 to actual value)
  - Tab switching has crossfade effect

---

### 16. **Verification Flow** (4-Step Process)

- **Purpose:** Verify worker credentials for trust-building
- **Access:** From profile menu → "Get Verified"
- **Benefits Display:**
  - "Verified profiles get 3x more matches"
  - "Earn client trust instantly"
  - "Stand out from competition"

#### **Tier 1: Phone Verification**

- SMS code sent to mobile number
- 6-digit code entry
- Auto-verify on correct code
- Completion reward: Basic "Verified" badge

#### **Tier 2: Government ID Verification**

- Upload photo of valid ID (NBI Clearance, Police Clearance, Driver's License)
- Selfie holding ID (liveness check)
- AI + manual review (1-2 business days)
- Completion reward: "ID Verified" badge

#### **Tier 3: Certification Verification**

- Upload TESDA/CHED certificates
- Credential ID entry for verification
- Manual review by BayaniHire team
- Completion reward: "Certified Professional" badge

#### **Tier 4: Background Check (Premium Only)**

- NBI clearance verification
- In-person verification appointment
- Comprehensive background check
- Completion reward: "Fully Verified" badge + priority in search

- **Animations:**
  - Progress bar fills as tiers complete
  - Badges "unlock" with particle effect
  - Checkmarks appear with bounce

---

### 17. **Voice Input UI** (Accessibility Feature)

- **Purpose:** Enable voice-to-text for messages
- **Trigger:** Tap microphone icon in chat input
- **Design:**
  - Full-screen overlay with waveform animation
  - "Listening..." text indicator
  - Large stop button (red circle)
  - Transcription appears in real-time below
- **Flow:**
  1. User taps mic → Permission request (first time)
  2. Recording starts → Waveform animates
  3. User speaks → Live transcription
  4. User taps stop → Text inserted into message field
- **Error Handling:**
  - "Couldn't hear you" if no audio detected
  - "Permission denied" if mic access blocked
  - Retry button in both cases
- **Animations:**
  - Waveform bars pulse with audio levels
  - Recording button has pulsing red border

---

### 18. **Accessibility Settings**

- **Purpose:** Customize app for users with disabilities
- **Access:** Settings menu → Accessibility
- **Options:**
  - **High Contrast Mode** (toggle)
  - **Large Text** (toggle, increases font sizes by 20%)
  - **Voice Output** (screen reader compatibility)
  - **Reduce Motion** (disables non-essential animations)
  - **Color Blind Mode** (deuteranopia/protanopia filters)
  - **Voice Input** (enable voice-to-text in chat)
- **Design:**
  - Simple list with toggle switches
  - Preview of changes updates in real-time
  - "Reset to Defaults" button at bottom
- **Animations:**
  - Toggles have smooth slide effect
  - Preview pane updates with fade transition

---

### 19. **Settings**

- **Purpose:** App configuration and account management
- **Sections:**

#### **Account**

- Edit Profile
- Change Password
- Phone Number (for verification)
- Email Address

#### **Preferences**

- Language (English/Tagalog/Cebuano)
- Notification Settings (push, email, SMS)
- Location Preferences (search radius)
- Privacy Settings (who can see profile)

#### **Subscription**

- Current Plan (Free/Pro/Premier)
- Upgrade/Downgrade
- Payment Method
- Billing History

#### **Safety & Privacy**

- Blocked Users List
- Report History
- Privacy Policy
- Terms of Service

#### **About**

- App Version
- Help & Support
- Send Feedback
- Rate App (links to app store)

#### **Danger Zone**

- Deactivate Account
- Delete Account (permanent)
- Log Out

- **Animations:**
  - Sections expand/collapse with smooth height transition
  - Delete account has shake animation on tap (warning)

---

### 20. **Bottom Navigation**

- **Purpose:** Primary app navigation (always visible)
- **Tabs (5):**
  1. **Para Sa Iyo** (For You) - Card stack icon, teal when active
  2. **Komunidad** - Map icon, teal when active
  3. **Matches** - Heart icon, teal when active, badge for unread
  4. **Profile** - User icon, teal when active
  5. **More** - Menu icon, opens settings drawer
- **Design:**
  - Fixed at bottom, 64px height
  - White background with shadow
  - Active tab has teal color + scale effect
  - Unread badge (red dot) on Matches tab
- **Animations:**
  - Tab icons scale up (1.1) when tapped
  - Active indicator slides horizontally on tab switch
  - Badge pulses gently when new match arrives

---

## 🎨 Design System & Styling

### **Color Palette**

#### Primary Colors

- **Primary Teal:** `#16A696` - Main brand color (buttons, active states)
- **Dark Teal:** `#0E7A6F` - Hover states, emphasis
- **Light Teal:** `#4DC2B5` - Subtle highlights, backgrounds

#### Secondary Colors

- **Gold:** `#FDB913` - Super Like, premium badges
- **Dark Gold:** `#E5A611` - Gold hover states

#### Accent & Status

- **Accent Red:** `#FF6B6B` - Pass/negative actions, errors
- **Success Green:** `#51CF66` - Like/positive actions, verified badges
- **Warning Orange:** `#FFA94D` - Alerts, warnings
- **Error Red:** `#FF6B6B` - Form errors, destructive actions

#### Neutrals

- **Background:** `#F8F9FA` - App background (light gray)
- **Surface:** `#FFFFFF` - Cards, modals (pure white)
- **Border:** `#E9ECEF` - Dividers, input borders

#### Text Colors

- **Primary:** `#212529` - Headings, main content
- **Secondary:** `#6C757D` - Subtext, labels
- **Tertiary:** `#ADB5BD` - Placeholder text, disabled

---

### **Typography**

**Font Family:** Inter (primary), system-ui, sans-serif (fallbacks)

#### Font Sizes & Weights

- **Display Large** (H1): 32px / 700 weight / 40px line-height
- **Display Small** (H2): 24px / 700 weight / 32px line-height
- **Heading** (H3): 20px / 600 weight / 28px line-height
- **Body Large**: 16px / 400 weight / 24px line-height
- **Body Regular**: 14px / 400 weight / 20px line-height
- **Body Small**: 12px / 400 weight / 16px line-height
- **Button Large**: 16px / 600 weight / 24px line-height
- **Button Regular**: 14px / 600 weight / 20px line-height
- **Label**: 12px / 500 weight / 16px line-height / 0.5px letter-spacing

---

### **Spacing System**

- **Micro:** 4px - Tight spacing, icon gaps
- **Tiny:** 8px - Compact UI elements
- **Small:** 12px - List item padding
- **Base:** 16px - Standard spacing (most common)
- **Medium:** 24px - Section separation
- **Large:** 32px - Major sections
- **XLarge:** 48px - Page sections
- **XXLarge:** 64px - Hero sections

---

### **Border Radius**

- **Small:** 8px - Buttons, badges
- **Medium:** 12px - Cards (small)
- **Large:** 16px - Cards (standard)
- **XLarge:** 20px - Modals, large cards
- **Pill:** 999px - Fully rounded (badges, profile photos)
- **Circle:** 50% - Perfect circle (avatars, icon buttons)

---

### **Shadows**

- **Low:** `0px 2px 8px rgba(0, 0, 0, 0.08)` - Subtle elevation (cards)
- **Medium:** `0px 4px 16px rgba(0, 0, 0, 0.12)` - Raised elements (modals)
- **High:** `0px 8px 24px rgba(0, 0, 0, 0.16)` - Floating elements (FABs)

---

### **Responsive Breakpoints**

- **Mobile:** 393px (base, iPhone 14 Pro width)
- **Tablet:** 768px (future expansion)
- **Desktop:** 1024px (future web app)

---

## 🎬 Animation Details

### **Animation Library**

- **Framer Motion** - All animations powered by Framer Motion for smooth, physics-based motion

### **Key Animation Patterns**

#### **1. Page Transitions**

- **Type:** Slide + Fade
- **Duration:** 300ms
- **Easing:** Spring physics (stiffness: 300, damping: 30)
- **Effect:** New screen slides in from right, previous slides left

#### **2. Card Stack Swipe**

- **Type:** Drag + Rotate + Fade
- **Rotation Range:** -25° to +25° (based on drag velocity)
- **Opacity Transform:**
  - Center: 1.0 (fully visible)
  - Edges: 0.0 (fades out at ±200px)
- **Exit Animation:**
  - Direction determined by drag velocity
  - Spring physics with velocity inheritance
  - Duration: ~400ms
- **Next Card Animation:**
  - Scales from 0.95 to 1.0
  - Z-index shifts forward
  - Duration: 250ms with slight delay (100ms)

#### **3. Match Notification**

- **Entry Animation:**
  - Modal scales from 0.8 to 1.0
  - Spring bounce effect (overshoot: 1.1)
  - Duration: 500ms
- **Confetti Effect:**
  - 50 particle elements
  - Random colors (teal, gold, red, green)
  - Fall from top with gravity physics
  - Random rotation and horizontal drift
  - Duration: 3 seconds
- **Profile Photos:**
  - Slide in from left/right
  - Bounce effect on entry
  - Heart icon between photos pulses continuously

#### **4. Button Interactions**

- **Tap Effect:**
  - Scale down to 0.95
  - Duration: 100ms
  - Returns to 1.0 on release
- **Hover Effect (desktop):**
  - Scale up to 1.02
  - Brightness increases 10%
  - Duration: 200ms

#### **5. List/Grid Staggered Entry**

- **Pattern:** Each item fades in with slight upward movement
- **Stagger Delay:** 0.05s per item
- **Initial State:** Opacity 0, Y offset +20px
- **Final State:** Opacity 1, Y offset 0
- **Total Duration:** 300ms per item

#### **6. Modal Animations**

- **Entry:** Slide up from bottom (Y: 100% to 0%)
- **Backdrop:** Fade in (Opacity: 0 to 0.5)
- **Exit:** Slide down to bottom (Y: 0% to 100%)
- **Duration:** 350ms with ease-out curve

#### **7. Tab Switching**

- **Pattern:** Cross-fade
- **Outgoing Tab:** Fade out (Opacity 1 to 0, 150ms)
- **Incoming Tab:** Fade in (Opacity 0 to 1, 150ms, delay 100ms)
- **Active Indicator:** Slides horizontally to new position (200ms, spring)

#### **8. Loading States**

- **Spinner:** 360° rotation, infinite loop, 1s per rotation
- **Skeleton Screens:** Shimmer effect (gradient moves left to right)
- **Progress Bar:** Width animates 0% to 100%, 2s duration

#### **9. Toast Notifications**

- **Entry:** Slide down from top + fade in
- **Position:** Top center, 16px from edge
- **Duration:** Auto-dismiss after 3s
- **Exit:** Fade out + slight upward movement
- **Physics:** Spring animation (stiffness: 200)

#### **10. Verification Badge Unlock**

- **Pattern:** Scale + particle burst
- **Badge Animation:**
  - Scales from 0 to 1.2 (overshoot)
  - Settles at 1.0
  - Duration: 600ms
- **Particle Effect:**
  - 20 small circles burst outward
  - Random directions, radial distribution
  - Fade out while moving
  - Duration: 800ms

#### **11. Map Marker Drop**

- **Entry:** Drops from above (Y: -100px to 0)
- **Bounce:** Overshoots by 10px, then settles
- **Duration:** 400ms
- **Stagger:** If multiple markers, 50ms delay each

#### **12. Pull-to-Refresh**

- **Gesture:** Pull down at top of scrollable list
- **Visual:** Loading spinner appears, scales with pull distance
- **Threshold:** 80px pull triggers refresh
- **Animation:** Spinner rotates during refresh, checkmark on complete

---

## 🔄 User Workflows

### **Workflow 1: First-Time Worker Onboarding**

1. User opens app → **Splash Screen** (3s)
2. **Mode Selector** → Selects "I offer services"
3. **Onboarding Step 1** → Confirms purpose
4. **Onboarding Step 2** → Selects skills (e.g., Plumbing, Electrical)
5. **Onboarding Step 3** → Sets location (GPS or manual)
6. **Tutorial Overlay** → Learns swipe mechanics (first-time only)
7. **Card Stack** → Browses potential clients (empty initially)
8. **Profile Setup Prompt** → Encouraged to complete profile
9. **User Profile** → Adds bio, photos, pricing
10. **Verification Flow** → Starts Tier 1 (phone verification)
11. **Card Stack** → Returns to browsing (now visible to clients)

---

### **Workflow 2: Client Finding a Worker**

1. User opens app → **Splash Screen** → **Card Stack**
2. Browses worker profiles (swipe right on 3 workers)
3. Views **Profile Detail Modal** for one worker (taps card)
4. Checks portfolio, reviews, pricing
5. Swipes right (Like) → Continues browsing
6. Worker likes back → **Match Notification** appears!
7. Taps "Send Message" → Opens **Chat Interface**
8. Client sends message: "Hi! I need help with plumbing. Are you available this weekend?"
9. Worker responds within 2 hours
10. They negotiate details, agree on ₱2,500 for the job
11. Client marks worker as "Hired" (feature in progress)
12. After job completion → **Review Prompt** appears
13. Client submits 5-star review with before/after photos

---

### **Workflow 3: Worker Upgrading to Pro**

1. Worker is browsing → Reaches **Daily Limit (10 likes)**
2. **Daily Limit Reached Screen** appears
3. Taps "See Pricing" → Opens **Pricing Page**
4. Reviews BayaniPro features (unlimited likes, see who liked you)
5. Taps "Choose BayaniPro" (₱129/month)
6. Selects payment method (GCash)
7. Redirected to GCash app → Confirms payment
8. Returns to BayaniHire → **Success Modal** ("You're now BayaniPro!")
9. Taps "See Who Liked You" → Opens **See Who Liked You**
10. Sees 8 clients who already liked their profile
11. Taps one → Opens **Profile Detail Modal**
12. Likes back → **Instant match** → Opens chat
13. Books 2 jobs from new matches within first week

---

### **Workflow 4: Using Komunidad Map**

1. User taps **Komunidad** tab (bottom nav)
2. **Map View** loads showing 47 nearby workers
3. Zooms into specific area (e.g., downtown Cebu)
4. Sees cluster: "12 plumbers nearby"
5. Taps cluster → Expands to individual markers
6. Taps one marker → **Profile Summary Popup** appears
7. Shows quick info: name, rating, distance, top skill
8. Taps "View Full Profile" → Opens **Profile Detail Modal**
9. Reviews portfolio, likes the work
10. Taps "Like" button in modal → Match recorded
11. Switches to **Grid View** to compare more profiles
12. Applies filter: "Verified only" + "Within 5km"
13. Grid updates to show 18 verified workers
14. Taps one card → Opens profile → Likes → Gets match!

---

### **Workflow 5: Worker Completing Verification**

1. Worker opens **Profile** tab
2. Sees banner: "Get verified to earn 3x more matches"
3. Taps "Get Verified" → Opens **Verification Flow**
4. **Tier 1: Phone Verification**
   - Enters phone number
   - Receives SMS code (123456)
   - Enters code → ✅ Tier 1 complete!
5. **Tier 2: Government ID**
   - Uploads photo of NBI Clearance
   - Takes selfie holding ID
   - Submits for review → "Under review (1-2 days)"
6. 1 day later → Push notification: "Your ID is verified!"
7. Returns to verification flow → ✅ Tier 2 complete!
8. **Tier 3: Certifications**
   - Uploads TESDA NC II Electrical certificate
   - Enters credential ID: 12345678
   - Submits → "Under review (2-3 days)"
9. 2 days later → ✅ Tier 3 complete!
10. Profile now shows "Certified Professional" badge
11. Match rate increases 3x (analytics show impact)

---

## 🛡️ Why Workers Can Never Be Replaced by AI

### **The Human-First Value Proposition**

BayaniHire is built on a fundamental truth: **skilled manual labor requires human intelligence, physical presence, and personal trust** that AI cannot replicate. Here's why:

#### **1. Physical Presence is Irreplaceable**

- AI can design a plumbing system, but it **cannot install pipes**
- AI can diagnose an electrical issue, but it **cannot wire a house**
- AI can suggest paint colors, but it **cannot paint walls**
- Gig work in construction, repairs, and home services requires **human hands, tools, and on-site judgment**

#### **2. Context-Aware Problem Solving**

- Every home repair is unique (old buildings, non-standard materials, client preferences)
- Workers adapt in real-time: "This wall is concrete, I need a different drill bit"
- AI cannot physically assess structural integrity, water damage, or electrical safety
- Workers use **tacit knowledge** gained from years of experience (e.g., "This ceiling looks like it has asbestos")

#### **3. Trust & Personal Connection**

- Filipinos hire workers through **referrals and personal trust**
- Clients want to see a real person, check their demeanor, feel confident
- BayaniHire facilitates this human connection through:
  - Real profile photos (not AI-generated)
  - Verified identities (NBI clearance, government ID)
  - Client testimonials from real jobs
  - In-app messaging for direct communication

#### **4. Cultural & Language Nuances**

- Many Filipino workers speak regional languages (Cebuano, Ilocano, Hiligaynon)
- Clients often prefer workers who speak their dialect for clear communication
- Workers understand local customs (e.g., removing shoes before entering, accepting merienda)
- AI translation can't capture idiomatic expressions or cultural context

#### **5. Pricing Negotiation & Flexibility**

- Workers adjust pricing based on:
  - Job complexity (discovered on-site)
  - Client budget constraints (empathy-driven negotiation)
  - Long-term relationship building ("I'll give you a discount if you hire me again")
- AI cannot replicate this human empathy and adaptive pricing strategy

#### **6. Accountability & Liability**

- Workers are legally accountable for their work (licenses, insurance)
- If a repair fails, clients know who to contact
- Trust is built through **personal reputation**, not algorithms

#### **7. BayaniHire Enhances (Not Replaces) Human Workers**

The platform is a **tool for workers**, not a replacement:

- **Discovery:** AI matches workers with clients, but humans close the deal
- **Portfolio Showcasing:** AI helps organize photos, but the work is 100% human
- **Scheduling:** AI suggests times, but workers manage their own calendars
- **Skill Verification:** AI assists in verifying certificates, but humans validate quality

#### **8. The "Last Mile" Problem**

- AI can optimize logistics, but the **last mile is always human**
- Food delivery, package drop-offs, home services all require a person at the door
- BayaniHire solves the "gig worker discovery" problem while keeping humans central

---

### **How BayaniHire Protects Worker Value**

1. **No AI-Generated Profiles:** All profiles must have real photos and verified identities
2. **Human-Only Reviews:** Only clients who hired a worker can leave reviews (prevents fake AI reviews)
3. **Transparent Pricing:** Workers set their own rates, not algorithmic dynamic pricing
4. **Direct Communication:** No AI chatbots in worker-client conversations
5. **Skill Verification:** Certificates are human-validated, not just OCR-scanned
6. **Community Over Automation:** The "Komunidad" tab emphasizes real workers in your neighborhood, not faceless gig platforms

---

## 💰 Pricing & Revenue Model

### **Subscription Tiers (Recurring Revenue)**

| Tier              | Monthly Price | Yearly Price      | Target Audience                 | Features                                                                                |
| ----------------- | ------------- | ----------------- | ------------------------------- | --------------------------------------------------------------------------------------- |
| **BayaniFree**    | ₱0            | ₱0                | Casual users, new workers       | 10 likes/day, basic profile, match notifications                                        |
| **BayaniPro**     | ₱129          | ₱1,316 (save 17%) | Active workers, serious clients | Unlimited likes, see who liked you, priority search, undo swipes, 1 boost/month         |
| **BayaniPremier** | ₱219          | ₱2,233 (save 17%) | Professional workers, agencies  | All Pro features + 5 boosts/month, read receipts, featured profile, super likes (5/day) |

**Revenue Projections (Year 1):**

- 10,000 users (80% free, 15% Pro, 5% Premier)
- Monthly Recurring Revenue (MRR): ₱248,925
- Annual Recurring Revenue (ARR): ₱2,987,100

---

### **Transaction Fees (Marketplace Model - Phase 2)**

- **Service Fee:** 10% commission on completed jobs booked through BayaniHire
- **Payment Processing:** Integrated with GCash/PayMaya (0.5% processing fee)
- **Example:** Client pays ₱10,000 for carpentry job → Worker receives ₱9,000, BayaniHire earns ₱1,000

---

### **Additional Revenue Streams**

#### **1. Boosts (In-App Purchases)**

- **Profile Boost:** ₱49 for 30 minutes of priority visibility
- **Super Boost:** ₱99 for 3 hours of top placement
- **Weekly Boost Pack:** ₱199 (7 boosts, 20% savings)

#### **2. Featured Placements**

- **Komunidad Featured:** ₱299/month for top placement in map view
- **Skill Category Sponsorship:** ₱499/month to appear first in "Plumbing" searches

#### **3. Verification Upgrades**

- **Express Verification:** ₱199 to fast-track Tier 2/3 verification (24-hour review)
- **Tier 4 Premium Check:** ₱999 for comprehensive background check + badge

#### **4. Business Accounts (B2B)**

- **Agency Plans:** ₱2,999/month for companies managing 10+ workers
- **Features:** Team dashboard, bulk profile management, analytics, priority support

---

### **Pricing Philosophy: Affordable for Filipino Workers**

- Average Filipino skilled worker earns ₱15,000-₱25,000/month
- BayaniPro (₱129/month) = **0.5-0.9% of monthly income** (very affordable)
- Compare to competitors:
  - Upwork Plus: $49.99/month (~₱2,800) - **too expensive**
  - Fiverr Pro: $10.80/month (~₱600) - **not localized**
  - BayaniHire is **5-20x cheaper** than global platforms

---

## 🛠️ Technical Architecture

### **Frontend**

- **Framework:** React 19 (latest, with new features like Actions API)
- **Language:** TypeScript (strict mode for type safety)
- **Build Tool:** Vite (fast dev server, optimized production builds)
- **Styling:** Tailwind CSS (utility-first, custom design tokens)
- **Animations:** Framer Motion (physics-based, smooth 60fps animations)
- **Maps:** Leaflet.js (open-source, no Google Maps API costs)
- **State Management:** React Context API (MatchContext, AuthContext, AccessibilityContext)

---

### **Backend (Firebase Suite)**

- **Authentication:** Firebase Auth (Google Sign-In, phone SMS verification)
- **Database:** Cloud Firestore (NoSQL, real-time sync)
- **Storage:** Firebase Storage (profile photos, portfolio images, certificates)
- **Hosting:** Firebase Hosting (CDN-backed, HTTPS auto-enabled)
- **Functions:** Cloud Functions (background tasks, verification processing) - _planned_

---

### **Database Schema (Firestore Collections)**

#### **users**

```typescript
{
  id: string // auto-generated
  name: string
  photoURL: string
  skills: string[]
  location: {
    lat: number
    lng: number
    address: string
  }
  rating: number
  type: 'worker' | 'client' | 'both'
  verificationTier: 1 | 2 | 3 | 4
  bio: string
  portfolioItems: PortfolioItem[]
  certifications: Certification[]
  createdAt: Timestamp
  lastActive: Timestamp
}
```

#### **likes**

```typescript
{
  id: string;
  userId: string; // who liked
  targetId: string; // who was liked
  type: "like" | "superlike" | "pass";
  timestamp: Timestamp;
  mode: "worker" | "rental";
}
```

#### **matches**

```typescript
{
  id: string;
  user1Id: string;
  user2Id: string;
  matchedAt: Timestamp;
  conversationId: string;
  status: "active" | "archived";
}
```

#### **cardStacks**

```typescript
{
  id: string
  userId: string
  mode: 'worker' | 'rental'
  profileIds: string[] // ordered list of profiles
  generatedAt: Timestamp
  expiresAt: Timestamp // regenerate after 24 hours
}
```

#### **preferences**

```typescript
{
  id: string
  userId: string
  skills: string[] // preferred skills
  maxDistance: number // km
  minRating: number
  availableOnly: boolean
  verifiedOnly: boolean
}
```

#### **reviews**

```typescript
{
  id: string;
  reviewerId: string;
  reviewedUserId: string;
  rating: number; // 1-5
  comment: string;
  wouldHireAgain: boolean;
  jobId: string;
  timestamp: Timestamp;
}
```

---

### **Matching Algorithm**

- **File:** `src/lib/matchingAlgorithm.ts`
- **Scoring Weights:**
  - Distance: 40% (closer workers score higher)
  - Skills Match: 30% (matches client's needed skills)
  - Rating: 15% (higher-rated workers prioritized)
  - Response Time: 10% (faster responders rank higher)
  - Recency: 5% (recently active profiles boosted)
- **Card Stack Generation:**
  1. Fetch all eligible candidates (same mode, within 50km)
  2. Filter out previously swiped profiles
  3. Calculate match score for each candidate
  4. Sort by score (descending)
  5. Return top 50 profiles as card stack
  6. Store in Firestore for 24 hours (cache)

---

### **Deployment**

- **Production URL:** https://bayanihire.web.app
- **Firebase Project ID:** bayanihire
- **Deployment Command:** `npm run build && firebase deploy --only hosting`
- **CI/CD:** Manual deploys (GitHub Actions planned for future)

---

## 🚀 Current Status & Roadmap

### **✅ Completed Features (v1.0 - MVP)**

- Core swipe matching (Para Sa Iyo tab)
- Komunidad map/grid view
- Profile detail modals
- Match notifications
- Basic chat interface
- User profiles (view/edit)
- 4-tier verification flow
- Pricing page (subscription tiers)
- Trilingual support (English/Tagalog/Cebuano)
- Firebase backend integration (Firestore, Auth, Storage)
- Responsive mobile design (393px base)
- Accessibility features (high contrast, large text, voice input)

---

### **🔄 In Progress (v1.1)**

- Payment integration (GCash/PayMaya via PayMongo)
- Job proposal system (structured hiring flow)
- Advanced filters (Komunidad tab)
- Push notifications (match alerts, new messages)
- Analytics dashboard (for workers - profile views, match rate)

---

### **📋 Planned Features (v2.0)**

- Video profiles (30-second intro videos)
- Live video calls (in-app consultations)
- Equipment rental marketplace (tools, scaffolding, vehicles)
- Job posting board (clients post jobs, workers apply)
- Escrow payment system (client pays upfront, released on completion)
- Dispute resolution center (mediation for conflicts)
- Multi-language AI translation (real-time message translation)
- Offline mode (Progressive Web App with local storage)

---

### **🌟 Long-Term Vision (v3.0+)**

- Expansion to other Southeast Asian countries (Indonesia, Vietnam, Thailand)
- BayaniHire for Businesses (B2B accounts for construction companies)
- Skills training partnerships (TESDA, CHED)
- Microinsurance integration (job insurance for workers)
- BayaniPay wallet (in-app currency for transactions)

---

## 📊 Success Metrics

### **User Acquisition**

- Target: 10,000 users in Year 1 (Cebu region)
- Breakdown: 7,000 workers, 3,000 clients
- Marketing: Facebook Ads, TESDA partnerships, word-of-mouth

### **Engagement**

- Daily Active Users (DAU): 40% of total users
- Average Session Duration: 8 minutes
- Swipes per Session: 15-25
- Match Rate: 20% (1 match per 5 likes)

### **Revenue**

- Year 1 ARR: ₱2.9M (from subscriptions)
- Year 2 ARR: ₱8.5M (subscriptions + transaction fees)
- Year 3 ARR: ₱25M (scale to Manila, Davao, Iloilo)

### **Social Impact**

- Jobs Created: 5,000+ gigs facilitated in Year 1
- Average Worker Income Increase: 30% (through platform efficiency)
- Workers Verified: 2,000+ (Tier 2-4 verification)

---

## 🎓 Lessons Learned

1. **Filipino users prefer mobile-first** - 95% of traffic will be mobile (optimize for this)
2. **Pricing must be affordable** - ₱129/month is the sweet spot (not ₱500+ like global platforms)
3. **Verification builds trust** - Workers with Tier 2+ verification get 3x more matches
4. **GCash is king** - Must support GCash payments (credit cards less common)
5. **Swipe UI works for jobs** - Familiar Tinder mechanics reduce onboarding friction
6. **Trilingual is essential** - 40% of Cebuano users prefer Bisaya language option
7. **Workers need pricing guidance** - Many don't know how to price their services (future feature: pricing calculator)

---

## 📖 Appendix: Animation Reference Guide

### **Framer Motion Props Quick Reference**

#### **Basic Fade In**

```tsx
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.3 }}
/>
```

#### **Slide Up + Fade**

```tsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4, ease: "easeOut" }}
/>
```

#### **Spring Physics**

```tsx
<motion.div
  animate={{ scale: 1 }}
  transition={{
    type: "spring",
    stiffness: 300,
    damping: 30,
  }}
/>
```

#### **Staggered Children**

```tsx
<motion.div
  variants={{
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }}
>
  {items.map((item) => (
    <motion.div
      variants={{
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1 },
      }}
    />
  ))}
</motion.div>
```

#### **Exit Animations (with AnimatePresence)**

```tsx
<AnimatePresence>
  {isVisible && (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.3 }}
    />
  )}
</AnimatePresence>
```

---

## 🏁 Conclusion

**BayaniHire** is more than a job marketplace—it's a movement to empower Filipino blue-collar workers through technology. By combining:

- **Familiar UX** (swipe mechanics),
- **Trust-building** (4-tier verification),
- **Transparent pricing** (no hidden costs),
- **Community-first design** (Komunidad map),
- **Affordable pricing** (₱129/month for Pro),

...BayaniHire makes gig work discovery **accessible, trustworthy, and enjoyable** for millions of Filipino workers who deserve better opportunities.

---

**Document Version:** 1.0  
**Last Updated:** May 9, 2026  
**Author:** BayaniHire Product Team  
**Contact:** support@bayanihire.com
