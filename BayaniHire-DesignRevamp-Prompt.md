# BayaniHire — Complete Design Revamp & Audit Fix Prompt
**Version:** 1.0 | **Stack:** React 19 + TypeScript + Tailwind v4 + Firebase v12 + Motion

---

## INSTRUCTIONS FOR THE DEVELOPER / AI AGENT

You are a senior full-stack developer and UX engineer assigned to revamp the BayaniHire codebase.
Your task is to redesign every screen and component for production quality while:

1. **PRESERVING** all existing logic, Firebase calls, state management, and business functions
2. **APPLYING** the brand system already defined in `src/index.css`
3. **FIXING** every item from the business audit without deleting any feature
4. **NEVER** removing a view, route, modal, or Firestore operation — only reskin and improve them

Read every section below before touching any file. The order of execution matters.

---

## PART 0 — READ FIRST: Project Context

### What BayaniHire Is
A Filipino hyperlocal sidehustle marketplace for Cebu and the wider Philippines.
Workers (plumbers, carpenters, electricians, cleaners) list their services.
Clients unlock contact details for ₱15 per listing.
Community-driven: workers with no smartphones can be listed by tech-savvy neighbors ("post for a friend").

### Target Users (design for them, not for tech people)
- **Mang Rolly** — 47yo plumber, Samsung A14, types slowly, uses Facebook
- **Ate Cora** — 38yo homeowner, wants verified workers, has ₱200 GCash
- **Kuya Jomar** — 24yo IT student, posts for neighbors
- **Ma'am Tessie** — 55yo, no Facebook, needs to browse before signing up

### Core Design Principle
Every design decision must pass this test: **"Can Mang Rolly do this without asking his wife?"**
- Large tap targets (minimum 44×44px)
- Short Filipino copy, zero jargon
- Visible CTAs, never hidden behind hamburgers
- Guest browsing — no forced login to see listings

---

## PART 1 — Brand System (DO NOT CHANGE THESE VALUES)

All tokens are already defined in `src/index.css` under `@theme {}`.
Use Tailwind utility classes that map to these tokens exactly as written below.

### Color Tokens
```
Primary Brand (Brick Fire)
  bg-brand          = #C13B1B   ← All primary CTAs, active nav, logo background
  bg-brand-dark     = #9A2A11   ← Hover states on brand elements
  bg-brand-light    = #FAEDE9   ← Brand tint backgrounds, selected chips

Rewards (Harvest Gold)
  bg-gold           = #E8A020   ← Wallet, credits, promoted badge, earnings
  bg-gold-dark      = #C47D08   ← Gold hover states
  bg-gold-light     = #FEF5E0   ← Gold tint, wallet card backgrounds

Trust (Barangay Green)
  bg-trust          = #007A6E   ← Verified badges, success states, escrow
  bg-trust-dark     = #005C53   ← Trust hover states
  bg-trust-light    = #E0F2EF   ← Trust tint backgrounds

Neutrals (use Tailwind defaults)
  bg-paper          = #FAFAF7   ← Page background (not pure white)
  bg-paper2         = #F0EFEA   ← Section backgrounds
  gray-50/100/200   ← Cards, borders, dividers
  gray-400/500      ← Secondary text, placeholders
  gray-900          ← Primary headings
```

### Typography Tokens
```
font-display    = "Bricolage Grotesque"  ← All headings h1–h4, logo wordmark, numbers
font-sans       = "Barlow"               ← Body text, labels, descriptions
font-condensed  = "Barlow Condensed"     ← Uppercase labels, stat numbers, badges
```

### Typography Scale Rules
```
Page title:     font-display font-extrabold text-2xl text-gray-900
Section head:   font-display font-bold text-lg text-gray-900
Card title:     font-display font-bold text-[15px] leading-tight text-gray-900
Body copy:      font-sans text-sm text-gray-600 leading-relaxed
Label/meta:     font-condensed font-bold text-[10px] uppercase tracking-wider text-gray-400
Price:          font-display font-extrabold text-brand (large) or text-gray-900 (neutral)
Badge text:     font-sans font-bold text-[9px] uppercase tracking-wide
```

### Spacing & Shape Language
```
Page padding:         px-4 py-5 (mobile) / px-6 py-6 (tablet) / px-8 py-8 (desktop)
Card radius:          rounded-2xl (primary cards) / rounded-xl (inner elements) / rounded-lg (buttons, tags)
Border:               border border-gray-100 (cards) / border-gray-200 (inputs)
Shadow:               shadow-sm (default cards) / shadow-md (elevated modals) / shadow-lg (floating)
Max content width:    max-w-7xl mx-auto (layout shell)
Sidebar width:        w-64 (desktop left sidebar)
Bottom nav height:    h-16 (64px) + env(safe-area-inset-bottom)
Top nav height:       h-14 (56px)
Minimum tap target:   44×44px on all interactive elements
```

### Animation Rules (Motion library — already installed)
```
Page transitions:     initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} duration 0.15s
Modal entry:          initial={{ opacity:0, scale:0.95, y:20 }} animate={{ opacity:1, scale:1, y:0 }}
Drawer slide:         initial={{ x:'-100%' }} animate={{ x:0 }} spring(damping:28, stiffness:220)
List items:           staggerChildren 0.04s, y:8 → y:0
Hover cards:          translateY(-3px) + shadow-lg via CSS (.kb-card-hover class)
```

### CSS Utility Classes (already in index.css — use these)
```
.kb-card-hover      ← Card lift on hover
.blurred-content    ← Privacy blur (filter:blur(7px) + no pointer events)
.no-scrollbar       ← Hide scrollbar on overflow containers
.skeleton           ← Loading shimmer animation
.promoted-pulse     ← Gold pulsing glow for promoted listings
.live-dot           ← Breathing animation for TARA! live indicator
.mb-nav             ← Bottom padding on mobile to clear nav bar
```

---

## PART 2 — File-by-File Instructions

### 2.1 · `index.html`

**Changes required:**
- Title: `BayaniHire — Ang Bayani ng Trabaho`
- Add `<meta name="theme-color" content="#C13B1B" />`
- Add `<meta name="apple-mobile-web-app-capable" content="yes" />`
- Add `<meta name="apple-mobile-web-app-title" content="BayaniHire" />`
- Add Open Graph tags: title, description, type=website
- Font preloads: Bricolage Grotesque (400,600,700,800) + Barlow (400,500,600,700) + Barlow Condensed (600,700,800)
- Favicon: use a simple brick-red square with "B" — can be an SVG favicon inline in `<head>`

**Do NOT change:** The `<div id="root">` or the module script tag.

---

### 2.2 · `src/index.css`

The brand token `@theme {}` block is correct. **Do NOT change any hex values.**

**Additions to make at the bottom of the file:**

