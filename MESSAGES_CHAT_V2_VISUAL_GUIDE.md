# Messages & Chat V2 - Visual Feature Guide

Quick visual reference for all implemented features with component locations.

---

## 📱 Messages Tab (Mensahe) - MatchesList.v2.tsx

```
┌─────────────────────────────────────┐
│  Mensahe     [🌟 3 active]         │  ← GrabTopBar
├─────────────────────────────────────┤
│  [Active (3)]  [All]  [Archived]   │  ← Filter Tabs (d60 active)
├─────────────────────────────────────┤
│  🔍 Search by name or skill...     │  ← Search Bar
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │ 👤 Maria Santos        2m   │   │
│  │ 📌 ⭐ 95% match             │   │  ← Pinned + High Match Quality
│  │ Plumber                     │   │
│  │ "Available tomorrow!"       │   │  ← Last Message
│  │ ⭐ 4.8  📍 2.5km  ₱450/hr   │   │
│  │ 🟢 Available now     [3]    │   │  ← Status + Unread Badge
│  │                             │   │
│  │ [💬 Chat][👁️ Portfolio][📅][📌] │  ← Quick Actions
│  │                             │   │
│  │ ⚡ Urgent Job              │   │  ← Job Status Badge (if any)
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 👤 Juan Reyes          5h   │   │
│  │ ⭐ 89% match               │   │
│  │ Electrician                 │   │
│  │ "Thank you po!"             │   │
│  │ ⭐ 4.5  📍 5km  ₱550/hr     │   │
│  │                             │   │
│  │ [💬 Chat][👁️ Portfolio][📅][📌] │
│  │                             │   │
│  │ 🕐 Job Ongoing             │   │  ← Orange ongoing badge
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 👤 Rosa Cruz           2d   │   │
│  │ Carpenter                   │   │
│  │ "See you tomorrow!"         │   │
│  │ ⭐ 4.9  📍 1km  ₱400/hr     │   │
│  │ [💬 Chat][👁️ Portfolio][📅][📌] │
│  │                             │   │
│  │ ✅ Job Completed           │   │  ← Green completed badge
│  │    Leave a review!          │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
     [🏠] [🗺️] [➕] [💬] [👤]         ← BottomNavV2
```

### Feature Locations

| Feature                | Location            | Color/Style                                       |
| ---------------------- | ------------------- | ------------------------------------------------- |
| **Active Badge**       | Header right        | `bg-pos/10 border-pos/20` green                   |
| **Filter Tabs**        | Below header        | `bg-d60 text-wh` when active                      |
| **Match Quality**      | Card top            | `bg-g10 border-g30` gold badge (≥80%)             |
| **Pin Icon**           | Card top            | `text-a50 fill-a50` orange                        |
| **Online Dot**         | Avatar bottom-right | `bg-pos` green with Zap icon                      |
| **Verification Badge** | Avatar top-right    | `bg-d60` teal CheckCircle                         |
| **Unread Badge**       | Card top-right      | `bg-neg` red circle                               |
| **Quick Actions**      | Card bottom         | d60/i0 4-button bar                               |
| **Job Status**         | Below actions       | Red (urgent), Orange (ongoing), Green (completed) |

---

## 💬 Chat Interface - ChatInterface.v2.tsx

