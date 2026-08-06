/**
 * Firestore Security Rules — test suite (P0-1)
 *
 * Verifies the security boundary in ../firestore.rules for the sensitive
 * collections. A client-only architecture (~600 direct Firestore calls) means
 * these rules ARE the entire security perimeter, so they must be tested.
 *
 * Run with the Firestore emulator:  npm run test:rules
 * (the script wraps this in `firebase emulators:exec --only firestore`)
 *
 * Tests tagged `⚠️ FINDING` assert CURRENT (permissive) behavior that is a
 * security risk. They are green today on purpose — they document the gap and
 * become a regression guard. When the rule is tightened, flip the assertion
 * from assertSucceeds → assertFails.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ALICE = 'alice';
const BOB = 'bob';
const CAROL = 'carol';
const ADMIN = 'admin-user';

let testEnv: RulesTestEnvironment;

// Convenience: authed Firestore handle for a uid.
const as = (uid: string) => testEnv.authenticatedContext(uid).firestore();
const anon = () => testEnv.unauthenticatedContext().firestore();

/** Seed documents bypassing rules. */
async function seed(fn: (db: ReturnType<typeof as>) => Promise<void>) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await fn(ctx.firestore() as any);
  });
}

const now = () => new Date();

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-hirehero',
    firestore: {
      rules: readFileSync(join(__dirname, '..', 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8288,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

// ---------------------------------------------------------------------------
// users — PII + self-verification
// ---------------------------------------------------------------------------
describe('users / PII', () => {
  // Public user doc — contact PII (email/phone) deliberately absent; it lives
  // in /users/{uid}/private/contact now.
  const baseUser = (_uid: string) => ({
    displayName: 'Test User',
    name: 'Test User',
    status: 'registered',
    isVerified: false,
    kbCreditBalance: 500,
    address: 'Cebu City, Philippines',
    nameEditCount: 0,
    lastActive: now(),
  });

  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'users', ALICE), baseUser(ALICE));
      await setDoc(doc(db, 'users', ALICE, 'private', 'contact'), {
        email: 'alice@example.com',
        phone: '09171234567',
      });
    });
  });

  it('owner can read own profile', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'users', ALICE)));
  });

  it('unauthenticated user cannot read a profile', async () => {
    await assertFails(getDoc(doc(anon(), 'users', ALICE)));
  });

  it('a different user CANNOT write another user’s profile', async () => {
    await assertFails(
      updateDoc(doc(as(BOB), 'users', ALICE), { displayName: 'Hacked' }),
    );
  });

  it('user cannot self-set isVerified via general update', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), { isVerified: true }),
    );
  });

  it('user cannot self-inflate kbCreditBalance via profile update', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), {
        displayName: 'x',
        kbCreditBalance: 999999,
      }),
    );
  });

  // ✅ FINDING #1 FIXED — PII no longer lives on the public /users doc, so
  // reading another user's doc reveals no contact details. The public doc is
  // still readable (needed for matching), but it carries no email/phone.
  it('another user reading the public doc gets NO contact PII on it', async () => {
    const snap = await getDoc(doc(as(BOB), 'users', ALICE));
    // read is allowed, but the sensitive fields must not be present
    expect(snap.data()?.email).toBeUndefined();
    expect(snap.data()?.phoneNumber).toBeUndefined();
  });

  it('contact PII cannot be written to the public /users doc (create)', async () => {
    await assertFails(
      setDoc(doc(as(BOB), 'users', BOB), {
        displayName: 'Bob',
        name: 'Bob',
        status: 'registered',
        isVerified: false,
        kbCreditBalance: 500,
        email: 'bob@example.com', // ← forbidden on the public doc
      }),
    );
  });

  // ⚠️ FINDING #2 — INTENTIONAL STOPGAP (auto-verification).
  // Client-side self-approval of ID verification (firestore.rules Option 3b) is
  // knowingly kept ON so onboarding isn't blocked on manual admin review. This
  // is tracked as a P0 follow-up (move approval to a Cloud Function). The test
  // asserts the CURRENT behavior so we notice if it silently changes.
  it('AUTO-VERIFY (intentional, see P0-1 TODO): user can self-approve to tier ≥2', async () => {
    await assertSucceeds(
      updateDoc(doc(as(ALICE), 'users', ALICE), {
        identityVerificationIdURL: 'https://storage/fake-id.jpg',
        identityVerificationStatus: 'approved',
        identityVerificationSubmittedAt: now(),
        identityVerificationRejectionReason: '',
        verificationTier: 3,
        lastActive: now(),
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// private contact subdoc — owner / admin / matched-counterparty only
// ---------------------------------------------------------------------------
describe('users/{uid}/private/contact — match-gated PII', () => {
  const contactPath = (uid: string) => doc(as(uid), 'users', ALICE, 'private', 'contact');

  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'users', ALICE), { displayName: 'Alice', name: 'Alice' });
      await setDoc(doc(db, 'users', ALICE, 'private', 'contact'), {
        email: 'alice@example.com',
        phone: '09171234567',
      });
    });
  });

  it('owner can read own private contact', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'users', ALICE, 'private', 'contact')));
  });

  it('a stranger (no match) CANNOT read the private contact', async () => {
    await assertFails(getDoc(contactPath(CAROL)));
  });

  it('a matched user CAN read the private contact', async () => {
    // Deterministic match id: `${sortedA}_${sortedB}_${mode}` (matchingAPI.ts)
    const pair = [BOB, ALICE].sort();
    await seed(async (db) => {
      await setDoc(doc(db, 'matches', `${pair[0]}_${pair[1]}_worker`), {
        user1Id: BOB,
        user2Id: ALICE,
        status: 'active',
      });
    });
    await assertSucceeds(getDoc(contactPath(BOB)));
  });

  it('a stranger CANNOT write another user’s private contact', async () => {
    await assertFails(
      setDoc(doc(as(BOB), 'users', ALICE, 'private', 'contact'), { phone: '0900' }),
    );
  });

  it('owner can write own private contact', async () => {
    await assertSucceeds(
      setDoc(doc(as(ALICE), 'users', ALICE, 'private', 'contact'), {
        email: 'new@example.com',
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// bookings — only the two parties may read; never deletable
// ---------------------------------------------------------------------------
describe('bookings', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'bookings', 'bk1'), {
        clientId: ALICE,
        workerId: BOB,
        status: 'confirmed',
        createdAt: now(),
        updatedAt: now(),
      });
    });
  });

  it('client party can read the booking', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'bookings', 'bk1')));
  });

  it('worker party can read the booking', async () => {
    await assertSucceeds(getDoc(doc(as(BOB), 'bookings', 'bk1')));
  });

  it('an unrelated user CANNOT read the booking', async () => {
    await assertFails(getDoc(doc(as(CAROL), 'bookings', 'bk1')));
  });

  it('nobody can delete a booking', async () => {
    await assertFails(deleteDoc(doc(as(ALICE), 'bookings', 'bk1')));
  });
});

