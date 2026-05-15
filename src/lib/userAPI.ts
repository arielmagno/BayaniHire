/**
 * User API - Firestore operations for user profiles
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type {
  AccountType,
  AvailabilityCalendar,
  PortfolioItem,
  UserProfile,
} from '../types/matching';
import { db, storage } from './firebase';
import { processReferralSignup } from './referralAPI';
import { generateReferralCode } from './referralUtils';

/**
 * Create a new user profile in Firestore
 */
export async function createUserProfile(
  userId: string,
  data: {
    name: string;
    email: string;
    photoURL?: string;
    referralCode?: string; // ✅ REVAMP 2026 Phase 2.4: Optional referral code from signup
  },
): Promise<void> {
  const userRef = doc(db, 'users', userId);

  // ✅ REVAMP 2026 Phase 2.4: Generate unique referral code for new user
  const userReferralCode = generateReferralCode(data.name);

  const profile: Partial<UserProfile> = {
    id: userId,
    name: data.name,
    ...(data.photoURL && { photoURL: data.photoURL }), // Only include if defined
    skills: [],
    location: {
      lat: 10.3157, // Default to Cebu City
      lng: 123.8854,
      address: 'Cebu City, Philippines',
    },
    type: 'both', // Legacy field for backward compatibility
    accountType: 'freelancer', // Default to freelancer account type
    createdAt: new Date(),
    lastActive: new Date(),
    verificationTier: 1,
    // ✅ REVAMP 2026 Phase 2.4: Referral system fields
    referralCode: userReferralCode,
    totalReferrals: 0,
    referralCreditsEarned: 0,
    // Initialize availability calendar
    availabilityCalendar: {
      availableNow: false,
      blockedDates: [],
      weeklySchedule: {
        monday: [],
        tuesday: [],
        wednesday: [],
        thursday: [],
        friday: [],
        saturday: [],
        sunday: [],
      },
      lastUpdated: new Date(),
    },
    isAvailable: false,
    reviewCount: 0,
  };

  // Required fields for Firestore security rules
  await setDoc(userRef, {
    ...profile,
    // Private user data fields required by rules
    kbCreditBalance: 500, // ✅ Initial credit balance required by security rules
    status: 'registered',
    isVerified: false,
    email: data.email || '',
    phoneNumber: '',
    address: 'Cebu City, Philippines',
    displayName: data.name, // Required by rules
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
    'availabilityCalendar.lastUpdated': serverTimestamp(),
  });

  console.log('✅ User profile created:', userId);

  // ✅ REVAMP 2026 Phase 2.4: Process referral if user signed up with referral code
  if (data.referralCode) {
    try {
      await processReferralSignup(userId, data.referralCode);
      console.log(`✅ Referral processed for user ${userId} with code ${data.referralCode}`);
    } catch (error) {
      console.error('❌ Failed to process referral signup:', error);
      // Don't fail user creation if referral processing fails
    }
  }
}

/**
 * Get a user profile by ID
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return null;
    }

    const data = userSnap.data();

    // Ensure location has valid data - use default if missing
    const location = data.location || {
      lat: 10.3157,
      lng: 123.8854,
      address: 'Cebu City, Philippines',
    };

    // Safe date conversion helper
    const toDate = (value: any): Date => {
      if (!value) return new Date();
      if (value instanceof Timestamp) return value.toDate();
      if (typeof value === 'string' || typeof value === 'number') return new Date(value);
      return new Date();
    };

    // Convert Firestore Timestamp to Date and ensure id is set
    return {
      id: userSnap.id, // Always use the document ID
      ...data,
      location: location, // Ensure location is always present
      createdAt: toDate(data.createdAt),
      lastActive: toDate(data.lastActive),
    } as UserProfile;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
}

/**
 * Ensure user profile exists and has all required fields
 * This is a helper to prevent "No document to update" errors
 */
export async function ensureUserProfileExists(
  userId: string,
  userEmail?: string,
  userName?: string,
): Promise<boolean> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      console.warn(`⚠️ User profile not found for ${userId}, creating basic profile...`);

      // Create a basic profile
      await createUserProfile(userId, {
        name: userName || 'User',
        email: userEmail || '',
      });

      return true;
    }

    const data = userSnap.data();

    // Check if accountType field exists, if not, add it
    if (!data.accountType) {
      console.log(`📝 Adding missing accountType field for user ${userId}`);
      await updateDoc(userRef, {
        accountType: 'freelancer',
        lastActive: serverTimestamp(),
      });
    }

    // Check if availabilityCalendar exists, if not, initialize it
    if (!data.availabilityCalendar) {
      console.log(`📝 Initializing availabilityCalendar for user ${userId}`);
      await updateDoc(userRef, {
        availabilityCalendar: {
          availableNow: false,
          blockedDates: [],
          weeklySchedule: {
            monday: [],
            tuesday: [],
            wednesday: [],
            thursday: [],
            friday: [],
            saturday: [],
            sunday: [],
          },
          lastUpdated: serverTimestamp(),
        },
        isAvailable: false,
        lastActive: serverTimestamp(),
      });
    }

    return true;
  } catch (error) {
    console.error('Error ensuring user profile exists:', error);
    return false;
  }
}

