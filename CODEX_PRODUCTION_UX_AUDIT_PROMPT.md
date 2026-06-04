# BayaniHire Production UX Audit Prompt

Use this prompt in Codex when you want a deep product, UX, and interaction audit of the app before production readiness.

```text
Audit the BayaniHire web app for production readiness from a UX, UI consistency, and workflow perspective.

Context
- This is a role-based marketplace app with worker and client flows.
- The audit must evaluate the app as a real product, not just as isolated screens.
- Review both implementation and user experience.
- Ground the audit in the actual codebase, existing design system, and the live UI if a local app is available.

Primary goals
1. Audit animation consistency and microinteractions across the app.
2. Identify and map the end-to-end user journeys for both client and worker.
3. Evaluate consistency against the existing BayaniHire design system.
4. Identify UX friction, unclear flows, usability issues, scalability concerns, and production-readiness gaps.
5. Surface concrete fixes in priority order.

Audit scope

1. User journeys
- Map the worker journey from onboarding to:
  - account setup
  - profile completion
  - browsing jobs
  - opening job details
  - sending job applications
  - tracking application status
  - getting accepted / shortlisted / rejected
  - messaging / calling
  - matching or transitioning into confirmed work
  - booking / active work / completion where applicable
- Map the client journey from onboarding to:
  - role selection / setup
  - profile completion
  - posting a job
  - reviewing applicants
  - shortlisting / accepting
  - matching / hiring
  - messaging / coordination
  - moving work into active / completed states
- For each journey, identify:
  - entry points
  - key screens
  - decision points
  - dead ends
  - confusing transitions
  - duplicate paths
  - missing feedback states
  - unclear ownership of actions

2. Animation and microinteraction audit
- Review whether animations feel like one system rather than screen-by-screen one-offs.
- Check:
  - motion timing consistency
  - easing / spring consistency
  - hover, tap, press, loading, success, empty, and transition states
  - whether animations help comprehension or create noise
  - whether microinteractions reinforce hierarchy and affordance
  - whether motion is overused, underused, or inconsistent
  - whether interaction feedback is clear on desktop and mobile
- Identify where animations are missing, excessive, or visually inconsistent.
- Call out places where celebratory, status, or loading interactions should be standardized.

3. Design system consistency audit
- Use the design system source of truth in:
  - src/styles/design-tokens.ts
  - src/index.css
  - shared UI primitives under src/components/ui
- Evaluate consistency in:
  - color token usage
  - typography hierarchy
  - spacing rhythm
  - radius and shadow usage
  - button patterns
  - cards, pills, badges, inputs, modals, and empty states
  - icon usage
  - tone of labels and CTA language
- Identify screens or components that visually drift from the system.
- Flag hardcoded visual decisions, ad hoc styles, or components that should be systematized.

4. Ease of use and UX quality
- Evaluate:
  - clarity of next steps
  - information hierarchy
  - scanability
  - cognitive load
  - form burden
  - trust and confidence cues
  - accessibility basics
  - mobile ergonomics
  - touch target quality
  - error prevention and recovery
  - empty / loading / error states
- Identify where a first-time user could get lost or hesitate.
- Identify jargon, ambiguous labels, or places where status language is unclear.

5. Scalability and production readiness
- Identify places where the current UX may break down as the product grows, such as:
  - more jobs
  - more applications
  - more messages
  - more worker states
  - more client states
  - more notifications
  - more edge cases
- Look for workflows that currently work only because data volume is small.
- Call out navigation, filtering, status models, and screen structures that may become hard to manage.

6. Friction and UX violations
- Identify:
  - unnecessary steps
  - repeated decisions
  - hidden actions
  - overloaded screens
  - weak affordances
  - inconsistent button meanings
  - missing system feedback
  - unclear state transitions
  - violations of expected marketplace UX conventions
  - places where worker and client mental models are not aligned

Repo-specific areas to inspect
- Onboarding and role setup:
  - src/components/screens/OnboardingFlow.tsx
  - src/components/screens/OnboardingPurpose.tsx
  - src/components/screens/OnboardingSkills.tsx
  - src/components/screens/OnboardingLocation.tsx
  - src/components/screens/ProfileSetupWizard.tsx
  - src/components/screens/RoleSelectionScreen.tsx
- Worker flow:
  - src/components/screens/AllJobsScreen.tsx
  - src/components/screens/WorkerJobDetailScreen.tsx
  - src/components/screens/ApplicationsTab.tsx
  - src/components/screens/WorkerBookingRequestsScreen.tsx
  - src/components/screens/WorkerMgaTrabahoTab.tsx
  - src/components/screens/MatchesList.v2.tsx
- Client flow:
  - src/components/screens/PostJobScreen.tsx
  - src/components/screens/ApplicantJobPostingScreen.tsx
  - src/components/screens/JobDetailScreen.tsx
  - src/components/screens/EditJobScreen.tsx
  - src/components/screens/BookingScreen.tsx
- Shared / structural UI:
  - src/App.tsx
  - src/components/ui/Button.tsx
  - src/components/ui/Card.tsx
  - src/components/ui/Input.tsx
  - src/components/screens/BottomNavigation.v2.tsx
  - src/components/screens/EmptyState.tsx
  - src/components/screens/MatchNotificationModal.tsx
- Logic / workflow context if needed:
  - src/types/workflow.ts
  - src/types/matching.ts
  - src/lib/matchingAPI.ts
  - src/lib/bookingAPI.ts

How to work
- First, inspect the relevant files and infer the intended end-to-end workflows.
- If the local app can be run, also audit the live experience and compare it against the code.
- Be specific and evidence-based.
- Reference concrete files and components when possible.
- Distinguish between:
  - visual inconsistency
  - interaction inconsistency
  - workflow confusion
  - product logic gaps
  - scalability risks
- Prioritize issues by severity and user impact.

Required output format

1. Executive summary
- Give a short overall assessment of production readiness.
- State the top 5 issues blocking a polished production launch.

2. Journey maps
- Worker journey:
  - list steps from onboarding to application to hiring / active work
  - identify friction, drop-off risk, and unclear states at each step
- Client journey:
  - list steps from onboarding to posting to reviewing applicants to hiring / matching
  - identify friction, drop-off risk, and unclear states at each step

3. Findings by category
- Animation and microinteractions
- Design system consistency
- Ease of use
- Workflow clarity
- Scalability risks
- UX violations / production polish gaps

4. Issue log
- For each issue include:
  - severity: critical / high / medium / low
  - affected user: worker / client / both
  - screen or component
  - what is happening
  - why it is a problem
  - recommended fix

5. Consistency matrix
- Summarize where the app is consistent vs inconsistent across:
  - buttons
  - cards
  - forms
  - status pills
  - page transitions
  - empty states
  - loading states
  - motion behavior
  - CTA hierarchy

6. Production-readiness recommendations
- Provide:
  - quick wins for this week
  - medium-sized improvements
  - foundational system improvements

Important instructions
- Do not give generic UX advice.
- Do not assume flows are good just because components exist.
- Be honest and critical where needed.
- Focus on real user behavior and production readiness.
- Prefer concrete recommendations over abstract critique.
- If something appears ambiguous in the code, say so explicitly and explain the user risk.
```

