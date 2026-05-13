import {
  GoogleAuthProvider,
  User,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import { ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { getPendingInvitationsCount } from '../lib/invitationAPI';
import { initializePresenceTracking } from '../lib/presenceAPI';
import { getReviews } from '../lib/reviewAPI';
import { createUserProfile, getUserProfile } from '../lib/userAPI';
import type { UserProfile } from '../types/matching';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFullProfile = async (userId: string): Promise<UserProfile | null> => {
    try {
      console.log('🔍 Fetching user profile for uid:', userId);
      const userProfile = await getUserProfile(userId);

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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        console.log('✅ Auth state: Logged in as', firebaseUser.email);

        // Fetch or create user profile from Firestore
        try {
          let userProfile = await getUserProfile(firebaseUser.uid);

          if (!userProfile) {
            // Create new profile if doesn't exist
            console.log('📝 Creating new user profile...');
            await createUserProfile(firebaseUser.uid, {
              name: firebaseUser.displayName || 'Anonymous',
              email: firebaseUser.email || '',
              ...(firebaseUser.photoURL && { photoURL: firebaseUser.photoURL }),
            });
            userProfile = await getUserProfile(firebaseUser.uid);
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
            setProfile(fullProfile);
          } else {
            setProfile(null);
          }
        } catch (error) {
          console.error('❌ Error loading user profile:', error);
          setProfile(null);
        }
      } else {
        console.log('👤 Auth state: Not logged in');
        setProfile(null);
      }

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

    return () => {
      console.log('🔴 Cleaning up presence tracking');
      cleanupPresence();
    };
  }, [user]);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      console.log('✅ Sign in successful:', result.user.email);
    } catch (error) {
      console.error('❌ Sign in error:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      console.log('👋 Signed out');
    } catch (error) {
      console.error('❌ Sign out error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, refreshProfile, signInWithGoogle, signOut }}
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
