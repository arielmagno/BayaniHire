# HireHero / BayaniHire — Pre-Launch Checklist & Plan

_Last updated: 2026-08-03 · Branch: `feat/hanap-ia-rewire`_

## Verdict

The app is **~80% ready for a geo-fenced closed beta**, not an open national launch.
The marketplace core (post → discover → match → chat → book → check-in → review) is
real and Firestore-backed. The gaps are concentrated in **money, trust verification,
observability, and phone-first onboarding** — exactly the areas that are fatal for the
target user (a minimum-wage earner transacting with a stranger in an emergency).

**Launch model:** ship to **one city/barangay, invite-only, capped at ~1,000 users**
(the app already gates monetization on this threshold). Validate the money + trust loop
with real pesos before widening.

---

## Launch Gates (must all be GREEN to open the beta)

| Gate | Area                        | Status | Blocking items                                                                |
| ---- | --------------------------- | ------ | ----------------------------------------------------------------------------- |
| G1 | Security perimeter verified | 🟢 | ~~P0-2~~ ✅ · ~~P0-1~~ ✅ — rules+code deployed to prod; contact migration verified clean |
| G2 | Money loop works end-to-end | 🔴 | P0-3, P0-4 (self-grant hole ✅ closed; webhook+endpoints left), P0-5 |
| G3 | Trust is enforced & visible | 🟡 | P0-6, P1-3 (P0-8 deferred by choice) |
| G4 | We can see failures in prod | 🟡 | P0-7 code done — **set `VITE_SENTRY_DSN`** + Functions SDK |
| G5 | Target user can sign up & post fast | 🟡 | P1-1 code done — **enable Phone provider in console** · P1-2, P1-4 |

> **G1 is 🟢 (2026-08-03):** new `firestore.rules` + `storage.rules` deployed to `bayanihire`,
> new app code deployed to hosting, and `migrate:contact` verified prod is clean
> (`scanned=53 migrated=0 clean=53` — all contact PII already lives in the owner-only
> `/users/{uid}/private/contact` subdoc, nothing leaked on public docs).

---

## P0 — Launch Blockers (safety & money)

These gate any real transaction. Do not open the beta until all are done.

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
  - [x] Wired CI: [.github/workflows/rules-tests.yml](.github/workflows/rules-tests.yml)
        provisions **Java 21** + Firebase CLI and runs `test:unit` + `test:rules` on
        push/PR.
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
  - [ ] For **job** payments: tighten `transactions`/`bookings` rules so a client cannot
        forge the counterparty's `provider_confirmed` (state machine in
        [bookingTransactionAPI.ts](src/lib/bookingTransactionAPI.ts):55-63) + a rules test.
- **Acceptance:** premium/boost + provider-confirmed status can only originate server-side
  (Function/webhook) or a validated voucher; client attempts are rejected by rules.
- **Effort:** self-grant hole + webhook + client metadata done · deploy/register/test ~0.5–1 day.

### P0-5 · Decide & implement the escrow/payout policy

- **State:** [src/lib/bookingTransactionAPI.ts](src/lib/bookingTransactionAPI.ts) tracks a
  confirmation state machine (`none → requested → paid → provider_confirmed / disputed`)
  and handles cash-on-completion. This is **payment confirmation tracking, not fund-holding
  escrow** — funds are not held.
- **Do (pick one for beta):**
  - [ ] **Option A (recommended for beta):** No held escrow. GCash/cash paid directly on
        completion, gated by QR/GPS check-in ([QRCheckin.tsx](src/components/screens/QRCheckin.tsx),
        [TrabahoTracker.tsx](src/components/screens/TrabahoTracker.tsx)) as proof-of-work.
        Simpler, legal-light, matches cash norms. **Document this explicitly in-app.**
  - [ ] **Option B (later):** True escrow via PayMongo hold/capture — defer to post-beta;
        needs reconciliation + refund handling + likely regulatory review.
  - [ ] Ship a minimal **dispute path**: `disputed` status already exists in the state
        machine but has no user-facing UI — add a "Report a problem with this job/payment"
        action that flags to admin.
- **Acceptance:** the beta payment policy is a single documented flow; a user can raise a
  dispute and it reaches an admin.
- **Effort:** A: 2 days · dispute UI: 1–2 days.

### P0-6 · Enforce verification gating on trust-sensitive actions

- **State:** ID OCR + name match + admin review exist
  ([src/lib/idOcr.ts](src/lib/idOcr.ts),
  [verificationSelfCheck.ts](src/lib/verificationSelfCheck.ts),
  [VerificationFlow.tsx](src/components/screens/VerificationFlow.tsx)); rules protect
  `verificationDocuments`.
- **Do:**
  - [ ] Confirm a user cannot mark themselves verified client-side (rules + tier logic).
  - [ ] Decide what unverified users may do in beta (e.g. browse yes, accept a booking
        with a stranger only after verification, or with a visible "unverified" warning).
  - [ ] Stand up the admin verification review queue (even a lightweight Console/Function
        flow) so approvals actually happen.
  - [ ] **Add an admin/Function read path for `identity-docs` in
        [storage.rules](storage.rules)** — today only the owner can read their own ID image,
        so a reviewer/Function literally cannot see it to verify. (Found in the P0-1 storage
        audit.)
- **Acceptance:** verification status is server-authoritative; there is a working path from
  ID upload → admin approval → verified badge.
- **Effort:** 2–3 days.

### P0-7 · Add error tracking + product analytics — 🟡 MOSTLY DONE (2026-08-03)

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
  - [ ] Add Sentry to **Cloud Functions** (`@sentry/node` in [functions/](functions/) —
        separate package). Client is done; server isn't.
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

## Recommended Sequence (roughly 4–6 weeks, 1–2 devs)

1. **Week 1 — Safety perimeter:** P0-1, P0-2, P0-7. (See failures; prove the boundary.)
2. **Week 2 — Money loop:** P0-3, P0-4, P0-5. (Real ₱ end-to-end + server truth.)
3. **Week 3 — Trust & onboarding:** P0-6, P1-1, P1-3. (Verified, phone-first, visible.)
4. **Week 4 — The selling point:** P1-2, P1-4. (Fast emergency + cash-first.)
5. **Week 5 — Beta polish:** P2 top items; invite first ~100 users in one barangay.
6. **Week 6 — Observe & widen** toward 1,000 on green funnel metrics.

## Positioning (why this checklist is ordered this way)

- **Dealbreaker (must be flawless):** trust & money. One scam or vanished payment kills
  word-of-mouth in a tight community. → P0-1..P0-7, P1-3.
- **Main selling point (why choose you over a Facebook group):** _"Emergency help from a
  trusted neighbor in minutes."_ Urgent + local + verified is a category of one. → P1-2.
