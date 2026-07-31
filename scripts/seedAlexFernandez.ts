/**
 * Seed one account with realistic Filipino data — Alex Fernandez, auto mechanic
 * in Cebu City. Used to make screenshot captures look like real usage instead
 * of empty states.
 *
 * Writes to the LIVE project in firebase-applet-config.json. Back up first:
 *   npx tsx scripts/backupAccount.ts client@gmail.com
 *
 * Usage:
 *   npx tsx scripts/seedAlexFernandez.ts              # dry run (default)
 *   npx tsx scripts/seedAlexFernandez.ts --apply
 *   npx tsx scripts/seedAlexFernandez.ts --apply --email=other@example.com
 *
 * Auth: Application Default Credentials / Firebase CLI login.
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
const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const EMAIL =
  args.find((a) => a.startsWith('--email='))?.split('=')[1] ?? 'client@gmail.com';

/** Cebu City — Apas / IT Park area, matching the account's existing location. */
const CEBU = { lat: 10.340076, lng: 123.908187 };

const PROFILE_FIELDS = {
  name: 'Alex Fernandez',
  displayName: 'Alex Fernandez',
  legalName: 'Alex Fernandez',

  // Worker side — the mechanic persona.
  tagline: 'Auto Mechanic · 12 taon sa talyer',
  workerTagline: 'Auto Mechanic · 12 taon sa talyer',
  bio:
    'Mekaniko ako since 2014, dating casa mechanic sa Mandaue. Kaya ko change oil, ' +
    'brake job, tune-up, at aircon ng sasakyan. Pwede home service sa Cebu City — ' +
    'dala ko na tools ko.',
  workerBio:
    'Mekaniko ako since 2014, dating casa mechanic sa Mandaue. Kaya ko change oil, ' +
    'brake job, tune-up, at aircon ng sasakyan. Pwede home service sa Cebu City — ' +
    'dala ko na tools ko.',
  skills: ['Auto Mechanic', 'Change Oil', 'Brake Repair', 'Engine Tune-Up'],
  skillsWithRates: [
    { name: 'Auto Mechanic', rate: 800, rateUnit: 'project', yearsOfExperience: 12 },
    { name: 'Change Oil', rate: 350, rateUnit: 'project', yearsOfExperience: 12 },
    { name: 'Brake Repair', rate: 1200, rateUnit: 'project', yearsOfExperience: 10 },
    { name: 'Engine Tune-Up', rate: 1500, rateUnit: 'project', yearsOfExperience: 12 },
  ],
  yearsOfExperience: 12,
  serviceAreas: ['Apas', 'Lahug', 'Banilad', 'Mabolo', 'Talamban'],
  languages: ['Cebuano', 'Tagalog', 'English'],
  responseTime: 0.5,

  // Client side — he also hires extra hands for the shop.
  clientTagline: 'May talyer sa Apas — kumukuha ng extra kamay',
  clientBio:
    'May maliit na talyer ako sa Apas. Pag marami trabaho, kumukuha ako ng ' +
    'welder, painter, at helper na pwedeng pasukin agad.',
  seekingSkills: ['Welder', 'Painter'],

  phone: '09173482910',
  preferredPaymentMethod: 'gcash',
};

/** Public mirror (profiles/<uid>) — only the fields it actually carries. */
const MIRROR_FIELDS = {
  name: PROFILE_FIELDS.name,
  displayName: PROFILE_FIELDS.displayName,
};

const SKILL_OFFERINGS = [
  {
    title: 'Change oil at PMS — home service',
    description:
      'Dalhin ko na ang oil, filter, at tools. Preventive maintenance para sa sedan, ' +
      'SUV, at van. Pwede sa garage niyo o sa talyer ko sa Apas.',
    skills: ['Change Oil', 'Auto Mechanic'],
    rateType: 'fixed' as const,
    rateMin: 350,
    rateMax: 650,
    serviceArea: 'Cebu City',
  },
  {
    title: 'Brake job — pads, disc, at bleeding',
    description:
      'Palit brake pads, resurface o palit disc, at brake bleeding. Sinusuri ko muna ' +
      'bago magquote — walang bayad ang check-up.',
    skills: ['Brake Repair', 'Auto Mechanic'],
    rateType: 'fixed' as const,
    rateMin: 1200,
    rateMax: 2500,
    serviceArea: 'Cebu City',
  },
  {
    title: 'Engine tune-up at diagnostics',
    description:
      'May OBD2 scanner ako. Tune-up, spark plugs, injector cleaning, at ' +
      'troubleshooting ng check-engine light. Presyo depende sa makita.',
    skills: ['Engine Tune-Up', 'Auto Mechanic'],
    rateType: 'negotiable' as const,
    serviceArea: 'Cebu City',
  },
];

