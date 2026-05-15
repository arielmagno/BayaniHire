# Test User Configuration Guide

## Overview

BayaniHire includes a test mode configuration that allows specific users to:

- **Bypass daily swipe limits** (unlimited swipes)
- **Auto-match with designated test profiles** (instant matches for testing workflow)

This is useful for testing the complete hiring workflow without hitting daily limits.

## Configuration

### Environment Variables (.env)

```env
# Enable test mode features
VITE_TEST_MODE_ENABLED=true

# Comma-separated list of test user IDs (unlimited swipes)
VITE_TEST_USER_IDS=1,2,3,test-user-1,test-user-2

# Comma-separated list of test profile IDs (auto-match)
VITE_TEST_PROFILE_IDS=4,5,6,7,8,9,10
```

### How It Works

#### 1. Test Users (Unlimited Swipes)

Any user ID listed in `VITE_TEST_USER_IDS` will:

- ✅ Bypass daily swipe limits (can swipe unlimited times)
- ✅ Not count against the FREE_TIER_DAILY_LIMIT (10 swipes/day)
- ✅ See console logs: `🧪 Test user detected - unlimited swipes enabled`

#### 2. Test Profiles (Auto-Match)

When a **test user** likes a **test profile**:

- ✅ Automatically creates a match (100% match rate)
- ✅ Shows match notification modal
- ✅ Unlocks messaging tab
- ✅ Console logs: `🧪 Auto-matching test user with test profile: [ID]`

#### 3. Regular Match Simulation

If `VITE_MATCH_SIMULATION=true` and profiles are NOT test profiles:

- Uses existing 30% random match simulation
- Falls back to standard matching logic

## Usage Examples

### Example 1: Testing with Mock Data

```env
VITE_TEST_MODE_ENABLED=true
VITE_TEST_USER_IDS=1,2,3
VITE_TEST_PROFILE_IDS=4,5,6,7,8,9,10
```

With mock data profiles (IDs 1-60):

- User with ID "1", "2", or "3" = **unlimited swipes**
- When user "1" likes profile "4" = **instant match**
- When user "1" likes profile "15" = **30% chance match** (not a test profile)

### Example 2: Testing with Firebase Users

```env
VITE_TEST_MODE_ENABLED=true
VITE_TEST_USER_IDS=abc123xyz,def456uvw
VITE_TEST_PROFILE_IDS=ghi789rst,jkl012mno
```

With Firebase user IDs:

- User "abc123xyz" = **unlimited swipes**
- When user "abc123xyz" likes "ghi789rst" = **instant match**

### Example 3: Disable Test Mode (Production)

```env
# Comment out or set to false
# VITE_TEST_MODE_ENABLED=false
# VITE_TEST_USER_IDS=
# VITE_TEST_PROFILE_IDS=
```

Test mode features are disabled:

- All users subject to daily limits
- Standard matching algorithm applies

## Console Logs

When test mode is enabled, you'll see:

```
🧪 TEST MODE ENABLED: {
  isCurrentUserTestUser: true,
  testUserIds: ['1', '2', '3'],
  testProfileIds: ['4', '5', '6', '7', '8', '9', '10'],
  currentUserId: '1'
}

🧪 Test user detected - unlimited swipes enabled
🧪 Auto-matching test user with test profile: 4
💚 Creating demo match: match-4-1715702345678
```

## Testing the Hiring Workflow

### Step 1: Set up test users

```env
VITE_TEST_MODE_ENABLED=true
VITE_TEST_USER_IDS=1,2  # Your test accounts
VITE_TEST_PROFILE_IDS=3,4,5,6,7,8,9,10  # Test worker profiles
```

### Step 2: Login as test user (ID: 1)

- Navigate to Swipe tab
- See 60+ profiles loaded

### Step 3: Swipe right on test profiles (4, 5, 6)

- Instant match notification
- "Send Message" button appears
- Messaging tab unlocked

### Step 4: Test unlimited swipes

- Swipe 20+ times (normally limited to 10/day)
- No daily limit modal appears
- Can continue testing workflow

### Step 5: Test job hiring flow

- Message matched profiles
- Negotiate rates
- Book/hire workers
- Test payment flow (if enabled)

## Notes

- ⚠️ **Test mode only works in demo mode** (`demoMode={true}`)
- ⚠️ **Do NOT enable in production** - bypasses revenue protection
- ✅ Works with both mock data (MockData.ts) and Firebase profiles
- ✅ Test user logs always visible in console for debugging
- ✅ Can have multiple test users and test profiles

## Troubleshooting

### "Test mode not working"

1. Check `.env` file has `VITE_TEST_MODE_ENABLED=true`
2. Restart dev server (Vite needs restart for .env changes)
3. Check console for test mode logs
4. Verify user ID matches exactly (case-sensitive)

### "Still hitting daily limits"

1. Confirm current user ID is in `VITE_TEST_USER_IDS`
2. Check console for `🧪 Test user detected` message
3. Verify `.env` syntax (comma-separated, no spaces around commas)

### "Auto-match not working"

1. Both user AND profile must be in test lists
2. Only works for "like" actions (not "pass")
3. Only works in demo mode (`demoMode={true}`)
4. Check console for auto-match logs

## Security

- Test mode is **development-only** (requires .env configuration)
- No UI toggle - prevents accidental production exposure
- Test user IDs are **server-side validated** (can add Firebase rules)
- Recommended to use non-obvious IDs in production testing

## Future Enhancements

- [ ] Firebase Admin SDK to mark test users in Firestore
- [ ] Test mode dashboard UI (dev tools only)
- [ ] Auto-expire test matches after 24 hours
- [ ] Test analytics tracking (separate from production)
