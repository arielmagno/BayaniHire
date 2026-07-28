#!/bin/bash
# deploy-android.sh — build and push the latest web UI to a connected Android device
set -e

ADB=~/Library/Android/sdk/platform-tools/adb
PACKAGE=com.bayanihire.app
APK=android/app/build/outputs/apk/debug/app-debug.apk

echo "📦 Building web + Android APK..."
npm run android:apk

# Keep a shareable copy in the project root for installing on other devices
cp -f "$APK" HireHero-debug.apk
echo "📤 Exported shareable APK → $(pwd)/HireHero-debug.apk"

echo "📱 Checking for connected device..."
if ! $ADB devices | grep -q "device$"; then
  echo "❌ No Android device detected. Plug in your phone with USB debugging on."
  echo "   Shareable APK is still available at HireHero-debug.apk"
  exit 1
fi

echo "⬆️  Installing APK..."
$ADB install -r "$APK"

echo "🧹 Clearing app data (removes stale WebView cache + localStorage)..."
$ADB shell pm clear $PACKAGE

echo "🚀 Launching app..."
$ADB shell monkey -p $PACKAGE -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1

echo "✅ Done! HireHero should be open on your phone with the latest UI."
echo "   Shareable copy: $(pwd)/HireHero-debug.apk"
echo "   Other phone tip: uninstall HireHero first, then install that APK (avoids stale WebView cache)."