```
┌─────────────────────────────────────┐
│ [←] 👤 Maria Santos    [👁️]       │  ← Back + Worker Preview + Eye
│     🟢 Online now                  │
├─────────────────────────────────────┤
│ 🛠️ Plumber  ⭐ 4.8  🕐 5 yrs       │  ← Quick Info Row (d60 bg)
│ ₱450/hr  [📸 12 projects]          │
├─────────────────────────────────────┤
│ [👁️ Portfolio][📅 Schedule][📍]    │  ← Quick Action Bar
│ [🎁 Tip][💰 Negotiate]             │  (horizontal scroll)
├─────────────────────────────────────┤
│ ⏰ Job in Progress  [Mark Complete]│  ← Job Status Tracker (if active)
├─────────────────────────────────────┤
│                                     │
│ 🛡️ Safety First                   │  ← Safety Reminder (dismissible)
│    Always meet in public places... │  (a50 orange theme)
│    [Got it]                         │
│                                     │
│        ────── Today ──────          │  ← Date Divider
│                                     │
│  👤 Hello! I need a plumber        │  ← Them (white bubble)
│  10:30 AM                           │
│                                     │
│           I can help! What's   ⚪⚪│  ← Me (d60 teal bubble)
│           the issue?           ✓✓  │  Read receipts
│                              10:32  │
│                                     │
│  👤 💰 Rate Offer                  │  ← Special Rate Offer
│     ₱ 400                           │  (g50 gold theme)
│     Per hour for the job            │
│     [Accept]  [Counter]             │
│  10:35 AM                           │
│                                     │
│           Sounds good! ✓✓     ⚪⚪│  ← Accepted
│                              10:36  │
│                                     │
│  ────────────────────────────────  │
│                                     │
│ 💬 Quick Replies                   │  ← Quick Reply Panel (toggled)
│ [What's your rate?]                 │  (d60 blue theme)
│ [Are you available tomorrow?]       │
│ [Can you send your location?]       │
│ [───────────────────────] [Close]  │
├─────────────────────────────────────┤
│ [⚡ Start Job with Maria Santos]   │  ← Start Job CTA (if not started)
│                                     │  (pos green, full width)
├─────────────────────────────────────┤
│ [💬] [🔍] Type a message... [📎][►]│  ← Input Bar
└─────────────────────────────────────┘

────────────────────────────────────────

💰 Rate Negotiation Widget (slides up)
┌─────────────────────────────────────┐
│ Negotiate Rate             [Cancel] │  ← g50 gold theme
│                                     │
│ [       450      ] per hour         │  ← Number input
│                                     │
│ [Send Offer]                        │  ← g50 button
└─────────────────────────────────────┘
```

### Feature Locations

| Feature            | Location         | Color/Style                                       |
| ------------------ | ---------------- | ------------------------------------------------- |
| **Worker Preview** | Header           | 48px avatar, name (text-lg), online status        |
| **Quick Info**     | Below header     | `bg-d10 border-d30` teal tinted bar               |
| **Action Bar**     | Below quick info | Horizontal scroll, d60/i1/g50/a50 buttons         |
| **Job Tracker**    | Below actions    | Orange pulse (in-progress), green (complete)      |
| **Safety Alert**   | First message    | `bg-a50/10 border-a50/30` orange with Shield icon |
| **Messages**       | Main area        | d60 for me, white for them, 74% max-width         |
| **Rate Offers**    | Inline           | `bg-g10 border-g30` gold cards with actions       |
| **Quick Replies**  | Above input      | d60 chips, slides up animated                     |
| **Start Job CTA**  | Above input      | `bg-pos` green, full-width, only if not started   |
| **Input Bar**      | Bottom           | 2px focus ring, animated send button              |

---

## 🎨 Color Reference

### Primary Actions

