# HireHero Design System v3

**Official Design System — Based on May 2026 Brand Audit**

---

## 🎨 Brand Color Palette

The color palette is designed to balance trust and security (Dagat) with conversion urgency (Apoy) and achievements/rewards (Araw). All colors are warm-tinted and optimized for local accessibility.

### 1. Core Brand Colors (Dagat / Ocean)

Symbolizes trust, professionalism, and community stability. Used for verified badges, active navigation states, presence indicators, and primary branding.

| Token          | Hex Code  | Tailwind / CSS Variable | Usage                                                 |
| :------------- | :-------- | :---------------------- | :---------------------------------------------------- |
| **Dagat 90**   | `#042E29` | `bg-d90`                | Darkest accents, text on light teal                   |
| **Dagat 80**   | `#08574D` | `bg-d80`                | Hero sections, dark headers, dark mode                |
| **Dagat 70**   | `#0D8073` | `hover:bg-dagat-dark`   | Hover states for primary actions                      |
| **Dagat 60** ★ | `#12A898` | `bg-dagat / bg-d60`     | **Primary Brand Color** - Verified badges, active nav |
| **Dagat 50**   | `#22BFB0` | `bg-d50`                | Active statuses, hover outlines                       |
| **Dagat 30**   | `#6DD4C9` | `bg-d30`                | Subtle highlights, soft outlines                      |
| **Dagat 10**   | `#C4EDE9` | `bg-d10`                | Light backgrounds, selected items                     |
| **Dagat 5**    | `#EBF9F7` | `bg-d5`                 | Card backgrounds, containers                          |

### 2. Action Colors (Apoy / Fire)

Used **exclusively for conversion calls to action** (CTAs). Symbolizes action, heat, and quick service. Do NOT use Dagat for primary action buttons.

| Token           | Hex Code  | Tailwind / CSS Variable | Usage                                                   |
| :-------------- | :-------- | :---------------------- | :------------------------------------------------------ |
| **Apoy 60**     | `#E54D0D` | `hover:bg-apoy-dark`    | Hover states for primary CTAs                           |
| **Apoy 50** ★★★ | `#FF5F1F` | `bg-apoy / bg-a50`      | **ALL CONVERSION CTAs** (Book Now, Post Job, Pay, Send) |
| **Apoy 30**     | `#FFAA82` | `bg-a30`                | Light emphasis, tags for high-priority items            |
| **Apoy 10**     | `#FFE8DC` | `bg-a10`                | Urgent job post backgrounds, urgent notices             |

### 3. Reward & Wallet Colors (Araw / Sun)

Symbolizes money, rewards, premium status, and positive feedback.

| Token       | Hex Code  | Tailwind / CSS Variable | Usage                                                       |
| :---------- | :-------- | :---------------------- | :---------------------------------------------------------- |
| **Araw 60** | `#C88600` | `bg-g60`                | Hover states for gold elements                              |
| **Araw 50** | `#F0A500` | `bg-araw / bg-g50`      | Earnings balance, credit tracker, promoted/super star badge |
| **Araw 10** | `#FEF4E0` | `bg-g10`                | Promoted/Premium card backgrounds                           |

### 4. System Status Colors

| Token                   | Hex Code  | Tailwind / CSS Variable | Usage                                                |
| :---------------------- | :-------- | :---------------------- | :--------------------------------------------------- |
| **Success (Pos)**       | `#16A057` | `bg-pos / text-pos`     | Payment received, job completed, success alerts      |
| **Success BG (Pos BG)** | `#E3F6ED` | `bg-pos-bg`             | Success notice banners                               |
| **Error/Urgent (Neg)**  | `#D93025` | `bg-neg / text-neg`     | Errors, deletions, SOS/Emergency tags, expired codes |
| **Error BG (Neg BG)**   | `#FCECEA` | `bg-neg-bg`             | Error/Critical message backgrounds                   |

### 5. Neutral Colors (Warm Earth Tone - Lupa)

We avoid clinical greys. The neutrals use warm, earthy undertones to feel friendly and human.