/**
 * Update a user profile
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>,
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);

    // Filter out undefined values to prevent Firestore errors
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined),
    );

    await updateDoc(userRef, {
      ...cleanedUpdates,
      lastActive: serverTimestamp(),
    });

    console.log('✅ User profile updated:', userId);
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

/**
 * Update user location
 */
export async function updateUserLocation(
  userId: string,
  location: { lat: number; lng: number; address?: string },
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
      location: {
        lat: location.lat,
        lng: location.lng,
        address: location.address || 'Cebu City, Philippines', // Default if undefined
      },
      lastActive: serverTimestamp(),
    });

    console.log('✅ User location updated:', userId);
  } catch (error) {
    console.error('Error updating user location:', error);
    throw error;
  }
}

/**
 * Update user skills
 */
export async function updateUserSkills(userId: string, skills: string[]): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
      skills,
      lastActive: serverTimestamp(),
    });

    console.log('✅ User skills updated:', userId);
  } catch (error) {
    console.error('Error updating user skills:', error);
    throw error;
  }
}

/**
 * Upload profile photo to Firebase Storage
 */
export async function uploadProfilePhoto(userId: string, file: File): Promise<string> {
  try {
    const storageRef = ref(storage, `profile-photos/${userId}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    // Update user profile with new photo URL
    await updateUserProfile(userId, { photoURL: downloadURL });

    console.log('✅ Profile photo uploaded:', downloadURL);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading profile photo:', error);
    throw error;
  }
}

/**
 * Search users by skills
 */
export async function searchUsersBySkills(skills: string[]): Promise<UserProfile[]> {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('skills', 'array-contains-any', skills));
    const querySnapshot = await getDocs(q);

    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const location = data.location || {
        lat: 10.3157,
        lng: 123.8854,
        address: 'Cebu City, Philippines',
      };
      users.push({
        id: doc.id, // Always use the document ID
        ...data,
        location: location,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
        lastActive:
          data.lastActive instanceof Timestamp
            ? data.lastActive.toDate()
            : new Date(data.lastActive),
      } as UserProfile);
    });

    return users;
  } catch (error) {
    console.error('Error searching users by skills:', error);
    throw error;
  }
}

/**
 * Get nearby users within a radius (simplified - doesn't use geohash)
 */
export async function getNearbyUsers(
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<UserProfile[]> {
  try {
    // For MVP, fetch all users and filter by distance client-side
    // In production, use a geohash library for efficient geo queries
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);

    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const location = data.location || {
        lat: 10.3157,
        lng: 123.8854,
        address: 'Cebu City, Philippines',
      };
      const user = {
        id: doc.id, // Always use the document ID
        ...data,
        location: location,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
        lastActive:
          data.lastActive instanceof Timestamp
            ? data.lastActive.toDate()
            : new Date(data.lastActive),
      } as UserProfile;

      // Calculate distance
      const distance = calculateDistance(lat, lng, user.location.lat, user.location.lng);

      if (distance <= radiusKm) {
        users.push(user);
      }
    });

    return users;
  } catch (error) {
    console.error('Error fetching nearby users:', error);
    throw error;
  }
}

/**
 * Calculate distance between two points (Haversine formula)
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Update last active timestamp
 */
export async function updateLastActive(userId: string): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      lastActive: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating last active:', error);
    // Don't throw - this is a non-critical operation
  }
}

// ============================================================================
// NEW FUNCTIONS FOR USERPROFILE V2 BACKEND INTEGRATION
// ============================================================================

/**
 * Update user availability status (simple on/off toggle)
 */
export async function updateAvailability(userId: string, availableNow: boolean): Promise<void> {
  try {
    // Ensure profile exists and is properly initialized
    await ensureUserProfileExists(userId);

    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
      'availabilityCalendar.availableNow': availableNow,
      'availabilityCalendar.lastUpdated': serverTimestamp(),
      isAvailable: availableNow, // Mirror flag for UI convenience
      lastActive: serverTimestamp(),
    });

    console.log(
      `✅ Availability updated for ${userId}: ${availableNow ? 'Available' : 'Unavailable'}`,
    );
  } catch (error) {
    console.error('Error updating availability:', error);
    throw error;
  }
}

/**
 * Update full availability calendar (for future Phase 2 implementation)
 */
export async function updateAvailabilityCalendar(
  userId: string,
  calendar: Partial<AvailabilityCalendar>,
): Promise<void> {
  try {
    // Ensure profile exists and is properly initialized
    await ensureUserProfileExists(userId);

    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
      availabilityCalendar: {
        ...calendar,
        lastUpdated: serverTimestamp(),
      },
      lastActive: serverTimestamp(),
    });

    console.log('✅ Availability calendar updated:', userId);
  } catch (error) {
    console.error('Error updating availability calendar:', error);
    throw error;
  }
}

/**
 * Switch account type view (Dual profile: both active, just changes view)
 */
export async function switchAccountType(userId: string, accountType: AccountType): Promise<void> {
  try {
    // Ensure profile exists and is properly initialized
    await ensureUserProfileExists(userId);

    const userRef = doc(db, 'users', userId);

    await updateDoc(userRef, {
      accountType, // Update current active view
      lastActive: serverTimestamp(),
    });

    console.log(`✅ Account type switched to: ${accountType}`);
  } catch (error) {
    console.error('Error switching account type:', error);
    throw error;
  }
}

/**
 * Add a portfolio item to user's portfolio
 */
export async function addPortfolioItem(
  userId: string,
  item: Omit<PortfolioItem, 'id'>,
): Promise<string> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error('User not found');
    }

    const portfolioId = `portfolio_${Date.now()}`;
    const newItem: PortfolioItem = {
      ...item,
      id: portfolioId,
    };

    const currentPortfolio = userSnap.data().portfolioItems || [];

    await updateDoc(userRef, {
      portfolioItems: [...currentPortfolio, newItem],
      lastActive: serverTimestamp(),
    });

    console.log('✅ Portfolio item added:', portfolioId);
    return portfolioId;
  } catch (error) {
    console.error('Error adding portfolio item:', error);
    throw error;
  }
}

/**
 * Update an existing portfolio item
 */
export async function updatePortfolioItem(
  userId: string,
  itemId: string,
  updates: Partial<PortfolioItem>,
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error('User not found');
    }

    const currentPortfolio = (userSnap.data().portfolioItems || []) as PortfolioItem[];
    const itemIndex = currentPortfolio.findIndex((item) => item.id === itemId);

    if (itemIndex === -1) {
      throw new Error('Portfolio item not found');
    }

    currentPortfolio[itemIndex] = {
      ...currentPortfolio[itemIndex],
      ...updates,
      id: itemId, // Ensure ID doesn't change
    };

    await updateDoc(userRef, {
      portfolioItems: currentPortfolio,
      lastActive: serverTimestamp(),
    });

    console.log('✅ Portfolio item updated:', itemId);
  } catch (error) {
    console.error('Error updating portfolio item:', error);
    throw error;
  }
}

/**
 * Delete a portfolio item
 */
export async function deletePortfolioItem(userId: string, itemId: string): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error('User not found');
    }

    const currentPortfolio = (userSnap.data().portfolioItems || []) as PortfolioItem[];
    const updatedPortfolio = currentPortfolio.filter((item) => item.id !== itemId);

    await updateDoc(userRef, {
      portfolioItems: updatedPortfolio,
      lastActive: serverTimestamp(),
    });

    console.log('✅ Portfolio item deleted:', itemId);
  } catch (error) {
    console.error('Error deleting portfolio item:', error);
    throw error;
  }
}

/**
 * Upload portfolio image to Firebase Storage
 */
export async function uploadPortfolioImage(userId: string, file: File): Promise<string> {
  try {
    const storageRef = ref(storage, `portfolio-images/${userId}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    console.log('✅ Portfolio image uploaded:', downloadURL);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading portfolio image:', error);
    throw error;
  }
}

/**
 * Increment job count for user (internal use after job completion)
 */
export async function incrementJobCount(userId: string, accountType: AccountType): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error('User not found');
    }

    const userData = userSnap.data();
    const updateData: Record<string, any> = {
      lastActive: serverTimestamp(),
    };

    if (accountType === 'freelancer') {
      updateData.completedJobs = (userData.completedJobs || 0) + 1;
    } else {
      updateData.totalJobsPosted = (userData.totalJobsPosted || 0) + 1;
    }

    await updateDoc(userRef, updateData);

    console.log(`✅ Job count incremented for ${accountType}:`, userId);
  } catch (error) {
    console.error('Error incrementing job count:', error);
    throw error;
  }
}

/**
 * Update total earnings for freelancer (internal use after payment confirmation)
 */
export async function updateTotalEarnings(userId: string, amount: number): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      throw new Error('User not found');
    }

    const currentEarnings = userSnap.data().totalEarnings || 0;

    await updateDoc(userRef, {
      totalEarnings: currentEarnings + amount,
      lastActive: serverTimestamp(),
    });

    console.log(`✅ Total earnings updated: +₱${amount}`, userId);
  } catch (error) {
    console.error('Error updating total earnings:', error);
    throw error;
  }
}