Suggested usage
- Use this when you want a full audit pass.
- Pair it with a browser-based review if the app is running locally.
- Best follow-up prompt: "Now turn the findings into a prioritized implementation plan with component-level fixes."

---

# Production UX Stabilization Progress

This section tracks what has already been implemented from the production audit and stabilization plan, what is partially complete, and what should happen next.

Last updated: 2026-05-31

## Current status

- `P0 foundation`: mostly complete
- `P1 core workflow cleanup`: partially complete
- `P2 system polish`: not started in a systematic way

## What has been completed

### 1. Route-backed navigation foundation

Status: `Completed for core launch journeys`

Implemented:
- Added route parsing/building in [src/lib/appRoutes.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/appRoutes.ts)
- Added route-backed identity for:
  - discovery
  - swipe
  - messages
  - chat
  - user profile
  - worker profile
  - all jobs
  - post job
  - job detail
  - edit job
  - booking
  - settings
  - accessibility
  - manage availability
  - verification
  - worker job detail
  - sent invitations
  - pricing
- Added browser history integration in [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)
- Added popstate/back-forward handling for routed screens
- Added refresh-safe route hydration for:
  - worker profiles by `profileId`
  - bookings by `bookingId`
  - applications by `applicationId`
  - chats by `conversationId`

Notes:
- The app still contains some non-routed legacy screens and modals.
- The critical production journeys are now on a real URL foundation.

