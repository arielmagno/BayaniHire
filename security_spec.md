# Security Specification for KapitBahay

## Data Invariants
1. A `Listing` must have a valid `ownerId` matching the creator's UID.
2. `kbCreditBalance` cannot be negative.
3. An `Unlock` record can only be created if the user has >= 15 credits.
4. Users cannot modify their own `isVerified` status or `status` (Role).
5. Contact information (phone, address) is only visible if an `Unlock` record exists for that user-target pair. (Actually, for simplified rules, I'll restrict these fields to Owner or Admin, and we'll assume the client "unblurs" based on the `unlocks` collection check).

## The Dirty Dozen Payloads (Rejection Targets)
1. **Identity Theft**: Creating a listing with `ownerId` of another user.
2. **Infinite Wealth**: Manually updating `kbCreditBalance` to a higher value.
3. **Self-Promotion**: Updating `isVerified` to `true` on own profile.
4. **Price Manipulation**: Updating price of a listing owned by someone else.
5. **Unauthorized Unlock**: Creating an `Unlock` record without paying (needs transaction or existsAfter).
6. **Orphaned Unlock**: Unlocking a non-existent listing.
7. **Role Escalation**: Setting `status` to `admin` on signup.
8. **Negative Deposit**: Setting a negative `depositHold` (if implemented).
9. **Spam Listings**: Creating listings with 1MB of junk text in title.
10. **Identity Spoofing**: Updating `displayName` of another user.
11. **Shadow Field Injection**: Adding `isSuperUser: true` to a profile.
12. **Stale Transaction**: Creating a transaction with a hardcoded old timestamp.

## Firestore Rules Test Runner
(This would be `firestore.rules.test.ts` in a real environment, summarized here for the agent turn).
- `expect(createListingAsOtherUser).toFail()`
- `expect(increaseBalanceManually).toFail()`
- `expect(selfVerify).toFail()`
- `expect(unlockWithoutCredits).toFail()`
...and so on.
