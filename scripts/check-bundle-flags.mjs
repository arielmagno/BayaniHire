#!/usr/bin/env node
/**
 * Release guard: proves a built bundle is safe to deploy.
 *
 *   node scripts/check-bundle-flags.mjs [distDir]
 *
 * Checks, in order of how badly each one would hurt in production:
 *  1. No dev/demo/mock VITE_ flag was truthy at build time (they bake into the bundle).
 *  2. The dev-only Firebase emulator path was tree-shaken out (i.e. this really is a
 *     production-mode build, not `vite build --mode development`).
 *  3. If PayMongo client calls are enabled, a publishable key is present and no secret
 *     key was ever exposed to a VITE_ var.
 *
 * Exits non-zero with a list of every violation, so CI fails once, not five times.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const distDir = process.argv[2] ?? 'dist';

/** VITE_ flags that must never be truthy in a deployed bundle. */
const FORBIDDEN_TRUTHY_FLAGS = [
  'VITE_USE_FIREBASE_EMULATOR',
  'VITE_USE_MOCK_PROFILES',
  'VITE_USE_MOCK_GOOGLE_SIGNIN',
  'VITE_MATCH_DEMO_MODE',
  'VITE_MATCH_SIMULATION',
  'VITE_DEMO_MODE',
  'VITE_TEST_MODE_ENABLED',
  'VITE_SHOW_HOME_DEMO_SAMPLES',
  'VITE_FIRESTORE_DEBUG',
];

/** Strings that only survive a dev-mode build; their presence means wrong mode. */
const DEV_ONLY_MARKERS = ['FIREBASE EMULATOR — local data'];

const isTruthy = (value) =>
  value !== undefined && value !== '' && value !== 'false' && value !== '0';

function collectFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...collectFiles(path));
    else if (/\.(js|mjs|css|html)$/.test(entry)) out.push(path);
  }
  return out;
}

const errors = [];

for (const flag of FORBIDDEN_TRUTHY_FLAGS) {
  if (isTruthy(process.env[flag])) {
    errors.push(`${flag}=${process.env[flag]} — dev/demo flag must be unset or false for a release build`);
  }
}

if (isTruthy(process.env.VITE_PAYMONGO_CLIENT_ENABLED) && !process.env.VITE_PAYMONGO_PUBLIC_KEY) {
  errors.push('VITE_PAYMONGO_CLIENT_ENABLED is on but VITE_PAYMONGO_PUBLIC_KEY is missing');
}

for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith('VITE_') && typeof value === 'string' && value.startsWith('sk_')) {
    errors.push(`${key} looks like a PayMongo SECRET key — never expose secrets via VITE_ vars`);
  }
}

let files = [];
try {
  files = collectFiles(distDir);
} catch {
  errors.push(`cannot read build output at "${distDir}" — run the build first`);
}

if (files.length > 0) {
  for (const file of files) {
    const contents = readFileSync(file, 'utf8');
    for (const marker of DEV_ONLY_MARKERS) {
      if (contents.includes(marker)) {
        errors.push(`${file} contains dev-only code ("${marker}") — build was not made in production mode`);
      }
    }
    if (/sk_(test|live)_[A-Za-z0-9]/.test(contents)) {
      errors.push(`${file} contains what looks like a PayMongo secret key`);
    }
  }
}

if (errors.length > 0) {
  console.error(`\n✖ Release guard failed (${errors.length} issue(s)):`);
  for (const error of errors) console.error(`  - ${error}`);
  console.error('');
  process.exit(1);
}

console.log(`✔ Release guard passed (${files.length} files scanned in ${distDir}).`);
