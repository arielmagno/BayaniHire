#!/bin/bash
# deploy-android.sh — build and push the latest web UI to a connected Android device
set -e

ADB=~/Library/Android/sdk/platform-tools/adb
PACKAGE=com.bayanihire.app
APK=android/app/build/outputs/apk/debug/app-debug.apk

echo "📦 Building web + Android APK..."
npm run android:apk

echo "📱 Checking for connected device..."
if ! $ADB devices | grep -q "device$"; then
  echo "❌ No Android device detected. Plug in your phone with USB debugging on."
  exit 1
fi

echo "⬆️  Installing APK..."
$ADB install -r "$APK"

echo "🧹 Clearing app data (removes stale localStorage)..."
$ADB shell pm clear $PACKAGE

echo "🚀 Launching app..."
$ADB shell monkey -p $PACKAGE -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1

echo "✅ Done! HireHero should be open on your phone with the latest UI."
