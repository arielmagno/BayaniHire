# BayaniHire - Multi-Platform Deployment Guide

**Created:** May 8, 2026  
**Platforms:** Web (PWA) + iOS App Store + Android Play Store  
**Strategy:** ONE codebase, THREE platforms

---

## 🎯 The Big Picture

```
                    ONE CODEBASE
                    (React + TypeScript)
                          |
        ┌─────────────────┼─────────────────┐
        ↓                 ↓                 ↓
    WEB (PWA)         iOS APP          ANDROID APP
        ↓                 ↓                 ↓
  Firebase Hosting   App Store        Play Store
   Cloudflare Pages    $99/year        $25 one-time
        $0                ↓                 ↓
        ↓            Capacitor         Capacitor
   Install from      (Wrapper)         (Wrapper)
    Browser             ↓                 ↓
        ↓          Native Features   Native Features
  Push Notifications   Camera           Camera
  Offline Support      Biometrics       Biometrics
  Home Screen Icon     Haptics          Haptics
```

---

## 📱 Platform Comparison

| Feature                | Web (PWA)      | iOS App    | Android App    |
| ---------------------- | -------------- | ---------- | -------------- |
| **Cost**               | $0             | $99/year   | $25 one-time   |
| **Distribution**       | Website        | App Store  | Play Store     |
| **Updates**            | Instant        | Instant\*  | Instant\*      |
| **Review Time**        | None           | 1-2 days   | Few hours      |
| **Install**            | Browser prompt | App Store  | Play Store     |
| **Push Notifications** | ✅ iOS 16.4+   | ✅ Native  | ✅ Native      |
| **Offline**            | ✅ Full        | ✅ Full    | ✅ Full        |
| **Camera**             | ✅ Web API     | ✅ Native  | ✅ Native      |
| **Geolocation**        | ✅ Web API     | ✅ Native  | ✅ Native      |
| **Biometrics**         | ❌             | ✅ Face ID | ✅ Fingerprint |
| **Haptics**            | ❌             | ✅ Taptic  | ✅ Vibration   |
| **App Icon**           | ✅             | ✅         | ✅             |
| **Full Screen**        | ✅             | ✅         | ✅             |

\*Capacitor apps use "live updates" - can update without App Store review (except native code changes)

---

## 🚀 PHASE 1: PWA (Week 1-8) - Launch First!

### Why Start with PWA:

1. **$0 cost** - No app store fees
2. **Instant deployment** - No review delays
3. **Fast iteration** - Update 10x per day if needed
4. **iOS 16.4+ support** - Push notifications now work!
5. **Android full support** - Push, offline, everything
6. **Validate PMF** - Test with beta users before paying $124

### Step 1: Configure PWA

**Install dependencies:**

```bash
npm install workbox-webpack-plugin vite-plugin-pwa
```

**Update `vite.config.ts`:**

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
      manifest: {
        name: "BayaniHire - Find Local Workers",
        short_name: "BayaniHire",
        description: "Swipe to find trusted skilled workers near you",
        theme_color: "#16A696",
        background_color: "#FFFFFF",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        // Cache strategies
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/firebasestorage\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "firebase-images",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
            },
          },
          {
            urlPattern: /^https:\/\/api\.mapbox\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "mapbox-tiles",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
            },
          },
        ],
      },
    }),
  ],
});
```

### Step 2: Add Install Prompt

**Create `src/components/InstallPWA.tsx`:**

```typescript
import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallButton(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('PWA installed');
    }

    setDeferredPrompt(null);
    setShowInstallButton(false);
  };

  if (!showInstallButton) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-teal-500 text-white p-4 rounded-lg shadow-lg z-50">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">Install BayaniHire</h3>
          <p className="text-sm">Get faster access & offline support</p>
        </div>
        <button
          onClick={handleInstall}
          className="bg-white text-teal-500 px-4 py-2 rounded font-bold"
        >
          Install
        </button>
      </div>
    </div>
  );
}
```

### Step 3: Generate PWA Icons

**Use:** https://realfavicongenerator.net or https://www.pwabuilder.com/imageGenerator

**Required sizes:**

- `favicon.ico` (16x16, 32x32, 48x48)
- `apple-touch-icon.png` (180x180)
- `pwa-192x192.png` (192x192)
- `pwa-512x512.png` (512x512)
- `masked-icon.svg` (monochrome SVG)

**Place in:** `public/` folder

### Step 4: Deploy PWA

**Option A: Firebase Hosting (Recommended)**

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize hosting
firebase init hosting

# Build app
npm run build

# Deploy
firebase deploy --only hosting

# Result: https://bayanihire.web.app
```