### 2. Worker swipe flow changed from direct apply to review-first

Status: `Completed`

Implemented:
- Reworked [src/components/screens/JobSelectionModal.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/JobSelectionModal.tsx)
- Changed worker-like-employer flow from:
  - swipe
  - implicit interest sent
  - direct application
- To:
  - swipe
  - review open jobs
  - open job detail
  - apply from the actual job flow

Specific changes:
- Removed misleading “Interest Sent!” framing
- Renamed action from direct apply to review job
- Modal now routes into job detail instead of silently applying

### 3. Post-job success now keeps the client inside the hiring workflow

Status: `Completed`

Implemented:
- Updated [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)
- After posting a job, users now land on that specific job detail screen
- This replaces the older flow that dumped users back into profile

Why this matters:
- Keeps clients in job management context
- Makes the next action obvious
- Supports production hiring loops better

### 4. Applicant review state model improved on client side

Status: `Completed`

Implemented in [src/components/screens/JobDetailScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/JobDetailScreen.tsx):
- Added filters for:
  - all
  - applied
  - viewed
  - shortlisted
  - accepted
  - declined
- Expanded employer action handling beyond `pending`
- Actions now support applications in:
  - pending
  - viewed
  - shortlisted
- Improved status labels:
  - `Pending` -> `Applied`
  - `Rejected` -> `Declined`

Why this matters:
- The UI now reflects more of the actual application state model
- Clients can reason about mid-funnel applicants more clearly

### 5. Worker application tracking cleaned up

Status: `Completed`

Implemented in [src/components/screens/ApplicationsTab.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ApplicationsTab.tsx):
- Removed fake hardcoded distance
- Removed ranking / response-time style trust-risk panels
- Replaced emoji-heavy status labels with production-ready language
- Added filter structure for:
  - applied
  - viewed
  - shortlisted
  - accepted
  - declined
- Added `Review Job Details` CTA from worker application cards

Why this matters:
- Reduces fake precision
- Makes application states more trustworthy
- Reinforces job-detail-as-decision-surface

### 6. Worker job detail state framing improved

Status: `Completed`

Implemented in [src/components/screens/WorkerJobDetailScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/WorkerJobDetailScreen.tsx):
- Better distinction between:
  - application detail
  - accepted application ready for coordination
  - confirmed/in-progress booking
- Improved subtitle and header framing
- Clarified that booking and application are not the same state

### 7. Client-side worker profile CTA hierarchy was updated

Status: `Completed`

Implemented across:
- [src/components/screens/PublicUserProfileScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/PublicUserProfileScreen.tsx)
- [src/components/screens/UnifiedProfile.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/UnifiedProfile.tsx)
- [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)

New CTA order:
1. `Invite to Job`
2. `Book Now`
3. `Message first instead`

Why this matters:
- Makes job-first hiring the primary system behavior
- Keeps booking available without letting it define the workflow

### 8. Real job invitation flow from worker profiles

Status: `Completed`

Implemented:
- Added invite-to-job modal in [src/components/screens/InviteWorkerToJobModal.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/InviteWorkerToJobModal.tsx)
- Uses existing `createJobInvitation(...)` workflow
- Lets a client:
  - choose one of their active jobs
  - add an optional note
  - send a structured invite

