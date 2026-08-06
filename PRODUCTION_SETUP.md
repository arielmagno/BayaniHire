# HireHero / BayaniHire — Production Setup & Remaining Gates

_Companion to [PRE_LAUNCH_CHECKLIST.md](PRE_LAUNCH_CHECKLIST.md). That file is the
task/priority list; **this** file is the operational runbook: env vars, deploy steps, and
exactly what each remaining launch gate needs to go 🟢 in production._

- **Firebase project:** `bayanihire` · **Hosting:** https://bayanihire.web.app
- **Last updated:** 2026-08-03

## Gate status

| Gate | Area | Status | What's left to reach 🟢 |
|------|------|--------|--------------------------|
| G1 | Security perimeter | 🟢 | Done — rules+code deployed, contact PII migrated/verified. |
| G2 | Money loop end-to-end | 🔴 | PayMongo keys + webhook Function + escrow/dispute decision (P0-3/4/5). |
| G3 | Trust enforced & visible | 🟡 | Verification review queue, `identity-docs` admin read, trust badges (P0-6). |
| G4 | See failures in prod | 🟡 | Set `VITE_SENTRY_DSN`, add Sentry to Functions, uptime check (P0-7). |
| G5 | Fast signup + post | 🟡 | Phone/OTP **code done** — enable Phone provider in console; then <30s Pasabog, cash-first (P1-1 done / P1-2 / P1-4). |

---

## 1. Environment variables

Set these in the build/hosting environment (`.env.production`, CI secrets, or your host's
env). ⚠️ **Only `VITE_*` vars are exposed to the client bundle — never put secret keys
(PayMongo secret, service accounts) in a `VITE_` var.** Server secrets go in Cloud
Functions config / Secret Manager.

### Required for the remaining gates

| Variable | Gate | Purpose | Notes |
|----------|------|---------|-------|
| `VITE_SENTRY_DSN` | G4 | Enables client error monitoring | Without it, monitoring is inert (no-op). |
| `VITE_APP_VERSION` | G4 | Sentry release tag | e.g. inject git sha at build time. |
| `VITE_PAYMONGO_CLIENT_ENABLED` | G2 | `'true'` to allow client PayMongo calls | Keep `false` until keys + webhook are live. |
| `VITE_PAYMONGO_PUBLIC_KEY` | G2 | PayMongo **publishable** key | Public/publishable only — never the secret key. |

### Operational flags (already wired, safe defaults)

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_USE_FIREBASE_EMULATOR` | unset | `'true'` → dev connects to local emulators. **Fails loudly if the emulator is down (never falls back to prod).** Leave unset in prod. |
| `VITE_ENABLE_PASABOG_BROADCAST` | on | Set `'false'` to hide the emergency broadcast. |
| `VITE_UNIFIED_DUAL_ROLE_PROFILE_ENABLED` | on | Worker+Employer single account. |
| `VITE_SHOW_HOME_DEMO_SAMPLES` | off | Demo cards on Home — keep **off** in prod. |
| `VITE_FIRESTORE_DEBUG` | off | Verbose Firestore logging. |
| `VITE_FIREBASE_VAPID_KEY` | — | Web push key (needed for push delivery). |

> Demo/test-only flags — keep **unset/false** in prod: `VITE_DEMO_MODE`, `VITE_MATCH_DEMO_MODE`,
> `VITE_TEST_MODE_ENABLED`, `VITE_TEST_PROFILE_IDS`, `VITE_TEST_USER_IDS`,
> `VITE_USE_MOCK_GOOGLE_SIGNIN`, `VITE_USE_MOCK_PROFILES`.

---

## 2. Deploy runbook (repeatable)

Prereqs: `firebase login` as an owner of `bayanihire`; Node 20+; Java 21+ for local rules
tests. Install deps with legacy peer deps:

```bash
npm install --legacy-peer-deps
```

**Always verify before deploying:**

```bash
npm run test:unit          # vitest unit tests
npm run test:rules         # Firestore + Storage rules (boots emulators; needs Java 21)
npm run lint               # tsc --noEmit
```

**Deploy (order matters — rules & code together, then any data migration):**

```bash
# 1) Security rules  (note: storage has NO :rules subtarget — use --only storage)
firebase deploy --only firestore:rules --project bayanihire
firebase deploy --only storage        --project bayanihire

