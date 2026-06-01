# QR Verified Start Workflow Spec

Last updated: 2026-05-31

Related migration map:

- [BOOKING_CHAT_WORK_THREAD_MIGRATION_MAP.md](/Users/ariel.magno/Documents/Projects/BayaniHire-main/BOOKING_CHAT_WORK_THREAD_MIGRATION_MAP.md)

## Purpose

Define a production-ready QR check-in workflow that:

- verifies that client and worker are physically co-present
- moves a confirmed work item into `in_progress`
- creates an auditable start-of-work record
- supports structured progress updates and photos during active work
- avoids ambiguity when the same client and worker have more than one job over time

This spec assumes the following locked product decisions:

1. One worker cannot have a second active job until the first is completed.
2. One worker is hired per job posting.
3. One active job gets its own dedicated work thread.

## Product goal

This feature should feel like:

- verified start of work
- worker and client protection
- dispute reduction
- a differentiated trust feature for in-person service work

It should not feel like:

- rigid attendance surveillance
- a blocker on every low-stakes interaction
- generic chat activity

## Placement in the lifecycle

QR check-in belongs between:

- `booking confirmed`
- and `in_progress`

It does not belong to:

- job application state
- generic worker/client chat
- raw invitation state

Canonical path:

1. Client chooses worker for one job post.
2. System auto-rejects the other applicants.
3. A concrete work item exists:
   - current implementation: `booking`
   - future-friendly name: `engagement`
4. A dedicated work thread exists for that work item.
5. Work item enters `confirmed`.
6. Client taps `Start work`.
7. QR verification flow runs.
8. On success, work item enters `in_progress`.
9. Progress updates and photos are posted into the dedicated work thread.
10. Client completes the work item later.

## Scope for v1

Included:

- QR start-of-work verification
- GPS proximity signal
- PIN fallback
- system event written into work thread
- check-in audit metadata stored on the work item or related check-in record
- structured progress photo updates during `in_progress`

Not required for v1:

- QR check-out on completion
- background geofencing
- live worker tracking
- biometrics
- anti-spoof guarantees beyond practical marketplace protections

## Canonical entities

### 1. Job posting

Purpose:

- hiring funnel only

Relevant states:

- `active`
- `filled`

### 2. Job application

Purpose:

- worker interest and candidate selection

Relevant states:

- `pending`
- `viewed`
- `shortlisted`
- `accepted`
- `rejected`
- `withdrawn`

### 3. Work item

Current likely implementation anchor:

- `booking`

Future abstraction:

- `engagement`

Purpose:

- the one source of truth for actual work lifecycle

Relevant states:

- `pending_worker`
- `confirmed`
- `check_in_pending`
- `in_progress`
- `completed`
- `declined`
- `cancelled`
- `check_in_failed`
- `manual_review`

### 4. Work thread

Purpose:

- dedicated communication + audit surface for one active work item

This must be separate from:

- the general relationship chat

## State machine

### Hiring funnel

`job active`
-> worker applies
-> application `pending`
-> client reviews
-> client may mark `viewed` or `shortlisted`
-> client selects one worker
-> selected application `accepted`
-> other pending applications `rejected`

### Work initiation funnel

`application accepted`
-> concrete work item exists
-> work thread created
-> work item `confirmed`
-> client taps `Start work`
-> work item `check_in_pending`
-> QR verification attempt
-> success -> `in_progress`
-> failure recoverable -> stay `check_in_pending`
-> failure exceptional -> `manual_review`
-> client completes -> `completed`

### Important invariant

Only a `confirmed` work item may enter `check_in_pending`.

Only a successfully verified `check_in_pending` work item may become `in_progress`.

### Canonical transition rule

For production, `QR success` is the only normal path into `in_progress`.

That means:

- client tapping `Start work` does not directly start work
- booking confirmation alone does not start work
- chat actions do not start work
- generic admin or UI shortcuts should not move a normal work item into `in_progress`

Allowed paths:

1. Normal:
- `confirmed -> check_in_pending -> verified QR/PIN flow -> in_progress`

2. Exceptional:
- `confirmed -> check_in_pending -> manual_review`
- only support/admin-reviewed or explicitly flagged exception handling may later allow:
  - `manual_review -> in_progress`

Exception path rules:

- must write `verificationException = true`
- must store reason and actor
- must post a system event in the work thread
- must never be treated as the standard user flow

## Work-thread model

### Requirement

Each active work item gets its own thread or scoped message context.

Why:

- a client and worker may have multiple jobs over time
- a generic one-to-one chat is not a reliable place for active job state
- start-work, progress photos, and completion evidence must attach to one exact work item

### Recommended model