// ---------------------------------------------------------------------------
// P0-4 — payment-confirmation authority: only the PROVIDER (worker) may confirm
// receipt; a client cannot forge the counterparty's confirmation.
// ---------------------------------------------------------------------------
describe('bookings — payment confirmation authority (P0-4)', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'bookings', 'bkDone'), {
        clientId: ALICE,
        workerId: BOB,
        status: 'completed',
        createdAt: now(),
        updatedAt: now(),
      });
    });
  });

  it('worker (provider) CAN mark provider_confirmed', async () => {
    await assertSucceeds(
      updateDoc(doc(as(BOB), 'bookings', 'bkDone'), {
        paymentConfirmation: { status: 'provider_confirmed' },
        updatedAt: now(),
      }),
    );
  });

  it('client CANNOT forge the provider’s provider_confirmed', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'bookings', 'bkDone'), {
        paymentConfirmation: { status: 'provider_confirmed' },
        updatedAt: now(),
      }),
    );
  });

  it('client CAN mark their own side paid (sanity)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(ALICE), 'bookings', 'bkDone'), {
        paymentConfirmation: { status: 'paid' },
        updatedAt: now(),
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// transactions — money records: parties only, never deletable
// ---------------------------------------------------------------------------
describe('transactions', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'transactions', 'tx1'), {
        hirerId: ALICE,
        freelancerId: BOB,
        amount: 1500,
        status: 'pending',
        source: 'job_post',
      });
    });
  });

  it('hirer can read own transaction', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'transactions', 'tx1')));
  });

  it('freelancer can read own transaction', async () => {
    await assertSucceeds(getDoc(doc(as(BOB), 'transactions', 'tx1')));
  });

  it('a third party CANNOT read the transaction', async () => {
    await assertFails(getDoc(doc(as(CAROL), 'transactions', 'tx1')));
  });

  it('a third party CANNOT mark a transaction paid', async () => {
    await assertFails(
      updateDoc(doc(as(CAROL), 'transactions', 'tx1'), { status: 'paid' }),
    );
  });

  it('hirer CANNOT forge the freelancer’s "confirmed" (P0-4)', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'transactions', 'tx1'), { status: 'confirmed' }),
    );
  });

  it('freelancer CAN confirm the transaction', async () => {
    await assertSucceeds(
      updateDoc(doc(as(BOB), 'transactions', 'tx1'), { status: 'confirmed' }),
    );
  });

  it('nobody can delete a transaction', async () => {
    await assertFails(deleteDoc(doc(as(ALICE), 'transactions', 'tx1')));
  });
});

