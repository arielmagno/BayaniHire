# BayaniHire Brand Guidelines 2026

**Official Design System v3 — Based on May 2026 Brand Audit**

## 🎨 Official Brand Colors

### Core Brand Colors

| Token          | Hex       | CSS Variable        | Semantic Role          | Usage                                                                                    |
| -------------- | --------- | ------------------- | ---------------------- | ---------------------------------------------------------------------------------------- |
| **Dagat 60** ★ | `#12A898` | `bg-d60 / text-d60` | **Trust & Identity**   | Verified badges, nav active state, online status, confirmed actions, primary brand color |
| **Dagat 80**   | `#08574D` | `bg-d80`            | **Dark Backgrounds**   | Hero sections, dark mode elements                                                        |
| **Dagat 50**   | `#22BFB0` | `bg-d50`            | **Active States**      | Hover states, online indicators                                                          |
| **Dagat 30**   | `#6DD4C9` | `bg-d30`            | **Light Accents**      | Subtle highlights                                                                        |
| **Dagat 10**   | `#C4EDE9` | `bg-d10`            | **Background Tints**   | Light backgrounds                                                                        |
| **Dagat 5**    | `#EBF9F7` | `bg-d5`             | **Subtle Backgrounds** | Cards, containers                                                                        |

### Action Colors

| Token           | Hex       | CSS Variable        | Semantic Role           | Usage                                                 |
| --------------- | --------- | ------------------- | ----------------------- | ----------------------------------------------------- |
| **Apoy 50** ★★★ | `#FF5F1F` | `bg-a50 / text-a50` | **ALL CONVERSION CTAs** | Unlock, Book Now, Post Job, Pay, Send, urgent actions |
| **Apoy 60**     | `#E54D0D` | `bg-a60`            | **Hover States**        | Button hover for Apoy actions                         |
| **Apoy 30**     | `#FFAA82` | `bg-a30`            | **Light Emphasis**      | Apoy highlights on dark backgrounds                   |
| **Apoy 10**     | `#FFE8DC` | `bg-a10`            | **Background Tints**    | Urgent job backgrounds                                |

### Reward & Wallet Colors

| Token       | Hex       | CSS Variable        | Semantic Role          | Usage                                                        |
| ----------- | --------- | ------------------- | ---------------------- | ------------------------------------------------------------ |
| **Araw 50** | `#F0A500` | `bg-g50 / text-g50` | **Rewards & Earnings** | Credits balance, earnings, promoted badges, referral rewards |
| **Araw 60** | `#C88600` | `bg-g60`            | **Dark Gold**          | Hover states for gold elements                               |
| **Araw 10** | `#FEF4E0` | `bg-g10`            | **Gold Tint**          | Gold backgrounds                                             |

### System Colors

| Token      | Hex       | CSS Variable        | Semantic Role          | Usage                                                           |
| ---------- | --------- | ------------------- | ---------------------- | --------------------------------------------------------------- |
| **Pos**    | `#16A057` | `bg-pos / text-pos` | **Success & Complete** | Payment received, job completed, OTP verified, success messages |
| **Pos BG** | `#E3F6ED` | `bg-pos-bg`         | **Success Background** | Success message backgrounds                                     |
| **Neg**    | `#D93025` | `bg-neg / text-neg` | **Errors & Urgency**   | Emergency jobs, errors, delete confirmations, SOS actions       |
| **Neg BG** | `#FCECEA` | `bg-neg-bg`         | **Error Background**   | Error message backgrounds                                       |

### Neutral Colors

| Token       | Hex       | CSS Variable  | Usage                                 |
| ----------- | --------- | ------------- | ------------------------------------- |
| **Lupa BG** | `#F5F2EE` | `bg-bg`       | Page backgrounds (warm, not clinical) |
| **White**   | `#FFFFFF` | `bg-wh`       | Cards, modal backgrounds              |
| **Ink 0**   | `#1A1209` | `text-i0`     | Primary text, headings                |
| **Ink 1**   | `#36291A` | `text-i1`     | Secondary text                        |
| **Ink 2**   | `#7A6E63` | `text-i2`     | Body text, descriptions               |
| **Ink 3**   | `#B5AFA8` | `text-i3`     | Muted text, placeholders              |
| **Line**    | `#E2DDD8` | `border-line` | Borders, dividers                     |