```css
/* ── Focus ring override for brand ── */
*:focus-visible {
  outline: 2px solid #C13B1B;
  outline-offset: 2px;
}

/* ── Input base style ── */
.kb-input {
  @apply w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3
         text-sm font-sans text-gray-900 placeholder:text-gray-400
         transition-all duration-150 outline-none
         focus:bg-white focus:border-brand focus:ring-2 focus:ring-brand/10;
}

/* ── Brand button base ── */
.kb-btn-primary {
  @apply bg-brand text-white font-bold text-sm rounded-xl
         px-5 py-3 transition-all duration-150
         hover:bg-brand-dark active:scale-[0.98]
         disabled:opacity-50 disabled:cursor-not-allowed;
}

.kb-btn-ghost {
  @apply bg-white border border-gray-200 text-gray-700 font-semibold text-sm rounded-xl
         px-5 py-3 transition-all duration-150
         hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98];
}

.kb-btn-gold {
  @apply bg-gold text-gray-900 font-bold text-sm rounded-xl
         px-5 py-3 transition-all duration-150
         hover:bg-gold-dark active:scale-[0.98];
}

/* ── Section label ── */
.kb-section-label {
  @apply font-condensed font-bold text-[10px] uppercase tracking-[0.1em] text-gray-400;
}

/* ── Badge base ── */
.kb-badge {
  @apply inline-flex items-center gap-1 px-2.5 py-1 rounded-full
         font-sans font-bold text-[9px] uppercase tracking-wide;
}
.kb-badge-trust   { @apply bg-trust-light text-trust; }
.kb-badge-brand   { @apply bg-brand-light text-brand; }
.kb-badge-gold    { @apply bg-gold-light text-gold-dark; }
.kb-badge-gray    { @apply bg-gray-100 text-gray-500; }

/* ── Safe area iOS ── */
.pt-safe { padding-top: max(0px, env(safe-area-inset-top)); }
.pb-safe { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }

/* ── Content max-width utility ── */
.kb-page { @apply max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8; }
```

---

### 2.3 · `src/lib/firebase.ts`

**Security fixes — keep all existing exports, apply these changes:**

1. Remove any `console.log` or `console.error` that prints user data, tokens, or full error objects in production.
   Replace with: `if (import.meta.env.DEV) { console.error(...) }` guards.

2. Remove `experimentalForceLongPolling` from `initializeFirestore` — it degrades performance.
   Replace with standard `getFirestore(app)`.

3. The `probeFirestore()` function is fine — keep it.

4. Export `facebookProvider` using `new FacebookAuthProvider()` — add if missing.

5. Add this comment block at the top:
```typescript
/**
 * SECURITY NOTE: Firebase client keys are intentionally public.
 * They identify the project, not grant access. Security is enforced
 * by Firestore Rules in firestore.rules.
 * See: https://firebase.google.com/docs/projects/api-keys
 *
 * NEVER add server-side keys (payment gateways, AI APIs) to this file
 * or to vite.config.ts define blocks.
 */
```

**Do NOT change:** The `auth`, `db` exports, `OperationType` enum, or `handleFirestoreError` signature.

---

### 2.4 · `src/context/AppContext.tsx`

**Critical fixes — preserve all existing state and methods:**

**FIX 1 — Credit balance initial value:**
```typescript
// WRONG — causes users to get ₱500 free unlocks
kbCreditBalance: 500

// CORRECT
bhCreditBalance: 20   // ₱20 real signup bonus
```

**FIX 2 — Field name migration:**
Rename `kbCreditBalance` → `bhCreditBalance` everywhere in this file only.
The UI should display this as "Credits" or "BH Credits" — never "KB Credits".

**FIX 3 — Referral code generation:**
Replace `user.uid.slice(0, 8)` with a human-readable generator:
```typescript
function generateReferralCode(displayName: string | null): string {
  const base = (displayName || 'BAYANI')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 6) || 'BAYANI';
  const suffix = Math.floor(10 + Math.random() * 90);
  return `BAYANI-${base}${suffix}`;
}
```

**FIX 4 — Extract referral code from URL on signup:**
```typescript
function extractRefFromURL(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('ref');
  } catch { return null; }
}
```
Call this during new user creation to attribute referral credits.

**FIX 5 — Add Facebook auth provider:**
```typescript
const login = async (provider: 'google' | 'facebook' = 'google') => {
  const authProvider = provider === 'facebook'
    ? new FacebookAuthProvider()
    : new GoogleAuthProvider();
  // ... existing signInWithPopup logic
};
```

**FIX 6 — `_devAddCredits` must be blocked in production:**
```typescript
const _devAddCredits = async (amount: number) => {
  if (!import.meta.env.DEV) {
    console.warn('[BayaniHire] _devAddCredits blocked in production');
    return;
  }
  // ... existing logic
};
```

**FIX 7 — signupBonusGranted flag:**
Add `signupBonusGranted: true` to the initial user document to prevent double-granting credits if the function is called twice.

**FIX 8 — Credit referrer on signup:**
After creating a new user, if `extractRefFromURL()` returns a code, query Firestore for the user with that referral code and credit them ₱10 via `increment(10)` on their `bhCreditBalance`.

**DO NOT CHANGE:** `UserStatus` enum values, `unlockedIds` state, `deductCredits()` signature, `updateProfile()`, `refreshUnlocks()`, the `AppContext` and `useApp` exports, or the `onAuthStateChanged` listener structure.

---

### 2.5 · `src/components/Atoms.tsx`

This file defines the shared design system. Apply these changes carefully.

#### KB_CategoryBar — Horizontal scroll category pills
```
Current: Works correctly.
Visual fix: Active pill → bg-brand text-white border-brand
Inactive pill → bg-white text-gray-600 border-gray-200
Hover → border-brand text-brand
Height: py-2 px-3.5 (44px tap zone requirement)
All pills: rounded-full, font-bold text-xs, whitespace-nowrap
Container: overflow-x-auto no-scrollbar flex gap-2 pb-1
```

#### KB_BottomNav — Mobile bottom navigation
This component is CRITICAL — it was missing from the original app and must be implemented.

```typescript
// 5 tabs: Feed | Mapa | Mag-Post (center, raised) | Chat | Profile
// The POST button is elevated above the nav bar as a circle
// Active state: icon + label in text-brand
// Inactive: text-gray-400
// Badge: unread count on Chat tab — small red circle
// Container: fixed bottom-0 left-0 right-0 z-40 bg-white border-t
//            border-gray-100 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]
//            pb-safe (iOS safe area)
// Height: h-16 + safe area
// The POST tab: -top-4 relative positioning, bg-brand rounded-full
//               w-14 h-14 shadow-lg shadow-brand/40
```

