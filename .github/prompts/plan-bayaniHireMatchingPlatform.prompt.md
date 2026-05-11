# Plan: Transform BayaniHire into Tinder-Style Matching Platform

## TL;DR

Transform BayaniHire from a discovery marketplace into a **swipe-to-match platform** optimized for low digital literacy users. Implement free mutual matching with premium revenue streams (₱199-499/month subscriptions), create dual modes (skilled workers vs equipment rentals), simplify onboarding to 3 taps, add intelligent matching algorithm, and build trust through progressive verification tiers.

**Approach**: Incremental transformation - preserve existing grid/map views as "Browse All" mode while adding new swipe interface as primary discovery method. Split skilled workers and equipment rentals into separate experiences with unified architecture.

## Milestones (Sequential, Testable)

Each milestone must pass its test criteria before proceeding to the next. This ensures quality at every step and prevents building on unstable foundations.

---

### **MILESTONE 0: Design & Prototyping** 🎨

_Create the visual blueprint before writing code_

**Scope:**

1. **Design system** - Color palette, typography, spacing scale, component library
2. **UI style guide** - Visual direction optimized for low digital literacy + modern aesthetics
3. **High-fidelity Figma screens** - 15-20 key screens covering all user flows
4. **Interactive prototype** - Clickable Figma prototype for user testing
5. **Design tokens** - Export design variables for development (colors, spacing, border radius)
6. **Accessibility check** - Color contrast ratios, touch target sizes (min 44x44px)

**UI Scheme Recommendations:**

**Color Palette (Accessible & Filipino-Optimized):**

- **Primary:** `#16A696` Teal (existing brand color - trust, professionalism)
- **Primary Dark:** `#0E7A6F` (for hover states)
- **Secondary:** `#FDB913` Mango Yellow (existing - optimism, energy)
- **Accent:** `#FF6B6B` Coral Red (super likes, urgent actions)
- **Success:** `#51CF66` Green (matches, verifications)
- **Background:** `#F8F9FA` Off-white (reduces eye strain)
- **Surface:** `#FFFFFF` White (cards, modals)
- **Text Primary:** `#212529` Near-black (readable)
- **Text Secondary:** `#6C757D` Gray (supporting text)

**Typography:**

- **Headings:** Inter Bold (clean, modern, highly legible)
- **Body:** Inter Regular (web-safe, optimized for screens)
- **Buttons:** Inter SemiBold (clear hierarchy)
- **Sizes:** 14px body, 16px buttons, 20-24px headings (mobile-first, easy to read)

**Design Style:**

- **Rounded corners:** 16-20px (friendly, approachable)
- **Shadows:** Soft, elevated (cards feel tangible)
- **Icons:** Lucide React (consistent with codebase, 500+ icons)
- **Illustrations:** Simple, flat style (fast to understand)
- **White space:** Generous (prevents overwhelming users)
- **Animations:** Subtle, purposeful (swipe feedback, match celebration)

**Figma Screens to Create (Organized by Flow):**

**Authentication & Onboarding (4 screens):**

1. **Splash/Welcome** - App logo, "Get Started" button, language selector
2. **Onboarding Screen 1** - "What brings you here?" (3 large buttons: I need help, I offer services, Both)
3. **Onboarding Screen 2** - "What skills?" (Visual 15-icon grid: plumber, electrician, carpenter, etc.)
4. **Onboarding Screen 3** - "Your area?" (Map preview with auto-detect, manual input fallback)

**Core Swipe Experience (5 screens):** 5. **Card Stack View** - Main swipe interface with worker profile card (photo, name, skills, distance, rating, 2 cards behind) 6. **Profile Detail Modal** - Expanded view (tap card): full portfolio gallery, reviews, availability, verification badges 7. **Match Notification Modal** - "It's a Match!" celebration with animated confetti, worker photos, "Send Message" CTA 8. **Empty State** - "No more profiles nearby" with "Expand Distance" or "Browse All" options 9. **Daily Limit Reached** - Free tier paywall: "You've used 10 likes today. Upgrade to BayaniPro for unlimited?"

**Messaging & Matches (2 screens):** 10. **Matches List** - Grid of matched profiles with "Worker Matches" / "Rental Matches" tabs 11. **Chat Interface** - Simple messaging with safe meetup guidelines banner at top

