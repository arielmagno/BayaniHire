# Booking / Chat to Work-Thread Migration Map

Last updated: 2026-05-31

## Goal

Map the current booking and chat implementation to the target work-thread model before wiring QR verified start.

Target outcome:

- general client-worker chat remains available for relationship messaging
- one concrete work item remains the source of truth for operational work
- one active work item gets its own dedicated work thread or scoped work context
- `in_progress` is entered only through verified-start flow, not generic chat or direct booking shortcuts

This map supports the rule already locked in:

- normal path into `in_progress`:
  - `confirmed -> check_in_pending -> verified QR/PIN flow -> in_progress`

## Current architecture map

### 1. General relationship chat

Primary files:

- [src/lib/messagingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/messagingAPI.ts)
- [src/types/messaging.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/types/messaging.ts)
- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)
- [src/components/screens/ChatInterface.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterface.v2.tsx)

Current behavior:

- one conversation is created per user pair via `getOrCreateConversation(...)`
- all normal chat messages, notifications, typing, unread counts, and attachments are conversation-scoped
- booking system messages are injected into this same conversation
- legacy job state is also stored per `conversationId` in local storage

Important current coupling:

- `getOrCreateConversation(...)` keys by sorted participant ids only
- therefore the same client and worker pair always reuse the same relationship thread
- this is correct for general messaging
- this is not sufficient for active work state when multiple jobs exist over time

### 2. Booking lifecycle

Primary files:

- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)
- [src/lib/bookingChatNotifications.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingChatNotifications.ts)
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
- [src/lib/bookingPublicSnapshot.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingPublicSnapshot.ts)

Current behavior:

- a booking document already exists as the real work item candidate
- booking statuses already drive the lifecycle:
  - `pending_worker`
  - `confirmed`
  - `in_progress`
  - `completed`
  - plus decline/cancel/change states
- worker responses update the booking doc directly
- public worker work history already subscribes to booking-backed snapshots

Important current coupling:

- `clientStartBookingLifecycle(...)` still posts operational system events into the generic conversation
- QR success still resolves through booking lifecycle helpers before dedicated work threads exist
- booking UI is rendered inside generic chat through `BookingChatRequestCard`

### 3. Legacy conversation-scoped work state

Primary file:

- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)

Current behavior:

- wrapper reads and writes `jobStatus_${conversationId}` in local storage
- wrapper exposes `handleStartJob()` and `handleCompleteJob()` that:
  - mutate local UI state
  - persist local storage state
  - send plain chat text like `Job started!`
- legacy controls are suppressed when booking workflow messages exist, but the code path still exists

Why this is unsafe:

- `conversationId` is relationship-scoped, not work-item-scoped
- the same client-worker pair can have more than one job over time
- local storage state tied to `conversationId` cannot distinguish which job is active

## File-by-file current state to target state

### A. `src/lib/messagingAPI.ts`

Current role:

- owns relationship conversations and raw messages

Keep:

- `conversations` as general relationship chat
- `messages` for general relationship messages
- typing, unread count, message notifications, image attachments

Change:

- do not let relationship conversation become the operational work container
- add support for a separate work-thread identity model
- future direction:
  - either add `threadType: 'general' | 'work'`
  - or create a separate `workThreads` / `workThreadMessages` model

Recommendation:

- keep `conversations` unchanged for general chat
- create separate work-thread storage rather than overloading participant conversations

### B. `src/types/messaging.ts`

Current role:

- message model supports booking events on generic conversation messages

Keep:

- generic message model for relationship chat
- booking system events as a transitional mechanism

Change:

- add explicit work-thread event support
- split event ownership:
  - relationship chat events
  - work-thread lifecycle events

Recommended additions:

- `workThreadId?: string`
- `workItemId?: string`
- expanded events:
  - `booking_check_in_pending`
  - `booking_check_in_verified`
  - `booking_check_in_failed`
  - `booking_progress_update`

### C. `src/lib/bookingAPI.ts`

Current role:

- true source of booking lifecycle

Keep:

- booking document as the current work-item anchor
- worker/client permissions around booking ownership
- public snapshot reconciliation

Change:

- stop allowing normal `confirmed -> in_progress` direct transitions
- replace with:
  - `confirmed -> check_in_pending`
  - only verified-start success can move to `in_progress`
