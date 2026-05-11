# 🚀 Getting Started - What to Build TODAY

**Date:** May 8, 2026  
**Status:** Ready to build  
**Time needed:** 4-8 hours

---

## ✅ Phase 1: Infrastructure Setup (DONE!)

- ✅ Firebase initialized (`src/lib/firebase.ts` exists)
- ✅ PWA packages installed (`vite-plugin-pwa`, `workbox-webpack-plugin`)
- ✅ React + TypeScript + Vite setup
- ✅ 21 screens built with mock data

**You're ready to start building production features!**

---

## 🎯 What You Can Build RIGHT NOW

### **Task 1: Configure PWA (30 minutes)**

**File:** `vite.config.ts`

Add PWA configuration to make your app installable:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "apple-touch-icon.png"],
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
        ],
      },
    }),
  ],
});
```

**Test it:**

```bash
npm run build
npm run preview
# Open in browser, should see install prompt
```

---

### **Task 2: Create Install PWA Component (30 minutes)**

**File:** `src/components/InstallPWA.tsx` (NEW)

```typescript
import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstall(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ PWA installed');
    }

    setDeferredPrompt(null);
    setShowInstall(false);
  };

  if (!showInstall) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 bg-teal-500 text-white p-4 rounded-lg shadow-2xl z-50 animate-slide-up">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="font-bold text-lg">Install BayaniHire</h3>
          <p className="text-sm opacity-90">Get faster access & work offline</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowInstall(false)}
            className="px-3 py-2 text-sm rounded hover:bg-white/10"
          >
            Later
          </button>
          <button
            onClick={handleInstall}
            className="bg-white text-teal-500 px-4 py-2 rounded font-bold hover:bg-gray-100"
          >
            Install
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Add to App.tsx:**

```typescript
import { InstallPWA } from './components/InstallPWA';

function App() {
  return (
    <>
      {/* Your existing app */}
      <InstallPWA />
    </>
  );
}
```

---

### **Task 3: Create Auth Context (1 hour)**

**File:** `src/context/AuthContext.tsx` (NEW)

```typescript
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      console.log('Auth state:', firebaseUser ? `Logged in as ${firebaseUser.email}` : 'Not logged in');
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

---

### **Task 4: Create Simple Login Screen (1 hour)**

**File:** `src/components/screens/LoginScreen.tsx` (NEW)

```typescript
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export function LoginScreen() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
      // User will be redirected automatically by AuthContext
    } catch (err) {
      setError('Failed to sign in. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">BayaniHire</h1>
          <p className="text-gray-600">Find trusted workers near you</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white border-2 border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? (
              'Signing in...'
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>By continuing, you agree to our</p>
          <p>
            <a href="#" className="text-teal-500 hover:underline">Terms of Service</a>
            {' & '}
            <a href="#" className="text-teal-500 hover:underline">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  );
}
```

---

### **Task 5: Update App.tsx with Auth Flow (30 minutes)**

**File:** `src/App.tsx`

Add auth wrapper:

```typescript
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginScreen } from './components/screens/LoginScreen';

function AppContent() {
  const { user, loading } = useAuth();

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  // Not logged in - show login
  if (!user) {
    return <LoginScreen />;
  }

  // Logged in - show main app
  return (
    <MatchProvider currentUser={mockCurrentUser} premiumTier="free">
      <AccessibilityProvider>
        {/* Your existing app UI */}
      </AccessibilityProvider>
    </MatchProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
```

---

## 🧪 Test Your Changes

```bash
# 1. Start dev server
npm run dev

# 2. Open http://localhost:3007
# Should see login screen

# 3. Try Google Sign In
# (Make sure Firebase Authentication is enabled in console)

# 4. After login, should see main app

# 5. Test PWA install
npm run build
npm run preview
# Look for install prompt in browser
```

---

## ✅ What You'll Have After Today (4 hours)

- ✅ **PWA configured** - App can be installed from browser
- ✅ **Auth system** - Users can login with Google
- ✅ **Login screen** - Professional UI
- ✅ **Auth protection** - App requires login
- ✅ **Auth context** - Global user state

**You've built the foundation for a production app!**

---

## 📅 What's Next (This Week)

### **Tomorrow (Day 2): Enable Firebase Services**

1. Go to Firebase Console: https://console.firebase.google.com
2. Click your project (BayaniHire)
3. **Enable Authentication:**
   - Build → Authentication → Get Started
   - Sign-in method → Google → Enable
4. **Create Firestore Database:**
   - Build → Firestore Database → Create database
   - Start in test mode (secure later)
   - Choose region: asia-southeast1 (Singapore)
5. **Enable Storage:**
   - Build → Storage → Get Started
   - Start in test mode

### **Day 3-4: Create User Profiles**

**File:** `src/lib/userAPI.ts` (NEW)

Create Firestore operations:

- `createUserProfile()` - Create profile after signup
- `getUserProfile()` - Fetch user data
- `updateUserProfile()` - Edit profile
- `uploadProfilePhoto()` - Upload to Storage

### **Day 5-7: Real Matching**

Update `src/lib/matchingAPI.ts`:

- Replace `console.log` with real Firestore writes
- Store likes, matches, card stacks
- Real-time match notifications

---

## 🎯 End of Week 1 Goal

**Working MVP with:**

- ✅ Google login
- ✅ User profiles in Firestore
- ✅ Real swipe matching (records to database)
- ✅ PWA installable
- ✅ 10+ test users

**Then you're ready for Week 2:** Real messaging + geolocation

---

## 🚀 Quick Commands

```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Build for production
npm run preview                # Test production build

# Firebase
firebase login                 # Login to Firebase
firebase deploy --only hosting # Deploy to web
firebase emulators:start       # Test locally with emulators

# Debugging
npm run dev -- --host         # Expose to network (test on phone)
```

---

## 💡 Pro Tips

1. **Commit often:** `git commit -m "Add PWA support"` after each task
2. **Test on real phone:** Use `npm run dev -- --host`, then visit from phone
3. **Enable Firebase debug logs:** Already enabled in `firebase.ts`
4. **Use React DevTools:** Install browser extension
5. **Check Firebase console:** Watch data appear in real-time

---

## 🆘 Common Issues

### PWA not showing install prompt?

- Must be HTTPS (production) or localhost (dev)
- Chrome DevTools → Application → Manifest (check for errors)
- Try incognito window

### Firebase auth not working?

- Check Firebase Console → Authentication → Google is enabled
- Check authorized domains (should include localhost)
- Clear browser cache

### Dependency conflicts?

- Use `--legacy-peer-deps` flag: `npm install <package> --legacy-peer-deps`

---

**Ready to start?** Pick Task 1 (PWA config) and go! 🚀

Each task builds on the last, so do them in order. You'll have a working authenticated PWA by end of day!