**Dual-Mode & Navigation (3 screens):** 12. **Mode Selector** - First-launch choice: "👷 Find Skilled Workers" vs "🛠️ Rent Equipment" (large cards with illustrations) 13. **Bottom Navigation** - 5 tabs: For You (swipe), Browse All (grid), Matches, Profile, More 14. **Equipment Rental Card** - Variant of worker card with rental-specific info (daily rate, deposit, available dates)

**Premium & Monetization (2 screens):** 15. **See Who Liked You** - Premium feature: blurred grid of profiles, "Upgrade to see who liked you" 16. **Pricing Page** - 3-tier cards: Free, BayaniPro ₱199/mo, BayaniPremier ₱499/mo with feature comparison

**Profile & Settings (2 screens):** 17. **User Profile** - Own profile with edit mode: photo, skills, portfolio, verification status, KB Credits balance 18. **Verification Flow** - Tiered verification: Phone OTP, Portfolio Upload, Gov ID Upload (step-by-step wizard)

**Browse All (Fallback Mode) (1 screen):** 19. **Grid/Map View** - Existing BayaniHire interface preserved as "Browse All" tab

**Bonus (Optional but Recommended):** 20. **Tutorial Overlay** - 5 contextual tooltips: "Swipe right to like", "Tap for full profile", etc. 21. **Voice Input UI** - Microphone button with waveform animation, "Speak your skills in Tagalog or English"

**Test Criteria (Go/No-Go):**

- ✅ All 15-20 screens designed in Figma with consistent design system
- ✅ Interactive prototype: User can click through onboarding → swipe → match → message
- ✅ Accessibility: All text passes WCAG AA contrast (4.5:1 minimum)
- ✅ Touch targets: All buttons/cards ≥44x44px (thumb-friendly)
- ✅ Design tokens exported (colors, spacing, typography) ready for development
- ✅ 5 low-literacy users test prototype: >80% can complete onboarding without instruction
- ✅ Team alignment: Stakeholders approve visual direction

**Success Metric:** Can non-technical users navigate prototype intuitively? Design feels modern yet familiar?

**Dependencies:** None (foundational)

**Estimated Duration:** 2-3 weeks (1 week design system + 1-2 weeks screens + testing)

**Deliverables:**

- Figma file with all screens (shared link)
- Design system documentation (colors, typography, spacing)
- Interactive prototype (clickable Figma)
- Exported assets (icons, illustrations, logo variations)
- Design tokens JSON file for development

---

### **✅ MILESTONE 1: Core Matching Foundation** 🔧 **[COMPLETED]**

_Build the technical backbone for swipe-to-match_

**Scope:**

1. ✅ **Database schema** - Created Firestore collections: `likes`, `matches`, `preferences`, `cardStacks`
2. ✅ **Matching algorithm** - Implemented two-way skill-based matching with fuzzy matching and synonyms (src/lib/skillMatching.ts)
3. ✅ **Card stack generation** - Generates personalized stack based on user type (client shows workers, worker shows clients needing their skills)
4. ✅ **Mutual match detection** - Implemented in matchingAPI.ts, creates match document on mutual like
5. ✅ **Basic API layer** - Complete in src/context/MatchContext.tsx: swipe(), loadCardStack(), recordSwipe()

**Test Criteria (Go/No-Go):**

- ✅ Algorithm generates 9 matching profiles for test user (60 workers + 15 clients in MockData.ts)
- ✅ Score calculation working with skill matching (plumbing/plumber/pipe synonyms, etc.)
- ✅ Swipe creates like document in Firestore with correct userId/targetId
- ✅ Mutual like triggers match creation (implemented in recordSwipe)
- ✅ Card stack refreshes with progressive distance expansion (25km → 50km → 100km)
- ✅ Demo mode bypass implemented for testing without Firebase

**Success Metric:** ✅ Can programmatically create matches between test users. Algorithm produces sensible recommendations.

**Dependencies:** None (foundational)

**Completed:** January 2026

---

### **✅ MILESTONE 2: Basic Swipe Experience (MVP)** 📱 **[COMPLETED]**

_Ship minimum viable matching experience_

**Scope:**