Visual spec for KB_BottomNav:
- White background, hairline top border (`border-gray-100`)
- Subtle top shadow: `shadow-[0_-4px_16px_rgba(0,0,0,0.06)]`
- 5 equally-spaced tabs: Home, Map, Post (center), Messages, Profile
- The Post tab: brand-red circle floating 16px above the bar
- Active indicator: animated dot below active label using `motion.div layoutId`
- Font: `font-sans font-bold text-[9px]` for labels
- Icon size: `w-5 h-5` (20px), Post icon `w-6 h-6`

#### KB_EmptyState — Empty results
```
Container: flex flex-col items-center justify-center py-16 px-6 text-center
           bg-white rounded-2xl border border-dashed border-gray-200
Icon: text-5xl mb-4
Title: font-display font-bold text-lg text-gray-900 mb-2
Desc: text-sm text-gray-400 mb-6 max-w-xs leading-relaxed
CTA button: kb-btn-primary px-5 py-2.5
```

#### KB_SkeletonCard — Loading placeholder
```
Outer: bg-white rounded-2xl border border-gray-100 overflow-hidden
Image area: skeleton h-36 w-full
Body: p-4 space-y-3
Lines: skeleton h-4 w-3/4 / h-3 w-1/2 / h-3 w-full
Button: skeleton h-9 w-full rounded-xl mt-2
```

#### KB_Toast — Feedback notification
```
Position: fixed bottom-20 left-1/2 -translate-x-1/2 z-50 (above bottom nav)
           md:bottom-6 (no nav on desktop)
Shape: px-5 py-3 rounded-full
Motion: initial opacity:0 y:40 → animate opacity:1 y:0
Colors:
  success → bg-trust text-white
  error   → bg-brand text-white
  info    → bg-gray-900 text-white
Font: text-sm font-bold
Auto-dismiss: 2.8 seconds
```

#### KB_SegmentedControl — Hire/Rent/All toggle
```
Container: flex bg-gray-100 p-1 rounded-full
Each option: flex-1 py-2 text-xs font-bold rounded-full relative
Active: bg-brand text-white with motion.div layoutId="seg-pill" spring animation
Inactive: text-gray-500 hover:text-gray-700
```

#### KB_BayanihanButton — Primary CTA
```
Width: w-full
Style: kb-btn-primary (use the CSS class)
Motion: whileTap scale:0.98
```

**DO NOT CHANGE:** Component props/interfaces, export names, logic inside any component.

---

### 2.6 · `src/components/ListingCard.tsx`

The `KB_ListingCard` component must be redesigned with this visual spec.
**Keep the `Listing` interface and all props exactly as-is.**

#### Card Visual Anatomy (top to bottom):

**Image section (aspect-ratio: 16/10, ~148px tall)**
```
- img: w-full h-full object-cover, referrerPolicy="no-referrer", loading="lazy"
- Gradient overlay: absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent
- TOP LEFT: Verified badge — backdrop-blur-sm rounded-full px-2 py-1 text-[9px] font-bold
    Verified: bg-trust/90 text-white — shows ShieldCheck icon
    Unverified: bg-red-500/90 text-white — shows AlertCircle icon
    If isLive: replace with TARA! badge instead (see below)
- TOP RIGHT: Promoted ribbon (if isPromoted) — bg-gold text-gray-900 rounded-full
    Use .promoted-pulse class for the glow animation
    Text: "⭐ Promoted" font-[9px] font-extrabold uppercase tracking-wide
- TARA! badge (if isLive, replaces verified badge at top-left):
    bg-brand text-white rounded-full, flex items-center gap-1.5
    Animated dot: <span class="live-dot w-1.5 h-1.5 rounded-full bg-white" />
    Text: "Available Now" text-[9px] font-extrabold uppercase
- BOTTOM RIGHT: Heart/favourite button — w-8 h-8 rounded-full bg-white/90
    Heart icon: filled red when liked, gray outline when not
```

**Card body (px-4 py-3)**
```
Row 1: Type label + experience badge
  Type: "🔨 For Hire" or "🔧 For Rent"
    Hire: bg-trust-light text-trust text-[9px] font-extrabold uppercase rounded-full px-2 py-0.5
    Rent: bg-gold-light text-gold-dark (same shape)
  Experience: if listing.experience → text-[9px] text-gray-400 font-semibold flex gap-0.5 items-center
    Use Clock icon w-2.5 h-2.5

Title: font-display font-bold text-[15px] leading-tight text-gray-900 line-clamp-2 mt-1.5

Category: text-[11px] text-gray-400 font-medium mt-0.5

Meta row (flex items-center justify-between mt-1):
  Left: distance (MapPin icon w-3 h-3) + rating (Star fill-gold w-3 h-3) + review count
        All text-[11px] text-gray-500 flex items-center gap-0.5
  Right: Price — text-[15px] font-extrabold text-brand + "/" + unit text-[10px] text-gray-400
```

**CTA Button (mt-3 w-full)**
```
If unlocked: bg-trust text-white rounded-xl py-2.5 text-sm font-bold
             Label: "✓ Contact Unlocked"
If locked:   bg-brand text-white rounded-xl py-2.5 text-sm font-bold
             hover:bg-brand-dark transition-all
             Label: "🔓 View Profile"
```

**Card container**
```
bg-white rounded-2xl border border-gray-100 overflow-hidden
cursor-pointer .kb-card-hover shadow-sm
On hover: border-brand (via group-hover if needed)
Role: button, tabIndex: 0, onKeyDown Enter handler
```

**IMPORTANT:** The button onClick must call `onView(listing)` — NEVER open an unlock modal directly.
The user must see the full profile preview first. The unlock modal only appears from DetailView.

---

### 2.7 · `src/components/LaborSidebar.tsx`

Desktop-only collapsible category tree. Keep all logic, redesign the visuals.

**Container:** `bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-3`

**Header bar:**
```
flex items-center justify-between px-2 py-2.5 mb-3 border-b border-gray-50
Left: Layers icon (text-brand) + "Kategorya" (font-display font-bold text-sm text-gray-900)
Right: "Lahat" pill button
  Active (All selected): bg-brand text-white text-[9px] font-extrabold uppercase px-3 py-1 rounded-full
  Inactive: bg-gray-100 text-gray-400
```

**Section group headers:**
```
flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50
Left: colored accent dot (w-1 h-3.5 rounded-full) + icon (w-7 h-7 rounded-lg bg-gray-50) + label
Right: ChevronDown or ChevronRight (w-3.5 h-3.5 text-gray-400)
Section accent colors: Konstruksyon=bg-brand, Teknikal=bg-gold, Bahay=bg-trust, Lifestyle=bg-pink-400
```

**Category items (within each group):**
```
pl-10 pr-2 pb-2 per-item button:
w-full text-left py-1.5 px-3 rounded-lg text-xs transition-all flex items-center gap-2
Active: bg-brand-light text-brand font-extrabold
Inactive: text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-medium
```

**Max height:** `max-h-[calc(100vh-280px)] overflow-y-auto pr-1` (scrollable if many categories)

---

