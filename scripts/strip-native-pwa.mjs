#!/usr/bin/env node
/**
 * Remove PWA service-worker artifacts from a folder before packaging Capacitor.
 * Regular `npm run build` generates sw.js which makes WebView serve stale UI.
 */
import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2];
if (!target) {
  console.error('Usage: node scripts/strip-native-pwa.mjs <directory>');
  process.exit(1);
}

if (!fs.existsSync(target)) {
  console.error(`Directory not found: ${target}`);
  process.exit(1);
}

const removeIfExists = (filePath) => {
  if (!fs.existsSync(filePath)) return false;
  fs.unlinkSync(filePath);
  console.log(`removed ${filePath}`);
  return true;
};

let removed = 0;
for (const name of fs.readdirSync(target)) {
  if (name === 'sw.js' || name === 'registerSW.js' || name.startsWith('workbox-')) {
    if (removeIfExists(path.join(target, name))) removed += 1;
  }
}

if (removed === 0) {
  console.log(`no PWA artifacts in ${target}`);
}