1. ✅ **Swipe card component** - Complete with gesture controls (CardStackView.tsx) + button mode for accessibility
2. ✅ **Mode selector** - Dynamic current user based on profileType ('provider' vs 'seeker') in App.tsx
3. ✅ **Simplified onboarding** - 3-screen flow implemented: OnboardingPurpose → OnboardingSkills → OnboardingLocation
4. ✅ **Match notification** - MatchNotificationModal with animated confetti and handshake icon (job context)
5. ✅ **Basic messaging** - ChatInterface component ready for matched pairs
6. ✅ **Profile view** - ProfileDetailModal with full skills, portfolio, ratings, distance, verification tiers

**Additional Features Implemented:**

- ✅ Accessibility features: Button mode with large touch targets (44x44px+), text size controls (normal/large/xlarge)
- ✅ Filipino/English bilingual labels ("GUSTO / INTERESTED", "SKIP / PASS")
- ✅ Handshake icons replacing hearts for professional job matching context
- ✅ Enhanced name visibility with dark background overlay and strong text shadows
- ✅ Brand color skill badges with high contrast (yellow/black, teal/white, green/black alternating)

**Test Criteria (Go/No-Go):**

- ✅ New user can swipe through profiles in demo mode <5 seconds
- ✅ Swipe gestures work smoothly with visual feedback (MATCH/PASS indicators)
- ✅ Match notification appears with handshake celebration
- ✅ Can view full profile details by tapping card
- ✅ Button mode provides accessible alternative to gestures for elderly/low-literacy users
- ✅ 60 test worker profiles + 15 client profiles created in MockData.ts

**Success Metric:** ✅ Demo mode allows testing full flow: onboarding → swipe → match detection. UI optimized for low digital literacy.

**Dependencies:** Milestone 1 (needs matching algorithm + database)

**Completed:** January 2026

---

### **✅ MILESTONE 3: Trust, Discovery & Algorithm V2** 🔍 **[COMPLETED]**

_Improve matching quality and build user confidence_

**Scope:**

1. ✅ **Progressive verification tiers** - Visual badges on cards (Tier 1-4), CheckCircle icon for verified profiles
2. ✅ **Reputation system** - Display on cards: rating (Star icon), response time, testimonials in ProfileDetailModal
3. ✅ **Enhanced algorithm** - Two-way skill matching implemented:
   - Clients see workers who OFFER the skills they NEED
   - Workers see clients who NEED the skills they OFFER
   - Fuzzy matching with synonym groups (plumbing/plumber/pipe, electrical/electrician/wiring, etc.)
4. ✅ **Availability filters** - "Available Now" badge displayed with Clock icon, availability data in profile
5. ✅ **Safety features** - Report button, block functionality in ProfileDetailModal, safe meetup guidelines
6. ✅ **Browse All mode** - Preserved as EmptyState fallback (removed auto-redirect per user requirement)

**Additional Features Implemented:**

- ✅ Distance-based filtering with progressive radius expansion (25km → 50km → 100km)
- ✅ 36 real Metro Cebu locations across Cebu City, Mandaue, Lapu-Lapu
- ✅ Portfolio samples, certification samples, testimonial templates in MockData
- ✅ Match reason badges ("Great skill match", "Highly rated nearby") on cards

**Test Criteria (Go/No-Go):**

- ✅ Verification badges display correctly on cards
- ✅ Portfolio, testimonials, certifications visible in profile modal
- ✅ Enhanced algorithm finds 9 matching profiles for test client user
- ✅ Skill matching validates: client needing "Plumbing" sees plumbers, not electricians
- ✅ Availability filter works: "Available Now" badge shows for currently available workers
- ✅ Report and block buttons functional in profile view
- ✅ Distance calculations accurate using haversine formula

**Success Metric:** ✅ Trust signals visible and functional. Algorithm shows intelligent two-way matching. Safety features in place.

**Dependencies:** Milestone 2 (needs basic app working)

**Completed:** January 2026

---

## 🎯 **CURRENT STATUS (May 2026)**

**What's Working:**

- ✅ Full swipe-to-match experience with 60 worker + 15 client test profiles
- ✅ Two-way intelligent skill matching (clients ↔ workers)
- ✅ Demo mode for offline testing (bypasses Firebase)
- ✅ Accessibility-first design: button mode, large text, bilingual labels
- ✅ Professional job matching branding (handshake icons, not hearts)
- ✅ Trust signals: verification badges, ratings, testimonials
- ✅ Distance-based filtering with auto-expansion
- ✅ High-contrast UI optimized for readability
- ✅ **Payment integration ready** (GCash, Maya, Cards via PayMongo)
- ✅ **Feature toggle system** for community-first growth

