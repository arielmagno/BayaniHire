
# HireHero / BayaniHire — Pre-Launch Checklist & Plan

_Last updated: 2026-08-05 · Branch: `feat/hanap-ia-rewire`_
_Operational companion: [PRODUCTION_SETUP.md](PRODUCTION_SETUP.md) (env var reference)._

## Verdict

The app is **~80% ready for a geo-fenced closed beta**, not an open national launch.
The marketplace core (post → discover → match → chat → book → check-in → review) is
real and Firestore-backed. The gaps are concentrated in **money, trust verification,
observability, and phone-first onboarding** — exactly the areas that are fatal for the
target user (a minimum-wage earner transacting with a stranger in an emergency).

**Launch model:** ship to **one city/barangay, invite-only, capped at ~1,000 users**
(the app already gates monetization on this threshold). Validate the money + trust loop
with real pesos before widening.

### How to read this document

| Part | Section | Who it's for |
| ---- | ------- | ------------ |
| A | Launch Gates → P0 / P1 / P2 / P3 | Anyone asking "are we ready?" |
| B | [Engineering runbooks](#part-b--engineering-runbooks) (R0–R12) | The dev actually doing the work — copy-paste commands |

If you are a junior dev picking up a blocker: find its ID (e.g. `P0-4`) in Part A for
context, then jump to its runbook in Part B for the exact steps. **Never improvise a
production step — if the runbook is wrong, fix the runbook in the same PR.**

---

## Launch Gates (must all be GREEN to open the beta)

| Gate | Area                        | Status | Blocking items                                                                |
| ---- | --------------------------- | ------ | ----------------------------------------------------------------------------- |
| G1 | Security perimeter verified | 🟢 | ~~P0-2~~ ✅ · ~~P0-1~~ ✅ — rules+code deployed to prod; contact migration verified clean |
| G2 | Money loop works end-to-end | 🔴 | P0-3, P0-4 (self-grant hole ✅ closed; webhook+endpoints left), P0-5 |
| G3 | Trust is enforced & visible | 🟡 | P0-6 (reviewer read ✅ + admin queue ✅; decide unverified limits + seed admins), P1-3 (P0-8 deferred) |
| G4 | We can see failures in prod | 🟡 | P0-7 client + **Functions** SDK code done — **set `VITE_SENTRY_DSN` + `SENTRY_DSN`** + uptime |
| G5 | Target user can sign up & post fast | 🟡 | P1-1 code done — **enable Phone provider in console** · P1-2, P1-4 |
| G6 | We can ship & un-ship safely | 🟡 | Pipeline + guards shipped ([R1](#r1--cicd-pipeline--what-runs-when)) — **create the staging project + add 6 repo secrets** ([R0](#r0--environments--access-one-time-setup)) |

> **G1 is 🟢 (2026-08-03):** new `firestore.rules` + `storage.rules` deployed to `bayanihire`,
> new app code deployed to hosting, and `migrate:contact` verified prod is clean
> (`scanned=53 migrated=0 clean=53` — all contact PII already lives in the owner-only
> `/users/{uid}/private/contact` subdoc, nothing leaked on public docs).

---

## P0 — Launch Blockers (safety & money)

These gate any real transaction. Do not open the beta until all are done.

### Status refresh — 2026-08-05

Re-audited every blocker against the code on `feat/hanap-ia-rewire`, then closed the
three code-doable items. **All 58 rules tests pass** (`npm run test:rules`: 46 firestore +
12 storage). What's left on the blockers is now **external config only** — live keys,
Firebase/PayMongo console, deploy.

| #    | Blocker                          | Status | The one thing left                                                                 |
| ---- | -------------------------------- | ------ | --------------------------------------------------------------------------------- |
| P0-1 | Firestore/Storage rules audit    | 🟢 Done | —                                                                                 |
| P0-2 | Emulator never hits prod         | 🟢 Done | —                                                                                 |
| P0-3 | PayMongo end-to-end              | 🔴 Wired, disabled | Live keys in a staging project + one real ₱ txn incl. failure paths (needs a PayMongo account) |
| P0-4 | Payment webhook (server truth)   | 🟡 Built + rules tested | Deploy fn + register URL + set `PAYMONGO_WEBHOOK_SECRET` + keyed replay test (`provider_confirmed` forgery now ✅ rule-tested) |
| P0-5 | Escrow / dispute policy          | 🟢 Beta-ready | Option A shipped + documented in-app; disputes file a report and **surface in the admin queue** |
| P0-6 | Verification gating              | 🟡 Admin queue ✅ built | Decide unverified-user limits in beta · seed real `admins/{uid}` · (optional) flip P0-8 to server-only approval |
| P0-7 | Error tracking + analytics       | 🟡 Client + Functions code done | Set `VITE_SENTRY_DSN` + `SENTRY_DSN` (Functions) · `npm i @sentry/node` in functions/ at deploy · uptime check |
| P0-8 | Server-side ID approval          | ⏳ Deferred | (post first cohort) remove rules Option 3b + move approval server-side |

> **Closed 2026-08-05 (⌨️ code items, all tested):**
> - **P0-4** — bookings + transactions already restrict payment confirmation by role
>   (client → `requested/paid/disputed`; provider → `provider_confirmed`). Added rules
>   tests locking it in: a client **cannot** forge `provider_confirmed`; the worker/
>   freelancer can. ([tests/firestore.rules.test.ts](tests/firestore.rules.test.ts))
> - **P0-6** — [storage.rules](storage.rules) `identity-docs` now grants **read to admins**
>   (`firestore.exists(admins/{uid})`, same source as `isAdmin()`); owner keeps write. New
>   storage test: an admin reviewer can read a user's ID. Reviewers/Functions can now
>   actually verify. (Admin review-queue UI still to build.)
> - **P0-7** — [functions/src/monitoring.ts](functions/src/monitoring.ts): DSN-gated Sentry
>   for Cloud Functions, lazily loaded (build stays green without the package). Wired into
>   the webhook + waitlist-admin error paths; `@sentry/node` added to
>   [functions/package.json](functions/package.json). Inert until `SENTRY_DSN` is set.
>
> **Also shipped 2026-08-05 — the delivery pipeline itself (G6):** consolidated
> [CI](.github/workflows/ci.yml), [PR previews](.github/workflows/pr-preview.yml),
> [staging auto-deploy](.github/workflows/deploy-staging.yml), gated
> [production deploy](.github/workflows/deploy-production.yml), a release guard
> ([check-bundle-flags.mjs](scripts/check-bundle-flags.mjs)) and a post-deploy smoke test
> ([smoke-check.mjs](scripts/smoke-check.mjs)). The smoke test immediately found a real
> prod bug: `index.html` was served with `max-age=3600` because the `firebase.json` header
> rule targeted `/index.html` while the SPA rewrite serves it at `/` and every deep route —
> users could be pinned to a stale bundle for an hour. Fixed in
> [firebase.json](firebase.json) (no-cache on `**`, long-cache kept for `/assets/**` +
> media). **Ships with the next hosting deploy.**

### P0-1 · Audit & test the Firestore security rules — 🟡 SCAFFOLDED

- **State:** [firestore.rules](firestore.rules) is comprehensive (1,361 lines, default-deny
  global net, ~40 collections with field validation). `firebase.json` deploys it
  correctly (not the 107-line [DRAFT_firestore.rules](DRAFT_firestore.rules)).
- **Done (2026-08-03):**
  - [x] Test harness added: `vitest` + `@firebase/rules-unit-testing`, run via
        **`npm run test:rules`** (wraps `firebase emulators:exec --only firestore`).
        Requires **Java 21+** (script defaults `JAVA_HOME` to `openjdk@21`).
  - [x] 30 rules tests in [tests/firestore.rules.test.ts](tests/firestore.rules.test.ts)
        covering `users`, `bookings`, `transactions`, `conversations`, `messages`,
        `verificationDocuments`, `vouchers`, `reports`, `reputationMetrics`, `reviews`.
        **All 30 pass.** Confirmed the boundary holds: a third party cannot read/modify
        another user's booking/transaction/conversation/verification doc; vouchers can't
        be enumerated, tier-tampered, or self-created; reviews are immutable; reputation
        is admin-only; transactions/bookings are non-deletable.
- **Findings the tests surfaced:**
  - [x] **FINDING #1 — PII world-readable — ✅ FIXED (2026-08-03).** Contact PII
        (`email`/`phone`) moved off the public `/users` doc into
        **`/users/{uid}/private/contact`**, readable only by owner, admin, or a **matched
        counterparty** (preserves "contact after match"). Rules now forbid contact keys on
        the public doc. Changes: [firestore.rules](firestore.rules) (new subcollection +
        create/update guards), [userAPI.ts](src/lib/userAPI.ts)
        (`getPrivateContact`/`savePrivateContact`, routed writes),
        [UnifiedProfile.tsx](src/components/screens/UnifiedProfile.tsx) +
        [EditProfileModal.tsx](src/components/screens/EditProfileModal.tsx) (subdoc reads).
        Guard tests flipped to `assertFails` + subdoc tests added.
        **Deploy step:** run `npm run migrate:contact:apply` against prod AFTER deploying
        the new rules + code (moves & deletes leaked fields from existing docs).
  - [~] **FINDING #2 — client-side self-approval of ID verification — INTENTIONALLY LEFT
    ON as a stopgap.** [firestore.rules Option 3b](firestore.rules#L146) still lets a
    user auto-approve their own `verificationTier` 2–4 so onboarding isn't blocked on
    manual review. Test reframed to assert this on purpose. **See new item P0-8.**
- **Audit cleanup — ✅ DONE (2026-08-03):**
  - [x] Removed the stale 107-line `DRAFT_firestore.rules` (was not deployed; footgun).
  - [x] Added [storage.rules tests](tests/storage.rules.test.ts): `identity-docs` are
        owner-only read; profile photos public-read/owner-write; booking photos
        signed-in-read; catch-all denied. (11 storage + 36 firestore = **47 rules tests**.)
  - [x] Wired CI: now consolidated into [.github/workflows/ci.yml](.github/workflows/ci.yml),
        which provisions **Java 21** + Firebase CLI and runs `test:unit` + `test:rules` on
        push/PR (see [R1](#r1--cicd-pipeline--what-runs-when)).
- **⚠️ New gap found during storage audit → tracked in P0-6/P0-8:**
  [storage.rules](storage.rules) `identity-docs/{uid}/**` is readable **only by the owner** —
  there is **no admin/Function read path**, so a reviewer (or Cloud Function) cannot read the
  ID image to verify it. Fix alongside server-side verification.
- **Deployed to prod (2026-08-03):**
  - [x] `firebase deploy --only firestore:rules` + `--only storage` → `bayanihire`.
  - [x] `npm run build` + `firebase deploy --only hosting` → https://bayanihire.web.app.
  - [x] `npm run migrate:contact` (dry-run) then `:apply` → `scanned=53 migrated=0 clean=53`;
        verified all 53 public docs carry no PII and contact lives in `private/contact`.
- **Acceptance:** rules suite passes in CI (done); finding #1 fixed + deployed + verified;
  finding #2 tracked as P0-8. ✅ **G1 GREEN.**
- **Effort:** done.

### P0-2 · Make the emulator NEVER silently hit production — ✅ DONE (2026-08-03)

- **Was:** if `VITE_USE_FIREBASE_EMULATOR=true` but the emulator was unreachable, the app
  silently fell back to the production project — a data-contamination hazard.
- **Done:**
  - [x] [src/lib/firebase.ts](src/lib/firebase.ts) now **throws `EmulatorUnreachableError`**
        (blocks boot) instead of warning + using prod.
  - [x] [src/main.tsx](src/main.tsx) catches it and renders a loud full-screen dev error
        (never falls through to the app on prod data).
  - [x] Visible "🔧 FIREBASE EMULATOR" banner injected when the emulator IS connected.
  - Prod builds are unaffected (the emulator path is `import.meta.env.DEV`-guarded).
- **Acceptance:** starting with the flag on and emulator off shows a hard error screen,
  not a prod connection. ✅ (tsc clean; guarded to dev.)
- **Effort:** 0.5 day.

### P0-3 · Enable + verify PayMongo end-to-end

> 📘 **Step-by-step:** [R2 · PayMongo account, keys & test transaction](#r2--p0-3-runbook--paymongo-account-keys--first-real-transaction)

- **State:** [src/lib/payments/paymongo.ts](src/lib/payments/paymongo.ts) is wired
  (GCash/Maya/GrabPay/card) but disabled via `VITE_PAYMONGO_CLIENT_ENABLED=false`.
- **Do:**
  - [ ] Configure live keys; enable the flag in a staging project.
  - [ ] Run one real transaction: charge → booking created → status transitions →
        earnings recorded ([src/lib/earningsAPI.ts](src/lib/earningsAPI.ts)).
  - [ ] Test failure paths: declined card, cancelled GCash redirect, timeout.
  - [ ] Verify [FEATURE_FLAGS.PAYMENTS_ENABLED](src/lib/featureFlags.ts) resolves correctly
        for the beta cohort.
- **Acceptance:** a real ₱ moves through the full loop and lands in earnings; every failure
  path leaves the booking in a coherent state.
- **Effort:** 3–4 days.

### P0-4 · Add the PayMongo webhook (server-side truth for payments)

> 📘 **Step-by-step:** [R3 · Deploy, register & replay-test the webhook](#r3--p0-4-runbook--deploy-register-and-replay-test-the-webhook)

- **Gap:** Cloud Functions ([functions/src/index.ts](functions/src/index.ts)) only handle
  booking notifications + waitlist admin. **No payment webhook.** Also, the PayMongo revenue
  path is only half-built: `createSubscription`/`purchaseBoost`
  ([paymongo.ts](src/lib/payments/paymongo.ts)) POST to `/api/subscriptions/create` and
  `/api/boosts/activate` — **endpoints that don't exist**.
- **Done (2026-08-03) — closed the "self-grant premium" hole (deployed):**
  - [x] [firestore.rules](firestore.rules) now forbids clients from writing `premiumTier`,
        `premiumUntil`, `premiumSource`, `boostedUntil`, `subscriptionPlan`,
        `subscriptionStatus` on their own doc (create + update). The **only** client path to
        `premiumTier` is a **validated voucher redemption** — a new Option 5 branch uses
        `getAfter()` to require the matching voucher actually be redeemed in the same commit
        (tier must match; referencing a code without redeeming is rejected). 5 rules tests
        cover it (52 rules tests total). Deployed to `bayanihire`.
- **Webhook BUILT (2026-08-04) — compiled, not deployed:**
  - [x] [functions/src/paymongoWebhook.ts](functions/src/paymongoWebhook.ts): the
        server-authoritative granter. Verifies the `Paymongo-Signature` HMAC over the raw
        body, is **idempotent** (`paymentEvents/{id}` ledger), and grants premium/boost only
        when the **paid amount matches** the price table (forged `metadata.tier` can't
        over-grant). Re-exported from [index.ts](functions/src/index.ts); `functions` build
        passes. **Deploy needs `PAYMONGO_WEBHOOK_SECRET` + dashboard registration (untested
        without keys)** — see PRODUCTION_SETUP.
- **Client intent metadata DONE (2026-08-04):**
  - [x] The live pro upgrade ([UpgradeSheet.tsx](src/components/ui/UpgradeSheet.tsx)) now
        sends `{ userId, productType:'subscription', tier:'pro' }` so the webhook grants.
  - [x] Rewired the (previously dead) `createSubscription`
        ([paymongo.ts](src/lib/payments/paymongo.ts)) to create an intent with metadata +
        attach (enables premier); dropped the dead `/api/subscriptions/create` +
        `/api/boosts/activate` calls — the **webhook** is now the sole granter. tsc + build pass.
- **Still to do (server-authoritative revenue):**
  - [ ] Deploy the webhook + register its URL in the PayMongo dashboard (event `payment.paid`);
        set `PAYMONGO_WEBHOOK_SECRET`. Test with a real ₱ (incl. idempotency replay).
  - [ ] **Verify PayMongo propagates payment-intent `metadata` onto the `payment.paid`
        payment object** — if not, the webhook must fetch the intent to read metadata (small
        tweak; confirm during keyed testing).
  - [x] For **job** payments: `transactions`/`bookings` rules already restrict payment
        confirmation by role so a client cannot forge the counterparty's `provider_confirmed`
        (client → `requested/paid/disputed`; provider → `provider_confirmed`). **✅ Locked in
        with rules tests (2026-08-05)** — client forgery `assertFails`, provider `assertSucceeds`
        (bookings + transactions).
- **Acceptance:** premium/boost + provider-confirmed status can only originate server-side
  (Function/webhook) or a validated voucher; client attempts are rejected by rules.
- **Effort:** self-grant hole + webhook + client metadata done · deploy/register/test ~0.5–1 day.

### P0-5 · Decide & implement the escrow/payout policy

- **State:** [src/lib/bookingTransactionAPI.ts](src/lib/bookingTransactionAPI.ts) tracks a
  confirmation state machine (`none → requested → paid → provider_confirmed / disputed`)
  and handles cash-on-completion. This is **payment confirmation tracking, not fund-holding
  escrow** — funds are not held.
- **Do (pick one for beta):**
  - [x] **Option A CHOSEN + shipped for beta (2026-08-05):** No held escrow. GCash/cash
        paid directly on completion, gated by QR/GPS check-in
        ([QRCheckin.tsx](src/components/screens/QRCheckin.tsx),
        [TrabahoTracker.tsx](src/components/screens/TrabahoTracker.tsx)) as proof-of-work.
        **Documented in-app** via a policy banner in
        [PaymentMethodSelector.tsx](src/components/screens/PaymentMethodSelector.tsx)
        ("You pay directly — no fund holding").
  - [ ] **Option B (later):** True escrow via PayMongo hold/capture — defer to post-beta;
        needs reconciliation + refund handling + likely regulatory review.
  - [x] **Dispute path — ✅ BUILT + routes to admin (2026-08-05).** User-facing dispute
        action in [BookingTransactionActions.tsx](src/components/screens/BookingTransactionActions.tsx)
        (`disputePayment` + reason, `disputed` transition). `disputePayment`
        ([bookingTransactionAPI.ts](src/lib/bookingTransactionAPI.ts)) now **files an
        admin-readable `reports` entry** (`[Payment dispute] Booking …`) in addition to the
        peer notification, so it reaches admin review — and now **surfaces in the admin
        queue** ([AdminReviewScreen.tsx](src/components/screens/AdminReviewScreen.tsx),
        Reports tab, tagged "Payment dispute") with Resolve / Dismiss. ✅
- **Acceptance:** the beta payment policy is a single documented flow; a user can raise a
  dispute and it reaches an admin. _(Dispute UI done; policy decision + in-app copy +
  admin routing remain.)_
- **Effort:** policy decision + in-app copy: ~1 day · admin routing: ~0.5 day (UI exists).

### P0-6 · Enforce verification gating on trust-sensitive actions

> 📘 **Step-by-step:** [R5 · Seed admins & set unverified-user limits](#r5--p0-6-runbook--seed-admins-and-decide-unverified-limits)

- **State:** ID OCR + name match + admin review exist
  ([src/lib/idOcr.ts](src/lib/idOcr.ts),
  [verificationSelfCheck.ts](src/lib/verificationSelfCheck.ts),
  [VerificationFlow.tsx](src/components/screens/VerificationFlow.tsx)); rules protect
  `verificationDocuments`.
- **Do:**
  - [ ] Confirm a user cannot mark themselves verified client-side (rules + tier logic).
  - [ ] Decide what unverified users may do in beta (e.g. browse yes, accept a booking
        with a stranger only after verification, or with a visible "unverified" warning).
  - [x] **Admin verification review queue — ✅ BUILT (2026-08-05).** In-app
        [AdminReviewScreen.tsx](src/components/screens/AdminReviewScreen.tsx) at a hidden
        `/admin` route (gated by `admins/{uid}` in UI **and** rules): **Verifications** tab
        (View ID → Approve tier 2 / Reject w/ reason) + **Reports** tab (disputes + safety
        reports → Resolve / Dismiss). API in [adminAPI.ts](src/lib/adminAPI.ts). Admin
        approval path is rule-tested (admin CAN set another user's `verificationTier`;
        non-admin cannot). **To operate:** add real uids to the `admins` collection.
  - [x] **Add an admin/Function read path for `identity-docs` in
        [storage.rules](storage.rules) — ✅ DONE (2026-08-05).** Admins (members of the
        Firestore `admins/{uid}` collection, via `firestore.exists`) can now read ID images;
        owner keeps write. Covered by a new passing storage rules test.
- **Acceptance:** verification status is server-authoritative; there is a working path from
  ID upload → admin approval → verified badge.
- **Effort:** 2–3 days.

### P0-7 · Add error tracking + product analytics — 🟡 MOSTLY DONE (2026-08-03)

> 📘 **Step-by-step:** [R4 · Sentry DSNs + uptime monitoring](#r4--p0-7-runbook--sentry-dsns-and-uptime-monitoring)

- **Was:** only a local [src/utils/logger.ts](src/utils/logger.ts) (console-based). No
  Sentry, no analytics, no uptime monitoring.
- **Done (client):**
  - [x] Sentry integration via [src/lib/monitoring.ts](src/lib/monitoring.ts) — a
        vendor-neutral wrapper, **DSN-gated** (`VITE_SENTRY_DSN`) and **dynamically imported**
        so it's fully inert + zero bundle cost until configured. Init in
        [main.tsx](src/main.tsx).
  - [x] [logger.ts](src/utils/logger.ts) `warn`/`error` now forward to monitoring
        (real `Error` sent for stack-trace grouping).
  - [x] User attribution: [AuthContext](src/context/AuthContext.tsx) calls
        `setMonitoringUser(uid)` on login / clears on logout.
  - [x] Product analytics funnel via [src/lib/analytics.ts](src/lib/analytics.ts)
        (`trackEvent` + one swap point for GA4/PostHog). Instrumented:
        **signup** (AuthContext), **job_posted** (jobAPI), **match** (matchingAPI),
        **booking_created** + **job_completed** (bookingAPI).
  - [x] Implemented `updateUserCount` in [featureFlags.ts](src/lib/featureFlags.ts) with
        `getCountFromServer` (server-side aggregation, no full read); wired to run on login;
        `getMonetizationProgress()` now reflects the live count.
- **Still to do:**
  - [ ] **Set `VITE_SENTRY_DSN`** in the prod/staging env (until then monitoring is inert).
  - [x] Add Sentry to **Cloud Functions** — ✅ CODE DONE (2026-08-05).
        [functions/src/monitoring.ts](functions/src/monitoring.ts) is a DSN-gated, lazily
        loaded wrapper (`captureException`) wired into the webhook + waitlist-admin error
        paths; `@sentry/node` added to [functions/package.json](functions/package.json).
        **Blocked only on setting `SENTRY_DSN` in the Functions env** (inert until then).
  - [ ] Optional: forward `trackEvent` to a real analytics dashboard (GA4/PostHog) — one
        function in [analytics.ts](src/lib/analytics.ts).
  - [ ] Add an uptime check on hosting + a Function (external, e.g. UptimeRobot/Checkly).
- **Acceptance:** a thrown error in prod appears in Sentry within minutes; the activation
  funnel is visible. **Blocked only on setting the DSN + a dashboard.**
- **Effort:** code done · ~0.5 day for DSN/env + Functions SDK + uptime.

### P0-8 · Move ID verification from client self-approval to server-side — ⏳ DEFERRED (intentional)

- **State:** By decision (2026-08-03), auto-verification is **ON**: a user's ID-OCR name
  match lets the client self-set `identityVerificationStatus='approved'` + `verificationTier`
  2–4 ([firestore.rules Option 3b](firestore.rules#L146)). This unblocks onboarding while
  there's no capacity for manual review. A guard test asserts this current behavior so it
  can't change silently.
- **Risk accepted for beta:** a determined user can forge verification client-side (upload
  any image with a matching name string). Acceptable at closed-beta trust levels; not at
  scale.
- **Do (before widening past the first cohort):**
  - [ ] Move approval to a Cloud Function / admin: only server code may set `approved` +
        `verificationTier`. Client may only submit `pending_review`.
  - [ ] Have the ID-OCR result be verified server-side (or by a lightweight admin queue),
        not trusted from the client.
  - [ ] Tighten [firestore.rules](firestore.rules) to remove Option 3b, then flip the
        `AUTO-VERIFY` guard test in [tests/firestore.rules.test.ts](tests/firestore.rules.test.ts)
        to `assertFails`.
- **Acceptance:** verification status is server-authoritative; the auto-verify guard test
  is flipped to `assertFails`.
- **Effort:** 1–2 days. **Ties to P0-6.**

---

## P1 — Adoption Gates (the target user can actually use it)

Needed for retention, not raw safety. Close before widening past the first cohort.

### P1-1 · Phone / SMS OTP signup as the default path — 🟡 CODE DONE (2026-08-03)

> 📘 **Step-by-step:** [R6 · Enable Phone auth in the Firebase console](#r6--p1-1-runbook--enable-phone-auth-in-the-firebase-console)

- **Was:** auth was email + Google only — real onboarding friction for a phone-first,
  email-light user.
- **Done (client code):**
  - [x] [src/lib/authPhone.ts](src/lib/authPhone.ts): invisible reCAPTCHA +
        `signInWithPhoneNumber`, with PH→E.164 normalization.
  - [x] [AuthModal.tsx](src/components/screens/AuthModal.tsx): **"Continue with phone" is
        the primary/first option** (above Google + email) — number → 6-digit OTP → verify,
        with a change-number/back path and PH validation.
  - [x] [AuthContext.tsx](src/context/AuthContext.tsx): phone signups create a profile and
        their verified `phoneNumber` is saved to the private contact subdoc
        ([createUserProfile](src/lib/userAPI.ts) now takes `phone`).
- **Still to do:**
  - [ ] **Firebase console:** Authentication → Sign-in method → **enable Phone**; add
        `bayanihire.web.app` + `localhost` to Authorized domains. (Until then, OTP sends
        fail — see PRODUCTION_SETUP.)
  - [ ] E2E test with a real number (couldn't be verified headlessly).
  - [ ] Native (Capacitor) verification: reCAPTCHA works in the webview; for a smoother
        native flow consider Play Integrity / APNs silent verification later.
  - [ ] Treat verified phone as a visible trust signal on the profile (ties to P1-3).
- **Acceptance:** a user signs up with only a phone number + OTP in under a minute.
  **Blocked on enabling the Phone provider in the console.**
- **Effort:** code done · ~15 min console + a real-device test.

### P1-2 · Make the emergency ("Pasabog") flow the fastest thing in the app

- **State:** built — [emergencyBroadcastAPI.ts](src/lib/emergencyBroadcastAPI.ts)
  (1-hour TTL, urgency levels), [PasabogBroadcast.tsx](src/components/screens/PasabogBroadcast.tsx).
  This is the differentiator.
- **Do:**
  - [ ] Target <30s to post: voice input
        ([VoiceInputUI.tsx](src/components/screens/VoiceInputUI.tsx)) + AI autofill
        (`@google/genai`, the "hanap-ia" layer) + one-tap urgency + auto-radius.
  - [ ] Give it a prominent, always-reachable entry point (not buried in a post-type sheet).
  - [ ] Move fan-out server-side (currently client-side distance filter, `MAX_NOTIFY = 40`)
        or it won't scale with density — use geohash/`geofirestore`.
- **Acceptance:** a low-literacy user can broadcast an emergency job by voice in under 30s
  and nearby workers are notified.
- **Effort:** 3–4 days.

### P1-3 · Visible trust badge everywhere a stranger appears

- **State:** data exists (verification tier, rating, completion rate, response time,
  reputation metrics in [safetyFeatures.ts](src/lib/safetyFeatures.ts)).
- **Do:**
  - [ ] Standardize one glanceable badge — `✓ Verified · ★4.8 · 23 jobs` — on cards
        ([SwipeCard.v2.tsx](src/components/screens/SwipeCard.v2.tsx)), profiles, chat header,
        and booking confirmation.
- **Acceptance:** trust signal is visible at every decision point where a user engages a
  stranger.
- **Effort:** 1–2 days.

### P1-4 · Cash-first payment path is clean and obvious

- **Do:**
  - [ ] Ensure cash-on-completion is a first-class, clearly-labelled option in
        [PaymentMethodSelector.tsx](src/components/screens/PaymentMethodSelector.tsx), with
        QR/GPS check-in confirming the job so reviews/reputation still accrue without
        digital payment.
- **Acceptance:** a user with no GCash can complete a full hire→work→review loop.
- **Effort:** 1 day (mostly verification/UX, logic exists).

---

## P2 — Polish & Scale Hardening (do during/right after beta)

- [ ] **Scope reduction / cognitive load:** with ~95 screens, hide advanced monetization
      surfaces (boosts, tiers, portfolio, certifications, community leaderboard, referral
      analytics) behind the 1,000-user threshold. Foreground only "I need help now" /
      "I need work now."
- [ ] **Low-end device pass:** test on a real ~₱4,000 Android over 3G. Big tap targets,
      icon+Tagalog labels, bundle-size budget. Default language = Tagalog (i18n is complete
      in [translations.ts](src/locales/translations.ts)).
- [ ] **Purge mock data from prod paths:** confirm [MockData.ts](src/MockData.ts) (1,779
      lines) and `SHOW_HOME_DEMO_SAMPLES` never surface in production; tree-shake if possible.
- [ ] **Triage the 183 TODO/FIXME/placeholder markers** by severity; fix the payment/booking/
      notification-adjacent ones.
- [ ] **Push notification delivery test:** Capacitor + web push are wired but delivery is
      unverified on real devices.
- [ ] **Load-test chat & card stack:** many `onSnapshot` listeners per user; validate at
      cohort scale.
- [ ] **Rate limiting / abuse:** cap application, message, and Pasabog spam.
- [ ] **Accessibility audit** against WCAG basics ([AccessibilitySettings.tsx](src/components/screens/AccessibilitySettings.tsx)
      exists but is unaudited).

---

## P3 — Post-Launch / Fast-Follow

- [ ] True held-escrow (P0-5 Option B) + payment reconciliation reporting.
- [ ] Automated background checks / higher verification tiers.
- [ ] PH data-privacy (Data Privacy Act) compliance review; liability/waiver terms.
- [ ] Matching-algorithm refinement / ranking beyond distance+skills
      ([matchingAlgorithm.ts](src/lib/matchingAlgorithm.ts)).
- [ ] Community leaderboard + referral analytics dashboards.
- [ ] iOS build verification (Capacitor configured, Android-first so far).

---

# Part B — Engineering runbooks

_Owner: Head of Engineering. Audience: any dev on the team, including someone in their
first week. Every command here is copy-paste runnable. Where a step touches production
money or user data, it is marked **🔴 two-person rule** — do not run it alone._

## R0 · Environments & access (one-time setup)

We run **three** environments. The single most dangerous thing a new dev can do on this
codebase is run a migration or a deploy against the wrong one, so learn these first.

| Env | Firebase project | Alias | URL | Data |
| --- | ---------------- | ----- | --- | ---- |
| Local | `demo-hirehero` (emulator only) | — | `localhost:3000` | Fake. Wiped on restart. |
| Staging | `bayanihire-staging` | `staging` | https://bayanihire-staging.web.app | Throwaway. Real PayMongo **test** keys. |
| Production | `bayanihire` | `prod` | https://bayanihire.web.app | Real users. Real pesos. |

Aliases are defined in [.firebaserc](.firebaserc) — **always pass `--project staging` or
`--project prod` explicitly.** A bare `firebase deploy` uses `default`, which is production.

### R0.1 · Create the staging project (⬜ not done yet — blocks G6)

1. [Firebase console](https://console.firebase.google.com) → **Add project** →
   id **`bayanihire-staging`**. Same region as prod (`asia-southeast1`) for Functions.
2. Enable: **Authentication** (Email, Google, **Phone**), **Firestore** (production mode),
   **Storage**, **Functions** (needs the Blaze plan — same billing account as prod).
3. Add a **Web app** in project settings; copy the config. Staging build env uses those
   values (see R0.3).
4. Push the perimeter to staging so it mirrors prod:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage --project staging
   ```
5. Seed test data: `GOOGLE_CLOUD_PROJECT=bayanihire-staging npm run seed:full`.

### R0.2 · Service accounts for CI

For **each** project (staging, then prod):

1. Google Cloud console → **IAM & Admin → Service Accounts → Create**, name
   `github-deployer`.
2. Grant: **Firebase Admin**, **Cloud Functions Admin**, **Service Account User**,
   **Firebase Hosting Admin**, **Cloud Datastore Owner** (needed for rules/indexes),
   **Secret Manager Secret Accessor**.
3. **Keys → Add key → JSON**, download. Treat the file like a password: never commit it,
   delete it from your Downloads folder after pasting into GitHub secrets.

### R0.3 · GitHub secrets & variables

Repo → **Settings → Secrets and variables → Actions**.

| Secret | Used by | Contents |
| ------ | ------- | -------- |
| `FIREBASE_SERVICE_ACCOUNT_STAGING` | staging deploy, PR previews | staging `github-deployer` JSON |
| `FIREBASE_SERVICE_ACCOUNT_PROD` | prod deploy | prod `github-deployer` JSON |
| `STAGING_ENV_FILE` | staging build | whole `.env.production` for staging (`VITE_*` only) |
| `PROD_ENV_FILE` | prod build | whole `.env.production` for prod (`VITE_*` only) |
| `STAGING_FUNCTIONS_ENV_FILE` | staging functions | e.g. `SENTRY_DSN=…` (non-secret runtime config) |
| `PROD_FUNCTIONS_ENV_FILE` | prod functions | same, for prod |

> ⚠️ **`VITE_*` values are compiled into the JS bundle and are public.** A PayMongo
> **secret** key, a service account, or a webhook secret in a `VITE_` var is a breach, not a
> typo. [check-bundle-flags.mjs](scripts/check-bundle-flags.mjs) fails the build if it sees
> a `sk_`-prefixed value in any `VITE_` var or in the bundle.

Repo **variables** (not secrets): `SMOKE_ALLOW_MISSING_WEBHOOK=1` — a temporary allowance
so deploys pass before P0-4 ships. **Delete this variable the day the webhook goes live.**

Then create two GitHub **Environments** (Settings → Environments): `staging` (no
protection) and `production` (**add required reviewers — that approval is the release
sign-off**).

### R0.4 · Server-side secrets (never in GitHub, never in `VITE_`)

These live in Google Secret Manager via the Firebase CLI, and are declared in code with
`defineSecret` ([paymongoWebhook.ts](functions/src/paymongoWebhook.ts)):

```bash
firebase functions:secrets:set PAYMONGO_WEBHOOK_SECRET --project staging
firebase functions:secrets:set ADMIN_PIN                --project staging
firebase functions:secrets:set ADMIN_ANSWER             --project staging
# repeat with --project prod when going live
firebase functions:secrets:access PAYMONGO_WEBHOOK_SECRET --project prod   # verify
```

### R0.5 · Local dev setup (new dev, day one)

```bash
node -v                                  # need 20+ (Functions build needs 22)
java -version                            # need 21+ for the rules emulators
npm install --legacy-peer-deps           # react-leaflet@4 on React 19 — intentional
cp .env.example .env.local               # then set VITE_USE_FIREBASE_EMULATOR=true
firebase emulators:start --project demo-hirehero
npm run dev
```

If the emulator is not running while that flag is on, the app **hard-fails with a red
screen** instead of quietly connecting to production (P0-2). That is working as intended.

---

## R1 · CI/CD pipeline — what runs when

```
 feature branch ──push──▶ CI (.github/workflows/ci.yml)
        │                 types · brand lint · unit · web build · release guard
        │                 functions build · Firestore+Storage rules tests
        │
        └──open PR───────▶ PR preview (pr-preview.yml)
                           throwaway hosting channel on STAGING, URL posted as a comment
                                    │
                             review + approve
                                    ▼
                        merge to main ──▶ Deploy · staging (deploy-staging.yml)
                                          rules → indexes → functions → hosting → smoke
                                    │
                          manual QA on staging (R7)
                                    ▼
                    Actions → "Deploy · production" → type DEPLOY
                              → reviewer approval → deploy → smoke (R8)
```

| Workflow | Trigger | Blocking? | What it protects |
| -------- | ------- | --------- | ---------------- |
| [ci.yml](.github/workflows/ci.yml) | push to main, every PR | ✅ required check | Types, brand system, unit tests, security rules, leaked dev flags |
| [pr-preview.yml](.github/workflows/pr-preview.yml) | PR opened/updated | no | Lets reviewers tap the change on a phone |
| [deploy-staging.yml](.github/workflows/deploy-staging.yml) | push to main | — | Staging always equals main |
| [deploy-production.yml](.github/workflows/deploy-production.yml) | manual dispatch | — | Re-verifies the exact ref, requires approval, smoke-tests |

**Branch protection to configure on `main`** (Settings → Branches → Add rule):
require PR before merge · require **1 approval** · require status checks
`Types, brand lint & web build`, `Cloud Functions build`, `Security rules tests` ·
require branches up to date · no force push.

Two guards run inside those workflows, and both are runnable locally:

```bash
npm run guard:bundle    # after a build: no dev/demo flags, no secret keys, prod-mode build
npm run smoke:staging   # after a staging deploy
npm run smoke:prod      # after a prod deploy
```

> **PR previews share staging's Firestore, rules and Functions.** A rules change is *not*
> tested by a preview channel — it must be tested by `npm run test:rules` plus a real
> staging deploy.

---

## R2 · P0-3 runbook — PayMongo account, keys & first real transaction

**Goal:** a real ₱ moves through the app on staging, then on prod, and every failure path
leaves the booking in a coherent state. **Blocked today only because we have no PayMongo
account.**

### R2.1 · Get the account (business task, 1–5 business days)

1. Sign up at https://dashboard.paymongo.com. PayMongo requires PH business documents
   (DTI/SEC registration, BIR 2303, valid ID, bank account for settlement).
2. While approval is pending you still get **test keys** — do all of R2.3 with those.
3. Payment methods to request: **GCash, Maya (PayMaya), GrabPay, cards**. GCash is the one
   that matters for our user.

### R2.2 · Wire the keys (never mix test and live)

Dashboard → **Developers → API Keys**. Two keys:

| Key | Prefix | Where it goes |
| --- | ------ | ------------- |
| Publishable | `pk_test_…` / `pk_live_…` | `VITE_PAYMONGO_PUBLIC_KEY` (client bundle — public, fine) |
| Secret | `sk_test_…` / `sk_live_…` | **Server only.** Secret Manager. Never a `VITE_` var. |

In `STAGING_ENV_FILE` (R0.3):

```
VITE_PAYMONGO_CLIENT_ENABLED=true
VITE_PAYMONGO_PUBLIC_KEY=pk_test_xxxxxxxx
```

Keep `VITE_PAYMONGO_CLIENT_ENABLED=false` in `PROD_ENV_FILE` until R2.3 passes on staging
**and** R3 is deployed. That flag is the kill switch: flip it to `false` and redeploy
hosting to disable all client payment calls in minutes.

### R2.3 · The end-to-end test (on staging first)

Do these in order and record the result in the PR that flips the flag:

- [ ] **Happy path — subscription:** open the upgrade sheet → pay ₱129 via GCash test →
      webhook grants `premiumTier: 'pro'` → confirm `users/{uid}.premiumSource` is
      `paymongo:<eventId>` and `premiumUntil` is +30 days.
- [ ] **Happy path — job payment:** post a job → match → book → QR check-in → mark paid →
      provider confirms → earnings row appears ([earningsAPI.ts](src/lib/earningsAPI.ts)).
- [ ] **Declined card:** PayMongo test card `4571 7360 0000 0014` → the booking must stay
      `requested`, the user must see a clear error, no entitlement granted.
- [ ] **Cancelled GCash redirect:** start the GCash flow, hit back → no partial state, the
      user can retry.
- [ ] **Timeout / closed tab mid-payment:** kill the tab after paying → the **webhook**
      still grants (this is the whole point of P0-4; the client is not the source of truth).
- [ ] **Amount tampering:** intercept the intent and pay ₱49 with `metadata.tier=premier` →
      webhook must **refuse** (`reason: 'amount-mismatch'` in `paymentEvents/{id}`).
- [ ] **Feature flag:** `FEATURE_FLAGS.PAYMENTS_ENABLED` ([featureFlags.ts](src/lib/featureFlags.ts))
      resolves correctly for a beta-cohort account.

### R2.4 · Going live on prod 🔴 two-person rule

Swap `pk_test_` → `pk_live_`, re-set `PAYMONGO_WEBHOOK_SECRET` with the **live** webhook's
secret (test and live webhooks have different secrets), then repeat the happy path with
**one real ₱20–129 transaction from a real phone** before telling anyone the beta is open.

---

## R3 · P0-4 runbook — deploy, register and replay-test the webhook

**Goal:** the webhook is the only thing on earth that can grant a paid entitlement.
The code is written and tested ([paymongoWebhook.ts](functions/src/paymongoWebhook.ts));
this runbook deploys and proves it.

### R3.1 · Create the webhook in PayMongo (API only — there is no UI for the secret)

```bash
# Use your TEST secret key for staging. The response contains the signing secret.
curl -s https://api.paymongo.com/v1/webhooks \
  -u "sk_test_xxxxxxxx:" \
  -H 'Content-Type: application/json' \
  -d '{"data":{"attributes":{
        "url":"https://asia-southeast1-bayanihire-staging.cloudfunctions.net/paymongoWebhook",
        "events":["payment.paid"]}}}' | jq .
```

Copy `data.attributes.secret_key` (looks like `whsk_…`). **That** is
`PAYMONGO_WEBHOOK_SECRET` — not your API secret key.

Useful management calls: `GET /v1/webhooks` (list), `POST /v1/webhooks/{id}/disable`.

### R3.2 · Store the secret and deploy

```bash
firebase functions:secrets:set PAYMONGO_WEBHOOK_SECRET --project staging   # paste whsk_…
cd functions && npm ci && npm run build && cd ..
firebase deploy --only functions:paymongoWebhook --project staging
```

Then confirm the function rejects strangers — this is also step one of `npm run smoke:staging`:

```bash
curl -i -X POST -d '{}' \
  https://asia-southeast1-bayanihire-staging.cloudfunctions.net/paymongoWebhook   # expect 401
```

A **200 here is a critical incident**: it means signature verification is not running.

### R3.3 · Prove idempotency (the replay test)

Sign a payload the way PayMongo does — `HMAC-SHA256(secret, "<timestamp>.<rawBody>")`:

```bash
SECRET='whsk_xxx'
URL='https://asia-southeast1-bayanihire-staging.cloudfunctions.net/paymongoWebhook'
BODY='{"data":{"id":"evt_replay_1","attributes":{"type":"payment.paid","data":{"attributes":{"amount":12900,"metadata":{"userId":"<A_REAL_TEST_UID>","productType":"subscription","tier":"pro"}}}}}}'
T=$(date +%s)
SIG=$(printf '%s.%s' "$T" "$BODY" | openssl dgst -sha256 -hmac "$SECRET" -hex | sed 's/^.*= //')

# 1st call → "ok" and the user is granted pro
curl -s -X POST "$URL" -H 'Content-Type: application/json' \
  -H "Paymongo-Signature: t=$T,te=$SIG" -d "$BODY"

# 2nd call, identical → "already processed", and premiumUntil must NOT move
curl -s -X POST "$URL" -H 'Content-Type: application/json' \
  -H "Paymongo-Signature: t=$T,te=$SIG" -d "$BODY"
```

Acceptance for R3.3:

- [ ] unsigned POST → `401`; `GET` → `405`
- [ ] first signed event → `ok`, `paymentEvents/evt_replay_1.handled == true`
- [ ] replay → `already processed`, `premiumUntil` unchanged
- [ ] wrong amount (`4900` with `productType: 'subscription'`) → not granted,
      `reason: 'amount-mismatch'`
- [ ] tampered body with the old signature → `401`

### R3.4 · The one open unknown — does `metadata` reach the payment object?

The handler reads `event.attributes.data.attributes.metadata`
([paymongoWebhook.ts:97-101](functions/src/paymongoWebhook.ts#L97)). PayMongo sets metadata
on the **payment intent**; whether it is copied onto the `payment.paid` **payment** object
must be confirmed with real keys.

**How to check:** after the first real test charge, open the Functions log
(`firebase functions:log --only paymongoWebhook --project staging`). If you see
`missing userId/amount` or `paymentEvents/{id}.reason == 'missing-metadata'`, metadata did
**not** propagate. **Fix:** in the handler, when `metadata.userId` is absent, fetch the
intent with the secret key (`GET /v1/payment_intents/{id}` using
`payment.attributes.payment_intent_id`) and read metadata from there. Add the secret key as
a second Secret Manager entry (`PAYMONGO_SECRET_KEY`) and `defineSecret` it. ~20 lines;
do not guess — verify with a log first.

### R3.5 · Prod cutover 🔴 two-person rule

Repeat R3.1–R3.3 with **live** keys and the prod URL
(`https://asia-southeast1-bayanihire.cloudfunctions.net/paymongoWebhook`), deploy via
**Actions → Deploy · production → targets: functions-only**, then **delete the
`SMOKE_ALLOW_MISSING_WEBHOOK` repo variable** so future deploys fail if the webhook
disappears.

---

## R4 · P0-7 runbook — Sentry DSNs and uptime monitoring

Both client and Functions code are written and **inert until a DSN exists**. ~45 minutes.

1. **Create the Sentry org/project** (https://sentry.io, free tier is enough): project type
   **React**, name `hirehero-web`. Create a second project `hirehero-functions` (Node).
   Copy both DSNs.
2. **Client:** add to `STAGING_ENV_FILE` and `PROD_ENV_FILE`:
   ```
   VITE_SENTRY_DSN=https://xxx@oyyy.ingest.sentry.io/123
   VITE_APP_VERSION=${GITHUB_SHA}
   ```
   Redeploy hosting. Verify by throwing from the browser console on the deployed site:
   `window.dispatchEvent(new ErrorEvent('error', { error: new Error('sentry smoke test') }))`
   — the event should appear in Sentry within ~1 minute.
3. **Functions:** put `SENTRY_DSN=…` in `STAGING_FUNCTIONS_ENV_FILE` /
   `PROD_FUNCTIONS_ENV_FILE` (the deploy workflow writes it to
   `functions/.env.<project>`), then deploy functions. `@sentry/node` is already in
   [functions/package.json](functions/package.json) and loaded lazily
   ([monitoring.ts](functions/src/monitoring.ts)), so nothing breaks if the DSN is absent.
4. **Alerts that matter** (Sentry → Alerts): any new issue in
   `paymongoWebhook` → immediate notification; error rate spike > 5/min → notify.
   Route to the on-call phone, not just email.
5. **Uptime:** UptimeRobot (free) or Checkly. Monitor **two** URLs every 5 minutes:
   - `https://bayanihire.web.app` → expect 200
   - `https://asia-southeast1-bayanihire.cloudfunctions.net/paymongoWebhook` →
     expect **401** (a 404/500 means the money path is down). Configure the monitor to
     treat 401 as "up".
6. **Budget alarm:** GCP → Billing → Budgets → alert at ₱2,000/month. A runaway
   `onSnapshot` loop is the most likely way this project surprises us with a bill.

---

## R5 · P0-6 runbook — seed admins and decide unverified limits

The review queue at `/admin` is built and rule-enforced, but **there are zero admins**, so
nobody can approve an ID or resolve a dispute today.

```bash
npm run admin:list                                             # who has access
npx tsx scripts/seedAdmin.ts --email=you@example.com            # dry run
npx tsx scripts/seedAdmin.ts --email=you@example.com --apply --note="launch on-call"
npx tsx scripts/seedAdmin.ts --uid=<uid> --remove --apply       # revoke
```

Rules for admin accounts: **at least two** (one is a single point of failure), each on a
real account with 2FA, and **revoke on the day someone leaves**. Membership in
`admins/{uid}` grants read access to other users' **ID images** — that is the most
sensitive permission in the system.

Then decide, and write the decision here, what an unverified user may do in beta.
Recommended default for the closed beta:

| Action | Unverified | Verified (tier ≥ 2) |
| ------ | ---------- | ------------------- |
| Browse / swipe | ✅ | ✅ |
| Post a job | ✅ | ✅ |
| Chat | ✅ (with an "unverified" warning in the header) | ✅ |
| Accept a booking / be booked | ❌ | ✅ |
| Receive payment | ❌ | ✅ |

- [ ] Decision recorded and enforced in the booking-accept path.
- [ ] Verify a full loop on staging: upload ID → appears in `/admin` Verifications →
      approve → badge shows on the profile.

---

## R6 · P1-1 runbook — enable Phone auth in the Firebase console

Client code is done; OTP sends fail until this is switched on. ~15 minutes per project.

1. Firebase console → **Authentication → Sign-in method → Phone → Enable**.
2. **Authentication → Settings → Authorized domains:** add `bayanihire.web.app`,
   `bayanihire-staging.web.app`, and `localhost`. reCAPTCHA fails silently on an
   unauthorized domain — this is the most common cause of "the OTP button does nothing".
3. **Phone → Phone numbers for testing:** add e.g. `+63 917 000 0000 / 123456` so QA does
   not burn SMS credits.
4. **SMS region policy:** restrict to **PH only**. Leaving it open is how SMS-pumping fraud
   runs up a bill on someone else's phone numbers.
5. Test on a **real Android device** with a real number, and again in the APK (Capacitor
   webview) — reCAPTCHA behaves differently there.
6. Watch the quota: the Spark/Blaze free tier for phone auth is small. Check
   **Authentication → Usage** after the first 50 signups.

---

## R7 · Pre-deployment checklist

Run this before every production deploy. Copy it into the release PR and tick the boxes.

### T-24h — code is frozen

- [ ] All PRs for the release are merged to `main`; CI is green on `main`.
- [ ] Staging auto-deploy of that same commit succeeded (check the Actions run).
- [ ] `npm run test:rules` green locally too (58 tests: 46 firestore + 12 storage).
- [ ] No `.env` value changed without updating both `PROD_ENV_FILE` and this document.
- [ ] Every new Firestore query has an index in [firestore.indexes.json](firestore.indexes.json)
      (a missing index throws at runtime, not at build).
- [ ] Any data migration has been dry-run on **staging** and its output pasted in the PR.

### T-1h — manual QA on staging (real phone, not a desktop browser)

- [ ] Sign up with a **phone number** end-to-end (R6).
- [ ] Post a job by **voice**; a nearby test worker receives it.
- [ ] Swipe → match → chat → book → **QR check-in** → complete → review.
- [ ] Pay once with GCash test (if payments are enabled) → entitlement/earnings correct.
- [ ] File a dispute → it appears in `/admin` → resolve it.
- [ ] Airplane-mode mid-flow: the app shows an error state, not a white screen.
- [ ] Tagalog is the default language and no string is cut off.
- [ ] Deliberately throw an error → it lands in Sentry.

### Go / no-go

- [ ] Gates G1–G6 are 🟢 (or the deploy is explicitly a partial, e.g. `hosting-only`).
- [ ] Two people are available for the next 2 hours (deployer + reviewer).
- [ ] **Not** a Friday afternoon, and not during a payday spike.
- [ ] Rollback plan re-read (R9); the currently-live hosting version is noted from
      Console → Hosting → Release history, and the previous good SHA is written in the PR.

---

## R8 · Deployment runbook

### R8.1 · The normal path (use this)

1. GitHub → **Actions → "Deploy · production" → Run workflow**.
2. Fill in: `ref` = the exact SHA that passed staging · `targets` =
   `rules+functions+hosting` (or the narrowest thing that works) · `confirm` = `DEPLOY`.
3. The `production` environment pauses for reviewer approval — the reviewer's job is to
   check the R7 boxes are actually ticked, not to rubber-stamp.
4. The workflow then, in order: re-runs types/brand/unit/**rules** tests on that ref →
   builds → release guard → records the current hosting version for rollback → deploys
   **rules → indexes → functions → hosting** → runs the smoke test.
5. If the smoke test fails, **roll back first, diagnose second** (R9).

**Why that order:** rules before code means the new client never runs against old
permissions; hosting last means users only see new UI once its backend exists.

### R8.2 · Manual deploy (only if Actions is down) 🔴 two-person rule

```bash
firebase login                                   # must be an owner of bayanihire
git checkout <sha> && npm ci --legacy-peer-deps
npm run lint && npm run lint:brand && npm run test:unit && npm run test:rules
npm run build:only && npm run guard:bundle

firebase deploy --only firestore:rules   --project prod
firebase deploy --only storage           --project prod   # note: no :rules subtarget
firebase deploy --only firestore:indexes --project prod
cd functions && npm ci && npm run build && cd ..
firebase deploy --only functions --project prod
firebase deploy --only hosting  --project prod
npm run smoke:prod
```

### R8.3 · Data migrations 🔴 two-person rule

Always: **dry-run on staging → apply on staging → dry-run on prod → apply on prod**, and
paste each output in the PR. Migrations bypass security rules (Admin SDK).

| Migration | Command | Status |
| --------- | ------- | ------ |
| Contact PII → private subdoc | `npm run migrate:contact` → `:apply` | ✅ applied 2026-08-03 (`53 clean`), idempotent |
| Marketplace foundation | `npm run migrate:marketplace` → `:apply` | verify status before running |

Export Firestore first if the migration deletes anything:

```bash
gcloud firestore export gs://bayanihire-backups/$(date +%F) --project bayanihire
```

### R8.4 · Android APK release

`android/` is **gitignored**, so CI cannot build it — APKs are produced locally until we
track the folder or move to EAS/Play Console CI.

```bash
npm run android:apk      # debug APK → android/app/build/outputs/apk/debug/
npm run android:export   # copies a timestamped APK to the repo root
```

Ship the APK **only after** the matching web deploy is live: the app loads its config from
the same Firebase project, and a release-signed build for Play Store distribution needs a
keystore (`key.properties`, gitignored) — keep that keystore backed up outside the repo. If
it is lost, the app cannot be updated on Play, ever.

---

## R9 · Rollback

**Rolling back is not failure; leaving a broken prod up is.** Target: under 5 minutes.

| Broke | Rollback |
| ----- | -------- |
| Hosting (UI, white screen) | Console → Hosting → **Release history** → ⋮ on the last good version → **Rollback** (~30s). There is **no** `firebase hosting:rollback` CLI command — the console is the fast path; `firebase hosting:clone bayanihire:<versionId> bayanihire:live` is the scripted alternative. In a true emergency, `firebase hosting:disable --project prod` takes the site down. |
| Cloud Function | Re-deploy the previous good SHA: `git checkout <previous_sha> && cd functions && npm ci && npm run build && cd .. && firebase deploy --only functions:<name> --project prod`. No one-click rollback — that's why the deploy workflow records `previous_sha` in its `rollback-reference.txt` artifact. |
| Firestore/Storage rules | `git checkout <last-good-sha> -- firestore.rules storage.rules && firebase deploy --only firestore:rules,storage --project prod`. |
| Payments misbehaving | **Kill switch:** set `VITE_PAYMONGO_CLIENT_ENABLED=false` in `PROD_ENV_FILE` and deploy `hosting-only`. Then disable the webhook in PayMongo (`POST /v1/webhooks/{id}/disable`) so nothing is granted while you debug. |
| Bad data from a migration | Restore from the export: `gcloud firestore import gs://bayanihire-backups/<date> --project bayanihire`. This is slow and lossy for writes since the export — hence the mandatory export in R8.3. |

After any rollback: write a short incident note (what broke, blast radius, root cause, the
test that would have caught it) and add that test in the fix PR.

---

## R10 · Post-deploy watch (first 60 minutes) & on-call

| When | Check | Where |
| ---- | ----- | ----- |
| T+0 | Smoke test passed | Actions log |
| T+2m | Load the app on a real phone; sign in; post a job | your device |
| T+5m | No new Sentry issues | Sentry |
| T+10m | Function errors/latency normal | `firebase functions:log --project prod` |
| T+15m | Firestore reads/writes not spiking (runaway listener) | GCP Metrics |
| T+30m | `paymentEvents` docs all `handled: true` (if payments are on) | Firestore console |
| T+60m | Signups/jobs continuing at the normal rate | analytics funnel |

**On-call expectations for the beta:** one named person per week, reachable by phone.
Sev-1 = money wrong, PII exposed, or app down → roll back immediately, then tell the team.
Sev-2 = a feature is broken but money and data are safe → fix forward in the next deploy.

---

## R11 · Branching, PR and release conventions

- Branch from `main`: `feat/…`, `fix/…`, `chore/…`. No long-lived branches — the current
  `feat/hanap-ia-rewire` should be merged and deleted once its gates are green.
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`). Small PRs; one concern each.
- Every PR states: what changed, how it was tested, and the blast radius if it's wrong.
- **A PR that touches `firestore.rules` or `storage.rules` must include a rules test.** No
  exceptions — the rules are the only thing between a user and everyone else's data.
- **A PR that touches payments must include the R2.3/R3.3 results.**
- Tag every production deploy: `git tag -a v0.1.0-beta.1 -m "closed beta cohort 1" && git push --tags`.
- Update this file in the same PR as the work it describes. A stale runbook is a bug.

---

## R12 · Known pipeline gaps (accepted for beta, fix after)

- [ ] `android/` is gitignored → **no APK in CI**, no reproducible mobile build (R8.4).
- [ ] No eslint in CI (`lint:eslint` exists but is not wired) — add once the existing
      violations are cleaned up, otherwise it blocks every PR.
- [ ] No end-to-end browser test (Playwright) — R7's manual QA is the substitute and it
      will not scale past the first cohort.
- [ ] No load test at cohort scale (see P2) — many `onSnapshot` listeners per user.
- [ ] No automated Firestore backup schedule — R8.3 exports are manual. Set up a scheduled
      export before opening the beta.
- [ ] Functions have no unit tests; the webhook is covered only by the manual replay test
      in R3.3.

---

## Recommended Sequence (roughly 4–6 weeks, 1–2 devs)

0. **Week 0 — Delivery pipeline (do this first, it unblocks everything else):**
   [R0](#r0--environments--access-one-time-setup) — create `bayanihire-staging`, add the CI
   secrets, turn on branch protection. Until staging exists, every payment and phone-auth
   test has to happen on production, which we are not going to do.
1. **Week 1 — Safety perimeter:** P0-1, P0-2, P0-7 ([R4](#r4--p0-7-runbook--sentry-dsns-and-uptime-monitoring)).
2. **Week 2 — Money loop:** P0-3 ([R2](#r2--p0-3-runbook--paymongo-account-keys--first-real-transaction)),
   P0-4 ([R3](#r3--p0-4-runbook--deploy-register-and-replay-test-the-webhook)), P0-5.
   ⚠️ Start the PayMongo account application in **Week 0** — approval takes days and it is
   the long pole on the whole launch.
3. **Week 3 — Trust & onboarding:** P0-6 ([R5](#r5--p0-6-runbook--seed-admins-and-decide-unverified-limits)),
   P1-1 ([R6](#r6--p1-1-runbook--enable-phone-auth-in-the-firebase-console)), P1-3.
4. **Week 4 — The selling point:** P1-2, P1-4. (Fast emergency + cash-first.)
5. **Week 5 — Beta polish:** P2 top items; invite first ~100 users in one barangay.
6. **Week 6 — Observe & widen** toward 1,000 on green funnel metrics.

## Positioning (why this checklist is ordered this way)

- **Dealbreaker (must be flawless):** trust & money. One scam or vanished payment kills
  word-of-mouth in a tight community. → P0-1..P0-7, P1-3.
- **Main selling point (why choose you over a Facebook group):** _"Emergency help from a
  trusted neighbor in minutes."_ Urgent + local + verified is a category of one. → P1-2.