### 2.8 · `src/components/ListingMap.tsx`

Keep all Leaflet/Pigeon-maps logic completely intact.

Visual changes only:
- Map container: `rounded-2xl overflow-hidden border border-gray-100 shadow-sm`
- User location marker: brand-red circle with white ring + CSS pulse animation
- Other markers: trust-green for hire, gold for rent
- "Get my location" FAB: `fixed bottom-24 right-4 w-12 h-12 bg-brand text-white rounded-full shadow-lg`
- Map popup cards: white bg, rounded-xl, shadow-md, font-display for title
- Any `bayanihan-teal` class references → replace with `brand` or `trust` as appropriate

---

### 2.9 · `src/App.tsx` — The Main File

This is the largest and most complex file. Apply ALL changes below.
**Preserve:** All state variables, all Firebase calls, all view routing logic, all modal open/close logic.

---

#### TOP NAV (Header) — Full Redesign

**Container:** `sticky top-0 z-30 bg-white border-b border-gray-100 shadow-sm`
**Inner:** `max-w-7xl mx-auto px-4 h-14 flex items-center gap-3`

**Logo (left):**
```
<button onClick={() => nav to feed}>
  <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center shadow-sm">
    <span className="font-display font-extrabold text-lg text-white">B</span>
  </div>
  <div className="hidden sm:block ml-2">
    <p className="font-display font-extrabold text-base text-brand leading-none">BayaniHire</p>
    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest leading-none">Ang Bayani ng Trabaho</p>
  </div>
</button>
```
**CRITICAL:** The app name is "BayaniHire". The tagline is "Ang Bayani ng Trabaho".
The letter in the icon is "B". NOT "K". NOT "KapitBahay". Never again.

**Desktop nav links (hidden below md):**
```
Feed | Mapa | Mag-Post — text-xs font-bold rounded-full px-3.5 py-1.5
Active: bg-brand-light text-brand
Inactive: text-gray-500 hover:text-gray-700 hover:bg-gray-100
Admin link only shown if status === UserStatus.admin or supportStaff
```

**Right side:**
```
1. Wallet pill (hidden below sm): bg-gold-light border border-gold/20 px-3 py-1.5 rounded-full
   → flex items-center gap-1.5 text-xs font-bold text-gold-dark
   → Wallet icon w-3.5 h-3.5
   → Shows real balance from context: ₱{balance}
   → onClick → navigate to wallet view

2. User avatar / Sign In button:
   If logged in: w-8 h-8 rounded-full, border-2 border-gray-200 hover:border-brand
     Shows photoURL or first letter of displayName on brand-light background
   If guest: "Mag-Sign In" bg-brand text-white text-xs font-bold py-1.5 px-4 rounded-full
```

**Hamburger (mobile only, hidden on lg+):**
```
p-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-500 hover:text-brand
Shows: Layers icon (opens mobile category drawer)
```

---

#### HOME VIEW / FEED

**Layout:** `flex flex-col lg:flex-row gap-6`
Left: desktop sidebar (hidden below lg), sticky top-20
Right: main feed column

**Hero greeting card:**
```
bg-white rounded-2xl p-5 border border-gray-100 shadow-sm
Logged in: "Kamusta, {firstName}! 👋" + "Ano ang iyong kailangan ngayon?"
Guest:     "BayaniHire 🇵🇭" + "Hanapin ang iyong susunod na sidehustle"
Font: font-display font-extrabold text-xl for title, text-sm text-gray-500 for sub
Right side (mobile only): Layers icon button to open category drawer
```

**Search bar:**
```
Wrapper: flex items-center gap-2
Input container: relative flex-grow
  - Search icon: absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4
  - Input: kb-input with pl-10 (left padding for icon)
  - Placeholder: "Maghanap ng plomero, karpintero..."
Filter toggle button: p-3 rounded-xl border shrink-0
  Active (filters open): bg-brand/10 border-brand text-brand
  Inactive: bg-white border-gray-200 text-gray-500
```

**Category pills strip:** `KB_CategoryBar` full width, no horizontal padding
→ Already implemented. Ensure it's visible on ALL screen sizes, not hidden on mobile.

**Type + View toggle row:**
```
flex items-center gap-3
Left: KB_SegmentedControl (Lahat/Hire/Rent) max-w-xs
Right: Grid/Map toggle — flex bg-gray-100 p-1 rounded-full
  Each: p-1.5 rounded-full transition-all
  Active: bg-white shadow-sm text-gray-900
  Inactive: text-gray-400
```

**Advanced filter panel (AnimatePresence):**
```
When open: animate height+opacity in, bg-white border border-gray-100 rounded-2xl p-4 shadow-sm
Content:
  Distance: label row (flex justify-between items-center) + range input (accent-brand) + scale labels
  Label style: kb-section-label for "DISTANSYA" | text-xs font-bold text-brand for the current value
```

**Active filter pill (when category != All):**
```
flex items-center gap-2
"Filter:" — kb-section-label
Category pill: bg-brand-light text-brand px-3 py-1 rounded-full text-xs font-bold
  + X button to clear
```

**TARA! Live Banner:**
```
bg-brand rounded-2xl p-4 mb-5 (only shown if any listing has isLive: true)
Header: flex items-center gap-2
  - live-dot span (w-2 h-2 rounded-full bg-white)
  - "⚡ TARA! Available Ngayon" text-white font-bold text-sm uppercase tracking-wide
Scrollable chips: flex gap-3 overflow-x-auto no-scrollbar pb-1
  Each chip: bg-white/15 hover:bg-white/25 rounded-xl px-3 py-2 text-left shrink-0
  Owner name: text-white font-bold text-xs line-clamp-1 max-w-[120px]
  Category: text-white/70 text-[10px]
  Price: text-white font-bold text-sm mt-1
```

**Feed grid:**
```
Skeleton loading: grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4
                  6× KB_SkeletonCard components
Empty state: KB_EmptyState with clear-filters action
Listings: grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4
          Each: KB_ListingCard with onView={handleViewListing}
```

**Mobile category drawer:**
```
Backdrop: fixed inset-0 z-50 bg-black/50 backdrop-blur-sm
Drawer: fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl p-4 overflow-y-auto
        Motion: initial x:'-100%' animate x:0 spring(damping:28, stiffness:220)
Header: flex justify-between items-center mb-4
        "Kategorya" font-display font-bold text-lg text-brand
        X button: p-2 hover:bg-gray-100 rounded-full text-gray-500
Contains: LaborSidebar component
```

---

#### DETAIL VIEW (Free Profile Preview)

**CRITICAL RULE:** This screen is the free preview. DO NOT show the unlock modal on load.
Only show unlock modal when user clicks the unlock CTA button.

**Sticky top header:**
```
position sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 py-3
flex items-center justify-between
Left: ArrowLeft button (p-2 hover:bg-gray-100 rounded-full)
Center: listing.title truncate (font-display font-bold text-sm text-gray-900 truncate max-w-xs)
Right: Heart + Share2 icon buttons
```