**Strategic Decision:**
🎉 **FREE FOR FIRST 1,000 USERS** - No daily limits, no paywall until we reach 1,000 registered users. This allows us to:

- Build real community with authentic users
- Validate product-market fit
- Collect feedback and improve matching
- Create viral growth through word-of-mouth
- Reward early adopters with lifetime Pro features

**Recent Implementations:**

- ✅ Affordable pricing: ₱129 Pro, ₱219 Premier (down from ₱199/₱499)
- ✅ Feature flag system (src/lib/featureFlags.ts)
- ✅ Early Access UI with progress tracking
- ✅ Automatic monetization at 1,000 users
- ✅ PayMongo integration (GCash/Maya/Cards)

**Next Priority: User Growth (0 → 1,000 users)**
Focus on barangay partnerships, referral programs, and organic growth before monetization.

---

### **🔜 MILESTONE 4: Premium Monetization** 💰 **[ON HOLD UNTIL 1,000 USERS]**

**Status:** Feature complete, but disabled via feature flags until user count reaches 1,000.

**Why On Hold:**

- Community-first strategy: Build user base before monetizing
- First 1,000 users get lifetime unlimited access (₱1,548/year value)
- Creates urgency and FOMO for early signups
- Validates product-market fit with real engagement data

**Trigger:** Automatically enables when `CURRENT_USER_COUNT >= 1000` in `src/lib/featureFlags.ts`

_Introduce revenue streams while keeping matching free_

**Scope:**

1. **Free tier limits** - Implement 10 likes/day cap, track daily usage (src/context/MatchContext.tsx already has dailyLikeCount)
2. **Subscription tiers** - BayaniPro (₱129/month), BayaniPremier (₱219/month) with **PayMongo integration**
   - **Payment methods:** GCash, Maya (PayMaya), Credit/Debit Cards, GrabPay
   - **Why PayMongo:** Single API covers all Philippine payment methods, subscription billing built-in, startup-friendly approval (2-3 days)
   - **Fees:** 3.5% + ₱15 per transaction
   - **Net revenue:** Pro: ₱109.48/month, Premier: ₱196.33/month (affordable for Filipino users, still profitable)
3. **Premium features** - "See who liked you" (blurred grid), undo last swipe, unlimited likes, priority in card stacks
4. **Profile boost** - 1-hour 10x visibility multiplier, live stats dashboard during boost, 1 free/month or ₱49 à la carte
5. **Promotional economy** - Remove ₱15 unlock fee, keep KB Credits for: boosts, listing promotions, gifting. Referral rewards: 200 KB + 1 week Pro trial
6. **Paywall UI** - Interstitial when hitting free limits, pricing page with GCash/Maya/Card icons, subscription management

**Test Criteria (Go/No-Go):**

- ✅ Free user hits 10-like limit, paywall appears with upgrade options
- ✅ Test payment flow completes successfully with GCash (test mode), Maya (test mode), test credit card
- ✅ Premium features unlock immediately after PayMongo webhook confirmation
- ✅ "See who liked you" shows correct blurred profiles, tap redirects to swipe interface
- ✅ Boost multiplies visibility: test user appears in top 5 for 100+ compatible users during 1-hour window
- ✅ Referral code generates correctly, inviter receives rewards when invitee signs up
- ✅ Subscription auto-renews on test account (PayMongo test mode with 1-day billing cycle)
- ✅ Webhook handler processes payment.paid, subscription.cancelled, payment.failed events correctly
- ✅ Payment method selection UI shows GCash/Maya/Card icons with clear labels

**Success Metric:** Payment processing secure and functional with Philippine payment methods? Premium features provide clear value? Analytics show >3% conversion in test group?

**Implementation Notes:**

- **PayMongo Setup:** Sign up at paymongo.com, get API keys (test + live), whitelist webhook URL
- **Test Mode:** Use test GCash numbers (09171234567), test Maya (test@maya.com), test cards (4343434343434343)
- **Files to Create:**
  - `src/lib/payments/paymongo.ts` - PayMongo API client
  - `src/lib/payments/subscriptions.ts` - Subscription management logic
  - `src/components/screens/PricingPage.tsx` - Subscription tiers UI
  - `src/components/screens/PaymentMethodSelector.tsx` - GCash/Maya/Card selection
  - `functions/webhooks/paymongo.ts` - Webhook handler for payment events

