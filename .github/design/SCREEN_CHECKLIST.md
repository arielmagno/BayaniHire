# Screen Design Checklist

Track progress as you design each of the 21 screens for BayaniHire Matching Platform.

---

## Authentication & Onboarding (4 screens)

### ✅ Screen 1: Splash/Welcome

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] BayaniHire logo (teal brand color)
- [ ] Tagline: "Connect with Skilled Workers Nearby"
- [ ] "Get Started" button (primary, large)
- [ ] Language selector dropdown (EN / TL / CEB) at bottom
- [ ] Background: Subtle pattern or illustration
- [ ] Version number in corner (small text)

**Specs**:

- Button height: 48px
- Logo size: ~80px height
- Bottom navigation safe area: 32px padding

**Design Notes**:

---

### ✅ Screen 2: Onboarding - Purpose Selection

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Header: "What brings you here?" (H1)
- [ ] Progress indicator: Step 1 of 3 (dots or bar)
- [ ] 3 large option cards (stacked vertically):
  - [ ] "I need help" - Icon: user with question mark
  - [ ] "I offer services" - Icon: toolbox or wrench
  - [ ] "Both" - Icon: handshake
- [ ] Each card: 120-140px height, icon left, text right
- [ ] "Skip" text link at bottom (optional)

**Interaction**:

- Tap any card → auto-advance to Screen 3

**Design Notes**:

---

### ✅ Screen 3: Onboarding - Skills Selection

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Header: "What skills?" (H1)
- [ ] Subtext: "Select all that apply" (body small, secondary)
- [ ] Progress indicator: Step 2 of 3
- [ ] 15 skill category icons in grid (3 columns x 5 rows):
  - [ ] Plumbing, Electrical, Carpentry
  - [ ] Masonry, Painting, Welding
  - [ ] Roofing, Aircon, IT/Computer
  - [ ] Cleaning, Pest Control, Moving
  - [ ] Nanny, Tutoring, Beauty/Hair
- [ ] Each icon: 80x80px, tap to select (teal border when selected)
- [ ] Voice input button: "🎤 Speak your skills" (secondary button)
- [ ] "Next" button at bottom (primary, disabled until 1+ selected)

**Interaction**:

- Multi-select icons (teal border highlight)
- Voice button → opens microphone modal (Screen 21)

**Design Notes**:

---

### ✅ Screen 4: Onboarding - Location

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Header: "Your area?" (H1)
- [ ] Subtext: "We'll show you workers nearby" (body small)
- [ ] Progress indicator: Step 3 of 3
- [ ] Map preview (150px height, centered on detected location)
- [ ] "Use My Location" button (primary, with location icon)
- [ ] "Or enter manually" text link
- [ ] Manual input field (hidden by default, shows on tap)
  - [ ] City/Barangay autocomplete
- [ ] "Finish Setup" button at bottom (primary, large)

**Interaction**:

- Auto-detect location on load
- Tap "Use My Location" → request permission → advance
- Manual entry → text input with dropdown suggestions

**Design Notes**:

---

## Core Swipe Experience (5 screens)

### ✅ Screen 5: Card Stack View (Main Swipe)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Top card (full-width, 70% of screen height):
  - [ ] Profile photo (full card background with gradient overlay)
  - [ ] Name (H2, white text, bottom left)
  - [ ] Age/Gender (body small, white text)
  - [ ] Distance: "1.2 km away" (with pin icon)
  - [ ] Rating: "⭐ 4.8 (24 reviews)"
  - [ ] Skills: 3 pill badges (e.g., "Plumber", "Electrician")
  - [ ] Verification badge (if verified): green checkmark icon
  - [ ] "Available Today" badge (green, top right)
- [ ] 2 cards behind (partially visible, stacked)
- [ ] Bottom action buttons (3 buttons):
  - [ ] Pass ❌ (red, 56px circle)
  - [ ] Info ℹ️ (gray, 48px circle, centered)
  - [ ] Like ❤️ (teal, 56px circle)
- [ ] Top bar:
  - [ ] Mode toggle: "👷 Workers" | "🛠️ Rentals"
  - [ ] Boost icon (top right)

**Interaction**:

- Swipe left = pass (card flies off left)
- Swipe right = like (card flies off right)
- Swipe up = super like (coral red animation)
- Tap card = open profile detail modal (Screen 6)
- Tap info icon = show quick tips tooltip

**Design Notes**:

---