**Two-column layout (lg:grid-cols-3 — left is 2/3, right is 1/3):**

**LEFT COLUMN:**

*Hero image:*
```
aspect-[16/9] rounded-2xl overflow-hidden shadow-lg relative
Gradient overlay: inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent
Bottom-left badges: isVerified + type (hire/rent)
```

*Info section:*
```
Experience badge: text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-bold uppercase
Rating: Star fill-gold + rating number + review count text-xs text-gray-400
Title: font-display font-extrabold text-2xl text-gray-900 mb-3
Meta: distance (MapPin brand) + address (if unlocked) — text-sm text-gray-500
```

*Description (if exists):*
```
border-t border-gray-100 pt-6
"Tungkol sa Listing" — font-display font-bold text-lg mb-3
Body: text-gray-600 leading-relaxed text-sm
```

*Skills — ALWAYS VISIBLE (trust signal):*
```
border-t border-gray-100 pt-6
"Skills & Expertise" — font-display font-bold text-lg mb-3
Flex wrap: each skill → px-3 py-1.5 bg-trust-light text-trust rounded-xl text-sm font-bold border border-trust/20
```

*Portfolio:*
```
border-t border-gray-100 pt-6
"Portfolio / Sample Work" — font-display font-bold text-lg mb-3
Grid 3 cols gap-3
If NOT unlocked: apply opacity-60 blur-[2px] to the grid + caption "I-unlock para makita ang full portfolio"
```

*★ REVIEWS — ALWAYS VISIBLE (most important conversion driver):*
```
border-t border-gray-100 pt-6
Header: flex justify-between items-center mb-5
  "Mga Review (N)" — font-display font-bold text-lg
  Star fill-gold + avg rating — font-extrabold
Each review card: bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4
  Header: reviewer name (font-bold text-sm text-gray-900) + date (text-[10px] text-gray-400 uppercase)
  Stars: 5× Star (fill-gold or text-gray-200) w-3 h-3
  Comment: text-sm text-gray-600 italic with quote marks
```
**DO NOT BLUR REVIEWS.** They were blurred in the original — this was wrong. Fix it.

**RIGHT COLUMN (sticky top-20):**

*Pricing card:*
```
bg-white border border-gray-100 rounded-2xl p-6 shadow-lg
Price: text-3xl font-extrabold text-gray-900 + "/unit" text-gray-400 font-medium
```

*If NOT unlocked — Unlock CTA:*
```
Primary CTA:
  w-full bg-brand text-white font-bold py-3.5 rounded-xl hover:bg-brand-dark
  shadow-md hover:shadow-lg text-sm
  "🔓 I-Unlock ang Contact — ₱15"

Sub-note (below button):
  text-[10px] text-gray-400 text-center font-semibold
  "✓ 100% refund kung hindi sumagot sa 48hrs"

Blurred contact preview (below note):
  3 rows: Name, Phone, Message (each blurred with .blurred-content)
  "Mag-unlock para makipag-chat" — text-[9px] text-center text-gray-400 font-bold uppercase tracking-wider
```

*If unlocked — Contact revealed:*
```
bg-trust-light p-4 rounded-xl border border-trust/20
Header: ShieldCheck icon + "Contact Unlocked ✓" font-bold text-trust text-sm
Avatar + name + "Verified Member" text-xs text-trust
Phone: clickable <a href="tel:..."> — bg-white p-2.5 rounded-xl border border-gray-100 hover:border-trust
Address: same style with MapPin icon

Book/Bid button:
  w-full bg-gold text-gray-900 font-bold py-3 rounded-xl hover:bg-gold-dark text-sm
  flex items-center justify-center gap-2
  Gavel icon + "Mag-Book / Bid"
```

*Trust note (below card):*
```
bg-gray-50 rounded-xl p-4 border border-gray-100
AlertCircle icon text-gold + text-xs text-gray-500 leading-relaxed
"Ang unlock fee ay sumusuporta sa aming community moderators..."
```

**Mobile sticky CTA (md:hidden):**
```
Only shown if NOT unlocked
fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur-md border-t shadow-xl z-30
"🔓 I-Unlock ang Contact — ₱15" — full-width brand button
Below: "₱15 lang — katumbas ng isang text load" text-center text-[10px] text-gray-400
```

---

#### CREATE LISTING VIEW

**"Post for a friend" — Make this the FIRST visible option:**
```
bg-trust-light border border-trust/20 rounded-2xl p-4 mb-5
Checkbox + bold label "👥 I-post para sa kapitbahay / kaibigan"
Sub: "Hindi tech-savvy ang kakilala mo? Ikaw ang mag-post para sa kanya."
When checked: AnimatePresence reveals 3 inputs (name, phone, address) + disclaimer text
```

**Listing type selector:**
```
flex gap-3 (side by side buttons)
"🔨 Nag-aalok ng Serbisyo" — active hire: bg-brand text-white border-brand
"🔧 Magpapaupa ng Item"    — active rent: bg-gold text-gray-900 border-gold
Both: flex-1 py-2.5 rounded-xl font-bold text-sm transition-all border
```

**Skills — Replace free-text input with tap-to-select tags:**
```
Label: "Skills (i-tap para pumili)" — kb-section-label
Grid of tag buttons: flex flex-wrap gap-2
Each: px-3 py-1.5 rounded-xl text-xs font-bold border transition-all
  Selected: bg-brand text-white border-brand
  Unselected: bg-gray-50 text-gray-500 border-gray-200 hover:border-brand hover:text-brand
Tags include: Carpentry, Plumbing, Electrical, Painting, Cleaning, Welding, Masonry,
              Roofing, IT/Computer, Aircon, Tutoring, Nanny/Caregiver, Moving,
              Pest Control, Beauty/Salon, Cooking, Gardening, Photography
```

**All form inputs:** Use `.kb-input` class

**Promotion tier cards:**
```
3-column grid (1-column on mobile)
Each: border-2 border-gray-200 rounded-xl p-4 text-center cursor-pointer transition-all
Selected: border-gold bg-gold-light
Price: font-display font-extrabold text-xl text-gold-dark
Name: text-sm font-bold text-gray-900
Desc: text-xs text-gray-400 mt-1 leading-relaxed
Tiers: Basic (₱49, 3 days) | Featured ⭐ (₱149, 7 days + badge) | Premium 💎 (₱349, 30 days)
```

**Submit button:**
```
kb-btn-primary w-full py-3.5 text-sm mt-4
If not logged in: "Mag-Sign In para Mag-Publish"
If logged in: "I-Publish ang Listing"
Loading state: spinner icon inside button
```

---

#### PROFILE VIEW

**Default tab: "Aking Listings" (not Messages)**
Messages tab is secondary — it was the default in the original (bug). Fix this.