---

## 🔴 CRITICAL COLOR RULES

### ✅ Correct Usage

```tsx
// ✅ CONVERSION ACTION - Always use Apoy (#FF5F1F)
<button className="bg-a50 hover:bg-a60 text-wh">
  Unlock Contact — ₱15
</button>

// ✅ TRUST SIGNAL - Always use Dagat (#12A898)
<div className="bg-d60 text-wh">
  <CheckCircle /> Verified Worker
</div>

// ✅ REWARDS/EARNINGS - Always use Araw (#F0A500)
<div className="text-g50 font-brand font-bold">
  ₱1,250 <span className="text-i3">earned</span>
</div>

// ✅ SUCCESS STATE - Use Pos (#16A057)
<div className="bg-pos-bg text-pos border border-pos">
  Payment received successfully!
</div>
```

### ❌ Wrong Usage

```tsx
// ❌ WRONG: Using Dagat for action buttons
<button className="bg-d60">Book Now</button>
// FIX: Use Apoy for ALL CTAs
<button className="bg-a50">Book Now</button>

// ❌ WRONG: Using Apoy for verification badges
<div className="bg-a50">Verified</div>
// FIX: Use Dagat for trust signals
<div className="bg-d60">Verified</div>

// ❌ WRONG: Hardcoded hex values
<div style={{ background: '#12A898' }}>
// FIX: Use Tailwind tokens
<div className="bg-d60">
```

---

## ✍️ Typography System

### Font Families

| Font                    | Usage                                               | Weights            | Load Priority |
| ----------------------- | --------------------------------------------------- | ------------------ | ------------- |
| **Bricolage Grotesque** | All headings, hero text, prices, card titles, rates | 600, 700, 800      | High          |
| **Figtree**             | All body text, labels, buttons, form inputs         | 400, 500, 600, 700 | High          |

### Typography Hierarchy

```tsx
/* Hero / Display Titles */
<h1 className="font-brand font-extrabold text-[clamp(32px,5vw,56px)] leading-none tracking-tight text-i0">
  Trabaho Para sa Lahat
</h1>

/* Section Headings */
<h2 className="font-brand font-bold text-2xl md:text-3xl text-i0">
  Expert Plumber · Lahug, Cebu City
</h2>

/* Card Titles */
<h3 className="font-brand font-semibold text-lg text-i0">
  Mang Rolly — Certified Plumber
</h3>

/* Subheadings */
<h4 className="font-brand font-semibold text-base text-i1">
  Skills & Experience
</h4>

/* Body Text - Regular */
<p className="font-body text-sm text-i2 leading-relaxed">
  Certified plumber na may 8 taon ng experience. Nag-aayos ng leak,
  naglalagay ng pipes, at nagrerenovate. Available 7 days a week.
</p>

/* Body Text - Emphasized */
<p className="font-body text-sm font-medium text-i1">
  Premium service with same-day availability
</p>

/* Labels / Tags / Badges */
<span className="font-body text-xs font-bold text-d70 uppercase tracking-wide">
  VERIFIED WORKER · AVAILABLE NOW · 8 TAON EXP.
</span>

/* Button Text */
<button className="font-body text-sm font-semibold">
  I-Unlock — ₱15
</button>

/* Price Display */
<div className="flex items-baseline gap-1">
  <span className="font-brand text-5xl font-extrabold text-a50">₱150</span>
  <span className="font-body text-base text-i3 font-medium">/hour</span>
</div>
```

### Base Styles

```css
/* index.css */
body {
  font-family: 'Figtree', sans-serif; /* Default to Figtree */
  font-size: 14px; /* Figtree is more compact than Sora */
  line-height: 1.65;
  color: #1a1209; /* --i0 */
}

/* Heading defaults */
h1,
h2,
h3,
h4,
h5,
h6 {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
}
```

