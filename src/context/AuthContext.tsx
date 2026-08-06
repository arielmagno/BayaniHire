import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendEmailVerification,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { getPendingInvitationsCount } from '../lib/invitationAPI';
import { initializePresenceTracking } from '../lib/presenceAPI';
import { getReviews } from '../lib/reviewAPI';
import { tryRegisterWebPushForUser } from '../lib/push/registerWebPush';
import {
  createUserProfile,
  getOwnUserProfile,
  getUserProfile,
  updateUserLocation,
} from '../lib/userAPI';
import { setMonitoringUser } from '../lib/monitoring';
import { trackEvent, FunnelEvent } from '../lib/analytics';
import { updateUserCount } from '../lib/featureFlags';
import type { UserProfile } from '../types/matching';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  /** Update the signed-in user's location and propagate it app-wide (matches/cards re-read currentUser.location). */
  updateMyLocation: (location: { lat: number; lng: number; address?: string }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Re-opens ProfileSetupWizard while logged in (e.g. deferred users completing setup). */
  profileWizardOpen: boolean;
  openProfileSetupWizard: () => void;
  closeProfileSetupWizard: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileWizardOpen, setProfileWizardOpen] = useState(false);

  const loadFullProfile = async (userId: string): Promise<UserProfile | null> => {
    try {
      console.log('🔍 Fetching user profile for uid:', userId);
      // Own profile → merge private contact (phone/email/address) so completion
      // scoring and contact-gated features see the values the user saved.
      const userProfile = await getOwnUserProfile(userId);

      if (!userProfile) {
        return null;
      }

      // Load reviews from separate collection
      if (userProfile.accountType === 'freelancer' || !userProfile.accountType) {
        try {
          const reviews = await getReviews(userId, userProfile.accountType || 'freelancer');
          userProfile.testimonials = reviews;
        } catch (error) {
          console.warn('Failed to load reviews:', error);
          userProfile.testimonials = [];
        }
      }

      // Load pending invitations count for freelancers
      if (userProfile.accountType === 'freelancer' || !userProfile.accountType) {
        try {
          const pendingCount = await getPendingInvitationsCount(userId);
          userProfile.pendingInvitations = pendingCount;
        } catch (error) {
          console.warn('Failed to load pending invitations count:', error);
          userProfile.pendingInvitations = 0;
        }
      }

      return userProfile;
    } catch (error) {
      console.error('Error loading full profile:', error);
      throw error;
    }
  };

  const refreshProfile = async () => {
    if (!user) return;

    try {
      const updatedProfile = await loadFullProfile(user.uid);
      if (updatedProfile) {
        setProfile(updatedProfile);
      }
    } catch (error) {
      console.error('Error refreshing profile:', error);
    }
  };

  const updateMyLocation = async (location: {
    lat: number;
    lng: number;
    address?: string;
  }): Promise<void> => {
    if (!user) return;
    // Write to the canonical profile location, then refresh so currentUser.location
    // (used by home rails, card stack, and matching distance) updates immediately.
    await updateUserLocation(user.uid, location);
    await refreshProfile();
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('🔄 Auth state changed:', firebaseUser ? firebaseUser.email : 'null');
      setUser(firebaseUser);

      if (firebaseUser) {
        console.log('✅ Auth state: Logged in as', firebaseUser.email);
        setMonitoringUser(firebaseUser.uid);
        // Refresh the live user count for monetization gating (needs auth).
        void updateUserCount();

        // Fetch or create user profile from Firestore
        try {
          let userProfile = await getUserProfile(firebaseUser.uid);

          if (!userProfile) {
            // Create new profile if doesn't exist
            console.log('📝 Creating new user profile...');
            await createUserProfile(firebaseUser.uid, {
              name: firebaseUser.displayName || 'Anonymous',
              email: firebaseUser.email || '',
              // Phone/OTP signups have no email but do carry a verified number.
              ...(firebaseUser.phoneNumber && { phone: firebaseUser.phoneNumber }),
              ...(firebaseUser.photoURL && { photoURL: firebaseUser.photoURL }),
            });
            userProfile = await getUserProfile(firebaseUser.uid);
            trackEvent(FunnelEvent.SignUp, { userId: firebaseUser.uid });
          }

          // Load full profile with reviews and invitations
          if (userProfile) {
            const fullProfile = await loadFullProfile(firebaseUser.uid);
            console.log('✅ User profile loaded:', {
              id: fullProfile?.id,
              name: fullProfile?.name,
              testimonials: fullProfile?.testimonials?.length || 0,
              pendingInvitations: fullProfile?.pendingInvitations || 0,
              hasAllFields: !!(fullProfile?.id && fullProfile?.name && fullProfile?.location),
            });
            console.log('📝 Setting profile state...', fullProfile);
            setProfile(fullProfile);
            console.log('✅ Profile state set successfully');
          } else {
            console.log('⚠️ Profile is null after loading');
            setProfile(null);
          }
        } catch (error) {
          console.error('❌ Error loading user profile:', error);
          setProfile(null);
        }
      } else {
        console.log('👤 Auth state: Not logged in');
        setMonitoringUser(null);
        setProfile(null);
        setProfileWizardOpen(false);
      }

      console.log('🏁 Setting loading to false');
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Polling: Refresh profile data every 30 seconds
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      refreshProfile();
    }, 30000); // Poll every 30 seconds

    return () => clearInterval(interval);
  }, [user]);

  // Initialize presence tracking when user logs in
  useEffect(() => {
    if (!user) return;

    console.log('🟢 Initializing presence tracking for user:', user.uid);
    const cleanupPresence = initializePresenceTracking(user.uid);

    void tryRegisterWebPushForUser(user.uid);

    return () => {
      console.log('🔴 Cleaning up presence tracking');
      cleanupPresence();
    };
  }, [user]);

  const signInWithGoogle = async () => {
    const useMockGoogle = import.meta.env.VITE_USE_MOCK_GOOGLE_SIGNIN === 'true';

    if (useMockGoogle) {
      const res = await signInAnonymously(auth);
      console.warn(
        '🎭 Mock Google sign-in: signed in anonymously as',
        res.user.uid,
        '— use VITE_USE_MOCK_PROFILES=true to populate Swipe with demo cards.',
      );
      return;
    }

    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      console.log('✅ Sign in successful:', result.user.email);
    } catch (error) {
      console.error('❌ Sign in error:', error);
      throw error;
    }
  };

  const signUpWithEmail = async (email: string, password: string, name: string) => {
    try {
      // Create user account
      const result = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ Email signup successful:', result.user.email);

      // Update display name
      await updateProfile(result.user, { displayName: name });

      // Send verification email
      await sendEmailVerification(result.user);
      console.log('📧 Verification email sent to:', result.user.email);

      // Create user profile in Firestore
      await createUserProfile(result.user.uid, {
        name,
        email,
      });
    } catch (error: any) {
      console.error('❌ Email signup error:', error);
      // Provide user-friendly error messages
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('This email is already registered. Please log in instead.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Password should be at least 6 characters.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      }
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Email sign in successful:', result.user.email);
    } catch (error: any) {
      console.error('❌ Email sign in error:', error);
      // Provide user-friendly error messages
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        throw new Error('Invalid email or password. Please try again.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      } else if (error.code === 'auth/too-many-requests') {
        throw new Error('Too many failed attempts. Please try again later.');
      }
      throw error;
    }
  };

  const signOut = async () => {
    try {
      setProfileWizardOpen(false);
      try {
        sessionStorage.setItem('bayani_post_signout_flow', '1');
      } catch {
        /* ignore */
      }
      await firebaseSignOut(auth);
      console.log('👋 Signed out');
    } catch (error) {
      console.error('❌ Sign out error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshProfile,
        updateMyLocation,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        signOut,
        profileWizardOpen,
        openProfileSetupWizard: () => setProfileWizardOpen(true),
        closeProfileSetupWizard: () => setProfileWizardOpen(false),
      }}
    >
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
