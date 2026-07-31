/**
 * Read-only backup of one account's live documents to a local JSON file.
 * Run this before any seed/migration that overwrites profile fields.
 *
 *   npx tsx scripts/backupAccount.ts client@gmail.com
 */

import { createRequire } from 'module';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const require = createRequire(import.meta.url);
const admin = require(resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../functions/node_modules/firebase-admin',
)) as typeof import('firebase-admin');

const __dirname = dirname(fileURLToPath(import.meta.url));
const firebaseConfig = JSON.parse(
  readFileSync(resolve(__dirname, '../firebase-applet-config.json'), 'utf-8'),
) as { projectId: string };

function resolveCredentialPath(): string | undefined {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  return [
    resolve(homedir(), '.config/gcloud/application_default_credentials.json'),
    resolve(
      homedir(),
      '.config/firebase/arielmagno2011_gmail_com_application_default_credentials.json',
    ),
  ].find((p) => existsSync(p));
}

const credPath = resolveCredentialPath();
if (credPath) process.env.GOOGLE_APPLICATION_CREDENTIALS = credPath;
try {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId: firebaseConfig.projectId,
  });
} catch {
  admin.initializeApp({ projectId: firebaseConfig.projectId });
}

const db = admin.firestore();
const email = process.argv[2] ?? 'client@gmail.com';

async function main() {
  const { uid } = await admin.auth().getUserByEmail(email);
  const out: Record<string, unknown> = {
    meta: {
      project: firebaseConfig.projectId,
      email,
      uid,
      takenAt: new Date().toISOString(),
    },
  };

  for (const col of ['users', 'profiles']) {
    const snap = await db.collection(col).doc(uid).get();
    out[`${col}/${uid}`] = snap.exists ? snap.data() : null;
  }

  const backupDir = resolve(__dirname, '../.account-backups');
  mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = resolve(backupDir, `${email.replace(/[^a-z0-9]/gi, '_')}-${stamp}.json`);
  writeFileSync(file, JSON.stringify(out, null, 2));

  console.log(`✓ Backed up users/ + profiles/ for ${email}`);
  console.log(`  uid:  ${uid}`);
  console.log(`  file: ${file}`);
}

main().catch((err) => {
  console.error('\n✗', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