Empty-state behavior:
- If the client has no active jobs, the modal pushes them toward `Post a Job`

### 9. Sent invitations management view for clients

Status: `Completed`

Implemented:
- Added [src/components/screens/SentInvitationsScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/SentInvitationsScreen.tsx)
- Added `/invitations/sent` route in [src/lib/appRoutes.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/appRoutes.ts)
- Added screen case and navigation wiring in [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)
- Added employer dashboard entry point in:
  - [src/components/screens/DashboardTab.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/DashboardTab.tsx)
  - [src/components/screens/UnifiedProfile.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/UnifiedProfile.tsx)
- After sending a job invite, the user is now routed directly to Sent Invitations

Current capabilities:
- Track invitation status
- Filter invitations
- Open related job
- Open worker profile
- Message accepted workers

## What is partially complete

### 1. Canonical workflow unification

Status: `Partially complete`

Done:
- Swipe now means interest and review, not direct apply
- Invite-to-job now exists as a real structured hiring path
- Post-job flows and sent invitations better support job-first hiring

Still remaining:
- Direct booking is still active and visible in the main workflow
- Some older match/chat/booking assumptions still coexist with the new job-first model
- Workflow language is improved in spots, but not yet unified end-to-end

### 2. Beta flow containment

Status: `Partially complete`

Done:
- Some primary flows now avoid older placeholders
- Settings has been expanded and is becoming a better containment surface

Still remaining:
- Mock/demo/incomplete flows still exist in the app shell
- `job-invitations`, `past-jobs`, `trabaho-tracker`, `qr-checkin`, and related flows still need explicit production-readiness decisions
- Primary navigation still includes or can reach flows that should likely be downgraded or labeled beta

### 3. Onboarding and role simplification

Status: `Not yet implemented beyond existing app behavior`

Still remaining:
- Consolidate legacy onboarding screens
- Keep one authenticated onboarding/setup path
- Make role switching explicitly global and consistent

### 4. Design-system normalization

Status: `Not yet systematically implemented`

Done:
- Some copy and status cleanup
- CTA hierarchy improved on client-side worker profiles

Still remaining:
- Remove undefined token drift on launch-critical screens
- Standardize headers, buttons, cards, pills, and empty states
- Audit hardcoded visual styles across core flows

### 5. Motion and microinteraction normalization

Status: `Not yet systematically implemented`

Done:
- Some transactional flows are less misleading now
- A shimmer effect was previously removed from a profile CTA

Still remaining:
- Define motion tokens
- Standardize screen transitions, taps, success states, and modal behavior
- Reduce hover-first or overly decorative interaction behavior in mobile-first flows

## Remaining high-priority work

### P0 / P1 next

1. Contain incomplete and beta flows
- Decide which flows are launch-ready
- Remove or downgrade unfinished flows from primary navigation
- Clearly label beta-only tools when retained

2. Normalize client hiring workflow end-to-end
- Ensure all client flows converge cleanly through:
  - invite to job
  - applicant review
  - acceptance
  - coordination
  - active work

3. Normalize worker state surfaces
- Align:
  - applications
  - invitations
  - bookings
  - accepted work
- Make the worker’s “what happens next” state unmistakable

5. Harden worker application -> active work workflow
- Introduce a canonical pre-work to active-work state model
- Remove ambiguity between:
  - accepted application
  - confirmed booking
  - in-progress work
  - completed work
- Prevent duplicate or conflicting active-work initiation from the same chat thread
- Ensure client-side start-job actions are tied to a specific work item, not just the conversation

4. Simplify onboarding and role logic
- Retire redundant onboarding screens from primary routing
- Define one clear global role mode behavior for dual-role users

### P2 after that

1. Launch-critical design system pass
- Buttons
- cards
- badges
- forms
- headers
- loading and empty states