| Token       | Hex Code  | Tailwind / CSS Variable | Usage                                           |
| :---------- | :-------- | :---------------------- | :---------------------------------------------- |
| **Lupa BG** | `#F5F2EE` | `bg-bg`                 | Main application page background                |
| **White**   | `#FFFFFF` | `bg-wh`                 | Card tiles, sheet modals, inputs                |
| **Ink 0**   | `#1A1209` | `text-i0`               | Primary headings, title text (90% contrast)     |
| **Ink 1**   | `#36291A` | `text-i1`               | Secondary headings, subtitle text               |
| **Ink 2**   | `#7A6E63` | `text-i2`               | Body copy, descriptions, details                |
| **Ink 3**   | `#B5AFA8` | `text-i3`               | Placeholders, disabled states, borders (subtle) |
| **Line**    | `#E2DDD8` | `border-line`           | Card borders, horizontal lines                  |

---

## ✍️ Typography System

HireHero utilizes a strictly defined dual-font system optimized for mobile readability and local language scanning.

### Font Families

1. **Bricolage Grotesque** (`font-brand`): Expressive, friendly Filipino-first font. Used for all headings, hero text, rates/prices, card titles, and numbers.
2. **Figtree** (`font-body`): Highly readable, compact sans-serif. Used for body text, chat messages, input values, button labels, and secondary tags.

### Typography Hierarchy

```
Display Large (Hero Title)  -> 32px (Bricolage Grotesque, Extrabold)
Display Small (Section)      -> 24px (Bricolage Grotesque, Bold)
Heading (Card Titles)        -> 20px (Bricolage Grotesque, Semibold)
Subheading                   -> 16px (Bricolage Grotesque, Semibold)
Body Large                   -> 16px (Figtree, Regular)
Body Regular (Base)          -> 14px (Figtree, Regular)
Body Small (Labels, Badges)  -> 12px (Figtree, Bold)
Button Large/Regular         -> 14px (Figtree, Semibold)
```

---

## 📦 Corner Radius & Elevation (Shadows)

### Corner Radius

- **Pill / Circle** (`rounded-full`): Avatar frames, chip/pill badges, primary toggle items.
- **Card Radius** (`rounded-card` / `28px`): Main Tinder-style cards, dashboard item cards.
- **Modal Radius** (`rounded-modal` / `20px`): Full screen overlay wrappers, bottom sheets.
- **Input/Button Radius** (`rounded-2xl` / `16px`): Text input fields, primary CTAs.
- **Micro Radius** (`rounded-xl` / `12px`): Small badges, portfolio thumbnail previews.

### Elevation (Shadows)

- **Card Shadow**: `0 12px 40px rgba(8, 87, 77, 0.16), 0 2px 8px rgba(0, 0, 0, 0.08)` (provides depth for floating swipe cards)
- **Button Shadow (Dagat)**: `0 6px 22px rgba(12, 168, 152, 0.4)` (gives primary Dagat actions weight)
- **Button Shadow (Apoy)**: `0 6px 20px rgba(255, 95, 31, 0.4)` (drives visual conversion)
- **Premium Shadow**: `0 8px 32px rgba(8, 87, 77, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)` (for subtle card styling)

---

## 🔒 Privacy & Overlay Rules

### Opaque Backgrounds

**CRITICAL:** All dropdown menus, bottom sheets, overlay options, and modal components **MUST** use a solid, opaque background (e.g. `bg-wh`) and be accompanied by a backdrop scrim (`bg-black/50` or `bg-black/60`). This ensures maximum WCAG readability over complex, scrolling background lists.

### Privacy Blur (Locked Content)

Use `.privacy-locked` (CSS blur 7px, opacity 0.6) for locked details like client/worker phone numbers, exact street address (before booking), and bank accounts.

- _Never blur:_ Star ratings, review reviews, hourly rates, skills, or general distances (e.g. "2.5km away").

---

## ♿ Accessibility Checklist (WCAG AA)

- [ ] **Contrast**: Ensure white text is used for colored background actions (e.g., White on `bg-apoy`, White on `bg-dagat`).
- [ ] **Touch Targets**: All interactive elements (toggles, buttons, inputs) must be at least **44px × 44px** in size to accommodate tap gestures on cheap mobile devices.
- [ ] **No Emojis in Chrome**: Do not use emojis in system actions, headers, or nav items. Use Lucide React icons instead. Emojis are reserved for user-generated content only.
- [ ] **Inputs Zoom**: Ensure all text inputs, textareas, and select elements use a minimum font size of **16px** to prevent automated page zooming on iOS Safari devices.
- [ ] **Aria-Labels**: Provide descriptive labels for icon-only buttons (e.g. `aria-label="Propose Rate"` for the negotiate widget).