- add new fields:
  - `workThreadId`
  - `checkInState`
  - `checkInStartedAt`
  - verification metadata or separate check-in record reference

Recommended target role:

- bookings remain the operational work item for v1
- work-thread id is attached to booking
- QR flow and progress logs attach to booking id / workThreadId

Implementation status:

- `check_in_pending` has been added to the booking lifecycle
- direct normal `confirmed -> in_progress` transitions are now blocked
- the remaining gap is that lifecycle events still land in the relationship chat until dedicated work threads ship

### D. `src/lib/bookingChatNotifications.ts`

Current role:

- bridges booking lifecycle into generic chat

Keep:

- worker/client notification intent
- booking-created and booking-response pings while the booking is still in coordination

Change:

- booking initiation and completion system messages should ultimately target work thread, not the relationship chat, once work thread exists
- `clientStartBookingLifecycle(...)` is no longer the first normal start action
- `clientInitiateBookingCheckInLifecycle(...)` now:
  - moves booking to `check_in_pending`
  - writes `booking_check_in_pending` system event to chat
- once work threads ship, those lifecycle events should move from relationship chat to the work thread

Target split:

- relationship chat:
  - coordination before work starts
  - scheduling clarification
  - informal discussion
- work thread:
  - verified start
  - progress updates
  - completion events
  - evidence trail

### E. `src/components/screens/BookingChatRequestCard.tsx`

Current role:

- renders booking details and lifecycle controls inside generic chat

Keep:

- summary card design and real-time booking subscription
- worker confirm/decline/change actions during scheduling phase

Change:

- client `Simulan ang trabaho` button should no longer directly start work
- once booking is `confirmed`, CTA should become:
  - `Start work with Verified Check-In`
- click should navigate/open work-thread-scoped QR flow
- completion form should eventually live in work detail or work thread after active work begins

Target behavior by state:

- `pending_worker` / `pending`:
  - okay to remain visible in relationship chat
- `confirmed`:
  - show link/CTA into dedicated work thread
- `check_in_pending`:
  - show pending verification state
- `in_progress`:
  - main active controls belong in work thread / work detail, not generic chat card
- `completed`:
  - relationship chat may show summary event, but canonical record belongs to work thread + booking detail

### F. `src/components/screens/ChatInterfaceWrapper.v2.tsx`

Current role:

- wrapper for relationship chat
- still holds legacy job-state shortcuts in local storage

Remove or replace:

- `jobStatus_${conversationId}` local-storage state
- `handleStartJob()` local conversation shortcut
- `handleCompleteJob()` local conversation shortcut
- any assumption that job start/complete can be represented by conversation state alone

Keep:

- messaging subscription
- typing
- presence
- pre-match guard
- pin/archive/delete chat behavior

Target behavior:

- wrapper remains relationship-chat-only
- if there is an active work item between the users, show a scoped link/banner:
  - `Open active work thread`
- do not own active work state here

### G. `src/components/screens/ChatInterface.v2.tsx`

Current role:

- renders both normal chat and booking cards in one conversation timeline
- still contains legacy `Start work with {matchName}` CTA when not suppressed

Keep:

- generic chat UI
- rendering of transitional booking/system cards during coordination

Remove or replace:

- legacy bottom CTA for direct conversation-scoped start work

Target behavior:

- generic chat never starts work directly
- if a dedicated active work item exists, show a navigation affordance into the work thread

### H. `src/lib/bookingPublicSnapshot.ts`

Current role:

- public profile-safe history for confirmed / in-progress / completed work

Keep:

- public snapshot concept

Change later:

- no urgent structural change required
- optional future improvement:
  - include whether work used verified start
  - never expose private check-in metadata publicly

## Target model

### Relationship chat vs work thread

#### 1. Relationship chat

Purpose:

- discovery follow-up
- general coordination
- pre-booking or pre-start conversation
- informal messages across the relationship lifetime

Identity:

- keyed by user pair

Can show:

- booking created / booking responded events
- invitation and acceptance summaries
- link to active work thread

Must not own:

- canonical active work state
- verified-start status
- progress evidence timeline
- completion authority

#### 2. Work thread

Purpose:

- one dedicated operational thread for one concrete booking/work item