2. Motion system pass
- transition tokens
- modal tokens
- tap/press feedback
- success and loading states

3. Copy and tone pass
- unify worker/client language
- reduce mixed metaphors between matching, booking, and hiring

## Recommended next implementation order

1. Beta flow containment and launch-scope cleanup
2. Worker invitation + application + booking surface unification
3. Onboarding and role cleanup
4. Design-system normalization on launch-critical screens
5. Motion and microinteraction system pass

## Workflow hardening notes

### Current implementation risk discovered

Status: `Newly identified architecture risk`

Relevant files:
- [src/lib/jobAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/jobAPI.ts)
- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)
- [src/lib/bookingChatNotifications.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingChatNotifications.ts)
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
- [src/components/screens/WorkerJobDetailScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/WorkerJobDetailScreen.tsx)
- [src/components/screens/ApplicantJobPostingScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ApplicantJobPostingScreen.tsx)
- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)

Observed risks:
- `applyToJob(...)` does not yet appear to block duplicate applications by the same worker to the same job.
- `hireApplicantForJob(...)` marks the job `filled` immediately when one worker is accepted, but active work still happens later through booking-style flows.
- `clientStartBookingJob(...)` is correctly tied to a specific booking, but some chat UI state is still tracked at the conversation level rather than the work-item level.
- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx) currently keeps `jobStatus_${conversationId}` in local storage, which is unsafe if multiple jobs or bookings exist in the same chat.
- A single client-worker chat can represent more than one work item over time, but parts of the UI still behave as if one conversation equals one job lifecycle.

### Edge cases to design for next

Worker apply flow:
- Worker taps apply twice because of lag / retry / refresh.
- Worker applies, job gets filled before the application write finishes.
- Worker already has an existing application for the same job.
- Worker was previously rejected or withdrew, then tries to re-apply.
- Worker gets both:
  - a job invitation
  - a public job posting path
  for the same client/job pair.

Client acceptance and job start:
- Client accepts a worker for a job but never creates a concrete work-initiation artifact.
- Client has two accepted work items with the same worker in the same conversation.
- Client starts the wrong job from chat because the chat surface is conversation-scoped rather than work-item-scoped.
- Client starts one job while another confirmed booking with the same worker is already in progress.
- Client accidentally starts two separate jobs on the same day for one worker.

Scheduling and conflicts:
- Worker is accepted for multiple jobs with overlapping dates.
- Worker already has a confirmed or in-progress booking for the same time window.
- Client re-books the same worker before the earlier work is completed.
- A job application is accepted after a separate booking already exists for the same worker and client.

State and communication:
- Notification or chat card opens the wrong work item when several exist in the same thread.
- Worker sees `accepted` in one surface and `waiting` or `scheduled` in another.
- Client sees a job as `filled` while operational work has not actually started yet.
- Readiness to call / message / start work is not tied to a canonical state.

### Recommended hardening direction

1. Separate hiring outcome from active work initiation
- `application accepted` should mean:
  - candidate selected
  - coordination ready
- It should not implicitly mean:
  - work started
  - scheduling completed

2. Make one work item the source of truth for start / complete
- Starting a job must always target a specific `booking` or future `engagement` record.
- Conversation-level job state should be removed for launch-critical flows.

3. Replace conversation-scoped job status with work-item-scoped state
- Remove `jobStatus_${conversationId}` style tracking from chat workflows.
- Use `bookingId` or a future canonical `engagementId` instead.

4. Add server/data guards for duplicate and conflicting actions
- one active application per worker per job
- one accepted worker per job
- prevent starting a second active work item when business rules disallow it
- prevent overlapping confirmed bookings when worker availability conflicts

5. Clarify the canonical launch state model
- Suggested launch state chain:
  - `job discovered`
  - `application submitted`
  - `application viewed`
  - `shortlisted`
  - `accepted`
  - `coordination ready`
  - `booking confirmed`
  - `in progress`
  - `completed`