# 2) App code
npm run build                                        # runs verify (lint + brand) + vite build
firebase deploy --only hosting --project bayanihire

# 3) Cloud Functions (when changed)
firebase deploy --only functions --project bayanihire

# 4) Firestore indexes (when firestore.indexes.json changes)
firebase deploy --only firestore:indexes --project bayanihire
```

### Data migrations

Migrations use the Admin SDK + your Firebase ADC login. **Always `--dry-run` first.**

| Migration | Command | Status |
|-----------|---------|--------|
| Contact PII → private subdoc | `npm run migrate:contact` → `npm run migrate:contact:apply` | ✅ Applied 2026-08-03 (`53 clean`). Idempotent — safe to re-run. |
| Marketplace foundation (Phase 1) | `npm run migrate:marketplace` → `:apply` | Pre-existing — **verify status separately** before running. |

---

## 3. Completing each remaining gate

### G4 · Observability (P0-7) — closest to green

Client code is done ([monitoring.ts](src/lib/monitoring.ts), [analytics.ts](src/lib/analytics.ts),
funnel events, `updateUserCount`). To finish:

1. **Create a Sentry project**, copy its DSN, set `VITE_SENTRY_DSN` in the prod build env,
   rebuild + redeploy hosting. Verify an error shows up (throw a test error).
2. **Add Sentry to Cloud Functions:** `cd functions && npm i @sentry/node`, init at the top
   of [functions/src/index.ts](functions/src/index.ts) with `SENTRY_DSN` from Functions
   config (`firebase functions:config:set sentry.dsn=…` or Secret Manager), wrap handlers.
3. **Uptime check:** point UptimeRobot/Checkly at https://bayanihire.web.app and one
   Function URL; alert to email/Slack.
4. **(Optional) Real analytics dashboard:** wire `trackEvent` in
   [analytics.ts](src/lib/analytics.ts) to GA4/PostHog (single `forward` call).

### G2 · Money loop (P0-3/4/5) — biggest remaining block

> **Two distinct money loops:** (A) **platform revenue** = subscriptions + boosts via
> PayMongo (half-built — client makes intents, but the granting endpoints + webhook don't
> exist); (B) **job payments** = client pays worker directly (cash/GCash), tracked by
> peer-attestation in [bookingTransactionAPI.ts](src/lib/bookingTransactionAPI.ts) — no
> platform custody, no escrow. Finish A properly; polish B (dispute UI + rules test).
>
> ✅ **Already done (deployed 2026-08-03):** the "self-grant premium" hole is closed —
> clients can no longer write `premiumTier`/`boostedUntil`/subscription fields; the only
> client path to a tier is a **validated voucher redemption** (rules Option 5, `getAfter`).

1. **PayMongo account:** get publishable + secret keys. Set `VITE_PAYMONGO_PUBLIC_KEY` and
   `VITE_PAYMONGO_CLIENT_ENABLED=true`; keep the **secret** key server-side only.
2. **Webhook Function (P0-4) — ✅ BUILT ([functions/src/paymongoWebhook.ts](functions/src/paymongoWebhook.ts)), not yet deployed.**
   Signature-verified (`Paymongo-Signature` HMAC over raw body), **idempotent** (records each
   event in `paymentEvents/{id}`), and grants premium/boost **server-side** — validating the
   *paid amount* against the price table so a forged `metadata.tier` can't over-grant. To go live:
   ```bash
   firebase functions:secrets:set PAYMONGO_WEBHOOK_SECRET   # from PayMongo dashboard
   cd functions && npm run build && cd ..
   firebase deploy --only functions:paymongoWebhook --project bayanihire
   ```
   Then register the deployed URL
   (`https://asia-southeast1-bayanihire.cloudfunctions.net/paymongoWebhook`) as a webhook in
   the PayMongo dashboard (event: `payment.paid`).
3. **Client intent metadata (remaining):** the webhook grants from the payment intent's
   `metadata` — the client must create intents with `{ userId, productType: 'subscription'|'boost', tier? }`
   and the correct amount. Boosts already pass `{ userId, productType: 'boost' }`
   ([paymongo.ts](src/lib/payments/paymongo.ts)); **subscriptions still POST to a dead
   `/api/subscriptions/create`** — rewire `createSubscription` to create an intent with
   metadata (like `purchaseBoost`), or add that endpoint + an `/api/**` hosting rewrite.