// ---------------------------------------------------------------------------
// conversations & messages — participants only
// ---------------------------------------------------------------------------
describe('conversations & messages', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'conversations', 'c1'), {
        participants: [ALICE, BOB],
        participantDetails: { [ALICE]: {}, [BOB]: {} },
        createdAt: now(),
        updatedAt: now(),
      });
      await setDoc(doc(db, 'messages', 'm1'), {
        conversationId: 'c1',
        senderId: ALICE,
        receiverId: BOB,
        text: 'hello',
        timestamp: now(),
        read: false,
        type: 'text',
      });
    });
  });

  it('participant can read the conversation', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'conversations', 'c1')));
  });

  it('a non-participant CANNOT read the conversation', async () => {
    await assertFails(getDoc(doc(as(CAROL), 'conversations', 'c1')));
  });

  it('a non-participant CANNOT read a message', async () => {
    await assertFails(getDoc(doc(as(CAROL), 'messages', 'm1')));
  });
});

// ---------------------------------------------------------------------------
// verificationDocuments — owner-read, admin-only approve
// ---------------------------------------------------------------------------
describe('verificationDocuments', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'verificationDocuments', 'v1'), {
        userId: ALICE,
        type: 'government-id',
        tier: 2,
        status: 'pending',
        submittedAt: now(),
      });
    });
  });

  it('owner can read own verification doc', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'verificationDocuments', 'v1')));
  });

  it('another user CANNOT read someone’s verification doc', async () => {
    await assertFails(getDoc(doc(as(BOB), 'verificationDocuments', 'v1')));
  });

  it('a non-admin CANNOT approve a verification doc', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'verificationDocuments', 'v1'), {
        status: 'approved',
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// P0-6 — admin review queue: an admin (admins/{uid}) may approve a user's ID
// (set verificationTier + status); a non-admin cannot touch someone else's doc.
// ---------------------------------------------------------------------------
describe('admin review — verification approval (P0-6)', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'admins', ADMIN), { role: 'admin' });
      await setDoc(doc(db, 'users', ALICE), {
        name: 'Alice',
        identityVerificationStatus: 'pending_review',
        verificationTier: 1,
      });
    });
  });

  it('admin CAN approve a user (verificationTier + status)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(ADMIN), 'users', ALICE), {
        identityVerificationStatus: 'approved',
        verificationTier: 2,
      }),
    );
  });

  it('a non-admin CANNOT approve another user', async () => {
    await assertFails(
      updateDoc(doc(as(BOB), 'users', ALICE), {
        identityVerificationStatus: 'approved',
        verificationTier: 2,
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// vouchers — redeem only, no tampering / enumeration
// ---------------------------------------------------------------------------
describe('vouchers', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'vouchers', 'PROMO50'), {
        tier: 'pro',
        durationDays: 30,
        active: true,
        redeemedBy: [],
        redeemedCount: 0,
        maxRedemptions: 5,
      });
    });
  });

  it('a user can validate (get) a single voucher code', async () => {
    await assertSucceeds(getDoc(doc(as(ALICE), 'vouchers', 'PROMO50')));
  });

  it('a non-admin CANNOT enumerate all vouchers', async () => {
    await assertFails(getDocs(collection(as(ALICE), 'vouchers')));
  });

  it('a non-admin CANNOT create a voucher', async () => {
    await assertFails(
      setDoc(doc(as(ALICE), 'vouchers', 'FREE'), {
        tier: 'premier',
        durationDays: 3650,
        active: true,
        redeemedBy: [],
        redeemedCount: 0,
      }),
    );
  });

  it('a user can redeem a voucher (append self, bump count)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(ALICE), 'vouchers', 'PROMO50'), {
        redeemedBy: [ALICE],
        redeemedCount: 1,
        lastRedeemedAt: now(),
      }),
    );
  });

  it('a user CANNOT upgrade the tier while redeeming', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'vouchers', 'PROMO50'), {
        redeemedBy: [ALICE],
        redeemedCount: 1,
        tier: 'premier',
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// reports / reputationMetrics / reviews — integrity of trust records
// ---------------------------------------------------------------------------
describe('trust records', () => {
  it('a user cannot read another user’s report', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'reports', 'r1'), {
        reporterId: ALICE,
        reportedUserId: BOB,
        reason: 'spam',
      });
    });
    await assertFails(getDoc(doc(as(CAROL), 'reports', 'r1')));
  });

  it('a user cannot write their own reputationMetrics', async () => {
    await assertFails(
      setDoc(doc(as(ALICE), 'reputationMetrics', ALICE), {
        rating: 5,
        completedJobs: 999,
      }),
    );
  });

  it('a review cannot be edited or deleted once written', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'reviews', 'rev1'), {
        reviewerId: ALICE,
        revieweeId: BOB,
        rating: 5,
        comment: 'great',
        workType: 'plumbing',
        wouldHireAgain: true,
        bookingId: 'bk1',
      });
    });
    await assertFails(updateDoc(doc(as(ALICE), 'reviews', 'rev1'), { rating: 1 }));
    await assertFails(deleteDoc(doc(as(ALICE), 'reviews', 'rev1')));
  });
});