### Recommended implementation sequence for this hardening pass

1. Add duplicate-application protection in `applyToJob(...)`.
2. Remove conversation-level job-status storage and move job initiation state to specific booking/work-item IDs.
3. Define one canonical “start work” gate:
- Only confirmed bookings can be started.
- Accepted applications must first become a concrete scheduled work item.
4. Add conflict checks for:
- overlapping work
- second in-progress job for the same worker/client pair where not allowed
- stale accepted applications after a job is already operationally committed
5. Update worker and client detail screens so each surface tells the user exactly:
- what item they are looking at
- what state it is in
- what the next valid action is

### Locked product decisions

Status: `Confirmed by product direction`

These decisions are now treated as the intended production workflow unless explicitly changed later.

1. A worker cannot take on a second active job before the first one is completed.
- If a worker already has a currently committed work item, they should not be able to:
  - start another job
  - move another job into active work
- Product direction also indicates we should strongly consider blocking new applications once a worker is already committed to a current job lifecycle.

2. One worker only per job posting.
- A client may review many applicants.
- A client ultimately hires only one worker per job post.
- Once one worker is chosen for that job:
  - that worker becomes the selected hire
  - all other pending applicants should be automatically rejected

3. One active job gets its own work thread.
- A conversation can exist between a client and worker for general communication.
- But once a specific active work item begins, it should have its own dedicated work thread or equivalent scoped context.
- This prevents ambiguity when more than one work item exists between the same two users over time.

### Implementation implications of locked decisions

1. Worker availability lock
- Define exactly which states count as “already committed”.
- Recommended lock states:
  - `accepted`
  - `coordination ready`
  - `booking confirmed`
  - `in progress`
- Once in one of these states, the worker should be blocked from:
  - applying to another job
  - confirming another booking
  - starting another work item

2. Auto-rejection rule
- `hireApplicantForJob(...)` already trends in the right direction by selecting one worker and rejecting other pending applicants.
- This should be treated as a canonical invariant for production:
  - one job post
  - one selected worker
  - all other pending candidates rejected automatically

3. Dedicated work-thread creation
- When a hire becomes operationally active, create a dedicated work thread keyed to the specific work item.
- Do not let `conversationId` alone represent active work state.
- Future start / complete / work logs / QR check-in / proof / review actions should all attach to:
  - `bookingId`
  - or a future `engagementId`

4. Apply-flow gating
- Before allowing a worker to apply, check:
  - no existing application for the same job
  - worker does not already have a conflicting committed job
  - job is still active and unfilled
- If blocked, show a clear reason:
  - “Finish your current confirmed job before applying to a new one.”

5. Start-work gating
- Before client can start work:
  - worker must already be the chosen worker for that specific job
  - the work item must be concretely scheduled / confirmed
  - no other active work item for that worker is currently open
- If a conflict exists, the client should see a specific blocker message rather than a generic error.

### QR verified-start execution tracking

Status: `Spec completed, implementation started`

Canonical rule now locked:
- `QR success` is the only normal path into `in_progress`.
- `Start work` must move a confirmed work item into `check_in_pending`, not directly into `in_progress`.
- Any non-standard start must be treated as an exception path:
  - flagged
  - auditable
  - manual-review based
  - never the default user flow

Primary spec:
- [QR_VERIFIED_START_WORKFLOW_SPEC.md](/Users/ariel.magno/Documents/Projects/BayaniHire-main/QR_VERIFIED_START_WORKFLOW_SPEC.md)

Execution status:
- `Spec and lifecycle definition`: completed
- `Booking/chat to work-thread migration map`: completed
- `Legacy conversation-scoped job state removal`: completed
- `Dedicated work-thread architecture`: not started
- `Confirmed -> check_in_pending -> in_progress guarded transition`: completed
- `QR success as only normal start path`: foundation implemented
- `Manual exception path and audit flags`: not started
- `Structured work-log photo updates`: not started
- `English copy normalization on touched chat/booking screens`: in progress

