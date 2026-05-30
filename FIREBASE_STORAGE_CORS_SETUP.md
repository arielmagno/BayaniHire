# Firebase Storage CORS Configuration Guide

## Problem

You're seeing this error when trying to upload profile photos:

```
Access to XMLHttpRequest at 'https://firebasestorage.googleapis.com/...' from origin 'http://localhost:3005'
has been blocked by CORS policy: Response to preflight request doesn't pass access control check
```

This happens because Firebase Storage doesn't allow requests from localhost by default for security reasons.

## Solution Options

### Option 1: Configure CORS (Recommended for Production)

This allows uploads from both localhost (development) and your production domains.

#### Step 1: Install Google Cloud SDK

**macOS (Homebrew):**

```bash
brew install --cask google-cloud-sdk
```

**macOS/Linux (Install Script):**

```bash
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
```

**Windows:**
Download from: https://cloud.google.com/sdk/docs/install

#### Step 2: Authenticate

```bash
gcloud auth login
```

Follow the prompts to sign in with your Firebase/Google account.

#### Step 3: Apply CORS Configuration

Run the script we've created:

```bash
chmod +x scripts/configure-storage-cors.sh
./scripts/configure-storage-cors.sh
```

Or manually apply the CORS configuration:

```bash
gsutil cors set storage.cors.json gs://bayanihire.firebasestorage.app
```

#### Step 4: Verify Configuration

```bash
gsutil cors get gs://bayanihire.firebasestorage.app
```

---

### Option 2: Use Firebase Storage Emulator (Development Only)

For local development, you can use the Firebase emulator which doesn't have CORS issues.

#### Step 1: Install Firebase Tools (if not already installed)

```bash
npm install -g firebase-tools
```

#### Step 2: Initialize Emulators

```bash
firebase init emulators
```

Select "Storage" when prompted.

#### Step 3: Update Firebase Config

In `src/lib/firebase.ts`, add emulator configuration for development:

```typescript
import { getStorage, connectStorageEmulator } from 'firebase/storage';

// ... existing code ...

export const storage = getStorage(app);

// Use emulator in development
if (import.meta.env.DEV) {
  connectStorageEmulator(storage, 'localhost', 9199);
}
```

#### Step 4: Start Emulators

```bash
firebase emulators:start
```

Then run your dev server in another terminal:

```bash
npm run dev
```

---

### Option 3: Quick Fix - Update Storage Rules (Temporary)

**⚠️ Warning:** This is less secure and should only be used for development.

1. Go to Firebase Console: https://console.firebase.google.com
2. Select your project: **BayaniHire**
3. Navigate to **Storage** → **Rules**
4. Temporarily update rules:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

5. Click **Publish**

**Note:** This doesn't solve CORS, but ensures authenticated users can upload.

---

## Recommended Setup

For the best development experience:

1. **Development:** Use Firebase Emulator (Option 2)
2. **Production:** Configure CORS properly (Option 1)

This way you don't need to worry about CORS during development, and production will work correctly.

---

## Troubleshooting

### Still getting CORS errors after applying configuration?

1. **Clear browser cache** and reload
2. **Check authentication:** Make sure user is logged in
3. **Verify bucket name:** Ensure `bayanihire.firebasestorage.app` is correct
4. **Check Storage Rules:** Ensure authenticated users can write

### gsutil command not found?

Make sure to run `exec -l $SHELL` after installing Google Cloud SDK, or restart your terminal.

### Permission denied when applying CORS?

Make sure you're authenticated:

```bash
gcloud auth login
```

And that your account has **Storage Admin** permissions for the project.

---

## Current CORS Configuration

The `storage.cors.json` file allows requests from common dev origins (including `http://localhost:3003`) and:

- `http://localhost:3005` (your Vite dev server)
- `http://localhost:3000` (alternative port)
- `http://localhost:5173` (default Vite port)
- `https://bayanihire.web.app` (Firebase Hosting)
- `https://bayanihire.firebaseapp.com` (Firebase Hosting alternative)

With methods: `GET`, `POST`, `PUT`, `DELETE`, `HEAD`

---

## Next Steps

1. Choose your preferred solution above
2. Apply the configuration
3. Refresh your browser
4. Try uploading a profile photo again

If you continue having issues, please share:

- Which solution you chose
- Any error messages
- Your Firebase project settings