### ✅ Screen 6: Profile Detail Modal

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Full-screen modal (slides up from bottom)
- [ ] Close button (X icon, top right)
- [ ] Scrollable content:
  - [ ] Photo gallery (swipeable, 3-5 photos)
  - [ ] Name, age, distance (H2)
  - [ ] Verification tier badge (gold/green/blue)
  - [ ] "About Me" section (body text, 2-3 lines)
  - [ ] Skills section (pill badges, all skills listed)
  - [ ] Availability calendar (weekly schedule grid)
  - [ ] Reviews section:
    - [ ] Overall rating (⭐ 4.8 out of 5)
    - [ ] Response time: "Usually responds in 2 hours"
    - [ ] Completion rate: "95% of jobs completed"
    - [ ] "Would hire again": 92%
  - [ ] Recent reviews (2-3 cards with text + stars)
  - [ ] Portfolio section (3-6 project photos in grid)
- [ ] Bottom fixed bar:
  - [ ] Pass button (secondary, left)
  - [ ] Like button (primary, right, larger)

**Interaction**:

- Swipe down to close modal
- Tap Like → trigger match check
- Photo gallery swipes horizontally

**Design Notes**:

---

### ✅ Screen 7: Match Notification Modal

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Celebration animation (confetti particles)
- [ ] "It's a Match!" heading (H1, center)
- [ ] Two profile photos (circular, 100px, side by side)
  - [ ] Your photo (left)
  - [ ] Matched user photo (right)
  - [ ] Heart icon connecting them
- [ ] Subtext: "You and [Name] both liked each other!" (body)
- [ ] "Send Message" button (primary, large)
- [ ] "Keep Swiping" text link (below button)

**Interaction**:

- Auto-appears when mutual like detected
- Tap "Send Message" → open chat (Screen 11)
- Tap "Keep Swiping" → dismiss modal, return to stack
- Auto-dismiss after 5 seconds if no action

**Design Notes**:

---

### ✅ Screen 8: Empty State

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Illustration (empty box or search icon, 120px)
- [ ] Heading: "No more profiles nearby" (H2, center)
- [ ] Subtext: "Try expanding your search distance" (body, center)
- [ ] "Expand Distance" button (primary)
  - [ ] Shows current radius: "Currently 5 km"
- [ ] "Browse All" button (secondary)
- [ ] "Refresh" icon button (top right)

**Interaction**:

- Tap "Expand Distance" → opens distance slider modal
- Tap "Browse All" → switch to grid/map view (Screen 19)
- Tap refresh → check for new profiles

**Design Notes**:

---

### ✅ Screen 9: Daily Limit Reached (Paywall)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Blur/dim background (card stack behind)
- [ ] Modal card (center, 80% screen width):
  - [ ] Icon: Heart with lock (64px)
  - [ ] Heading: "Daily Limit Reached" (H2)
  - [ ] Subtext: "You've used 10 likes today" (body)
  - [ ] Timer: "Resets in 14 hours" (body small, secondary)
  - [ ] Feature comparison table:
    - [ ] Free: 10 likes/day
    - [ ] Pro: Unlimited likes (₱199/mo)
  - [ ] "Upgrade to BayaniPro" button (primary, large)
  - [ ] "See All Features" text link
  - [ ] "Maybe Later" button (secondary, bottom)

**Interaction**:

- Tap "Upgrade" → open pricing page (Screen 16)
- Tap "See All Features" → pricing page with expanded view
- Tap "Maybe Later" → dismiss, return to matches tab

**Design Notes**:

---

## Messaging & Matches (2 screens)

### ✅ Screen 10: Matches List

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Top navigation:
  - [ ] "Matches" heading (H2)
  - [ ] Tab switcher: "Workers" | "Rentals"
- [ ] Grid of matched profiles (2 columns):
  - [ ] Each card: 160x200px
  - [ ] Profile photo (top 140px)
  - [ ] Name (H3, bottom overlay)
  - [ ] New message badge (red dot, if unread)
  - [ ] Match date: "Matched 2 days ago" (tiny text)
- [ ] Empty state (if no matches):
  - [ ] "No matches yet" (H3, center)
  - [ ] "Keep swiping!" (body, center)
- [ ] Bottom navigation bar (5 tabs visible)

**Interaction**:

- Tap any match card → open chat (Screen 11)
- Pull to refresh list
- Infinite scroll loads more

**Design Notes**:

---

### ✅ Screen 11: Chat Interface

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Top bar:
  - [ ] Back arrow (left)
  - [ ] Profile photo + name (center, tappable)
  - [ ] Menu icon (right): report, block, unmatch
- [ ] Safety banner (top, dismissible):
  - [ ] Yellow background
  - [ ] "Meet in public • Share location with friend"
  - [ ] Dismiss X icon