Identity:

- keyed by `bookingId` for v1
- future-friendly alias: `workItemId`

Owns:

- check-in pending event
- verified start event
- progress notes/photos
- issue flags
- completion summary
- audit trail links

Relationship to booking:

- booking gets `workThreadId`
- work thread references:
  - `bookingId`
  - `jobId` if available
  - `clientId`
  - `workerId`
  - `status`

## Recommended migration sequence

### Phase 1. Stop conversation-scoped work state

Files:

- [src/components/screens/ChatInterfaceWrapper.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterfaceWrapper.v2.tsx)
- [src/components/screens/ChatInterface.v2.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/ChatInterface.v2.tsx)

Tasks:

1. Remove local-storage `jobStatus_${conversationId}` behavior
2. Remove legacy direct start/complete chat CTA path
3. Keep only booking-backed or future work-thread-backed lifecycle UI

### Phase 2. Attach thread identity to booking

Files:

- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)
- new work-thread data layer

Tasks:

1. Add `workThreadId` to booking
2. Create work thread when booking becomes operationally committed
3. Decide exact trigger:
   - recommended: create at `confirmed`
   - acceptable fallback: create at first `Start work` attempt before QR

Recommended:

- create at `confirmed` so all start-work activity already has a scoped home

### Phase 3. Move start-work into booking-scoped verified start

Files:

- [src/lib/bookingAPI.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingAPI.ts)
- [src/lib/bookingChatNotifications.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/lib/bookingChatNotifications.ts)
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
- [src/components/screens/QRCheckin.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/QRCheckin.tsx)

Tasks:

1. Replace direct `clientStartBookingJob(...)` CTA path
2. Add `check_in_pending`
3. Open QR verified-start flow for exact `bookingId`
4. On success:
   - write audit record
   - transition booking to `in_progress`
   - post work-thread system event

### Phase 4. Move active-work logging into work thread

Files:

- new work-thread UI
- [src/components/screens/BookingChatRequestCard.tsx](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/components/screens/BookingChatRequestCard.tsx)
- [src/types/messaging.ts](/Users/ariel.magno/Documents/Projects/BayaniHire-main/src/types/messaging.ts)

Tasks:

1. Add structured progress updates
2. Add photo logging to work thread
3. Move completion summary and evidence ownership to work thread / work detail

## Concrete current-to-target responsibility table

| Concern | Current owner | Problem | Target owner |
|---|---|---|---|
| relationship messaging | `conversations` + `messages` | okay | keep as-is |
| active work state | booking + conversation localStorage + chat CTA | split ownership | booking/work item only |
| start work action | `BookingChatRequestCard` -> `clientInitiateBookingCheckInLifecycle(...)` -> `QRCheckin` | still relationship-chat adjacent until work threads exist | verified-start flow on exact booking/work thread |
| booking system events | generic conversation messages | mixes coordination and operations | work thread for operational events |
| progress photos | completion photos only on booking | no active work log | structured work-thread updates |
| worker/client multiple jobs over time | one conversation reused | ambiguous operational context | one work thread per active work item |
| public worker work history | booking public snapshot | okay | keep, with optional verified-start flag later |

## Biggest blockers before QR wiring

Resolved:

1. `clientStartBookingJob(...)` no longer allows a normal direct `confirmed -> in_progress` transition
2. `BookingChatRequestCard` no longer exposes a direct legacy start-work shortcut
3. `ChatInterfaceWrapper.v2.tsx` no longer owns conversation-scoped local work state
4. `ChatInterface.v2.tsx` no longer contains the legacy start-work CTA

Remaining:

1. `clientStartBookingLifecycle(...)` still posts operational lifecycle events into relationship chat because work threads do not exist yet
2. `QRCheckin` is still a verified-start foundation screen, not a fully persisted evidence workflow
3. `workThreadId` and dedicated work-thread creation are still not implemented

## Recommended next implementation slice

1. Remove legacy conversation-scoped start/complete behavior
2. Add `check_in_pending` to booking lifecycle
3. Add `workThreadId` to booking model
4. Add work-thread creation helper and lifecycle ownership
5. Rewire `Start work` into `Start Work with Verified Check-In`
6. Only then wire the QR success transition into `in_progress`