4. **Job payments (loop B):** tighten `transactions`/`bookings` rules so a client can't forge
   `provider_confirmed`; add a rules test. Add the dispute UI (`disputePayment` exists, no surface).
5. **Escrow/dispute policy (P0-5):** for beta, cash/GCash-on-completion gated by QR/GPS
   check-in (no held funds). Document it in-app.
6. **End-to-end test with a real ₱:** charge → webhook grants tier → verify; test
   declined/cancelled/timeout; confirm idempotency (replay an event → no double grant).

### G3 · Trust enforced & visible (P0-6)

1. **Verification review queue:** stand up an admin/Function flow to approve IDs. Currently
   verification is **auto-approved client-side (P0-8, intentional stopgap)** — plan the move
   to server-side approval before widening past the first cohort.
2. **`identity-docs` admin read:** [storage.rules](storage.rules) currently lets **only the
   owner** read their ID — a reviewer/Function can't. Add an admin/Function read path when
   building server-side verification.
3. **Trust badges:** surface `✓ Verified · ★rating · #jobs` everywhere a stranger appears
   (cards, profile, chat header, booking confirm).

### G5 · Fast signup + post (P1-1/1-2/1-4)

1. **Phone/OTP auth (P1-1) — CODE DONE, needs one console step:**
   - Firebase console → **Authentication → Sign-in method → Phone → Enable**.
   - **Authorized domains** must include `bayanihire.web.app` and `localhost` (Auth →
     Settings → Authorized domains).
   - (Optional) Add test numbers under Phone → "Phone numbers for testing" to verify
     without spending SMS.
   - The client flow is live in [AuthModal.tsx](src/components/screens/AuthModal.tsx)
     ("Continue with phone") via [authPhone.ts](src/lib/authPhone.ts). Verified numbers are
     saved to the private contact subdoc. **Test on a real device after enabling.**
   - Native (Capacitor) apps: reCAPTCHA works in the webview; for silent verification later,
     wire Play Integrity (Android) / APNs (iOS).
2. **<30s Pasabog:** voice + AI autofill for the emergency broadcast; move fan-out
   server-side (currently client-side, `MAX_NOTIFY = 40`).
3. **Cash-first:** make cash-on-completion a clear first-class option so payments aren't a wall.

---

## 4. External services to provision

| Service | For | Status |
|---------|-----|--------|
| Sentry | Error monitoring (G4) | ⬜ create project, set DSN |
| PayMongo | Payments (G2) | ⬜ keys + webhook |
| Uptime monitor (UptimeRobot/Checkly) | G4 | ⬜ |
| Analytics (GA4/PostHog) | Funnel dashboard (G4) | ⬜ optional |
| Firebase Phone Auth | OTP signup (G5) | ⬜ **enable Phone provider + authorized domains** (client code done) |

---

## 5. CI/CD

The pipeline lives in [.github/workflows/](.github/workflows) and is documented in full in
[PRE_LAUNCH_CHECKLIST.md → Part B](PRE_LAUNCH_CHECKLIST.md#part-b--engineering-runbooks)
(R0 environments/secrets, R1 pipeline, R8 deploy, R9 rollback). Summary:

| Workflow | Trigger | Does |
|----------|---------|------|
| [ci.yml](.github/workflows/ci.yml) | PR + push to main | types, brand lint, unit, web build, release guard, Functions build, rules tests |
| [pr-preview.yml](.github/workflows/pr-preview.yml) | PR | throwaway hosting channel on staging |
| [deploy-staging.yml](.github/workflows/deploy-staging.yml) | push to main | rules → indexes → functions → hosting → smoke, on `bayanihire-staging` |
| [deploy-production.yml](.github/workflows/deploy-production.yml) | manual + approval | same on `bayanihire`, after re-verifying the exact ref |

Local equivalents of the two release guards: `npm run guard:bundle` (after a build) and
`npm run smoke:prod` / `npm run smoke:staging` (after a deploy).

⬜ **Blocking G6:** the `bayanihire-staging` project does not exist yet and the six repo
secrets are unset — see checklist R0.