**Option B: Cloudflare Pages**

```bash
# Connect GitHub repo to Cloudflare Pages
# Auto-deploys on every push
# Result: https://bayanihire.pages.dev
```

### Step 5: Test PWA

**iOS (Safari 16.4+):**

1. Open https://bayanihire.web.app
2. Tap Share button
3. Scroll down → "Add to Home Screen"
4. Open app from home screen
5. Should look like native app (no browser UI)

**Android (Chrome):**

1. Open https://bayanihire.web.app
2. Chrome shows "Install" prompt automatically
3. Or tap Menu → "Install app"
4. Open app from home screen

**Desktop (Chrome/Edge):**

1. Visit https://bayanihire.web.app
2. Look for install icon in address bar
3. Click to install
4. Opens in app window (no tabs)

### Step 6: Push Notifications (PWA)

**Firebase Cloud Messaging (FCM) setup:**

```typescript
// src/lib/notifications.ts
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const messaging = getMessaging();

// Request permission
export async function requestNotificationPermission() {
  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    const token = await getToken(messaging, {
      vapidKey: "YOUR_VAPID_KEY", // From Firebase console
    });

    // Save token to Firestore
    await saveTokenToFirestore(token);

    return token;
  }

  return null;
}

// Listen for foreground messages
onMessage(messaging, (payload) => {
  console.log("Message received:", payload);

  // Show in-app notification
  new Notification(payload.notification.title, {
    body: payload.notification.body,
    icon: "/pwa-192x192.png",
    badge: "/badge-icon.png",
  });
});
```

**Add to `main.tsx`:**

```typescript
import { requestNotificationPermission } from "./lib/notifications";

// Request after user grants location/other permissions
if ("Notification" in window && Notification.permission === "default") {
  requestNotificationPermission();
}
```

---

## 🍎 PHASE 2: iOS App (Week 12+)

### Prerequisites:

- ✅ Mac with Xcode 14+ installed
- ✅ Apple Developer Account ($99/year)
- ✅ Working PWA deployed

### Step 1: Install Capacitor

```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/ios

# Initialize Capacitor
npx cap init

# Prompts:
# App name: BayaniHire
# App ID: com.bayanihire.app (reverse domain)
# Web dir: dist
```

### Step 2: Add iOS Platform

```bash
# Add iOS platform
npx cap add ios

# Build React app
npm run build

# Copy web assets to iOS
npx cap sync ios

# Open in Xcode
npx cap open ios
```

### Step 3: Configure Xcode

**In Xcode:**

1. **Signing & Capabilities:**
   - Select target: "App"
   - Signing: Check "Automatically manage signing"
   - Team: Select your Apple Developer team
   - Bundle Identifier: com.bayanihire.app

2. **Add Capabilities:**
   - Click "+ Capability"
   - Add "Push Notifications"
   - Add "Background Modes" → Check "Remote notifications"

3. **Info.plist (Required permissions):**

```xml
<key>NSCameraUsageDescription</key>
<string>Take photos for your profile and portfolio</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>Show nearby workers on map</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>Choose photos for your profile</string>
```