// ---------------------------------------------------------------------------
// premium/boost grants — server/voucher only, never self-granted
// ---------------------------------------------------------------------------
describe('monetization: premium/boost grants', () => {
  beforeEach(async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'users', ALICE), {
        displayName: 'Alice',
        name: 'Alice',
        status: 'registered',
        isVerified: false,
        kbCreditBalance: 500,
        nameEditCount: 0,
        premiumTier: 'free',
      });
      await setDoc(doc(db, 'vouchers', 'PROMOX'), {
        tier: 'pro',
        durationDays: 30,
        active: true,
        redeemedBy: [],
        redeemedCount: 0,
        maxRedemptions: 5,
      });
    });
  });

  it('a user CANNOT self-grant premiumTier via a normal profile update', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), { premiumTier: 'premier' }),
    );
  });

  it('a user CANNOT self-set boostedUntil / subscriptionPlan', async () => {
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), { boostedUntil: '2030-01-01T00:00:00Z' }),
    );
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), { subscriptionPlan: 'premier' }),
    );
  });

  it('a user CAN set premiumTier when validly redeeming a matching voucher (same commit)', async () => {
    const db = as(ALICE);
    const batch = writeBatch(db);
    batch.update(doc(db, 'vouchers', 'PROMOX'), {
      redeemedBy: [ALICE],
      redeemedCount: 1,
      lastRedeemedAt: now(),
    });
    batch.update(doc(db, 'users', ALICE), {
      premiumTier: 'pro',
      premiumUntil: '2027-01-01T00:00:00Z',
      premiumSource: 'PROMOX',
      lastActive: now(),
    });
    await assertSucceeds(batch.commit());
  });

  it('a user CANNOT set premiumTier by referencing a voucher WITHOUT redeeming it', async () => {
    // Update only the user doc — the voucher's redeemedBy never includes them.
    await assertFails(
      updateDoc(doc(as(ALICE), 'users', ALICE), {
        premiumTier: 'pro',
        premiumUntil: '2027-01-01T00:00:00Z',
        premiumSource: 'PROMOX',
        lastActive: now(),
      }),
    );
  });

  it('a user CANNOT grant a higher tier than the voucher allows', async () => {
    const db = as(ALICE);
    const batch = writeBatch(db);
    batch.update(doc(db, 'vouchers', 'PROMOX'), {
      redeemedBy: [ALICE],
      redeemedCount: 1,
      lastRedeemedAt: now(),
    });
    batch.update(doc(db, 'users', ALICE), {
      premiumTier: 'premier', // voucher is 'pro'
      premiumUntil: '2027-01-01T00:00:00Z',
      premiumSource: 'PROMOX',
      lastActive: now(),
    });
    await assertFails(batch.commit());
  });
});