Option A: Separate work thread collection

- `workThreads/{workItemId}`
- references:
  - `workItemId`
  - `jobId`
  - `clientId`
  - `workerId`
  - `status`

Option B: Scoped thread on top of existing conversations

- keep general conversation for casual coordination
- add a dedicated thread id or context id for one active job

Recommended:

- Option A for clarity and future scalability

## Start-work UX flow

### Entry point

Primary entry point:

- client taps `Start work` on a `confirmed` work item

Where this should live:

- work detail screen
- work thread header/action area
- booking card for that specific work item

Not acceptable:

- start work from generic client-worker chat with no work-item scoping

### Screen flow

1. Client taps `Start work`
2. App validates preconditions
3. App opens `QR Verified Start`
4. Client sees:
   - work item title
   - worker identity
   - location status
   - QR code / PIN fallback
5. Worker scans client QR or client scans worker QR
6. App validates:
   - correct work item
   - both users match expected participants
   - QR not expired
   - proximity within allowed radius
7. On success:
   - mark work item `in_progress`
   - write check-in audit record
   - post system event in work thread
8. Work thread enters active-work mode with progress logging

## Preconditions before QR can open

All must be true:

1. User is the client for the work item
2. Work item exists
3. Work item status is `confirmed`
4. Worker for this work item is the selected worker
5. Worker has no other active work item
6. This work item has a dedicated work thread
7. Required participants are identifiable

## Validation rules during QR

### Hard validations

1. `workItemId` matches the exact work item being started
2. `clientId` and `workerId` match the expected participants
3. QR timestamp is valid and not expired
4. Work item is still in `check_in_pending`
5. No other active work item exists for the worker

### Soft validations

1. GPS proximity within threshold
2. device location permission available
3. device clock not wildly inconsistent

Recommended default threshold:

- `<= 300m` initially

Suggested future refinement:

- configurable by job type or urban density

## Failure handling

### Failure class A: recoverable user friction

Examples:

- QR expired
- camera permission denied
- location permission denied
- indoor GPS drift
- one person arrived first

Behavior:

- do not fail the work item permanently
- keep item in `check_in_pending`
- show exact blocker and next action

Recovery options:

- regenerate QR
- retry with refreshed location
- use PIN fallback
- wait and retry

### Failure class B: conflict or business-rule failure

Examples:

- worker already has another active work item
- wrong work item selected
- work item already started elsewhere
- stale client taps `Start work` after another state transition

Behavior:

- block transition
- return to work item detail
- show explicit conflict message

Examples of copy:

- `This worker already has an active job in progress. Finish that work before starting another one.`
- `This work item was already started from another device or flow.`

### Failure class C: trust or verification anomaly

Examples:

- repeated proximity mismatch
- QR payload mismatch
- suspicious repeated retries
- PIN fallback used with location denied

Behavior:

- allow configurable policy

Recommended v1 policy:

- allow controlled manual exception
- write audit flag
- move work item to `manual_review` or `in_progress` with `verification_exception = true`

Important constraint:

- do not allow the normal client UI to move a work item directly from failed verification into `in_progress`
- if an exception eventually moves work into `in_progress`, it must do so from a flagged exception/manual-review path

## PIN fallback policy

PIN exists for:

- accessibility
- camera issues
- device failure

PIN should not silently bypass all trust checks.

Recommended v1:

- PIN can replace QR scan
- but location/proximity should still be attempted
- if location is unavailable, log an exception flag

Suggested audit flags:

- `usedPinFallback`
- `locationDenied`
- `proximityUnavailable`
- `verificationException`

## Data model additions

### Option 1: Extend existing booking/work item doc

Add fields like:

```ts
checkInState?: 'not_started' | 'pending' | 'verified' | 'failed' | 'manual_review';
checkInStartedAt?: Timestamp;
checkInCompletedAt?: Timestamp;
checkInVerificationMethod?: 'qr' | 'pin';
checkInQrExpiresAt?: Timestamp;
checkInClientLocation?: { lat: number; lng: number; accuracy?: number };
checkInWorkerLocation?: { lat: number; lng: number; accuracy?: number };
checkInDistanceMeters?: number;
checkInProximityVerified?: boolean;
checkInVerificationException?: boolean;
checkInExceptionReason?: string;
workThreadId?: string;
```

### Option 2: Separate check-in record collection

Recommended for auditability:

`workCheckIns/{workItemId}` or `workCheckIns/{checkInId}`

Fields:

