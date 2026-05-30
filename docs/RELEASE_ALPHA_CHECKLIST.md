# BayaniHire — Alpha APK release checklist

Audit date reference: internal engineering review before Play Internal Testing / sideload APK.

---

## Immediate gaps (before trusting alpha on real devices)

1. **Android platform**: If `android/` is missing, run `npx cap add android` once, then `npm run build && npx cap sync android`. Commit the generated native project or document it as a required local step for every release machine.
2. **Release signing**: Configure a release keystore (`android/app/build.gradle` signingConfigs, env or `keystore.properties` **not** committed). Debug builds are fine for smoke tests only.
3. **Environment & config**: Confirm production Firebase project, `firebase-applet-config.json` / env vars match the alpha backend. Treat client Firebase keys as **public** but lock down data with rules and App Check (see Security).
4. **`tsc --noEmit`**: Project `npm run lint` currently type-checks the whole repo including `scripts/`; fix or exclude scripts so CI can gate TypeScript cleanly.
5. **Data-fetching wrappers removed**: `PastJobsWrapper` and `JobInvitationsWrapper` were unused; `PastJobsScreen` / `JobInvitations` still need verified Firestore wiring and empty/error states for alpha.
6. **Feature flag sanity**: Review `FEATURE_FLAGS` and `VITE_*` toggles so alpha testers do not hit mock data (`VITE_USE_MOCK_PROFILES`) or emulators unintentionally.

---

## Swipe / Home: test accounts (Google sign-in)

To replicate **multiple realistic profiles** on Swipe and the map:

1. **Real Google accounts**: Sign in with different Gmail users (e.g. work + personal, or Gmail **plus-addressing**: `you+hirer@gmail.com`, `you+worker@gmail.com` — same inbox, distinct Firebase `uid`).
2. **Firebase Auth**: In [Firebase Console](https://console.firebase.google.com) → Authentication → Users, confirm each tester account exists. Use a **staging project** so production data stays clean.
3. **Auth Emulator** (local): Run the Firebase Auth emulator and add users via the Emulator UI or `auth.importUsers` — useful for scripted multi-user tests without real Google.
4. **Profile documents**: Each account still needs a matching `users/{uid}` (or your app’s profile collection) with name, location, skills — use the in-app onboarding or `scripts/seedFullData.ts` against the emulator when applicable.

Avoid relying on a single account to “see yourself” in the stack; discovery is for **other** users’ profiles.

---

## Security checklist (prioritized)

| Item | Risk | Action |
|------|------|--------|
| Firestore rules | Data leaks / tampering | Rules deploy matches `firestore.rules`; spot-check `users` **list** access (signed-in users can list — confirm intentional for matching). Restrict over-broad writes on sensitive fields. |
| Storage rules | Public file URLs | Verify Firebase Storage rules for uploads (IDs, auth). |
| Client-only enforcement | Bypass | Never rely on credits/pricing logic in the client alone; enforce balances and paid actions in Cloud Functions or trusted backend where applicable. |
| Secrets in repo | Repo compromise | Ensure no service accounts, private keys, or Play signing keys in git; `.gitignore` covers env files used locally. |
| App Check | Abuse | Enable Firebase App Check for Firestore/Auth in production builds when ready. |
| PII in logs | Privacy | Strip or gate `console.log` in production builds (Vite `drop_console` or similar). |
| Deep links / WebView | Open redirects | Audit any `postMessage` or external URLs in Capacitor WebView. |
| Permissions | Over-permissioning | Android manifest: keep location, camera, notifications only if used; document why each exists. |

---

## Pre-release QA (alpha)

- [ ] Cold start: splash → auth → role → home tab.
- [ ] Guest vs signed-in flows (profile load, limits).
- [ ] Core loop: swipe / map / post job (hirer) / apply (worker) as applicable.
- [ ] Chat open, send, unread badge.
- [ ] Bookings create / accept / decline (if in scope for alpha).
- [ ] Offline / airplane mode: graceful errors, no white screen.
- [ ] Android back button and safe areas on notched devices.
- [ ] Install from fresh APK over previous build (upgrade path if applicable).

---

## Build commands (reference)

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease   # requires release signing setup
```

For a quick **debug** APK on a device: `./gradlew assembleDebug` (unsigned release is not installable for distribution the same way).

**Last local build (example):** `./gradlew assembleRelease` produced `android/app/build/outputs/apk/release/app-release-unsigned.apk`. For Play or most testers you must sign with your release keystore (or use an **AAB** + Play App Signing). Unsigned release APKs are mainly useful after manual signing or for internal tooling.

---

## Removed unused screens (this audit)

The following had **no imports** outside the screens barrel and were deleted: legacy chat/matches (v1), unused appointments/login/payment verification screens, unused wrappers, duplicate map file, TrabahoTracker v2, old profile scraps, equipment/worker detail/bottom-nav wrappers that were never routed.

To restore any pattern (e.g. Firestore-backed past jobs), reintroduce a thin wrapper used from `App.tsx` rather than keeping dead files.