**Dependencies:** Milestone 3 (needs trust features to justify premium)

**Estimated Duration:** 2-3 weeks

---

### **MILESTONE 5: Dual-Mode Experience** 🔄

_Activate equipment rentals as parallel marketplace_

**Scope:**

1. **Rental data model** - Separate `equipmentListings` collection with fields: dailyRate, deposit, availability calendar, pickup/delivery options
2. **Rental algorithm** - Adjust weights: price (50%), distance (40%), ratings (10%). Match on date availability
3. **Mode switching UI** - Header toggle: "👷 Skilled Workers" ⇄ "🛠️ Equipment", persist preference, separate card stacks
4. **Rental-specific flows** - Listing creation form for equipment, date picker for availability, instant-book vs approval-required toggle
5. **Unified notifications** - Separate tabs: "Worker Matches" vs "Rental Matches", clear labeling
6. **Cross-promotion** - After worker match, suggest "Also check out equipment rentals" (and vice versa)

**Test Criteria (Go/No-Go):**

- ✅ Can create equipment listing with photos, price, availability calendar
- ✅ Rental card stack shows only equipment, scoring favors price over skills
- ✅ Mode toggle switches between workers/rentals without state leakage
- ✅ Date-based matching works: searching "May 10-12" shows only available equipment
- ✅ Instant-book rental sends confirmation immediately, approval-required shows pending state
- ✅ Notifications clearly separate worker vs rental matches
- ✅ 3 test users successfully rent equipment end-to-end

**Success Metric:** Both modes function independently? User understands distinction? Cross-promotion drives engagement in both modes?

**Dependencies:** Milestone 2 (reuses swipe architecture)

**Estimated Duration:** 2-3 weeks

---

### **MILESTONE 6: Scale & Optimization** ⚡

_Prepare for high-volume usage_

**Scope:**

1. **Offline-first architecture** - Service Worker caches 50 cards, queue likes/passes offline, sync when reconnected
2. **Performance optimization** - Image compression (WebP), lazy loading, CDN (Cloudinary), code splitting, prefetch next 10 profiles
3. **Analytics integration** - Track: DAU/MAU, swipe rate, match rate, message rate, booking rate, premium conversion. Funnel visualization, cohort retention
4. **Voice input** - "Speak your skills" button on onboarding, Web Speech API for Tagalog/English, auto-match to categories
5. **Visual tutorial** - 5-screen animated walkthrough on first launch, contextual tooltips (first swipe, first match), skip option
6. **Viral features** - Post-match social sharing ("Found a great plumber!"), success stories page, referral leaderboard

**Test Criteria (Go/No-Go):**