- [ ] Message thread (scrollable):
  - [ ] Timestamp dividers ("Today", "Yesterday")
  - [ ] Received messages (left, gray bubble)
  - [ ] Sent messages (right, teal bubble)
  - [ ] Read receipts (checkmarks)
- [ ] Bottom input bar:
  - [ ] Text input field (rounded, 48px height)
  - [ ] Send button (teal, circle, 48px)

**Interaction**:

- Tap profile → view full profile (Screen 6)
- Tap menu → show report/block options
- Real-time message updates

**Design Notes**:

---

## Dual-Mode & Navigation (3 screens)

### ✅ Screen 12: Mode Selector (First Launch)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Heading: "What are you looking for?" (H1, center)
- [ ] 2 large option cards (vertical stack):
  - [ ] "👷 Find Skilled Workers" card:
    - [ ] Illustration (wrench, hard hat)
    - [ ] Subtitle: "Connect with local pros"
    - [ ] Height: 200px
  - [ ] "🛠️ Rent Equipment" card:
    - [ ] Illustration (tools, machinery)
    - [ ] Subtitle: "Borrow tools and gear"
    - [ ] Height: 200px
- [ ] Subtext: "You can switch anytime" (body small, center, bottom)

**Interaction**:

- Tap either card → save preference → go to card stack (Screen 5)
- Preference persists, shown in header toggle

**Design Notes**:

---

### ✅ Screen 13: Bottom Navigation Bar

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Fixed bottom bar (72px height)
- [ ] 5 navigation items (equal width):
  - [ ] "For You" - Icon: cards/layers - Goes to Screen 5
  - [ ] "Browse All" - Icon: grid - Goes to Screen 19
  - [ ] "Matches" - Icon: heart - Goes to Screen 10
  - [ ] "Profile" - Icon: user - Goes to Screen 17
  - [ ] "More" - Icon: menu - Settings/support
- [ ] Active state: Teal color + bold text
- [ ] Inactive: Gray icons + regular text
- [ ] Badge notification dot (red) on Matches if new

**Interaction**:

- Tap any tab → navigate to that screen
- Active tab highlighted

**Design Notes**:

---

### ✅ Screen 14: Equipment Rental Card Variant

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Same layout as Screen 5 but rental-specific:
  - [ ] Equipment photo (drill, projector, etc.)
  - [ ] Equipment name (H2): "Cordless Drill Kit"
  - [ ] Daily rate: "₱150/day" (large, prominent)
  - [ ] Deposit: "₱500 deposit" (body small)
  - [ ] Owner name + rating (body)
  - [ ] Distance: "2.3 km away"
  - [ ] Available dates: Calendar icon + "May 10-15"
  - [ ] Delivery option badge: "Pickup" or "Delivery +"
- [ ] Same swipe actions (pass/like)
- [ ] Mode toggle shows "🛠️ Rentals" active

**Interaction**:

- Swipe/tap same as worker cards
- Tapping opens rental detail modal

**Design Notes**:

---

## Premium & Monetization (2 screens)

### ✅ Screen 15: See Who Liked You (Premium)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Heading: "People who liked you" (H2)
- [ ] Count badge: "12 people" (body, secondary)
- [ ] Grid of blurred profile cards (2 columns):
  - [ ] Each card: 160x200px
  - [ ] Photo heavily blurred (Gaussian blur 20px)
  - [ ] Lock icon overlay (center, 48px)
  - [ ] Name hidden: "????"
- [ ] Upgrade prompt card (between rows):
  - [ ] "Upgrade to see who likes you"
  - [ ] BayaniPro logo/badge
  - [ ] "₱199/month" price
  - [ ] "Upgrade Now" button (primary)
- [ ] "Learn More" text link

**Interaction**:

- Tap any card → shows upgrade modal
- Tap "Upgrade Now" → go to pricing (Screen 16)

**Design Notes**:

---

### ✅ Screen 16: Pricing Page

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Heading: "Choose Your Plan" (H1, center)
- [ ] 3 pricing tier cards (vertical stack):

  **1. Free Tier Card**:
  - [ ] Badge: "Current Plan" (gray)
  - [ ] "Free" heading (H2)
  - [ ] "₱0/month" price
  - [ ] Feature list (checkmarks):
    - [ ] "10 likes per day"
    - [ ] "See mutual matches"
    - [ ] "Basic search filters"
    - [ ] "1 active listing"
  - [ ] No button (already on this plan)

  **2. BayaniPro Card** (recommended):
  - [ ] Badge: "Most Popular" (teal)
  - [ ] "BayaniPro" heading (H2)
  - [ ] "₱199/month" price (H1)
  - [ ] Feature list (green checkmarks):
    - [ ] "Unlimited likes"
    - [ ] "See who liked you"
    - [ ] "Undo swipes"
    - [ ] "5 active listings"
    - [ ] "Priority in search"
  - [ ] "Upgrade to Pro" button (primary, large)

  **3. BayaniPremier Card**:
  - [ ] Badge: "Best Value" (gold)
  - [ ] "BayaniPremier" heading (H2)
  - [ ] "₱499/month" price
  - [ ] "All Pro features, plus:" (body)
  - [ ] Additional features (gold checkmarks):
    - [ ] "Profile boost (1hr daily)"
    - [ ] "Advanced filters"
    - [ ] "Unlimited listings"
    - [ ] "Verified badge fast-track"
  - [ ] "Upgrade to Premier" button (secondary, gold border)

