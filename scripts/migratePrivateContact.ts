/**
 * Private-contact migration (P0-1 finding #1) — Admin SDK
 *
 * Moves contact PII off the public `/users/{uid}` doc into the owner-only
 * `/users/{uid}/private/contact` subdoc, then deletes the leaked fields from
 * the public doc so no signed-in stranger can read them.
 *
 * Fields moved:  email → private.email,  phone|phoneNumber → private.phone
 * Fields deleted from /users:  email, phoneNumber, phone, contactAddress
 * (top-level `address` is a coarse city default, left in place.)
 *
 * Usage:
 *   npx tsx scripts/migratePrivateContact.ts --dry-run     (default)
 *   npx tsx scripts/migratePrivateContact.ts --apply
 *   npx tsx scripts/migratePrivateContact.ts --apply --limit=200
 *
 * Auth: Application Default Credentials / Firebase CLI login, or a service
 * account via GOOGLE_APPLICATION_CREDENTIALS. Run AFTER deploying the new
 * firestore.rules + app code.
 */

import { createRequire } from 'module';
import { existsSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const require = createRequire(import.meta.url);
const admin = require(resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../functions/node_modules/firebase-admin',
)) as typeof import('firebase-admin');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const configPath = resolve(__dirname, '../firebase-applet-config.json');
const firebaseConfig = JSON.parse(readFileSync(configPath, 'utf-8')) as { projectId: string };

function resolveCredentialPath(): string | undefined {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const candidates = [
    resolve(homedir(), '.config/gcloud/application_default_credentials.json'),
    resolve(
      homedir(),
      '.config/firebase/arielmagno2011_gmail_com_application_default_credentials.json',
    ),
  ];
  return candidates.find((p) => existsSync(p));
}

function initAdmin(): void {
  if (admin.apps.length > 0) return;
  const credPath = resolveCredentialPath();
  if (credPath) process.env.GOOGLE_APPLICATION_CREDENTIALS = credPath;
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: firebaseConfig.projectId,
    });
  } catch (err) {
    admin.initializeApp({ projectId: firebaseConfig.projectId });
    console.warn(
      'Admin initialized without explicit credential. If permission fails, run:\n' +
        '  gcloud auth application-default login\n',
      err instanceof Error ? err.message : err,
    );
  }
}

initAdmin();
const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;

const args = new Set(process.argv.slice(2));
const dryRun = !args.has('--apply');
const limitArg = [...args].find((a) => a.startsWith('--limit='));
const docLimit = limitArg ? Math.max(1, Number(limitArg.split('=')[1]) || 0) : Infinity;

const asString = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;

async function run(): Promise<void> {
  console.log(`\n🔒 Private-contact migration — ${dryRun ? 'DRY RUN' : 'APPLY'}`);
  const snap = await db.collection('users').get();

  let scanned = 0;
  let migrated = 0;
  let skipped = 0;

  for (const docSnap of snap.docs) {
    if (migrated >= docLimit) break;
    scanned += 1;
    const data = docSnap.data();

    const email = asString(data.email);
    const phone = asString(data.phone) ?? asString(data.phoneNumber);
    const hasLeakField =
      'email' in data || 'phoneNumber' in data || 'phone' in data || 'contactAddress' in data;

    if (!hasLeakField) {
      skipped += 1;
      continue;
    }

    const contact: Record<string, string> = {};
    if (email) contact.email = email;
    if (phone) contact.phone = phone;

    console.log(
      `  ${dryRun ? 'would migrate' : 'migrating'} ${docSnap.id}` +
        `  email:${email ? '✓' : '–'} phone:${phone ? '✓' : '–'}`,
    );

    if (!dryRun) {
      if (Object.keys(contact).length > 0) {
        await docSnap.ref
          .collection('private')
          .doc('contact')
          .set({ ...contact, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      }
      await docSnap.ref.update({
        email: FieldValue.delete(),
        phoneNumber: FieldValue.delete(),
        phone: FieldValue.delete(),
        contactAddress: FieldValue.delete(),
      });
    }
    migrated += 1;
  }

  console.log(
    `\nDone. scanned=${scanned} migrated=${migrated} clean=${skipped}` +
      `${dryRun ? '  (dry run — no writes)' : ''}\n`,
  );
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