**Profile header card:**
```
bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden
Cover: h-24 bg-gradient-to-r from-brand to-brand-dark
Avatar: w-16 h-16 rounded-2xl border-4 border-white absolute -bottom-8 left-5
        Shows photoURL or first letter
Name area: pt-10 pb-5 px-5
  displayName: font-display font-extrabold text-xl text-gray-900
  email: text-sm text-gray-400
  Admin badge if status === admin: bg-brand text-white text-[10px] font-bold px-2 py-0.5 rounded-full
  
Right side: Logout button
  flex items-center gap-1.5 text-xs font-bold text-red-500
  hover:bg-red-50 px-3 py-2 rounded-xl LogOut icon
```

**Stats row (3 equal cards below name):**
```
grid grid-cols-3 gap-3 mt-4
Credits: bg-gold-light border-gold/20 rounded-xl p-3 text-center → ₱{balance} text-gold-dark font-extrabold text-lg
Listings: bg-trust-light border-trust/20 → count text-trust
Referral: bg-brand-light border-brand/20 → "₱10" text-brand + "Per Refer" label → onClick → referral view
```

**Tab strip:**
```
flex gap-2 overflow-x-auto no-scrollbar mb-4
Active: bg-brand text-white px-4 py-2 rounded-full text-xs font-bold shrink-0
Inactive: bg-white text-gray-500 border border-gray-200 hover:border-brand px-4 py-2 rounded-full
Tabs: Aking Listings | Messages | Reviews | Settings
```

**Messages tab (chat UI):**
```
bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-[500px] flex
Left pane (w-64 shrink-0 border-r): conversation list
  Each item: flex items-start gap-2.5 p-3 hover:bg-gray-50 cursor-pointer
  Active: bg-brand-light border-l-2 border-brand
  Avatar: w-8 h-8 rounded-xl bg-brand-light text-brand font-bold
  Name: text-xs font-bold | Preview: text-[10px] text-gray-500 truncate
  Unread badge: w-4 h-4 bg-brand rounded-full text-[9px] text-white font-bold
  Locked contact: opacity-50 avatar+name blurred

Right pane: chat area
  Header: avatar + name + "🟢 Online · {category}" text-[10px] text-trust
  Messages container: bg-gray-50/50 flex-1 overflow-y-auto p-4 space-y-3
    Mine: bg-brand text-white rounded-2xl rounded-tr-sm
    Others: bg-white border border-gray-100 text-gray-800 rounded-2xl rounded-tl-sm
    Time: text-[9px] mt-1 (white/60 for mine, gray-400 for others)
  Input bar: bg-white border-t p-3 flex gap-2
    Input: kb-input flex-1
    Send: w-9 h-9 bg-brand text-white rounded-xl Send icon
```

**Settings tab:**
```
bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50
Each setting row: flex items-center justify-between p-4
  Left: emoji icon + label (text-xs text-gray-400) + value (text-sm font-bold text-gray-900)
  Right: Copy icon button for referral code
Referral code: shows generated BAYANI-XXXX code
DEV ONLY credit button: py-2 border-2 border-dashed border-gray-200 text-xs text-gray-400
  hover:border-brand hover:text-brand, labeled "[DEV] Add ₱100 test credits"
```

---

#### WALLET VIEW

**Back button:** ArrowLeft + "Wallet & Credits" font-display font-extrabold text-xl

**Hero card:**
```
bg-gradient-to-br from-brand-dark to-brand rounded-2xl p-6 text-white relative overflow-hidden
Watermark: absolute "₱" character font-display text-8xl font-extrabold opacity-[0.06] right-4 top-1/2 -translate-y-1/2
Label: "Available Credits" text-sm text-white/70 font-semibold mb-1
Amount: font-display font-extrabold text-4xl mb-4
Buttons row: "💳 Top Up" + "🏦 Withdraw" + "🎁 Refer & Earn"
  Each: bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-4 py-2 rounded-xl
Payment footnote: "GCash · Maya · BDO · BPI · Credit Card" text-[10px] text-white/40 mt-3
```

**Stats grid (3 cols):**
```
bg-trust-light → ₱20 text-trust "Signup Bonus"
bg-gold-light  → ₱10 text-gold-dark "Per Referral"
bg-brand-light → ₱15 text-brand "Per Unlock"
Each: rounded-xl p-3 text-center border matching the color family
```

**Transaction list:**
```
bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden
Header: "Transaction History" p-4 border-b font-bold text-sm
Each row: flex items-center justify-between px-4 py-3 border-b border-gray-50
  Icon: w-9 h-9 rounded-xl emoji
    credit: bg-trust-light | debit: bg-red-50
  Name: text-sm font-bold text-gray-900 | Date: text-[10px] text-gray-400
  Amount: font-extrabold text-sm
    credit: text-trust with + prefix | debit: text-red-500 with − prefix
```

**Quick top-up grid:**
```
grid grid-cols-4 gap-3 mt-4 (inside a card)
Each: border border-gray-200 rounded-xl p-3 text-center cursor-pointer bg-gray-50
  font-sans font-bold text-sm text-gray-900
  hover:border-brand hover:bg-brand-light hover:text-brand transition-all
Amounts: +₱50 | +₱100 | +₱500 | +₱1,000
```

---

#### REFERRAL VIEW

**Referral code box:**
```
bg-gray-50 border-2 border-dashed border-brand rounded-xl p-4 text-center my-4
"YOUR CODE" — kb-section-label
Code: font-display font-extrabold text-2xl text-brand tracking-[4px]
Link: text-[10px] text-gray-400 mt-1
```

**Share buttons:**
```
flex gap-2 flex-wrap
"📋 Kopya ang Link" — bg-brand text-white
"📘 Facebook"       — bg-blue-500 text-white
"💜 Viber"          — bg-purple-500 text-white
"💚 WhatsApp"       — bg-green-500 text-white
All: flex-1 min-w-[120px] font-bold text-xs py-2.5 rounded-xl text-center transition-colors
```

**How it works steps:**
```
3 steps, each: flex gap-3 items-start mb-4
Step number: w-7 h-7 bg-brand text-white rounded-full text-xs font-bold flex items-center justify-center shrink-0
Title + reward badge: font-bold text-sm text-gray-900 + bg-gold-light text-gold-dark text-[10px] px-2 py-0.5 rounded-full
Description: text-xs text-gray-500 mt-0.5
```

**Earnings summary:**
```
bg-trust-light rounded-xl p-4 text-center mt-2
Label: text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1
Amount: font-display font-extrabold text-3xl text-trust
```

---

#### ADMIN PORTAL

**CRITICAL FIX — Admin gate:**
```typescript
// The original code had || true which bypasses admin check entirely
// Replace with:
if (status !== UserStatus.admin && status !== UserStatus.supportStaff) {
  return (
    <div className="text-center py-20">
      <div className="text-5xl mb-4">🔒</div>
      <h2 className="font-display font-bold text-xl mb-2">Access Denied</h2>
      <p className="text-gray-400 text-sm">Hindi ka may access sa admin portal.</p>
    </div>
  );
}
```

