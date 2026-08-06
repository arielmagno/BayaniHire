/**
 * Storage Security Rules — test suite (P0-1)
 *
 * Verifies ../storage.rules, focusing on the sensitive bucket: identity docs
 * (government IDs) must be readable ONLY by their owner. Runs against the
 * Storage emulator via `npm run test:rules` (emulators:exec --only ...,storage).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { ref, uploadString, getBytes } from 'firebase/storage';
import { doc, setDoc } from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ALICE = 'alice';
const BOB = 'bob';
const REVIEWER = 'reviewer';

let testEnv: RulesTestEnvironment;

const storageAs = (uid: string) => testEnv.authenticatedContext(uid).storage();
const storageAnon = () => testEnv.unauthenticatedContext().storage();

/** Seed an object bypassing rules. */
async function seedFile(path: string) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await uploadString(ref(ctx.storage() as any, path), 'test-bytes');
  });
}

/** Grant admin by adding the uid to the Firestore `admins/{uid}` collection. */
async function seedAdmin(uid: string) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore() as any, 'admins', uid), { role: 'admin' });
  });
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-hirehero',
    storage: {
      rules: readFileSync(join(__dirname, '..', 'storage.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
    // identity-docs rules cross-reference Firestore (admins/{uid}); wire it so
    // firestore.exists() resolves in the Storage emulator.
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
  await testEnv.clearStorage();
});

// ---------------------------------------------------------------------------
// identity-docs — government IDs: OWNER ONLY
// ---------------------------------------------------------------------------
describe('storage: identity-docs (owner-only)', () => {
  const idPath = `identity-docs/${ALICE}/gov-id.jpg`;

  beforeEach(async () => {
    await seedFile(idPath);
  });

  it('owner can read their own ID', async () => {
    await assertSucceeds(getBytes(ref(storageAs(ALICE) as any, idPath)));
  });

  it('another user CANNOT read someone’s ID', async () => {
    await assertFails(getBytes(ref(storageAs(BOB) as any, idPath)));
  });

  it('an admin reviewer CAN read a user’s ID (verification path)', async () => {
    await seedAdmin(REVIEWER);
    await assertSucceeds(getBytes(ref(storageAs(REVIEWER) as any, idPath)));
  });

  it('an unauthenticated user CANNOT read an ID', async () => {
    await assertFails(getBytes(ref(storageAnon() as any, idPath)));
  });

  it('owner can upload their own ID', async () => {
    await assertSucceeds(
      uploadString(ref(storageAs(ALICE) as any, `identity-docs/${ALICE}/new.jpg`), 'x'),
    );
  });

  it('a user CANNOT upload into another user’s ID folder', async () => {
    await assertFails(
      uploadString(ref(storageAs(BOB) as any, `identity-docs/${ALICE}/forged.jpg`), 'x'),
    );
  });
});

// ---------------------------------------------------------------------------
// booking-photos — any signed-in user may read; owner-only write
// ---------------------------------------------------------------------------
describe('storage: booking-photos (signed-in read, owner write)', () => {
  const path = `booking-photos/${ALICE}/site.jpg`;

  beforeEach(async () => {
    await seedFile(path);
  });

  it('a signed-in user can read booking photos', async () => {
    await assertSucceeds(getBytes(ref(storageAs(BOB) as any, path)));
  });

  it('an unauthenticated user CANNOT read booking photos', async () => {
    await assertFails(getBytes(ref(storageAnon() as any, path)));
  });

  it('a non-owner CANNOT write into another user’s booking folder', async () => {
    await assertFails(
      uploadString(ref(storageAs(BOB) as any, `booking-photos/${ALICE}/x.jpg`), 'x'),
    );
  });
});

// ---------------------------------------------------------------------------
// profile-photos — public read, owner-only write
// ---------------------------------------------------------------------------
describe('storage: profile-photos (public read, owner write)', () => {
  const path = `profile-photos/${ALICE}/avatar.jpg`;

  beforeEach(async () => {
    await seedFile(path);
  });

  it('anyone (even unauthenticated) can read a profile photo', async () => {
    await assertSucceeds(getBytes(ref(storageAnon() as any, path)));
  });

  it('a non-owner CANNOT overwrite another user’s profile photo', async () => {
    await assertFails(
      uploadString(ref(storageAs(BOB) as any, `profile-photos/${ALICE}/hack.jpg`), 'x'),
    );
  });
});

// ---------------------------------------------------------------------------
// catch-all — unknown paths denied
// ---------------------------------------------------------------------------
describe('storage: catch-all deny', () => {
  it('reads/writes to an unknown path are denied', async () => {
    await assertFails(getBytes(ref(storageAs(ALICE) as any, `secret/${ALICE}/x.txt`)));
    await assertFails(uploadString(ref(storageAs(ALICE) as any, `secret/${ALICE}/x.txt`), 'x'));
  });
});

// ---------------------------------------------------------------------------
// conversations — chat image attachments, participants only
// ---------------------------------------------------------------------------
describe('storage: conversations (participants only)', () => {
  const convId = 'conv-1';
  const imgPath = `conversations/${convId}/photo.jpg`;
  const imgMeta = { contentType: 'image/png' } as const;

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore() as any, 'conversations', convId), {
        participants: [ALICE, BOB],
      });
    });
    await seedFile(imgPath);
  });

  it('a participant can upload a chat image', async () => {
    await assertSucceeds(
      uploadString(ref(storageAs(ALICE) as any, `conversations/${convId}/new.png`), 'x', 'raw', imgMeta),
    );
  });

  it('a participant can read a chat image', async () => {
    await assertSucceeds(getBytes(ref(storageAs(BOB) as any, imgPath)));
  });

  it('a non-participant CANNOT read a chat image', async () => {
    await assertFails(getBytes(ref(storageAs(REVIEWER) as any, imgPath)));
  });

  it('a non-participant CANNOT upload to the conversation', async () => {
    await assertFails(
      uploadString(ref(storageAs(REVIEWER) as any, `conversations/${convId}/x.png`), 'x', 'raw', imgMeta),
    );
  });

  it('a participant CANNOT upload a non-image file', async () => {
    await assertFails(
      uploadString(
        ref(storageAs(ALICE) as any, `conversations/${convId}/note.txt`),
        'x',
        'raw',
        { contentType: 'text/plain' },
      ),
    );
  });
});