const JOBS = [
  {
    title: 'Welder para sa gate at grills — 3 araw',
    description:
      'Kailangan ko welder para sa steel gate at window grills sa talyer. May ' +
      'welding machine na ako, ikaw na lang sa trabaho. Bayad araw-araw.',
    skillsRequired: ['Welder'],
    duration: '3 days',
    budget: { min: 900, max: 1200, currency: 'PHP' as const, type: 'daily' as const },
  },
  {
    title: 'Auto painter — retouch ng bumper',
    description:
      'May dalawang bumper na kailangan i-retouch at i-clear coat. Kung marunong ' +
      'ka rin ng body filler, mas maganda. Sa Apas lang, may compressor kami.',
    skillsRequired: ['Painter'],
    duration: '2 days',
    budget: { min: 1500, max: 2500, currency: 'PHP' as const, type: 'fixed' as const },
  },
];

function show(label: string, value: unknown) {
  const rendered =
    typeof value === 'object' ? JSON.stringify(value) : String(value);
  console.log(
    `    ${label.padEnd(24)} ${rendered.length > 96 ? `${rendered.slice(0, 96)}…` : rendered}`,
  );
}

async function main() {
  console.log(`\nproject: ${firebaseConfig.projectId}   (LIVE)`);
  console.log(`email:   ${EMAIL}`);
  console.log(`mode:    ${APPLY ? '*** APPLY — writes to production ***' : 'dry run'}\n`);

  const { uid } = await admin.auth().getUserByEmail(EMAIL);
  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();
  if (!snap.exists) throw new Error(`users/${uid} does not exist`);
  const before = snap.data() ?? {};
  console.log(`uid: ${uid}\n`);

  // ---- 1. profile identity ----
  console.log('1. users/<uid> — profile identity');
  for (const [k, v] of Object.entries(PROFILE_FIELDS)) {
    const prev = before[k];
    const changed = JSON.stringify(prev) !== JSON.stringify(v);
    if (!changed) continue;
    console.log(`  ${k}`);
    show('from', prev ?? '<unset>');
    show('to', v);
  }

  // ---- 2. skill offerings ----
  const existingOfferings = await db
    .collection('skillOfferings')
    .where('workerId', '==', uid)
    .count()
    .get();
  console.log(
    `\n2. skillOfferings — have ${existingOfferings.data().count}, adding ${SKILL_OFFERINGS.length}`,
  );
  for (const o of SKILL_OFFERINGS) console.log(`  + ${o.title}`);

  // ---- 3. active job posts ----
  const activeJobs = await db
    .collection('jobs')
    .where('hirerId', '==', uid)
    .where('status', '==', 'active')
    .count()
    .get();
  console.log(
    `\n3. jobs — have ${activeJobs.data().count} active, adding ${JOBS.length}`,
  );
  for (const j of JOBS) console.log(`  + ${j.title}`);

  if (!APPLY) {
    console.log('\nDry run — nothing written. Re-run with --apply to commit.\n');
    return;
  }

  // ---------- writes ----------
  const now = admin.firestore.FieldValue.serverTimestamp();

  await userRef.update({
    ...PROFILE_FIELDS,
    updatedAt: now,
    seededPersona: 'alex-fernandez-mechanic-v1',
  });
  console.log('\n✓ users/<uid> updated');

  await db
    .collection('profiles')
    .doc(uid)
    .set({ ...MIRROR_FIELDS, updatedAt: now }, { merge: true });
  console.log('✓ profiles/<uid> mirror updated');

  for (const o of SKILL_OFFERINGS) {
    await db.collection('skillOfferings').add({
      ...o,
      workerId: uid,
      status: 'active',
      isNegotiable: o.rateType === 'negotiable',
      postedAt: now,
      seededPersona: 'alex-fernandez-mechanic-v1',
    });
  }
  console.log(`✓ ${SKILL_OFFERINGS.length} skillOfferings created`);

  for (const j of JOBS) {
    await db.collection('jobs').add({
      ...j,
      hirerId: uid,
      hirerName: PROFILE_FIELDS.name,
      hirerPhoto: before.photoURL ?? null,
      location: {
        ...CEBU,
        address: before.contactAddress ?? 'Apas, Cebu City, Central Visayas, Philippines',
        city: 'Cebu City',
      },
      status: 'active',
      postedAt: now,
      applicantsCount: 0,
      viewsCount: 0,
      urgency: 'normal',
      seededPersona: 'alex-fernandez-mechanic-v1',
    });
  }
  console.log(`✓ ${JOBS.length} active jobs created`);

  console.log('\n✓ Done. Re-run the capture to pick up the new data.\n');
}

main().catch((err) => {
  console.error('\n✗', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