Supporting migration doc:
- [BOOKING_CHAT_WORK_THREAD_MIGRATION_MAP.md](/Users/ariel.magno/Documents/Projects/BayaniHire-main/BOOKING_CHAT_WORK_THREAD_MIGRATION_MAP.md)

Current code signals:
- [src/components/screens/QRCheckin.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/QRCheckin.tsx) already contains a strong prototype:
  - QR payload generation
  - expiring code
  - GPS proximity check
  - PIN fallback
- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts) now enforces:
  - `confirmed -> check_in_pending`
  - only `check_in_pending -> in_progress`
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx) now routes the client-side `Start Work` CTA into verified check-in instead of directly starting work.

Recommended insertion point:
- QR check-in should sit between:
  - `booking confirmed`
  - and `in progress`
- In other words:
  - client taps `Start work`
  - app opens QR check-in flow
  - both parties verify presence
  - only then does status move to `in_progress`

Tracked state model:
- `confirmed`
- `check_in_pending`
- `in_progress`
- `completed`

Required invariant:
- normal user flow may not transition directly:
  - `confirmed -> in_progress`
- the only normal path is:
  - `confirmed -> check_in_pending -> verified QR/PIN flow -> in_progress`
- any exception path must route through:
  - `manual_review`

Recommended production workflow:
1. Worker is selected for the job.
2. A concrete booking / engagement is created.
3. A dedicated work thread is created for that specific work item.
4. On the scheduled day, client chooses `Start work`.
5. App opens `QR check-in` inside the dedicated work thread / work detail surface.
6. Worker and client scan each other’s QR codes.
7. GPS proximity verifies they are co-located within the allowed radius.
8. If successful:
- mark work item `in_progress`
- post a system message in the dedicated work thread
- attach start timestamp and check-in evidence
9. During work:
- both sides can post progress updates
- photos can be logged into the dedicated work thread
10. On completion:
- optionally repeat QR check-out
- mark work `completed`

Tracked implementation tasks:
1. Remove any normal UI shortcut that can set a confirmed work item directly to `in_progress`.
2. Gate `Start work` so it only opens verified check-in for one exact work item.
3. Persist `check_in_pending` before the QR flow begins.
4. Make verified QR/PIN success the only standard state transition into `in_progress`.
5. Route abnormal start attempts into `manual_review` with:
- `verificationException = true`
- reason
- actor
- system event in the work thread
6. Ensure all progress photos and work updates are written to the dedicated work thread, never generic chat.

Current architecture blockers identified in the migration map:
1. `clientStartBookingLifecycle(...)` still posts lifecycle events into the relationship chat because dedicated work threads are not implemented yet.
2. `QRCheckin.tsx` still operates as a strong prototype screen and does not yet persist full verification evidence records.
3. `Manual exception path` and audit flags are still not implemented.
4. `BookingChatRequestCard.tsx` still renders the start-work action inside generic chat instead of a dedicated work-thread / verified-start surface.

Recommended feature boundaries:
- QR check-in should apply to `confirmed work items`, not raw applications.
- QR check-in should not live on the generic conversation alone; it should belong to the dedicated work thread / work item.
- Photo updates during active work should be scoped to the active work thread, not the general client-worker chat.

### Product positioning read

Potential value:
- This is a genuinely distinctive trust-and-proof feature for local service marketplaces.
- It is especially compelling for:
  - home services
  - short-term labor
  - hourly in-person work
  - first-time client-worker relationships
- It can help with:
  - proof of arrival
  - proof that work actually began
  - dispute reduction
  - stronger professionalism and accountability

Why it could attract users:
- Clients get stronger trust and operational control.
- Workers get protection against disputes like:
  - “They never showed up”
  - “They started late”
  - “Work was never started”
- It can become a memorable differentiator if communicated as:
  - safer
  - verified
  - transparent
  rather than as surveillance