4. **App Icon:**
   - Assets.xcassets → AppIcon
   - Drag icons for all sizes (use https://appicon.co)

5. **Launch Screen:**
   - LaunchScreen.storyboard
   - Add logo + background color

### Step 4: Add Native Features (Optional)

**Install plugins:**

```bash
npm install @capacitor/camera @capacitor/haptics
npm install @capacitor/push-notifications
```

**Use in code:**

```typescript
import { Camera, CameraResultType } from "@capacitor/camera";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { PushNotifications } from "@capacitor/push-notifications";

// Take photo (native camera)
const photo = await Camera.getPhoto({
  quality: 90,
  allowEditing: true,
  resultType: CameraResultType.Uri,
});

// Haptic feedback (on swipe)
await Haptics.impact({ style: ImpactStyle.Medium });

// Register push notifications
await PushNotifications.requestPermissions();
await PushNotifications.register();
```

### Step 5: Test on Device

**Via USB:**

1. Connect iPhone via USB
2. Trust computer on iPhone
3. In Xcode: Select device in top bar
4. Click ▶️ (Run)
5. App installs and opens on device

**Via TestFlight (Beta Testing):**

1. Archive app: Product → Archive
2. Upload to App Store Connect
3. Wait for processing (30 min)
4. Add beta testers via email
5. Testers install via TestFlight app

### Step 6: Submit to App Store

**Prepare assets:**

- App icon (1024x1024 PNG)
- Screenshots (6.5", 6.7" for latest iPhones)
- App preview video (optional, 15-30s)

**App Store Connect:**

1. Go to appstoreconnect.apple.com
2. My Apps → + → New App
3. Platforms: iOS
4. Name: BayaniHire
5. Primary Language: English
6. Bundle ID: com.bayanihire.app
7. SKU: bayanihire-ios-001

**Fill metadata:**

- Subtitle: "Find Trusted Local Workers"
- Description: (200 words)
- Keywords: skilled workers, plumber, electrician, carpenter, handyman
- Screenshots: Upload 6-8 per device size
- App Category: Business or Productivity
- Age Rating: 4+ (no restricted content)

**Archive & Upload:**

1. Xcode: Product → Archive
2. Distribute App → App Store Connect
3. Upload
4. Wait 30 min for processing

**Submit for Review:**

1. App Store Connect → My Apps → BayaniHire
2. Add screenshots, description, etc.
3. Click "Submit for Review"
4. Review time: 1-2 days typically
5. You'll get email when approved

**First-Time Tips:**

- Review guidelines: https://developer.apple.com/app-store/review/guidelines/
- Common rejections:
  - Placeholder content (use real profiles)
  - Crashes (test thoroughly)
  - Missing privacy policy (add to website)
  - Misleading screenshots (show actual app)

---

## 🤖 PHASE 3: Android App (Week 12+)

### Prerequisites:

- ✅ Android Studio installed
- ✅ Google Play Developer Account ($25 one-time)
- ✅ Working PWA deployed

### Step 1: Add Android Platform

```bash
# Install Android plugin
npm install @capacitor/android

# Add Android platform
npx cap add android

# Build React app
npm run build

# Copy web assets to Android
npx cap sync android

# Open in Android Studio
npx cap open android
```

### Step 2: Configure Android Studio

**In Android Studio:**

1. **App ID:**
   - File → Project Structure
   - Modules → App
   - Application ID: com.bayanihire.app

2. **AndroidManifest.xml (Permissions):**

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
```

3. **App Icon:**
   - res/mipmap-\* folders
   - Generate all sizes: https://romannurik.github.io/AndroidAssetStudio/

4. **Splash Screen:**
   - res/drawable/splash.png
   - Shown while app loads

### Step 3: Generate Signing Key

**Create keystore:**

```bash
# Generate release key
keytool -genkey -v -keystore bayanihire-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias bayanihire

# Prompts:
# Password: [secure password]
# Name: [Your name]
# Organization: BayaniHire
# City: Cebu
# Country: PH
```

**Save passwords in `android/key.properties`:**

```properties
storePassword=YOUR_KEYSTORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=bayanihire
storeFile=../bayanihire-release.jks
```

**Update `android/app/build.gradle`:**

```gradle
android {
    signingConfigs {
        release {
            if (project.hasProperty('android.injected.signing.store.file')) {
                storeFile file(project.property('android.injected.signing.store.file'))
                storePassword project.property('android.injected.signing.store.password')
                keyAlias project.property('android.injected.signing.key.alias')
                keyPassword project.property('android.injected.signing.key.password')
            } else {
                def keystorePropertiesFile = rootProject.file("key.properties")
                def keystoreProperties = new Properties()
                keystoreProperties.load(new FileInputStream(keystorePropertiesFile))

                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
            }
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### Step 4: Build Release APK/AAB

**Build App Bundle (AAB) - Recommended:**

```bash
# In Android Studio:
# Build → Generate Signed Bundle / APK
# Choose "Android App Bundle"
# Select release keystore
# Build

# Result: android/app/release/app-release.aab
```

**Or via command line:**

```bash
cd android
./gradlew bundleRelease

# Output: app/build/outputs/bundle/release/app-release.aab
```

### Step 5: Create Google Play Listing

**Go to:** https://play.google.com/console

**Create App:**

1. Click "Create app"
2. App name: BayaniHire
3. Default language: English
4. App or game: App
5. Free or paid: Free

**Store Listing:**

- Short description (80 chars): "Swipe to find trusted skilled workers near you"
- Full description (4000 chars):

  ```
  Find reliable plumbers, electricians, carpenters, and handymen in Cebu City with BayaniHire.

  ⚡ SWIPE TO MATCH
  Browse skilled workers near you with our Tinder-style interface. Swipe right to like, left to pass.

  ✅ VERIFIED WORKERS
  All workers are verified with phone, ID, and selfie verification. Read real reviews from other hirers.

  💬 DIRECT MESSAGING
  Chat directly with workers after matching. No middleman, no hassle.

  📍 LOCATION-BASED
  See workers' exact distance from you. Filter by neighborhood, skills, and availability.

  🔒 SAFE & SECURE
  Report suspicious profiles, block users, and rate your experience.

  Download now and find help in minutes!
  ```

- Screenshots: 2-8 (phone + tablet)
- Feature graphic: 1024 x 500 PNG
- App icon: 512 x 512 PNG
- Category: Business or Productivity
- Contact email: support@bayanihire.com
- Privacy policy: https://bayanihire.com/privacy

**Content Rating:**

1. Complete questionnaire (no violence, drugs, etc.)
2. Should get PEGI 3 / Everyone rating

**App Content:**

1. Privacy policy: Link to website
2. Data safety: What data you collect (location, profile info, messages)
3. Target audience: 18+
4. COVID-19 contact tracing: No

### Step 6: Upload & Release

**Internal Testing (First):**

1. Release → Testing → Internal testing
2. Create new release
3. Upload app-release.aab
4. Release name: v1.0.0 (Beta)
5. Release notes: Initial beta release
6. Save → Review → Start rollout
7. Add testers (up to 100)

**Production (After Testing):**

1. Release → Production
2. Create new release
3. Upload app-release.aab
4. Countries: Philippines (start with one country)
5. Roll out: 100% (or gradual: 10% → 50% → 100%)
6. Submit for review
7. Review time: Few hours to 1 day
8. Live on Play Store!

---

## 🔄 Update Strategy (After Launch)

### PWA Updates:

```bash
# Just deploy - users get updates automatically
npm run build
firebase deploy --only hosting

# Users get update on next visit (or immediately with service worker)
```

### iOS/Android Updates:

**Minor Changes (No Native Code):**

```typescript
// Use Capacitor Live Updates (free)
import { Deploy } from "@capacitor/deploy";

// App checks for updates on launch
await Deploy.sync();

// Downloads new web assets in background
// Users get updates without App Store review!
```

**Major Changes (Native Code Changes):**

```bash
# Must submit to App Store / Play Store
# Increment version number
# Re-submit for review
```

**Version Numbering:**

```
v1.0.0 → v1.0.1 (bug fix, live update)
v1.0.1 → v1.1.0 (new feature, live update if web-only)
v1.1.0 → v2.0.0 (major changes, App Store review)
```

---

## 📊 Distribution Strategy

### Phase 1 (Week 8): PWA Only

**Target:** 1,000 users

- Launch bayanihire.com
- Facebook ads → Website
- Users install PWA from browser
- Collect feedback, iterate fast

### Phase 2 (Week 12): Add Native Apps

**Target:** 5,000 users

- Submit to App Store + Play Store
- Now discoverable via search
- "Download on App Store" credibility
- Push users to PWA for faster updates

### Phase 3 (Month 3+): Optimize

**Target:** 10,000+ users

- A/B test: Which performs better?
- Track metrics: PWA vs Native installs
- Update app store screenshots based on data
- ASO (App Store Optimization) keywords

---

## 🎯 Platform-Specific Features

### Features to Implement Per Platform:

| Feature                | PWA           | iOS                      | Android             |
| ---------------------- | ------------- | ------------------------ | ------------------- |
| **Push Notifications** | FCM (Web)     | APNs (Native)            | FCM (Native)        |
| **Geolocation**        | Web API       | CoreLocation             | GPS                 |
| **Camera**             | Web API       | Camera API               | Camera2             |
| **Biometrics**         | ❌            | Face ID / Touch ID       | Fingerprint         |
| **Haptics**            | ❌            | Taptic Engine            | Vibration           |
| **Share**              | Web Share API | UIActivityViewController | Share Intent        |
| **Deep Links**         | URL           | Universal Links          | App Links           |
| **In-App Purchases**   | ❌            | StoreKit                 | Google Play Billing |

**Code Example (Platform Detection):**

```typescript
import { Capacitor } from "@capacitor/core";

const platform = Capacitor.getPlatform(); // 'web', 'ios', or 'android'

if (platform === "ios") {
  // Use Face ID for sensitive actions
  await Biometrics.authenticate();
} else if (platform === "android") {
  // Use Fingerprint
  await Biometrics.authenticate();
} else {
  // PWA: Use password
  await promptPassword();
}
```

---

## 💰 Total Cost Breakdown

### Year 1:

| Item                      | Cost           |
| ------------------------- | -------------- |
| Development               | $0 (your time) |
| Firebase (up to 1K users) | $0             |
| Mapbox (up to 1K users)   | $0             |
| PWA Hosting               | $0             |
| iOS Developer Account     | $99            |
| Android Developer Account | $25            |
| **TOTAL YEAR 1**          | **$124**       |

### Year 2+:

| Item                 | Cost/Year      |
| -------------------- | -------------- |
| iOS renewal          | $99            |
| Android              | $0             |
| Firebase (10K users) | ~$200          |
| Mapbox (10K users)   | ~$150          |
| **TOTAL**            | **~$449/year** |

### At Scale (10,000 users):

| Revenue | $1,300/month |
| Infrastructure | $458/month |
| **Profit** | **$842/month** |

---

## ✅ Deployment Checklist

### Before Launch:

- [ ] PWA configured (manifest, service worker, icons)
- [ ] Firebase project set up (Firestore, Auth, Storage)
- [ ] Mapbox API keys configured
- [ ] Push notifications working (FCM)
- [ ] Offline mode tested
- [ ] Privacy policy page created
- [ ] Terms of service page created
- [ ] Support email set up (support@bayanihire.com)

### Week 8 (PWA Launch):

- [ ] Deploy to Firebase Hosting
- [ ] Test install on iOS Safari
- [ ] Test install on Android Chrome
- [ ] Test install on Desktop Chrome
- [ ] Verify push notifications work
- [ ] Verify offline mode works
- [ ] Share website link with beta testers

### Week 12 (Native Apps):

- [ ] Apple Developer Account purchased ($99)
- [ ] Google Play Developer Account purchased ($25)
- [ ] App icons generated (all sizes)
- [ ] Screenshots prepared (6-8 per platform)
- [ ] App Store descriptions written
- [ ] Privacy policy linked
- [ ] Xcode build successful
- [ ] Android Studio build successful
- [ ] TestFlight beta tested (iOS)
- [ ] Internal testing completed (Android)
- [ ] Submit to App Store
- [ ] Submit to Play Store
- [ ] Wait for approval (1-2 days)
- [ ] Celebrate launch! 🎉

---

## 🚀 Ready to Deploy!

**Start with PWA** (Week 8):

1. Configure PWA (30 min)
2. Deploy to Firebase (10 min)
3. Share with beta users (instant)
4. Iterate based on feedback (daily)

**Add Native Apps** (Week 12+):

1. Install Capacitor (10 min)
2. Add iOS/Android platforms (20 min)
3. Test on devices (1 hour)
4. Submit to app stores (2 hours)
5. Wait for approval (1-2 days)
6. Live on all platforms! 🎉

**Total Investment:**

- Time: ~4 hours setup + 1-2 days app store approval
- Money: $124 first year, $99/year after
- Result: Web + iOS + Android from ONE codebase

---

_Last Updated: May 8, 2026_
