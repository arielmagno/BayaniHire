# HireHero brand assets — Kapít

Drop-in replacement for the stock-clipart handshake mark.

## Install
1. Copy `Logo.tsx` over `src/components/ui/Logo.tsx`.
2. Copy the `*.svg` files into `public/brand/`.
3. Replace `public/favicon.svg` with `favicon.svg` (it no longer wraps a PNG).
4. Regenerate raster PWA icons from `hirehero-icon-ios.svg` (192, 512) and
   `hirehero-icon-maskable.svg` (512 maskable) into `public/`.
5. Delete `public/brand/hirehero-mark*.png` and the `HIREHERO_MARK_SRC` export.
6. Keep `hirehero-lockup-official-hd.png` in this brand kit folder as the
   high-resolution lockup reference only — never ship it as application chrome.
   Runtime UI must use `Logo` / `LogoBadge` or the SVG set.

## API changes
`LogoBadge` now takes `variant: 'color' | 'white' | 'reverse' | 'mono' | 'mono-white'`
(was `'dark' | 'light' | 'fire'`, all of which rendered the same PNG). Existing
`<LogoBadge size={n} />` calls keep working — `color` is the default.
`Logo` gains `variant="mono"`. Call sites in `BrandScreenHeader`, `SplashScreen`,
`OnboardingCarousel`, `HomeDashboard`, `GridMapView.v2`, `PricingPage`,
`GlobalLoader` need no edits.

## Colour
| Role | Token | Hex |
|---|---|---|
| Left stem (worker) | d60 | #0D8073 |
| Right stem (client) | a50 | #E54D0D |
| Left stem on dark | wh | #FFFFFF |
| Right stem on dark | a40 | #FF7A45 |

Mono variants add a 3px weave gap where the lower crossbar passes over the
upper one — without it the grip disappears in one colour.
