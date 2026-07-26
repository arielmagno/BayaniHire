# HireHero — brand & frontend toolkit

Single reference for colour, type, surface, component and motion decisions.
The visual catalogue is `HireHero Design Toolkit.dc.html`; this file is the
text contract for implementers.

## Install
1. `brand/tokens.css` → `src/styles/tokens.css`, import it after `tailwindcss`
   in `src/index.css` and delete the duplicated `@theme` block there.
2. `brand/Logo.tsx` → `src/components/ui/Logo.tsx`.
3. `brand/*.svg` → `public/brand/`; `favicon.svg` → `public/`.
4. Delete `public/brand/hirehero-mark*.png`.

## The three brand colours are not interchangeable
| Family | Means | Use for | Never |
|---|---|---|---|
| Dagat (d) | trust, identity, the platform | primary interactive, verification, nav active state, links | a CTA that converts |
| Apoy (a) | urgency, conversion | the ONE primary CTA per screen, unread/urgent counts, post button | body copy, large fills, more than one CTA |
| Araw (g) | value, reward | wallet, earnings, premium, credits | status, ordinary emphasis |
| pos / neg | outcome | success + destructive states only | decoration |

One Apoy CTA per screen. If a screen has two, one is not primary.

## Screen presence
Each screen declares `data-presence` on its root. This is what makes brand
presence *distinct per screen* instead of uniform grey.

| Presence | Canvas | Accent | Screens |
|---|---|---|---|
| `immersive` | d90 | a40 | Splash, Onboarding, CardStack (Para Sa Iyo), Trabaho Tracker, EmptyState, ScreenSkeleton |
| `operational` | bg | a50 | Home, Matches, All Jobs, Komunidad grid, Settings, Applications |
| `focused` | wh | a50 | Post a job, Skill offering wizard, Profile edit, Job detail, modals |
| `value` | g10 | g50 | Earnings, Wallet, Upgrade, Pricing |
| `trust` | d5 | d60 | QR check-in, Verification, Payment confirmation |

Inside a presence, use `var(--presence-surface)` for cards, `var(--presence-ink-muted)`
for supporting copy, and `var(--presence-accent)` for the primary action. Do not
hardcode `bg-white` on an immersive screen — it will not adapt.

Header pairing: `immersive` → `<BrandScreenHeader dark />`; every other presence → light header.

## Type
- `font-brand` (Bricolage Grotesque) 600/700/800 — headings, prices, KPI values, wordmark. Tight tracking: `-0.04em` at display sizes, `-0.02em` at 20px.
- `font-body` (Figtree) 400/500/600/700 — everything else. 14px base, 1.65 line-height.
- Scale: 34/26/20/17/15/14/12/9.5px. Never smaller than 9.5px, and only for nav labels and micro-badges.
- Inputs are 16px — non-negotiable, prevents iOS zoom.

## Surface
- Radius: cards + sheets 28px, modals + toasts 20px, controls 12px, lg buttons 16px, badges/pills full.
- Cards: `bg-white rounded-[28px]` + `shadow-sm border border-line` (default), `premium-shadow` (elevated), or `border-2 border-line` (outlined). Never border-2 + heavy shadow together.
- Hairlines are `--color-line`, not black at low opacity.

## Motion
- Tap: `active:scale-[0.98]`, 150ms. Framer `whileTap={{ scale: 0.97 }}` on buttons, `0.93` on nav tabs.
- Sheets: 320ms `--ease-brand`. Fades: 300ms ease.
- Spring for layout: `stiffness: 400–500, damping: 20–35`.
- Never animate width/height/padding on state change.

## Accessibility floor
- 44px minimum touch target (`.v2-ui button` enforces it).
- Focus ring: `ring-2 ring-d60 ring-offset-2`.
- Colour never carries meaning alone — always icon + text.
- a50 on white and d60 on white both pass AA for text. d50, d30, g30 and i3 do **not** — decorative only.
