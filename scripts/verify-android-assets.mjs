#!/usr/bin/env node
/**
 * Fail the Android APK pipeline if web assets still contain a service worker.
 */
import fs from 'node:fs';
import path from 'node:path';

const assetsDir = path.resolve('android/app/src/main/assets/public');
const blockers = ['sw.js', 'registerSW.js'];

if (!fs.existsSync(assetsDir)) {
  console.error(`Missing Capacitor assets: ${assetsDir}`);
  console.error('Run: npx cap sync android');
  process.exit(1);
}

const found = blockers.filter((name) => fs.existsSync(path.join(assetsDir, name)));
const workbox = fs.readdirSync(assetsDir).filter((name) => name.startsWith('workbox-'));

if (found.length > 0 || workbox.length > 0) {
  console.error('\n❌ Android assets still contain PWA service-worker files:');
  for (const name of [...found, ...workbox]) {
    console.error(`   - ${path.join(assetsDir, name)}`);
  }
  console.error('\nYou likely ran `npm run build` instead of `npm run build:android`.');
  console.error('Use: npm run android:apk\n');
  process.exit(1);
}

const indexHtml = fs.readFileSync(path.join(assetsDir, 'index.html'), 'utf8');
if (indexHtml.includes('registerSW')) {
  console.error('\n❌ index.html still references registerSW.js — use npm run android:apk\n');
  process.exit(1);
}

console.log('✓ Android web assets OK (no service worker)');
