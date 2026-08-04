/**
 * AGP 9+ rejects getDefaultProguardFile('proguard-android.txt').
 * @capacitor-community/speech-recognition@7 still ships the old name.
 * Patch node_modules (and Cap sync copies) before Gradle assemble.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const targets = [
  join(
    root,
    'node_modules/@capacitor-community/speech-recognition/android/build.gradle',
  ),
];

let patched = 0;
for (const file of targets) {
  if (!existsSync(file)) continue;
  const before = readFileSync(file, 'utf8');
  const after = before.replaceAll(
    "getDefaultProguardFile('proguard-android.txt')",
    "getDefaultProguardFile('proguard-android-optimize.txt')",
  );
  if (after !== before) {
    writeFileSync(file, after);
    patched += 1;
    console.log(`patched AGP proguard default: ${file}`);
  }
}

if (patched === 0) {
  console.log('speech-recognition AGP patch: already up to date (or package missing)');
}
