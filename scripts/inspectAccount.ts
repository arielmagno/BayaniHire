/**
 * Read-only inspection of one account in the live `bayanihire` project.
 * Writes nothing. Used to plan a seed/migration before touching real data.
 *
 *   npx tsx scripts/inspectAccount.ts client@gmail.com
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
  console.log(`project: ${firebaseConfig.projectId}\nemail:   ${email}\n`);

  const userRecord = await admin.auth().getUserByEmail(email);
  const uid = userRecord.uid;
  console.log(`uid: ${uid}`);
  console.log(`displayName (auth): ${userRecord.displayName ?? '<none>'}\n`);

  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) {
    console.log('users/<uid> does not exist');
  } else {
    const d = snap.data() ?? {};
    console.log('--- users/<uid> fields ---');
    for (const key of Object.keys(d).sort()) {
      const v = d[key];
      const rendered =
        v && typeof v === 'object' && !Array.isArray(v)
          ? JSON.stringify(v).slice(0, 160)
          : Array.isArray(v)
            ? `[${v.length}] ${JSON.stringify(v).slice(0, 140)}`
            : String(v).slice(0, 140);
      console.log(`  ${key}: ${rendered}`);
    }
  }

  const mirror = await db.collection('profiles').doc(uid).get();
  console.log(`\nprofiles/<uid> mirror exists: ${mirror.exists}`);

  // Counts of things that drive the screens we capture.
  for (const [label, q] of [
    ['jobs (hirerId)', db.collection('jobs').where('hirerId', '==', uid)],
    ['skillOfferings', db.collection('skillOfferings').where('workerId', '==', uid)],
    ['bookings (as worker)', db.collection('bookings').where('workerId', '==', uid)],
    ['bookings (as client)', db.collection('bookings').where('clientId', '==', uid)],
    ['reviews (about)', db.collection('reviews').where('revieweeId', '==', uid)],
  ] as const) {
    try {
      const c = await q.count().get();
      console.log(`${label}: ${c.data().count}`);
    } catch (err) {
      console.log(`${label}: query failed (${(err as Error).message.slice(0, 70)})`);
    }
  }
}

main().catch((err) => {
  console.error('\n✗', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