Main risk:
- If this becomes too mandatory, too technical, or too slow, it can feel high-friction and hurt adoption.

Recommended positioning:
- Market it as:
  - `Verified Start`
  - `Protected Check-In`
  - `BayaniHire Verified Arrival`
- Avoid framing it as rigid attendance control.

### QR edge cases to design for

1. Worker and client are present, but GPS is inaccurate indoors.
2. One user denies location permission.
3. One user has low battery or camera problems.
4. QR expires during arrival.
5. One person arrives first and the other is late.
6. Worker starts one active job and should be blocked from starting another.
7. Two historical jobs exist with the same user pair, so check-in must target the correct work item.
8. A user tries to check into the wrong job thread.
9. A client wants to log progress photos after start.
10. Completion requires proof, but the user is already offline or leaving the work site.

### Recommended launch-safe rules

1. QR check-in is available only after booking / engagement is confirmed.
2. QR check-in starts a specific work item, never a conversation.
3. One worker can have only one active work item at a time.
4. GPS proximity should be a strong signal, but keep a fallback:
- PIN
- manual exception path
- flagged audit trail
5. Progress photos should post into the dedicated work thread as structured updates:
- `arrival photo`
- `work in progress`
- `completion proof`
6. `in_progress` is a verified-start state, not a convenience state.
7. `manual_review` is the only acceptable exception path if verified start cannot be completed but support or policy allows work to proceed.

### Recommended implementation order for QR

1. Tie `Start work` to a specific confirmed booking / engagement only.
2. Move QR start flow into the dedicated work thread / work detail surface.
3. On successful QR check-in:
- update work item to `in_progress`
- write audit metadata
- post system event to the work thread
4. Add a blocked exception path:
- failed normal verification cannot directly start work
- exception handling must route through `manual_review`
5. Add structured photo logging during `in_progress`.
6. Decide whether to add mirrored QR check-out for completion in v1 or later.

### English-default copy rollout

Status: `Started on booking/chat workflow surfaces`

Completed in this slice:
- Removed the legacy conversation-scoped job-state demo UI from:
  - [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)
  - [src/components/screens/ChatInterface.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterface.v2.tsx)
- Normalized booking/chat workflow copy to English in:
  - [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
  - [src/lib/bookingChatNotifications.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingChatNotifications.ts)
  - [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)
  - [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)

Still remaining:
- Many non-English screens and toasts still exist elsewhere in the app.
- A full English-default copy pass should be tracked separately as a repo-wide polish initiative.

## Files materially changed so far

- [src/lib/appRoutes.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/appRoutes.ts)
- [src/App.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/App.tsx)
- [src/components/screens/JobSelectionModal.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/JobSelectionModal.tsx)
- [src/components/screens/JobDetailScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/JobDetailScreen.tsx)
- [src/components/screens/ApplicationsTab.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ApplicationsTab.tsx)
- [src/components/screens/WorkerJobDetailScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/WorkerJobDetailScreen.tsx)
- [src/components/screens/PublicUserProfileScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/PublicUserProfileScreen.tsx)
- [src/components/screens/UnifiedProfile.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/UnifiedProfile.tsx)
- [src/components/screens/InviteWorkerToJobModal.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/InviteWorkerToJobModal.tsx)
- [src/components/screens/SentInvitationsScreen.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/SentInvitationsScreen.tsx)
- [src/components/screens/DashboardTab.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/DashboardTab.tsx)
- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)
- [src/components/screens/ChatInterface.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterface.v2.tsx)
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
- [src/lib/bookingChatNotifications.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingChatNotifications.ts)
- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)

## Notes for the next Codex pass

Use this file as the source of truth for progress.

Do not re-do these already completed items:
- route-backed core journey foundation
- worker swipe review-first conversion
- post-job redirect into job detail
- applicant review filter expansion
- worker application tracker cleanup
- worker-profile CTA conversion to invite-first
- invite-to-job modal
- sent invitations client management view

Start from the remaining high-priority work instead.