**Seed data button — Gate behind DEV only:**
```typescript
// Only render the seed button in development
{import.meta.env.DEV && (
  <button onClick={seedData} className="bg-gold text-gray-900 font-bold text-xs px-4 py-2 rounded-xl">
    [DEV] Seed Data
  </button>
)}
// The seedData function itself must also check import.meta.env.DEV before writing
```

**Stats grid:**
```
grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5
Each: bg-white rounded-xl border border-gray-100 p-4 shadow-sm
Value: font-display font-extrabold text-2xl mb-0.5
  Users: text-trust | Listings: text-gold-dark | Revenue: text-brand | Pending: text-gray-900
Label: kb-section-label
```

**Verification queue:**
```
bg-white rounded-2xl border border-gray-100 shadow-sm
Header: "Verification Queue ({count})" p-4 border-b font-bold text-sm
Each item: flex items-center justify-between p-4 border-b last:border-none
  Name: font-bold text-sm text-gray-900 | Type+date: text-xs text-gray-400
  Approve: bg-trust text-white font-bold text-xs px-3 py-1.5 rounded-lg CheckCircle2 icon
  Deny:    bg-red-50 text-red-600 font-bold text-xs px-3 py-1.5 rounded-lg XCircle icon
```

---

#### UNLOCK MODAL

**Visual spec — This modal is the revenue moment. Make it feel safe and clear:**
```
Overlay: fixed inset-0 z-50 bg-black/60 backdrop-blur-sm
Card: bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl centered
Close: absolute top-4 right-4 p-1.5 hover:bg-gray-100 rounded-full X icon

Icon block: w-12 h-12 bg-brand-light rounded-2xl flex items-center justify-center mb-4
  Info icon text-brand w-6 h-6

Title: font-display font-extrabold text-xl mb-1
  "I-Unlock ang Contact"
Subtitle: text-sm text-gray-500 mb-5 leading-relaxed
  "Para sa kaligtasan ng lahat, ang contact details ay naka-lock.
   I-unlock para makipag-ugnayan sa provider."

Summary box: bg-gray-50 border border-gray-100 rounded-xl p-4 mb-4 space-y-2
  Provider row: label="Provider" value=listing.ownerName
  Category row: label="Kategorya" value=listing.category
  Divider border-t border-gray-100 pt-2
  Fee row: label="Unlock Fee" value=₱15 — text-trust text-base font-extrabold

Balance pill: flex items-center gap-2.5 bg-gold-light border border-gold/20 rounded-xl p-3 mb-4
  Wallet icon text-gold-dark w-4 h-4
  "Kasalukuyang balance: ₱{balance} → magiging ₱{balance-15} pagkatapos"
  text-xs text-gold-dark font-semibold
  If balance < 15: show "KULANG!" and replace confirm button with top-up button

Confirm CTA: KB_BayanihanButton — "🔓 Sumang-ayon at I-Unlock — ₱15"
  Loading state: spinner + "Processing..."

Refund note: text-[10px] text-gray-400 text-center mt-2
  "✓ 100% refund kung hindi sumagot ang provider sa 48 oras"
```

---

#### LOADING SCREEN

Replace any plain spinner with this branded loading screen:
```
min-h-screen flex items-center justify-center bg-paper
flex flex-col items-center gap-4
  Logo: w-16 h-16 bg-brand rounded-2xl flex items-center justify-center shadow-lg
        "B" font-display font-extrabold text-3xl text-white
  Spinner: w-8 h-8 border-[3px] border-brand border-t-transparent rounded-full animate-spin
```

---

## PART 3 — Application-Wide UX Rules

These rules apply to every component and view:

### Navigation Rules
1. **Always show the bottom nav on mobile** — Fixed, always visible, never hidden behind content
2. **Desktop nav tabs** — Visible on md+ screens in the top header
3. **Active state** — Always clearly highlighted (brand color, not just underline)
4. **Back button** — Every sub-view has an ArrowLeft button in the top-left
5. **Card click = view profile** — Never go straight to payment. Always profile first.

### Guest User Rules
1. Listings feed is publicly visible — no login prompt on browse
2. Login prompt only appears when user tries to: unlock, post, or message
3. Login prompt copy: "Mag-sign up para makita ang contact — libre at 2 minuto lang."
4. Guest can browse, search, filter, and view profile previews freely

### Form Rules
1. All text inputs use `.kb-input` class
2. Required fields marked with `*` in red (brand color)
3. Submit buttons show loading spinner — `disabled` during async operations
4. Errors appear below the relevant input, not as alerts
5. Skill selection is always tap-to-select tags, never free text

### Review Visibility Rules
**Reviews are ALWAYS visible.** They are the primary trust signal that convinces users to pay ₱15.
Blurring reviews was the original bug. They must never be blurred.
Only blur: name, phone number, address, and direct chat.

### Blur Rules (contact privacy wall)
Apply `.blurred-content` class only to:
- Full legal name (when locked)
- Phone number
- Street address
- Chat messages in the listing detail sidebar

Never apply to: reviews, skills, description, ratings, distance, experience.

### Empty State Rules
Every list or grid that can be empty must show `KB_EmptyState`:
- No results: 🔍 icon + "Wala pang nahanap!" + clear-filters action
- No listings (profile): 📋 icon + "Wala ka pang listing" + post CTA
- No messages: 💬 icon + description + browse CTA
- No reviews: ⭐ icon + "Wala pang review. Maging una!"

### Toast Rules
Use `KB_Toast` for all user feedback:
- Unlock success: success type "✅ Na-unlock! Makikita na ang contact details."
- Publish success: success "Listing published! Maganda 🎉"
- Error (insufficient credits): error "Kulang ang credits! Kailangan mo ng ₱15."
- Copied to clipboard: info "📋 Link nakopya!"
- Auto-dismiss after 2.8 seconds

### Responsive Breakpoints
```
Mobile-first baseline:  single column, bottom nav visible
sm (640px+):            2-column grid for listing cards
md (768px+):            desktop nav tabs in header, bottom nav hidden
lg (1024px+):           sidebar visible, 3-column listing grid
xl (1280px+):           max-w-7xl constraint kicks in
```

---

## PART 4 — Security Fixes (Apply in Code, Not Just UI)

### FIX 1 — Remove `|| true` from admin check
**File:** `src/App.tsx` — `AdminPortal` component
```typescript
// BEFORE (BROKEN — everyone is admin):
if (status === UserStatus.admin || true) { ... }

// AFTER (CORRECT):
if (status !== UserStatus.admin && status !== UserStatus.supportStaff) {
  return <AccessDeniedScreen onBack={onBack} />;
}
```

