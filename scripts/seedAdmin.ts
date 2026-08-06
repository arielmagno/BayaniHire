/**
 * Grant / revoke admin access (P0-6) — Admin SDK.
 *
 * Membership in `admins/{uid}` is what unlocks the in-app review queue at /admin,
 * and it is enforced by firestore.rules + storage.rules (not just the UI). Only doc
 * *existence* matters; the fields below are an audit trail.
 *
 * Usage:
 *   npx tsx scripts/seedAdmin.ts --email=ops@example.com            (dry run)
 *   npx tsx scripts/seedAdmin.ts --email=ops@example.com --apply
 *   npx tsx scripts/seedAdmin.ts --uid=abc123 --apply --note="launch on-call"
 *   npx tsx scripts/seedAdmin.ts --uid=abc123 --remove --apply
 *   npx tsx scripts/seedAdmin.ts --list
 *
 * Auth: Application Default Credentials (`gcloud auth application-default login`)
 * or GOOGLE_APPLICATION_CREDENTIALS. Targets the project in firebase-applet-config.json
 * unless GOOGLE_CLOUD_PROJECT is set.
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

const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = resolve(__dirname, '../firebase-applet-config.json');
const { projectId } = JSON.parse(readFileSync(configPath, 'utf-8')) as { projectId: string };
const targetProject = process.env.GOOGLE_CLOUD_PROJECT || projectId;

function resolveCredentialPath(): string | undefined {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  return [resolve(homedir(), '.config/gcloud/application_default_credentials.json')].find((p) =>
    existsSync(p),
  );
}

function initAdmin(): void {
  if (admin.apps.length > 0) return;
  const credPath = resolveCredentialPath();
  if (credPath) process.env.GOOGLE_APPLICATION_CREDENTIALS = credPath;
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: targetProject,
    });
  } catch {
    admin.initializeApp({ projectId: targetProject });
    console.warn('Admin SDK has no explicit credential. Run: gcloud auth application-default login');
  }
}

const args = process.argv.slice(2);
const flag = (name: string): string | undefined =>
  args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const has = (name: string): boolean => args.includes(`--${name}`);

const apply = has('apply');
const remove = has('remove');
const list = has('list');
const email = flag('email');
const uidArg = flag('uid');
const note = flag('note') ?? '';

async function resolveUid(): Promise<string> {
  if (uidArg) return uidArg;
  if (!email) throw new Error('pass --uid=<uid> or --email=<email> (or --list)');
  const user = await admin.auth().getUserByEmail(email);
  return user.uid;
}

async function run(): Promise<void> {
  initAdmin();
  const db = admin.firestore();

  console.log(`\n🛡  admins · project=${targetProject} · ${apply ? 'APPLY' : 'DRY RUN'}`);

  if (list) {
    const snap = await db.collection('admins').get();
    if (snap.empty) {
      console.log('No admins yet — the /admin queue is unusable until you add one.');
      return;
    }
    for (const d of snap.docs) {
      const data = d.data() as { email?: string; note?: string };
      console.log(`  ${d.id}${data.email ? ` · ${data.email}` : ''}${data.note ? ` · ${data.note}` : ''}`);
    }
    return;
  }

  const uid = await resolveUid();
  const ref = db.collection('admins').doc(uid);

  if (remove) {
    console.log(`  revoke admin: ${uid}`);
    if (apply) await ref.delete();
  } else {
    console.log(`  grant admin: ${uid}${email ? ` (${email})` : ''}`);
    if (apply) {
      await ref.set(
        {
          email: email ?? null,
          note,
          grantedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }
  }

  console.log(apply ? '✔ done' : 'ℹ dry run — re-run with --apply');
}

run().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('✖ failed:', message);
  if (/default credentials/i.test(message)) {
    console.error('   Sign in first:  gcloud auth application-default login');
  }
  process.exit(1);
});