- ✅ App loads in <3 seconds on throttled 3G connection
- ✅ Offline: Can swipe 20 cards without internet, likes sync when reconnected
- ✅ Images load progressively, <500KB total for 10 cards
- ✅ Analytics dashboard shows real-time metrics, no data loss
- ✅ Voice input: 90%+ accuracy for 20 test phrases in Tagalog/English
- ✅ Tutorial completion rate >70% (users who don't skip)
- ✅ Referral link sharing works on WhatsApp/Facebook/SMS

**Success Metric:** Performance targets met? App usable offline? Analytics providing actionable insights?

**Dependencies:** Milestone 4 (needs premium features for conversion tracking)

**Estimated Duration:** 2-3 weeks

---

### **MILESTONE 7: Production Launch Readiness** 🚀

_Security, admin tools, beta validation_

**Scope:**

1. **Security audit** - Firestore rules review (users can't access others' likes/preferences), rate limiting (max 100 swipes/hour), input sanitization, XSS protection
2. **Admin dashboard** - Verification queue with bulk approve/reject, fraud detection (fake profiles, spam patterns), support ticket system, market health metrics (supply/demand per region)
3. **Worker recruitment assets** - Landing page with earnings calculator, SMS campaign templates, physical poster designs with QR codes, barangay partnership pitch deck
4. **Beta testing program** - Recruit 200 users (100 workers, 100 clients) in 1 barangay (e.g., Barangay Lahug, Cebu), 2-week closed beta with feedback surveys
5. **Monitoring & alerting** - Sentry for error tracking, Firebase Performance Monitoring, uptime checks, alert triggers (>5% error rate, <99% uptime)
6. **SEO foundation** - Public worker profiles (opt-in), sitemap.xml, meta tags, robots.txt, Google Search Console setup

**Test Criteria (Go/No-Go):**

- ✅ Security audit passes: Zero critical vulnerabilities, Firestore rules prevent unauthorized access
- ✅ Rate limiting prevents abuse: Bot accounts blocked after exceeding limits
- ✅ Admin can process 50 verifications in <10 minutes using bulk actions
- ✅ Beta users achieve: >40% match rate, >60% Day 7 retention, <5% critical issue reports
- ✅ Average onboarding time <45 seconds (measured across 100 beta users)
- ✅ Premium conversion >3% in beta cohort
- ✅ Monitoring alerts fire correctly when error rate increases
- ✅ Public profiles indexed by Google within 48 hours

**Success Metric:** Beta success metrics met? Security audit passes? Admin tools sufficient for scale?

**Dependencies:** All previous milestones (final validation before public launch)

**Estimated Duration:** 3-4 weeks + 2-week beta period

---

### **POST-LAUNCH: Continuous Optimization** 📊

_Iterate based on real user data_

**Ongoing Activities:**

- A/B test algorithm weights to improve match rate
- Monitor premium conversion funnel, optimize paywall messaging
- Expand worker recruitment to new barangays/cities
- Add advanced filters: certifications, insurance, language spoken
- Build skill assessment tests for higher verification tiers
- Integrate payment processing (cash → Stripe/PayMongo)
- Launch iOS app (currently web-based)

**3-Month Success Targets:**

- 5,000 active users (60% workers, 40% clients)
- 35%+ match rate (industry benchmark: 25%)
- 50% Day 30 retention
- 5%+ premium conversion rate
- ₱500K monthly revenue (subscriptions + boosts)
- 4.5+ star rating on app stores
- <1% critical safety issues

**Total Timeline:** 20-27 weeks (5-7 months) from design kickoff to public launch

---

## Relevant Files

**New Files to Create:**

- `src/lib/matchingAlgorithm.ts` - Scoring logic, compatibility calculation, card stack generation
- `src/components/SwipeCard.tsx` - Card stack UI with gesture controls
- `src/components/OnboardingFlow.tsx` - 3-screen simplified signup
- `src/components/ModeSelector.tsx` - Dual-mode toggle (workers vs rentals)
- `src/components/PremiumPaywall.tsx` - Subscription upsell modals
- `src/components/VerificationFlow.tsx` - Tiered verification UI
- `src/lib/premiumFeatures.ts` - Feature flag checks, entitlement logic
- `src/context/MatchContext.tsx` - Real-time match state, likes, card stack
- `src/lib/voiceInput.ts` - Web Speech API integration

**Files to Modify:**

- `src/App.tsx` - Add mode selection route, swipe card route, preserve browse mode
- `src/context/AppContext.tsx` - Add `selectedMode`, `premiumTier`, `preferences` to user state
- `src/components/ListingCard.tsx` - Reuse layout for swipe card content
- `src/lib/firebase.ts` - Add collections: `likes`, `matches`, `subscriptions`, `verificationTiers`
- `src/MockData.ts` - Add mock preferences, likes, matches for development
- `src/locales/translations.ts` - Add keys: swipe actions, onboarding, premium features, verification tiers

**Firestore Collections to Add:**

- `likes/{id}` - Schema: `{userId, targetId, type: 'like'|'superlike'|'pass', timestamp}`
- `matches/{id}` - Schema: `{user1Id, user2Id, matchedAt, conversationId, status: 'active'|'archived'}`
- `preferences/{userId}` - Schema: `{seekingSkills: [], maxDistance: number, priceRange: {min, max}, availability: {}}`
- `subscriptions/{userId}` - Schema: `{tier: 'free'|'pro'|'premier', startDate, endDate, autoRenew}`
- `verificationTiers/{userId}` - Schema: `{tier: 1-4, documents: [], reviewedAt, reviewedBy}`

---

## Decisions & Assumptions

**Confirmed Decisions:**

- ✅ Free mutual matching (remove ₱15 KB unlock fee)
- ✅ Premium revenue: Subscriptions (₱199/₱499) + à la carte boosts
- ✅ Two-sided platform (workers AND clients can seek/offer)
- ✅ Dual modes: Skilled workers + equipment rentals (separate views, unified architecture)
- ✅ Onboarding priority: Ultra-simple, <30s, visual over text
- ✅ Differentiation: Optimized for low digital literacy (voice input, visual tooltips, 3-tap onboarding)

**Assumptions:**

- Voice input will increase conversion by 20%+ (validate in beta)
- "See who liked you" drives 40% premium conversions (industry benchmark from dating apps)
- Matching algorithm improves match rate from current ~15% to 30%+ (requires A/B testing)
- Free tier limitations (10 likes/day) won't overly restrict usage (90% of users won't hit limit)
- Workers will opt into public profiles for SEO (incentivize with "Get 5x more views")