- [ ] Terms link: "Terms & Conditions" (bottom, tiny)

**Interaction**:

- Tap upgrade button → payment flow (Stripe/PayMongo)
- Scroll to compare all features
- Tap terms → open terms modal

**Design Notes**:

---

## Profile & Settings (2 screens)

### ✅ Screen 17: User Profile (Own Profile)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Top section:
  - [ ] Cover photo (optional, 120px height)
  - [ ] Profile photo (120px circle, centered, overlapping)
  - [ ] Edit button (top right corner)
- [ ] Scrollable content:
  - [ ] Name + verification badge (H2, center)
  - [ ] Member since: "Active since Mar 2026" (body small)
  - [ ] Stats row (3 columns):
    - [ ] "₱12,450" - Total earned (if worker)
    - [ ] "47" - People helped
    - [ ] "500 KB" - Credits balance
  - [ ] Bio section (body text, 3-4 lines)
  - [ ] Skills section (pill badges, all skills)
  - [ ] Portfolio gallery (grid, 3 columns, 6 photos)
  - [ ] Reviews section (same as Screen 6)
  - [ ] Settings links:
    - [ ] "Edit Profile"
    - [ ] "Verification" (→ Screen 18)
    - [ ] "Payment Methods"
    - [ ] "Settings & Privacy"
    - [ ] "Help & Support"
    - [ ] "Log Out" (red text)

**Interaction**:

- Tap Edit → enable edit mode (inline editing)
- Tap portfolio photo → full-screen viewer
- Tap any settings link → respective screen

**Design Notes**:

---

### ✅ Screen 18: Verification Flow

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Heading: "Verification" (H2)
- [ ] Progress stepper (4 tiers, vertical):

  **Tier 1: Verified** ✅ (Completed)
  - [ ] Green checkmark
  - [ ] "Phone Verified" heading
  - [ ] "+63 **\* \***1234" (masked phone)
  - [ ] "Completed 2 weeks ago"

  **Tier 2: Skilled** 🔄 (In Progress)
  - [ ] Blue badge icon
  - [ ] "Portfolio & Skills" heading
  - [ ] "Upload 1 portfolio photo" instruction
  - [ ] "Upload Photo" button (primary)
  - [ ] Status: "Pending review"

  **Tier 3: Trusted** ⬜ (Not Started)
  - [ ] Gold badge icon (grayed out)
  - [ ] "Identity Verification" heading
  - [ ] "Upload government ID + selfie"
  - [ ] "Start Verification" button (disabled/grayed)
  - [ ] "Complete Tier 2 first" note

  **Tier 4: Certified** 🔒 (Premium)
  - [ ] Platinum badge icon (locked)
  - [ ] "Background Check" heading
  - [ ] "Requires BayaniPremier" badge
  - [ ] "Upgrade to Unlock" button (secondary)

**Interaction**:

- Tap "Upload Photo" → opens camera/gallery
- Tap "Start Verification" (when enabled) → ID upload flow
- Tap "Upgrade" → go to pricing (Screen 16)

**Design Notes**:

---

## Browse All (1 screen)

### ✅ Screen 19: Grid/Map View (Browse All)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Top bar:
  - [ ] "Browse All" heading (H2)
  - [ ] View toggle: Grid icon | Map icon
  - [ ] Filter button (right): funnels icon
- [ ] Filter bar (horizontal scroll):
  - [ ] Category pills: "All", "Plumber", "Electrician", etc.
  - [ ] Distance slider: "0-10 km"
  - [ ] Price range: "₱100-2000"
  - [ ] "Available Now" toggle
- [ ] Grid view (default):
  - [ ] 2 columns of listing cards
  - [ ] Each card (same as existing BayaniHire):
    - [ ] Photo (top, 140px)
    - [ ] Name + verification badge
    - [ ] Skills (2 pills max)
    - [ ] Distance + rating
    - [ ] Price (if rental)