---

## 🎯 Component Examples

### Profile Header

```tsx
// ✅ CORRECT: Dagat gradient for trust/identity
<div className="relative h-[200px] bg-gradient-to-br from-d80 to-d60">{/* Profile content */}</div>
```

### Action Buttons

```tsx
// ✅ PRIMARY CTA - Apoy
<button className="w-full py-3.5 bg-a50 hover:bg-a60 text-wh rounded-[14px] font-semibold shadow-md transition-colors">
  <Lock className="w-5 h-5" />
  I-Unlock — ₱15
</button>

// ✅ SECONDARY ACTION - Dagat outline
<button className="w-full py-3 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold hover:bg-d5 transition-colors">
  <MessageSquare className="w-5 h-5" />
  Message
</button>

// ✅ TERTIARY - Ghost style
<button className="w-full py-3 text-d60 font-semibold hover:bg-d5 rounded-[14px] transition-colors">
  View Profile
</button>
```

### Verification Badges

```tsx
// ✅ VERIFIED BADGE - Dagat for trust
<div className="flex items-center gap-1 bg-d60 text-wh px-3 py-1 rounded-full text-xs font-semibold">
  <CheckCircle className="w-3 h-3" />
  VERIFIED PRO
</div>

// ✅ ONLINE STATUS - Pos for active
<div className="flex items-center gap-2">
  <div className="w-2 h-2 bg-pos rounded-full animate-pulse" />
  <span className="text-xs font-semibold text-pos">AVAILABLE NOW</span>
</div>
```

### Stats Cards

```tsx
// ✅ EARNINGS DISPLAY - Araw gold
<div className="card-grab p-4">
  <div className="text-xs text-i3 mb-1">Total Earnings</div>
  <div className="font-brand text-3xl font-extrabold text-g50">₱12,450</div>
  <div className="text-xs text-pos mt-1">+15% this week</div>
</div>

// ✅ RATING - Gold star with Dagat text
<div className="flex items-center gap-2">
  <Star className="w-5 h-5 fill-g50 text-g50" />
  <span className="font-brand font-bold text-xl text-i0">4.8</span>
  <span className="text-sm text-i3">(24 reviews)</span>
</div>
```

### Alert Messages

```tsx
// ✅ SUCCESS ALERT - Pos green
<div className="bg-pos-bg border-l-4 border-pos p-4 rounded-r-lg">
  <div className="flex items-start gap-3">
    <CheckCircle className="w-5 h-5 text-pos flex-shrink-0" />
    <div>
      <h4 className="font-semibold text-pos mb-1">Payment Received!</h4>
      <p className="text-sm text-i2">₱500 has been added to your wallet.</p>
    </div>
  </div>
</div>

// ✅ ERROR ALERT - Neg red
<div className="bg-neg-bg border-l-4 border-neg p-4 rounded-r-lg">
  <div className="flex items-start gap-3">
    <AlertCircle className="w-5 h-5 text-neg flex-shrink-0" />
    <div>
      <h4 className="font-semibold text-neg mb-1">Payment Failed</h4>
      <p className="text-sm text-i2">Please check your GCash balance and try again.</p>
    </div>
  </div>
</div>

// ✅ INFO ALERT - Dagat teal
<div className="bg-d5 border-l-4 border-d60 p-4 rounded-r-lg">
  <div className="flex items-start gap-3">
    <Info className="w-5 h-5 text-d60 flex-shrink-0" />
    <div>
      <h4 className="font-semibold text-d60 mb-1">Profile Completion</h4>
      <p className="text-sm text-i2">Add a portfolio to get 3× more inquiries.</p>
    </div>
  </div>
</div>
```

### Dropdowns & Overlays

**CRITICAL**: Always use **solid opaque backgrounds** for dropdowns, modals, and overlays to ensure text remains visible regardless of background content.

