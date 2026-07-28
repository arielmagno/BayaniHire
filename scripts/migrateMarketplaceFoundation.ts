/**
 * Marketplace foundation migration (Phase 1) — Admin SDK
 *
 * Backfills:
 * - users.roles + users.activeView (both capabilities by default)
 * - profiles public mirror from users
 * - bookings.workOrderVersion / source / addressVisibility / paymentConfirmation / progress
 *
 * Usage:
 *   npx tsx scripts/migrateMarketplaceFoundation.ts --dry-run
 *   npx tsx scripts/migrateMarketplaceFoundation.ts --apply
 *   npx tsx scripts/migrateMarketplaceFoundation.ts --apply --limit=200
 *
 * Auth: uses Application Default Credentials / Firebase CLI login.
 * Prefer a service account via GOOGLE_APPLICATION_CREDENTIALS when available.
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

const MIGRATION_VERSION = 'marketplace-foundation-v1';
const BATCH_SOFT_LIMIT = 400;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const configPath = resolve(__dirname, '../firebase-applet-config.json');
const firebaseConfig = JSON.parse(readFileSync(configPath, 'utf-8')) as { projectId: string };

function resolveCredentialPath(): string | undefined {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }
  const adcCandidates = [
    resolve(homedir(), '.config/gcloud/application_default_credentials.json'),
    resolve(
      homedir(),
      '.config/firebase/arielmagno2011_gmail_com_application_default_credentials.json',
    ),
  ];
  return adcCandidates.find((p) => existsSync(p));
}

function initAdmin(): void {
  if (admin.apps.length > 0) return;

  const credPath = resolveCredentialPath();
  if (credPath) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = credPath;
  }

  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: firebaseConfig.projectId,
    });
  } catch (err) {
    // Fallback for environments where ADC is a Firebase refresh-token file
    admin.initializeApp({ projectId: firebaseConfig.projectId });
    console.warn(
      'Admin initialized without explicit credential file. If permission fails, run:\n' +
        '  gcloud auth application-default login\n' +
        'or set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON.\n',
      err instanceof Error ? err.message : err,
    );
  }
}

initAdmin();
const db = admin.firestore();

const args = new Set(process.argv.slice(2));
const dryRun = !args.has('--apply');
const limitArg = [...args].find((a) => a.startsWith('--limit='));
const docLimit = limitArg
  ? Math.max(1, Number(limitArg.split('=')[1]) || BATCH_SOFT_LIMIT)
  : BATCH_SOFT_LIMIT;

type ReportRow = {
  collection: string;
  id: string;
  action: 'skip' | 'update' | 'mirror';
  detail: string;
};

type DocData = FirebaseFirestore.DocumentData;

function resolveRolesFromLegacy(data: DocData): { worker: boolean; client: boolean } {
  if (data.roles && typeof data.roles === 'object') {
    return {
      worker: data.roles.worker === true,
      client: data.roles.client === true,
    };
  }
  if (data.type === 'both') return { worker: true, client: true };
  if (data.accountType === 'hiring-manager' || data.type === 'client') {
    return { worker: false, client: true };
  }
  if (data.accountType === 'freelancer' || data.type === 'worker') {
    return { worker: true, client: false };
  }
  return { worker: true, client: true };
}

function resolveActiveViewFromLegacy(data: DocData): 'hire' | 'offer' {
  if (data.activeView === 'hire' || data.activeView === 'offer') return data.activeView;
  if (data.accountType === 'hiring-manager' || data.type === 'client') return 'hire';
  return 'offer';
}

function inferBookingSource(data: DocData): 'listing' | 'jobPost' | 'emergency' | 'direct' {
  if (
    data.source === 'listing' ||
    data.source === 'jobPost' ||
    data.source === 'emergency' ||
    data.source === 'direct'
  ) {
    return data.source;
  }
  if (typeof data.jobId === 'string' && data.jobId.length > 0) return 'jobPost';
  if (typeof data.sourceListingId === 'string' && data.sourceListingId.length > 0) return 'listing';
  return 'direct';
}

async function migrateUsers(report: ReportRow[]): Promise<number> {
  const snap = await db.collection('users').limit(docLimit).get();
  let updated = 0;

  for (const userDoc of snap.docs) {
    const data = userDoc.data();
    const roles = resolveRolesFromLegacy(data);
    const activeView = resolveActiveViewFromLegacy(data);
    const needsRoles =
      !data.roles || data.roles.worker !== roles.worker || data.roles.client !== roles.client;
    const needsView = data.activeView !== activeView;
    const legacyType = roles.worker && roles.client ? 'both' : roles.client ? 'client' : 'worker';
    const legacyAccountType = activeView === 'hire' ? 'hiring-manager' : 'freelancer';

    if (!needsRoles && !needsView && data.type === legacyType) {
      report.push({
        collection: 'users',
        id: userDoc.id,
        action: 'skip',
        detail: 'roles/activeView already migrated',
      });
    } else {
      report.push({
        collection: 'users',
        id: userDoc.id,
        action: 'update',
        detail: `roles=${JSON.stringify(roles)} activeView=${activeView}`,
      });
      if (!dryRun) {
        await userDoc.ref.update({
          roles,
          activeView,
          accountType: legacyAccountType,
          type: legacyType,
          migrationVersion: MIGRATION_VERSION,
          migratedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
      updated += 1;
    }

    const name =
      (typeof data.name === 'string' && data.name.trim()) ||
      (typeof data.displayName === 'string' && data.displayName.trim()) ||
      'Neighbor';
    report.push({
      collection: 'profiles',
      id: userDoc.id,
      action: 'mirror',
      detail: `displayName=${name}`,
    });
    if (!dryRun) {
      await db
        .collection('profiles')
        .doc(userDoc.id)
        .set(
          {
            displayName: name,
            name,
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
            roles,
            activeView,
            rating: typeof data.rating === 'number' ? data.rating : null,
            reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : null,
            verificationTier: data.verificationTier ?? null,
            isVerified: data.isVerified === true,
            status: typeof data.status === 'string' ? data.status : 'registered',
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            migrationVersion: MIGRATION_VERSION,
          },
          { merge: true },
        );
    }
  }

  return updated;
}

async function migrateBookings(report: ReportRow[]): Promise<number> {
  const snap = await db.collection('bookings').limit(docLimit).get();
  let updated = 0;

  for (const bookingDoc of snap.docs) {
    const data = bookingDoc.data();
    if (data.workOrderVersion === 1 && data.source && data.paymentConfirmation) {
      report.push({
        collection: 'bookings',
        id: bookingDoc.id,
        action: 'skip',
        detail: 'work-order fields present',
      });
      continue;
    }

    const source = inferBookingSource(data);
    const patch: Record<string, unknown> = {
      workOrderVersion: 1,
      source,
      sourceJobId:
        typeof data.sourceJobId === 'string'
          ? data.sourceJobId
          : typeof data.jobId === 'string'
            ? data.jobId
            : null,
      addressVisibility: data.addressVisibility === 'shared' ? 'shared' : 'masked',
      paymentConfirmation: data.paymentConfirmation ?? { status: 'none' },
      progress:
        data.progress ??
        {
          stage:
            data.status === 'completed'
              ? 'completed'
              : data.status === 'cancelled' || data.status === 'declined'
                ? 'cancelled'
                : data.status === 'in_progress' || data.status === 'check_in_pending'
                  ? 'in_progress'
                  : data.status === 'confirmed'
                    ? 'confirmed'
                    : 'negotiating',
        },
      migrationVersion: MIGRATION_VERSION,
      migratedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    report.push({
      collection: 'bookings',
      id: bookingDoc.id,
      action: 'update',
      detail: `source=${source}`,
    });
    if (!dryRun) {
      await bookingDoc.ref.update(patch);
    }
    updated += 1;
  }

  return updated;
}

async function writeMigrationMeta(userUpdated: number, bookingUpdated: number): Promise<void> {
  if (dryRun) return;
  await db
    .collection('migrations')
    .doc(MIGRATION_VERSION)
    .set(
      {
        version: MIGRATION_VERSION,
        appliedAt: admin.firestore.FieldValue.serverTimestamp(),
        userUpdated,
        bookingUpdated,
        dryRun: false,
        note: 'Idempotent marketplace foundation backfill. Legacy accountType/type retained as mirrors.',
      },
      { merge: true },
    );
}

async function main(): Promise<void> {
  console.log(`\nMarketplace foundation migration (${MIGRATION_VERSION})`);
  console.log(`Project: ${firebaseConfig.projectId}`);
  console.log(`Mode: ${dryRun ? 'DRY-RUN (pass --apply to write)' : 'APPLY'}`);
  console.log(`Doc limit per collection: ${docLimit}`);
  console.log(`ADC: ${process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '(none)'}\n`);

  const report: ReportRow[] = [];
  const userUpdated = await migrateUsers(report);
  const bookingUpdated = await migrateBookings(report);
  await writeMigrationMeta(userUpdated, bookingUpdated);

  const summary = {
    mode: dryRun ? 'dry-run' : 'apply',
    migrationVersion: MIGRATION_VERSION,
    usersToUpdate: userUpdated,
    bookingsToUpdate: bookingUpdated,
    reportRows: report.length,
  };

  console.log(JSON.stringify(summary, null, 2));
  console.log('\nSample rows (first 25):');
  for (const row of report.slice(0, 25)) {
    console.log(`- [${row.action}] ${row.collection}/${row.id}: ${row.detail}`);
  }
  if (report.length > 25) {
    console.log(`… ${report.length - 25} more rows`);
  }

  if (dryRun) {
    console.log('\nNo writes performed. Re-run with --apply when ready.');
  } else {
    console.log('\nWrites committed.');
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