```ts
workItemId: string;
jobId: string;
clientId: string;
workerId: string;
type: 'start';
status: 'pending' | 'verified' | 'failed' | 'manual_review';
verificationMethod: 'qr' | 'pin';
qrIssuedAt: Timestamp;
qrExpiresAt: Timestamp;
clientScanAt?: Timestamp;
workerScanAt?: Timestamp;
clientLocation?: { lat: number; lng: number; accuracy?: number };
workerLocation?: { lat: number; lng: number; accuracy?: number };
distanceMeters?: number;
proximityVerified?: boolean;
verificationException?: boolean;
exceptionReason?: string;
createdAt: Timestamp;
updatedAt: Timestamp;
```

Recommended:

- separate check-in record collection for cleaner audit trails

## Messaging / work-thread events

Add new system message events:

```ts
type BookingMessageEvent =
  | 'booking_created'
  | 'booking_confirmed'
  | 'booking_declined'
  | 'booking_changes_requested'
  | 'booking_check_in_pending'
  | 'booking_check_in_verified'
  | 'booking_check_in_failed'
  | 'booking_started'
  | 'booking_progress_update'
  | 'booking_completed';
```

### Required system events

1. `booking_check_in_pending`
- client initiated verified start flow

2. `booking_check_in_verified`
- both parties verified
- work status becomes `in_progress`

3. `booking_check_in_failed`
- attempt failed or timed out

4. `booking_progress_update`
- structured work log entry with photo or note

## Progress photo logging during work

### Requirement

While `in_progress`, client and worker can add structured updates to the dedicated work thread.

Suggested update types:

- `arrival`
- `work_started`
- `progress`
- `issue`
- `completion_proof`

### UI model

Inside work thread:

- “Add update”
- attach photo
- optional caption
- timestamped and clearly marked as work-log update

### Why structured updates are better than plain chat images

- clearer auditability
- easier future timeline view
- better trust for both parties
- easier moderation and dispute support

## Conflict rules

### Worker-level

Block if worker already has:

- another `confirmed` work item if business rules treat that as already committed
- any `in_progress` work item
- any unresolved `check_in_pending` item for a different work item

### Client-level

Client can have multiple jobs across different workers, but:

- one work item per worker may be active at a time

### Job-level

One job posting can hire one worker only.

Once one worker is selected:

- other pending applicants are auto-rejected

## Offline and retry strategy

### If offline before check-in starts

- block verified start
- explain that connection is required for audit logging

### If network drops during check-in

- show resumable pending state
- keep work item in `check_in_pending`
- allow retry

### If network drops after verified check-in but before UI refresh

- server state wins
- on reload, work item should resolve to `in_progress`

## Security and abuse considerations

### v1 practical protections

- expiring QR
- work-item-scoped payload
- participant verification
- GPS proximity
- PIN fallback audit flags

### Things to avoid claiming

Do not market this as:

- impossible to spoof
- perfect proof of labor quality

Market it as:

- verified start
- added protection
- better accountability

## Suggested UI copy

### Start action

- `Start work with Verified Check-In`

### Subtext

- `Both of you must be present to verify the start of work.`

### Success state

- `Verified start complete`
- `Work is now in progress`

### Fallback

- `Camera or QR not working? Use secure PIN instead.`

### Conflict

- `This worker already has another active job. Finish that work before starting this one.`

## Rollout recommendation

### Phase 1

- Work item scoping
- dedicated work thread
- QR start flow
- proximity + PIN fallback
- status change to `in_progress`

### Phase 2

- structured progress photo updates
- completion proof updates
- support tooling and audit views

### Phase 3

- optional QR completion flow
- exception analytics
- trust scoring or dispute tooling

## Implementation checklist

### Backend/data

1. Add work-thread identity to work item
2. Add check-in state fields or separate check-in collection
3. Add conflict checks for active work uniqueness
4. Add server-safe transition rules for:
- `confirmed -> check_in_pending`
- `check_in_pending -> in_progress`
5. Enforce that normal `in_progress` transitions require verified check-in evidence
6. Treat any non-QR/PIN exception start as `manual_review` with audit flags, not as a standard transition

### Frontend

1. Move `Start work` to work-item-scoped flow only
2. Open QR check-in from work detail / work thread
3. Add pending / verified / failed states to UI
4. Add structured progress update composer with photos
5. Remove or block any shortcut CTA that bypasses verified check-in for normal users

### Messaging

1. Add work-thread-scoped system events
2. Remove conversation-level job state assumptions
3. Ensure QR and progress updates attach to one exact work item

## Recommended next implementation slice

If building this next, do it in this order:

1. Remove conversation-scoped active job state
2. Create dedicated work-thread model
3. Gate `Start work` behind confirmed work item only
4. Convert QR success into the only path to `in_progress`
5. Add structured progress photo updates