```tsx
// ✅ CORRECT: Solid background with backdrop
<AnimatePresence>
  {isOpen && (
    <>
      {/* Backdrop prevents background interference */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      {/* Dropdown with solid opaque background */}
      <motion.div
        className="absolute top-full left-0 right-0 mt-2 bg-wh rounded-2xl shadow-2xl border-2 border-d60 z-50"
      >
        <button className="w-full px-5 py-4 bg-wh hover:bg-d10 text-i0">
          Option 1
        </button>
      </motion.div>
    </>
  )}
</AnimatePresence>

// ❌ WRONG: Transparent or missing backdrop
<div className="absolute bg-white/80 backdrop-blur-sm">
  {/* Text may become unreadable on busy backgrounds */}
</div>
```

**Key Rules for Overlays**:

1. **Use `bg-wh` (solid white)** for dropdown backgrounds
2. **Add backdrop layer** with `bg-black/50` or `bg-black/60` for modals
3. **Ensure z-index hierarchy**: backdrop (z-40) → overlay (z-50)
4. **Add explicit `bg-wh`** to each button/item even in hover states
5. **High contrast text**: Use `text-i0` (dark) on white backgrounds
6. **Border for definition**: Use `border-2 border-d60` for primary dropdowns

---

## 📱 Mobile-First Considerations

### Touch Targets

```tsx
// ✅ MINIMUM 44px touch target
<button className="min-h-[44px] px-4">
  Tap Target
</button>

// ✅ Adequate spacing between tappable elements
<div className="flex gap-3">
  <button className="flex-1 py-3">Option A</button>
  <button className="flex-1 py-3">Option B</button>
</div>
```

### Font Sizing for Readability

- **Body text minimum**: 14px (current Figtree base)
- **Labels/captions minimum**: 12px
- **Important numbers** (prices, ratings): 18px+ with bold weight
- **Hero text**: Use `clamp()` for fluid typography

---

## 🔍 SEO & Accessibility

### Semantic HTML Structure

```tsx
// ✅ CORRECT: Proper heading hierarchy
<article>
  <header>
    <h1>Worker Profile: Mang Rolly</h1>
    <p>Certified Plumber in Cebu City</p>
  </header>

  <section>
    <h2>Skills & Experience</h2>
    <ul>
      <li>Plumbing repairs and installation</li>
      <li>Pipe fitting and welding</li>
    </ul>
  </section>

  <section>
    <h2>Reviews</h2>
    {/* Review content */}
  </section>
</article>

// ❌ WRONG: Skipping heading levels
<h1>Profile</h1>
<h3>Skills</h3> {/* Skipped h2 */}
```

### ARIA Labels for Icon Buttons

```tsx
// ✅ CORRECT: Descriptive aria-label
<button
  aria-label="Edit profile information"
  className="w-10 h-10 bg-a50 rounded-full"
>
  <Edit2 className="w-5 h-5" />
</button>

// ✅ CORRECT: Hidden text for screen readers
<button className="flex items-center gap-2">
  <Heart className="w-5 h-5" />
  <span className="sr-only">Add to favorites</span>
</button>
```

### Color Contrast (WCAG AA Compliance)

