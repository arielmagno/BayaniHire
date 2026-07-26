# HireHero — brand & frontend toolkit

**Canonical contract — July 2026 Kapít system.**  
Visual catalogue: `brand/HireHero Design System Jul 2026/HireHero Design Toolkit.dc.html`  
Brand kit: `brand/HireHero Design System Jul 2026/HireHero Brand Kit.dc.html`  
Text contract: `brand/HireHero Design System Jul 2026/brand/BRAND.md` (mirrored below)

This document **overrides** all earlier HireHero / BayaniHire design guidance.

## Install / runtime sources
1. Tokens: [`src/styles/tokens.css`](../../src/styles/tokens.css) — imported after `tailwindcss` in [`src/index.css`](../../src/index.css). Do not duplicate `@theme` elsewhere.
2. Logo: [`src/components/ui/Logo.tsx`](../../src/components/ui/Logo.tsx) (`Logo`, `LogoBadge`).
3. SVG assets: [`public/brand/`](../../public/brand/) + [`public/favicon.svg`](../../public/favicon.svg).
4. HD lockup reference (not for app chrome): `brand/HireHero Design System Jul 2026/brand/hirehero-lockup-official-hd.png`.
5. Enforcement: `.cursor/rules/hirehero-brand-system.mdc` + `npm run lint:brand`.

## Colour families (not interchangeable)
| Family | Means | Use for | Never |
|---|---|---|---|
| **Dagat (d)** | trust, identity, platform | primary interactive, verification, nav active, links | converting CTAs |
| **Apoy (a)** | urgency, conversion | **one** primary CTA per screen, unread/urgent, Mag-Post | body copy, large fills, second CTA |
| **Araw (g)** | value, reward | wallet, earnings, premium, credits | status, ordinary emphasis |
| **pos / neg** | outcome | success + destructive only | decoration |

Primary interactive: `d60` `#0D8073`. Primary CTA: `a50` `#E54D0D`. Immersive shell: `d90` `#042E29`.

## Kapít mark
- Interlocking H: left stem **worker** (`d60`), right stem **client** (`a50`).
- On dark: left `wh`, right `a40`.
- Wordmark: Bricolage — `Hire` in `d90` / `wh`, `Hero` in `a50` / `a40`.
- Use only `Logo` / `LogoBadge` or approved SVGs in `public/brand/`. No handshake PNG, no redrawn marks, no raster chrome.

## Screen presence
Every **screen root** declares exactly one `data-presence`. Screens own presence — do not set it on the App route wrapper, BottomNav, or nested tabs/sidebars inside an already-present screen. Full-screen overlays (drawers, modals, load/error shells) may declare their own.

| Presence | Canvas | Accent | Screens |
|---|---|---|---|
| `immersive` | d90 | a40 | Splash, Onboarding, CardStack (Para Sa Iyo), Trabaho Tracker, EmptyState, immersive skeletons |
| `operational` | bg | a50 | Home, Matches, All Jobs, Komunidad, Settings, Applications, discovery, invitations, past jobs |
| `focused` | wh / task canvas | a50 | Post a job, wizards, profile edit, job/chat detail, modals |
| `value` | g10 | g50 | Earnings, Wallet, Upgrade, Pricing |
| `trust` | d5 | d60 | QR check-in, Verification, Payment confirmation |

**CTA:** One Apoy conversion CTA per screen. BottomNav Mag-Post is the shared global Apoy for operational nav screens — avoid a second Apoy on those views.

Use `var(--presence-surface)`, `var(--presence-ink-muted)`, `var(--presence-accent)`.  
Header: `immersive` → `<BrandScreenHeader dark />`; otherwise light.

## Type
- `font-brand` (Bricolage Grotesque) 600/700/800 — headings, prices, KPIs, wordmark. Tracking `-0.04em` display / `-0.02em` at 20px.
- `font-body` (Figtree) 400/500/600/700 — everything else. Base 14px / 1.65.
- Scale: 34 / 26 / 20 / 17 / 15 / 14 / 12 / 9.5px. Floor 9.5px (nav + micro-badges only).
- Inputs **16px** minimum (iOS zoom).

## Surface
- Radius: cards/sheets **28px**, modals/toasts **20px**, controls **12px**, lg buttons **16px**, badges **full**.
- Cards: `bg-wh rounded-[28px]` + `shadow-sm border border-line` (default), `premium-shadow` (elevated), or `border-2 border-line` (outlined). Never border-2 + heavy shadow.
- Hairlines: `--color-line` only.

## Components (library contract)
| Primitive | Rules |
|---|---|
| `Button` | `primary`=Apoy, `secondary`=Dagat, plus outline/ghost/soft/danger. Sizes 44/48/56. `border-2` on all variants. Tap 0.97 @ 150ms. |
| `Input` | label i1, 56px height, `border-2 border-line`, focus ring d60, 16px value. |
| `Card` / `Badge` | 28px cards; pill badges with semantic variants. |
| `Logo` / `BrandScreenHeader` | Required brand signature on screen chrome. |
| `EmptyPanel` / `ErrorPanel` | Shared empty-list and load-failure panels (`src/components/ui/`). Prefer these over one-off dashed boxes. Tone: `operational` (default), `value`, or `immersive`. Error panels use Dagat Retry + optional ghost Back — keep Apoy for the screen’s real conversion CTA. |
| Lucide icons | Consistent stroke; never emoji in system chrome. |

## Motion
- Source of truth: `src/lib/motion.ts` + `tokens.css` (`--dur-tap` 150ms, `--dur-ui` 200ms, `--dur-sheet` 320ms, `--ease-brand`).
- Tap: `active:scale-[0.98]`, 150ms. Buttons `whileTap` 0.97 (`tapScale`); nav tabs 0.93 (`navTapScale`).
- Sheets/drawers: `SHEET_TRANSITION` / `SPRING_SOFT` (320ms or spring 400/28).
- Screen fades: `screenFade` (200ms). Section entrances: `fadeUp` / `fadeIn` (~300ms).
- Transform/opacity only. App wraps UI in `MotionConfig reducedMotion="user"`. CSS also short-circuits transitions under `prefers-reduced-motion`.

## Accessibility
- 44px minimum touch targets.
- Focus: `ring-2 ring-d60 ring-offset-2`.
- Colour never sole status carrier — icon + text.
- AA contrast for interactive text; d50/d30/g30/i3 decorative only.
- Opaque `bg-wh` overlays over dark scrim. Privacy-lock exact address/phone until consent.

## Governance
- Shared UI primitives update before screens. Screens compose; they do not redefine button/card/badge/type/logo.
- No raw hex, generic Tailwind palettes, unapproved gradients, or new tokens without updating this file + `tokens.css` + the HTML toolkit.
- Screens own `data-presence` (not App shell / BottomNav / nested tabs). Full-screen overlays may declare their own.
- Delete unused legacy only after zero imports and no active routes.
- Before merge: `npm run lint:brand` and the review checklist below.

## Review checklist
- [ ] Exactly one `data-presence` on the screen root
- [ ] Brand signature via `Logo`, `LogoBadge`, or `BrandScreenHeader` (or deliberate immersive mark)
- [ ] No raw hex / generic palette classes / emoji chrome / raster logos in UI
- [ ] One Apoy conversion CTA in the active view
- [ ] Headings/prices = Bricolage; body/controls = Figtree
- [ ] Cards 28 / modals 20 / controls 12 / lg buttons 16
- [ ] Loading, empty, and error states present and on-brand