- [ ] Map view (toggle):
  - [ ] Full-screen map (Pigeon Maps)
  - [ ] Markers (teal for workers, yellow for rentals)
  - [ ] Tap marker → show mini card popup
  - [ ] List button (bottom): shows scrollable list over map

**Interaction**:

- Tap any card → open profile detail (Screen 6)
- Toggle view switches grid ↔ map
- Apply filters updates visible listings
- Infinite scroll in grid view

**Design Notes**:

---

## Bonus Screens (2 screens)

### ✅ Screen 20: Tutorial Overlay (Contextual)

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Semi-transparent dark overlay (60% opacity)
- [ ] 5 sequential tooltip overlays (show one at a time):

  **1. Swipe Right to Like**
  - [ ] Spotlight on right side of card
  - [ ] Tooltip bubble: "Swipe right or tap ❤️ to like"
  - [ ] Arrow pointing to like button

  **2. Swipe Left to Pass**
  - [ ] Spotlight on left side
  - [ ] "Swipe left or tap ❌ to pass"

  **3. Tap Card for Details**
  - [ ] Spotlight on center card
  - [ ] "Tap to see full profile"

  **4. Match to Message**
  - [ ] Spotlight on heart icon (between photos)
  - [ ] "When both like, you can message!"

  **5. Switch Modes**
  - [ ] Spotlight on mode toggle
  - [ ] "Toggle between Workers & Rentals"

- [ ] Progress dots (5 dots, bottom)
- [ ] "Next" button (primary, bottom right)
- [ ] "Skip Tutorial" text link (top right)

**Interaction**:

- Auto-show on first app launch
- Tap "Next" → advance to next tip
- Tap "Skip" → dismiss, don't show again
- Tap outside spotlight → advance

**Design Notes**:

---

### ✅ Screen 21: Voice Input UI

**Status**: ⬜ Not Started | 🔄 In Progress | ✅ Complete

**Elements to Include**:

- [ ] Full-screen modal (slides up)
- [ ] Close X button (top right)
- [ ] Microphone icon (120px, center, animated)
  - [ ] Pulse animation when listening
  - [ ] Color changes: gray → teal when active
- [ ] Heading: "Speak your skills" (H2, center)
- [ ] Subtext: "Say the skills you offer or need" (body, center)
- [ ] Language selector (pills):
  - [ ] "English" | "Tagalog" | "Cebuano"
- [ ] Waveform visualization (animated bars when speaking)
- [ ] Transcription text (real-time, body, center):
  - [ ] "Ako ay isang tubero..." (example)
- [ ] Bottom area:
  - [ ] "Done" button (primary, appears after transcription)
  - [ ] "Try Again" button (secondary, if error)
  - [ ] Tips text: "Try: 'plumber', 'karpintero', 'electrician'"

**States**:

- [ ] Idle: Gray microphone, "Tap to start"
- [ ] Listening: Teal mic, pulsing, waveform active
- [ ] Processing: "Matching skills..." loading spinner
- [ ] Success: Green checkmark, matched skills shown
- [ ] Error: "Didn't catch that, try again"

**Interaction**:

- Tap mic or "Start" → request mic permission → begin listening
- Auto-stop after 5 seconds silence
- Tap "Done" → apply matched skills → return to Screen 3
- Matched skills highlight on grid

**Design Notes**:

---

## Completion Checklist

### Design System (Foundation)

- [ ] All color styles created in Figma
- [ ] All text styles created in Figma
- [ ] Base components built (Button, Input, Card, etc.)
- [ ] Spacing/radius/shadow styles defined

### All 21 Screens Complete

- [ ] 4 Authentication & Onboarding screens ✅
- [ ] 5 Core Swipe Experience screens ✅
- [ ] 2 Messaging & Matches screens ✅
- [ ] 3 Dual-Mode & Navigation screens ✅
- [ ] 2 Premium & Monetization screens ✅
- [ ] 2 Profile & Settings screens ✅
- [ ] 1 Browse All screen ✅
- [ ] 2 Bonus screens ✅

### Prototype & Testing

- [ ] All screens linked with hotspots
- [ ] Main flow works: onboarding → swipe → match → message
- [ ] Tested with 5 low-literacy users
- [ ] Feedback documented and integrated
- [ ] Stakeholder approval received

### Export & Handoff

- [ ] Design tokens exported (JSON)
- [ ] Icon assets exported (SVG)
- [ ] Image assets prepared (WebP)
- [ ] Figma file shared with dev team
- [ ] Design documentation complete

---

**Target Completion**: 2-3 weeks from start
**Status**: 🚀 Ready to begin!