### FIX 2 — Seed button production gate
**File:** `src/App.tsx` — `AdminPortal` component
```typescript
// Seed button only in DEV
{import.meta.env.DEV && <button onClick={seedData}>...</button>}

// seedData function itself:
async function seedData() {
  if (!import.meta.env.DEV) return; // Extra guard
  // ... existing seed logic
}
```

### FIX 3 — Credit balance initial value
**File:** `src/context/AppContext.tsx`
```typescript
// WRONG:
kbCreditBalance: 500

// CORRECT:
bhCreditBalance: 20
```

### FIX 4 — No PII in production console logs
**File:** `src/lib/firebase.ts`
```typescript
// Wrap all error logging:
if (import.meta.env.DEV) {
  console.error('[Firestore Error]', { error, operationType, path });
} else {
  console.error(`[BayaniHire] Firestore ${operationType} failed`);
}
```

### FIX 5 — addCredits is DEV-only
**File:** `src/context/AppContext.tsx`
```typescript
const _devAddCredits = async (amount: number) => {
  if (!import.meta.env.DEV) {
    console.warn('[BayaniHire] _devAddCredits blocked in production');
    return;
  }
  // existing logic
};
```

### FIX 6 — Vite config: never expose server keys
**File:** `vite.config.ts`
```typescript
// REMOVE ANY LINE LIKE THIS:
'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
// Server-side keys NEVER go in the Vite define block.
```

---

## PART 5 — What Absolutely Must NOT Be Changed

These items are working correctly and must be preserved exactly:

### Logic / Business Rules
- `getDistanceKm()` Haversine implementation
- `onSnapshot()` Firestore real-time listeners
- Mock data fallback when Firestore is empty (`if (data.length === 0) data = [...MOCK_LISTINGS]`)
- `deductCredits()` logic and signature
- `refreshUnlocks()` and `unlockedIds` state
- All view routing (`AppView` type, `setView()` calls)
- The bid/booking modal form submission logic
- `LaborSidebar` category groups and their category IDs (must match filter logic)
- `KB_SegmentedControl` Hire/Rent/All filter values
- All translation keys in `src/locales/translations.ts`
- `TranslationContext` — keep as-is, all `useTranslation()` calls must still work

### Data Structures
- `Listing` interface fields (do not rename, remove, or add required fields)
- `UserPrivateData` interface (only rename `kbCreditBalance` → `bhCreditBalance`)
- `UserStatus` enum values
- `AppContextType` interface (only add `_devAddCredits` renaming)
- Firebase collection names: `listings`, `users`, `profiles`, `unlocks`, `credit_transactions`, `admins`

### Component APIs
- `KB_ListingCard` props: `{ listing, onView }` — keep exact signatures
- `LaborSidebar` props: `{ selectedCategory, onSelectCategory }` — keep exact
- `ListingMap` props: keep exact — only change visual styling
- `KB_BayanihanButton` — keep props, only update className internals

### Features That Must Stay
- "Post for a friend" checkbox flow (isForFriend)
- Google OAuth login
- Geolocation for distance sorting
- Map view toggle (grid ↔ map)
- Admin portal (behind proper auth gate)
- Verification queue in admin
- Bid/booking modal with custom price and date
- Incognito mode and block list settings references

---

## PART 6 — Implementation Order

Execute changes in this exact sequence to avoid breaking dependencies:

```
Step 1:  index.html          — meta tags, fonts, favicon
Step 2:  src/index.css       — add utility classes (do not change @theme)
Step 3:  src/lib/firebase.ts — security logging, Facebook provider
Step 4:  src/context/AppContext.tsx — credit fixes, referral code, Facebook auth
Step 5:  src/components/Atoms.tsx  — KB_BottomNav, KB_EmptyState, KB_Toast, KB_SkeletonCard
Step 6:  src/components/ListingCard.tsx — full visual redesign, keep interface
Step 7:  src/components/LaborSidebar.tsx — visual redesign, keep all logic
Step 8:  src/components/ListingMap.tsx  — visual fixes only, keep all map logic
Step 9:  src/App.tsx — apply all view redesigns in this order:
         a) Top nav (BayaniHire brand, wallet pill, correct auth)
         b) HomeView (hero, search, filters, TARA! banner, feed grid)
         c) DetailView (free preview, reviews unblurred, mobile CTA)
         d) CreateListingView (post-for-friend first, skill tags)
         e) ProfileView (default tab fix, messages, settings)
         f) WalletView (gradient card, transaction list)
         g) ReferralView (code box, share buttons, steps)
         h) AdminPortal (fix || true, fix seed button)
         i) Unlock modal redesign
         j) Loading screen branding
         k) KB_BottomNav integration
         l) Toast integration throughout
Step 10: firestore.rules — apply schema fixes if not already done
Step 11: vite.config.ts  — remove key exposure
Step 12: README.md       — update with brand colors and security checklist
```

---

## PART 7 — Acceptance Criteria

The revamp is complete when ALL of these are true:

**Brand:**
- [ ] App title is "BayaniHire" everywhere — no "KapitBahay" anywhere
- [ ] Logo mark shows "B" on brick-red background (#C13B1B)
- [ ] Tagline is "Ang Bayani ng Trabaho"
- [ ] Primary CTA buttons are brick-red, not teal
- [ ] Wallet/credits uses gold color (#E8A020)
- [ ] Verified badge uses trust green (#007A6E)

**UX:**
- [ ] Card tap navigates to free profile preview — no payment modal on first tap
- [ ] Reviews are visible WITHOUT unlocking
- [ ] Bottom nav is visible and functional on mobile
- [ ] Category pills visible on all screen sizes (not hidden in hamburger)
- [ ] Guest users can browse listings without login prompt
- [ ] Empty states with action buttons on all empty views
- [ ] Skeleton loading on feed
- [ ] Toast notification after unlock, publish, copy

**Security:**
- [ ] Admin portal requires `status === admin || supportStaff` — no `|| true`
- [ ] Seed button only visible in DEV mode
- [ ] Initial credit balance is ₱20, not ₱500
- [ ] No API keys in vite.config.ts define block
- [ ] `_devAddCredits` blocked in production build
- [ ] No PII in production console logs

**Functionality preserved:**
- [ ] Distance sorting still works
- [ ] Search by skill/category still filters correctly
- [ ] Firestore real-time listener still updates feed
- [ ] Unlock flow still deducts ₱15 and records unlock
- [ ] Post listing still writes to Firestore
- [ ] "Post for a friend" checkbox still works
- [ ] Map view toggle still shows map
- [ ] Bid/booking modal still submits
- [ ] Referral code still generated on new user signup
- [ ] Translation context still works

---

*End of Prompt — Total files to modify: 11 | Total files to preserve logic: all 11 | New features added: 6 (bottom nav, category pills, skeleton, toast, empty states, TARA! banner)*