| Combination                 | Contrast Ratio | Pass WCAG AA       |
| --------------------------- | -------------- | ------------------ |
| Dagat 60 (#12A898) on White | 3.2:1          | ✅ Large text only |
| Apoy 50 (#FF5F1F) on White  | 3.8:1          | ✅ Large text only |
| Ink 0 (#1A1209) on White    | 16.8:1         | ✅ All text sizes  |
| White on Dagat 80 (#08574D) | 8.5:1          | ✅ All text sizes  |
| White on Apoy 50 (#FF5F1F)  | 4.5:1          | ✅ All text sizes  |

**Always use white text on colored backgrounds for CTAs.**

---

## 🎬 Animation Guidelines

### Performance Rules

```tsx
// ✅ FAST PAGE TRANSITIONS (150-200ms)
const pageVariants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.15 }
  },
  exit: { opacity: 0, y: -4 }
};

// ✅ MOBILE TAP FEEDBACK
<motion.button
  whileTap={{ scale: 0.97 }}
  transition={{ duration: 0.1 }}
>

// ✅ SPRING ANIMATIONS for modals
const modalVariants = {
  initial: { y: '100%' },
  animate: {
    y: 0,
    transition: {
      type: 'spring',
      damping: 28,
      stiffness: 260
    }
  }
};

// ✅ STAGGER for lists (max 8 items)
const listItem = {
  initial: { opacity: 0, x: -8 },
  animate: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: i < 8 ? i * 0.04 : 0,
      duration: 0.2
    }
  })
};
```

### CSS Animations for Continuous Effects

```css
/* ✅ LIVE PULSE (TARA! feature) */
@keyframes live-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.85);
  }
}

.live-indicator {
  animation: live-pulse 1.4s ease infinite;
}

/* ✅ SHIMMER LOADING */
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}
```

---

## 🔐 Privacy & Locked Content

### Blur Utility

```css
/* Add to index.css */
.privacy-locked {
  filter: blur(7px);
  user-select: none;
  pointer-events: none;
  opacity: 0.6;
}
```

```tsx
// ✅ USAGE: Lock contact details
<div className={cn('contact-details', !isUnlocked && 'privacy-locked')}>
  <Phone className="w-4 h-4" />
  +63 {worker.phone}
</div>

// ✅ Never blur these (must be visible to drive unlock):
// - Star ratings
// - Review text
// - Skill chips
// - Experience years
// - Distance from user
```

---

## 📊 Implementation Checklist

### Global CSS Audit

- [ ] Remove all hardcoded hex colors (e.g., `#12A898`) → use Tailwind tokens (`bg-d60`)
- [ ] Remove `font-sans` references → use `font-body` explicitly
- [ ] Ensure all headings use `font-brand`
- [ ] Verify all CTAs use Apoy (`bg-a50`)
- [ ] Verify all trust badges use Dagat (`bg-d60`)
- [ ] Verify all earnings/rewards use Araw (`bg-g50`)

### Component Audit

- [ ] **Profile screens**: Dagat gradient hero, Apoy CTAs, proper modal integration
- [ ] **WorkerDetail**: Contact unlock button uses Apoy, verified badge uses Dagat
- [ ] **AllJobsScreen**: Post Job button uses Apoy
- [ ] **BottomNav**: Active state uses Dagat
- [ ] **EarningsScreen**: All currency displays use Araw
- [ ] **BookingScreen**: Primary action buttons use Apoy
- [ ] **TrabahoTracker**: Success states use Pos

### Typography Audit

- [ ] All prices/rates use `font-brand font-extrabold`
- [ ] All headings use `font-brand font-bold` or `font-semibold`
- [ ] All body text uses `font-body` (default)
- [ ] All labels/badges use `font-body font-semibold` or `font-bold`
- [ ] No `font-sans` references remain

---

## ❓ Questions to Answer Before Coding

### When choosing a color:

1. **Is this a conversion action?** → Use **Apoy** (`bg-a50`)
2. **Is this a trust signal?** → Use **Dagat** (`bg-d60`)
3. **Is this about money/rewards?** → Use **Araw** (`bg-g50`)
4. **Is this a success state?** → Use **Pos** (`bg-pos`)
5. **Is this an error/urgency?** → Use **Neg** (`bg-neg`)

### When choosing typography:

1. **Is this a heading, price, or card title?** → Use **Bricolage Grotesque** (`font-brand`)
2. **Is this body text, a label, or a button?** → Use **Figtree** (`font-body`)

---

## 📚 Reference Links

- **Brand Audit Document**: `/BayaniHire-RevampAudit-v3 (1).html`
- **Revamp Milestone**: `/REVAMP_MILESTONE_2026.md`
- **Tailwind Config**: `/tailwind.config.js`
- **Global CSS**: `/src/index.css`

---

**Last Updated**: May 13, 2026  
**Status**: Official Design System v3  
**Compliance**: All new components MUST follow these guidelines
