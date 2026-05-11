# 🔐 Enable Firebase Authentication - Quick Guide

## Step 1: Go to Firebase Console
1. Open: https://console.firebase.google.com
2. Click on your project: **bayanihire**

## Step 2: Enable Authentication
1. Click **Build** → **Authentication** in left sidebar
2. Click **Get Started** button
3. You'll see the "Sign-in method" tab

## Step 3: Enable Google Sign-In
1. Click on **Google** in the sign-in providers list
2. Toggle **Enable** to ON
3. **Project support email:** Select your email from dropdown
4. Click **Save**

## Step 4: Add Authorized Domains (for testing)
1. Stay in Authentication section
2. Click **Settings** tab at top
3. Scroll to **Authorized domains**
4. Should already have:
   - `localhost` ✅ (for local development)
   - `bayanihire.firebaseapp.com` ✅ (for hosting)
5. If `localhost` is missing, click **Add domain** and add it

## ✅ Done! Authentication is now enabled.

## Test It:
```bash
npm run dev
```

Open http://localhost:3007 and you should see the login screen with Google Sign-In working!

---

**Having issues?** Check:
- Browser console for errors
- Firebase Console → Authentication → Users (after sign in, user should appear)
- Make sure you're using Chrome/Firefox (Safari can be finicky)
