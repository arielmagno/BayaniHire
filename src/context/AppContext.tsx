import {
  User as FirebaseUser,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

export enum UserStatus {
  guest = 'guest',
  registered = 'registered',
  unverifiedPro = 'unverifiedPro',
  verifiedPro = 'verifiedPro',
  supportStaff = 'supportStaff',
  admin = 'admin',
}

interface UserPrivateData {
  kbCreditBalance: number; // Credit balance required by Firestore rules
  status: UserStatus;
  isVerified: boolean;
  email?: string;
  phoneNumber?: string;
  address?: string;
  skills?: string[];
  portfolio?: string[];
}

interface AppContextType {
  user: FirebaseUser | null;
  status: UserStatus;
  balance: number;
  isVerified: boolean;
  location: { lat: number; lng: number } | null;
  loading: boolean;
  userPrivateData: UserPrivateData | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  deductCredits: (amount: number) => Promise<boolean>;
  addCredits: (amount: number) => Promise<void>;
  updateProfile: (data: Partial<UserPrivateData>) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [status, setStatus] = useState<UserStatus>(UserStatus.registered);
  const [balance, setBalance] = useState(0);
  const [isVerified, setIsVerified] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [userPrivateData, setUserPrivateData] = useState<UserPrivateData | null>(null);
  const [loading, setLoading] = useState(true);

  // Validate Connection to Firestore
  useEffect(() => {
    async function testConnection() {
      try {
        // We use a shorter timeout for the connection test in this environment
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        // Silence connection errors in this environment as we have mock fallbacks
        // and identifying backend connectivity is not critical for UX here.
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Ensure user document exists
        const userRef = doc(db, 'users', u.uid);
        const profileRef = doc(db, 'profiles', u.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          const initialData: UserPrivateData = {
            kbCreditBalance: 500, // Initial credit balance
            status: UserStatus.registered,
            isVerified: false,
            email: u.email || '',
          };
          try {
            await setDoc(userRef, initialData);
            await setDoc(profileRef, {
              displayName: u.displayName || 'Neighbor',
              photoURL: u.photoURL || '',
              status: UserStatus.registered,
              isVerified: false,
            });
          } catch (e: unknown) {
            handleFirestoreError(e, OperationType.WRITE, 'users/' + u.uid);
          }
        }

        // Listen for updates
        const unsubUser = onSnapshot(
          userRef,
          (doc) => {
            if (doc.exists()) {
              const data = doc.data() as UserPrivateData;
              setUserPrivateData(data);
              setBalance(data.kbCreditBalance);
              setStatus(data.status);
              setIsVerified(data.isVerified);
            }
          },
          (error) => {
            // Log and handle offline/network errors without throwing to avoid uncaught promise rejections
            const info = handleFirestoreError(error, OperationType.GET, 'users/' + u.uid);
            console.warn('Snapshot error for user document:', info);
            // Update UI state so the app doesn't remain in a loading state
            setLoading(false);
          },
        );

        setLoading(false);
        return () => unsubUser();
      } else {
        setBalance(0);
        setStatus(UserStatus.guest);
        setIsVerified(false);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { getDevicePosition } = await import('../lib/nativePermissions');
      const pos = await getDevicePosition({
        enableHighAccuracy: false,
        timeout: 12_000,
        maximumAge: 300_000,
      });
      if (!cancelled && pos) setLocation(pos);
      else if (!cancelled) console.warn('Geolocation disabled');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      type AuthError = { code?: string; message?: string };
      const error = err as AuthError;
      if (error.code === 'auth/popup-closed-by-user') {
        console.log('Login popup closed by user');
        return;
      }
      if (error.code === 'auth/unauthorized-domain') {
        alert(
          'Firebase Login Error:\nThe current domain is not authorized for OAuth operations. \n\nTo fix this: \n1. Go to your Firebase Console\n2. Open Authentication > Settings > Authorized domains\n3. Add your current URL/domain to the list.',
        );
        return;
      }
      alert(`Login failed: ${error.message}`);
      throw err;
    }
  };

  const logout = () => auth.signOut();

  const deductCredits = async (amount: number) => {
    if (!user) return false;
    if (balance >= amount) {
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          kbCreditBalance: increment(-amount),
        });
        return true;
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, 'users/' + user.uid);
        return false;
      }
    }
    return false;
  };

  const addCredits = async (amount: number) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userRef, {
        kbCreditBalance: increment(amount),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'users/' + user.uid);
    }
  };

  const updateProfile = async (data: Partial<UserPrivateData>) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      // Filter out undefined values to prevent Firestore errors
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(([_, value]) => value !== undefined),
      );
      await updateDoc(userRef, cleanedData);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'users/' + user.uid);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        status,
        balance,
        isVerified,
        location,
        loading,
        userPrivateData,
        login,
        logout,
        deductCredits,
        addCredits,
        updateProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