**Out of Scope (Future Phases):**

- ❌ In-app video calls (use external: WhatsApp, Messenger)
- ❌ Payment processing (keep cash-based for now, add Stripe later)
- ❌ AI chatbot for support (manual support initially)
- ❌ Multi-language UI beyond EN/TL/CEB (add if expanding beyond Philippines)
- ❌ Background check integrations (manual Tier 4 verification initially)
- ❌ Skill assessments/tests (rely on portfolios + reviews for now)

---

## Milestone Dependencies Visualization

```
M0 (Design) ──> M1 (Foundation) ─┬─> M2 (MVP) ──┬──> M3 (Trust) ──> M4 (Premium) ──> M6 (Scale) ──> M7 (Launch)
                                  │               │
                                  └───────────────┴──> M5 (Dual-Mode)
```

**Critical Path:** M0 → M1 → M2 → M3 → M4 → M6 → M7 (20-27 weeks / 5-7 months)
**Parallel Work:** M5 can start after M2, runs parallel to M3/M4
**Design-First:** M0 must complete before M1 begins (visual blueprint guides development)

---

## Risk Mitigation

**High-Risk Areas:**

1. **Matching algorithm quality** - Mitigation: Start with simple scoring, iterate based on data. A/B test improvements.
2. **Payment integration** - Mitigation: Use battle-tested providers (Stripe/PayMongo), extensive test mode validation.
3. **Low-literacy adoption** - Mitigation: Heavy user testing in beta, iterate on voice input and visual tutorial.
4. **Supply/demand imbalance** - Mitigation: Aggressive worker recruitment (M7), referral incentives (M4).
5. **Trust/safety incidents** - Mitigation: Progressive verification tiers, report system, block list, admin monitoring.

**Go/No-Go Gates:**

- Cannot proceed to M1 until M0 design is approved and prototype tested with users
- Cannot proceed to M2 until M1 algorithm produces quality recommendations
- Cannot proceed to M4 until M3 shows >30% match rate
- Cannot launch publicly until M7 beta achieves success criteria

---

## Further Considerations

1. **Matching Algorithm Weights**: Initial formula uses distance (40%) + skills (30%) + ratings (15%). Should we A/B test alternative weights, or add user control ("Prioritize: Distance, Skills, or Price")?
   - **Recommendation**: Start with fixed weights, add user control in M3 if match rate <30%

2. **Free Tier Like Limit**: Proposed 10 likes/day for free users. Industry benchmarks vary:
   - **Option A**: 10/day (conservative, drives premium)
   - **Option B**: 20/day (generous, slower premium conversion)
   - **Option C**: Dynamic (10/day initially, increase to 20 after 1 week active use)
   - **Recommendation**: Start with Option A, increase if conversion is too aggressive.

3. **Voice Input Languages**: Web Speech API supports Tagalog/English natively (free). Cebuano requires Google Cloud Speech (paid).
   - **Option A**: Launch with Tagalog/English only (90% coverage)
   - **Option B**: Include Cebuano from Day 1 (higher cost, broader appeal)
   - **Recommendation**: Option A for M6, add Cebuano in post-launch if Visayas adoption is high.

4. **Equipment Rental Match Logic**: Should rental matches be mutual (both approve) or instant-book?
   - **Option A**: Mutual match (consistency with worker matching)
   - **Option B**: Instant-book (faster, rental owner accepts/declines booking request)
   - **Recommendation**: Option B - rentals are less personal, speed matters more.

5. **Soft Launch Geography**: Beta test in 1 barangay or citywide?
   - **Option A**: 1 barangay (200 users, dense network effects)
   - **Option B**: City-wide (2000 users, broader validation)
   - **Recommendation**: Option A - easier to hit critical mass, faster feedback loops.