- **d60 (Dagat #12A898)**: Chat button, send button, user messages, primary actions
- **d10/d20/d30**: Lighter tints for backgrounds, borders

### Secondary Actions

- **i0/5 to i0/20**: Neutral gray backgrounds for secondary buttons
- **i1/i2/i3**: Text hierarchy (darkest to lightest)

### Accent Colors

- **a50 (Apoy #FF5F1F)**: Urgent jobs, safety alerts, negotiate action, pin
- **g50 (Araw #F0A500)**: Match quality, rates, tip action, gold accents
- **pos (Green #16A057)**: Available, completed, success, start job
- **neg (Red #D93025)**: Urgent, unread badges, errors

### Surfaces

- **wh (White #FFFFFF)**: Card backgrounds, message bubbles
- **bg (Lupa #F5F2EE)**: Screen background
- **line (Border #E2DDD8)**: Subtle borders

---

## 📏 Spacing & Sizing

### Typography

```css
Headings (font-brand Bricolage Grotesque):
  - text-3xl (30px): Large emphasis
  - text-2xl (24px): Rate amounts
  - text-xl (20px): Worker names
  - text-lg (18px): Section headers

Body (font-body Figtree):
  - text-base (16px): Primary text, messages
  - text-sm (14px): Labels, secondary info
  - text-xs (12px): Timestamps, micro copy

Font Weights:
  - font-bold (700): Buttons, names
  - font-semibold (600): Labels
  - font-medium (500): Body text
  - font-extrabold (800): Amounts, emphasis
```

### Touch Targets

```css
Minimum Sizes:
  - 44px: iOS standard (icons, small buttons)
  - 48px: Android standard (avatars, primary buttons)
  - 56px: Large interactive areas (Start Job CTA)

Padding:
  - px-4 py-3 (16px/12px): Standard button
  - px-5 py-4 (20px/16px): Large button
  - px-3 py-2 (12px/8px): Chip/pill
```

### Spacing Scale

```css
Gaps & Margins:
  - gap-2 (8px): Icon + text
  - gap-3 (12px): Card components
  - gap-4 (16px): Major sections
  - mb-6 (24px): Section spacing
  - py-3 (12px): Vertical padding
  - px-5 (20px): Horizontal padding
```

---

## 🎯 Interactive States

### Buttons

```tsx
Default:      bg-d60 text-wh
Hover:        bg-d50 (slightly darker)
Active:       scale-95 transition-all
Disabled:     bg-i0/10 text-i3 cursor-not-allowed
```

### Cards

```tsx
Default:      border-line shadow-sm
Unread:       border-d30 shadow-lg (emphasized)
Hover:        border-d20 (subtle feedback)
```

### Inputs

```tsx
Default:      border-line
Focus:        border-d60 ring-2 ring-d10
With Text:    Send button: bg-d60 scale-105
Empty:        Send button: bg-i0/10 (disabled)
```

---

## 🔧 Component Props Quick Reference

### MatchesListV2

```tsx
interface MatchesListV2Props {
  matches: Match[]; // Array of conversations
  onMatchClick: (id) => void; // Open chat
  onProfileClick: (id) => void; // Open profile
  onPinToggle?: (id) => void; // Toggle pin
}
```

### ChatInterfaceV2

```tsx
interface ChatInterfaceV2Props {
  // Worker info
  matchName: string;
  matchPhoto: string;
  matchSkill?: string;
  matchRating?: number;
  matchYearsExp?: number;
  matchHourlyRate?: number;
  matchPortfolioCount?: number;

  // Messages
  messages: Message[];
  available?: boolean;
  verified?: number;

  // Job tracking
  jobStatus?: 'not-started' | 'in-progress' | 'completed';

  // Callbacks
  onSendMessage: (text, type?, metadata?) => void;
  onBack: () => void;
  onViewProfile: () => void;
  onViewPortfolio?: () => void; // Opens portfolio tab
  onSchedule?: () => void; // Calendar integration
  onShareLocation?: () => void; // Location sharing
  onSendTip?: () => void; // Navigate to tip screen
  onStartJob?: () => void; // Navigate to QR check-in
  onCompleteJob?: () => void; // Mark job complete
}
```

---

## 📊 Data Flow

### Messages Tab

```
MatchesListWrapper.v2
  ↓ subscribeToConversations()
  ↓ subscribeToMultipleUsersPresence()
  ↓ getUserMatches()
  ↓ getUserProfile() × N
  ↓
  ↓ Transform to UI format
  ↓ Calculate match quality
  ↓ Apply pinned state
  ↓
MatchesList.v2
  ↓ Render cards
  ↓ Handle interactions
  ↓
App.tsx
  ↓ Navigate to chat
  ↓ Open profile modal
```

### Chat Interface

```
ChatInterfaceWrapper.v2
  ↓ subscribeToMessages()
  ↓ subscribeToUserPresence()
  ↓ getUserProfile()
  ↓ Load job status (localStorage)
  ↓
  ↓ Transform messages
  ↓ Format timestamps
  ↓
ChatInterface.v2
  ↓ Render messages
  ↓ Handle send
  ↓ Toggle widgets
  ↓
Firebase
  ↓ Store message
  ↓ Update presence
  ↓ Trigger notifications
```

---

## ✅ Testing Scenarios

### Messages Tab

1. **Empty State**: Delete all matches → See engaging placeholder
2. **Active Filter**: Toggle filters → Count updates, cards filter
3. **Search**: Type name → Results filter in real-time
4. **Pin**: Click pin → Orange icon, moves to top, persists
5. **Quick Actions**: Click Portfolio → Opens ProfileDetailModal
6. **Match Quality**: Find 5★ worker nearby → See "95% match" badge
7. **Job Status**: Mark job complete → Green badge appears
8. **Online Status**: Worker comes online → Green dot + "Available now"

### Chat Interface

1. **Worker Header**: Check all info → Name, skill, rating, rate visible
2. **Quick Actions**: Click Portfolio → Opens at portfolio tab ✨
3. **Rate Negotiation**: Click Negotiate → Widget slides up, send offer
4. **Job Tracking**: Click Start Job → Status bar appears, CTA changes
5. **Safety Reminder**: First message → Orange alert, dismiss button works
6. **Quick Replies**: Click template → Text fills, send → Message appears
7. **Read Receipts**: Send message → Double checkmark turns d60 when read
8. **Input States**: Empty → Disabled, with text → Animated send button

---

**Last Updated**: May 14, 2026  
**Component Count**: 4 new V2 files  
**Feature Count**: 20+ implemented  
**Build Status**: ✅ Passing
