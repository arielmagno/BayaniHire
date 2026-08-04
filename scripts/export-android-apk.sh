#!/bin/bash
# export-android-apk.sh — build latest web UI into a shareable debug APK (no device required)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

APK_SRC="android/app/build/outputs/apk/debug/app-debug.apk"
STAMP="$(date +%Y%m%d-%H%M)"
APK_EXPORT="HireHero-debug-${STAMP}.apk"
APK_LATEST="HireHero-debug.apk"
GRADLE_BIN="$HOME/.gradle/wrapper/dists/gradle-9.4.1-all/eckclv9s5vi9exbmnyvpg2a3h/gradle-9.4.1/bin/gradle"

bump_android_version() {
  python3 - <<'PY'
from pathlib import Path
import re
p = Path("android/app/build.gradle")
text = p.read_text()
m = re.search(r"versionCode\s+(\d+)", text)
if not m:
    raise SystemExit("versionCode not found in android/app/build.gradle")
old = int(m.group(1))
new = old + 1
text = re.sub(r"versionCode\s+\d+", f"versionCode {new}", text, count=1)
vn = re.search(r'versionName\s+"([^"]+)"', text)
if vn:
    parts = vn.group(1).split(".")
    if parts and parts[-1].isdigit():
        parts[-1] = str(int(parts[-1]) + 1)
        text = re.sub(r'versionName\s+"[^"]+"', f'versionName "{".".join(parts)}"', text, count=1)
p.write_text(text)
print(f"versionCode {old} → {new}")
print(re.search(r'versionName\s+"[^"]+"', text).group(0))
PY
}

echo "🔢 Bumping Android versionCode (forces WebView cache clear on install)…"
bump_android_version

echo "📦 Building web (Capacitor)…"
npm run build:android

echo "🔄 Syncing to Android…"
npx cap sync android
node scripts/strip-native-pwa.mjs android/app/src/main/assets/public
node scripts/verify-android-assets.mjs
node scripts/patch-speech-recognition-agp.mjs

echo "🤖 Assembling debug APK…"
if [[ -x "$GRADLE_BIN" ]]; then
  (cd android && "$GRADLE_BIN" clean assembleDebug)
else
  (cd android && ./gradlew clean assembleDebug)
fi

if [[ ! -f "$APK_SRC" ]]; then
  echo "❌ APK not found at $APK_SRC"
  exit 1
fi

cp -f "$APK_SRC" "$APK_EXPORT"
cp -f "$APK_SRC" "$APK_LATEST"

echo ""
echo "✅ Latest debug APK exported:"
echo "   $ROOT/$APK_LATEST"
echo "   $ROOT/$APK_EXPORT"
ls -lh "$APK_LATEST" "$APK_EXPORT"
echo ""
echo "On another phone:"
echo "  1. Best: uninstall old HireHero first, then open the APK"
echo "  2. Or install over the old app — new versionCode auto-clears WebView cache on first launch"
echo "  3. Enable Install unknown apps if prompted"
