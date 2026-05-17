# Milestone 0 — Scope, workflow map, decisions

This document locks **Milestone 0** outcomes: what we are aligning on before larger revamp work, how screens connect, and open product decisions.

## 1. Recommended scope defaults (until you override)

| Topic | Recommendation | Notes |
|--------|----------------|--------|
| Brand tokens | **Keep current V2 theme** (`index.css` Dagat/Apoy/Araw + Figtree) for now | Full swap to DesignRevamp brick/gold/trust is **Milestone 2+**; avoids re-skinning twice. |
| Credits field | **Keep `kbCreditBalance`** | `firestore.rules` requires it and initial create `== 500`; rename to `bhCreditBalance` needs a **rules + migration** release. |
| Initial credits amount | **Defer** changing 500 → 20 until rules and all writers agree | Prompt targets ₱20; rules today encode 500 on create. |
| Client Gemini key | **Remove from Vite `define`** when server-side or secret path exists | Called out in design prompt Part 4. |

## 2. Screen / workflow map (auth → main app)

```
Guest / signed-out
  → OnboardingCarousel (optional) → App (guest) — card-stack home after splash skip

Signed-in
  → load profile
  → RoleSelectionScreen if !accountType
  → ProfileSetupWizard if !isProfileComplete && !profileSetupDeferred
  → App (authenticated) — card-stack is primary “home” after SplashScreen continue
```

**Home (authenticated):** `card-stack` (swipe) via bottom nav **Tahanan**; **Mapa** → `grid-map`; **Mag-Post** / **Profile** per tab handlers in `App.tsx`.

**Book worker (micro-flow):**

```
worker-detail → booking (BookingScreen)
  Step 1: date (horizontal) + time + duration
  Step 2: description + location
  Step 3: summary → confirm → qr-checkin (current app behavior)
```

Back from header: step 2→1, step 3→2, step 1→ worker-detail. Summary rows can **Edit** to jump to step 1 or 2.

## 3. Profile skip behavior (implemented)

- **`profileSetupDeferred`** on `UserProfile`: user chose “continue to app” without finishing the wizard.
- **`isProfileComplete`**: returns `true` if `profileSetupDeferred === true` **or** full validation passes.
- Completing the wizard clears the flag (`profileSetupDeferred: false`).

## 4. Inventory: `kbCreditBalance` (for later milestone)

Used in: `firestore.rules`, `userAPI.createUserProfile`, `referralAPI`, `AppContext.tsx`, security docs. Any change is a **coordinated** release.

## 5. Open questions (need your decisions)

See the latest implementation conversation: brand fork, credits/rename, and deferred-profile UX banners in-app.
