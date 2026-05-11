/**
 * User API - Firestore operations for user profiles
 */

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  GeoPoint,
  Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import type { UserProfile } from '../types/matching';

/**
 * Create a new user profile in Firestore
 */
export async function createUserProfile(
  userId: string,
  data: {
    name: string;
    email: string;
    photoURL?: string;
  }
): Promise<void> {
  const userRef = doc(db, 'users', userId);
  
  const profile: Partial<UserProfile> = {
    id: userId,
    name: data.name,
    photoURL: data.photoURL,
    skills: [],
    location: {
      lat: 10.3157, // Default to Cebu City
      lng: 123.8854,
      address: 'Cebu City, Philippines',
    },
    type: 'both',
    createdAt: new Date(),
    lastActive: new Date(),
    verificationTier: 1,
  };

  await setDoc(userRef, {
    ...profile,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  });

  console.log('✅ User profile created:', userId);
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
    const location = data.location || { lat: 10.3157, lng: 123.8854, address: 'Cebu City, Philippines' };
    
    // Convert Firestore Timestamp to Date and ensure id is set
    return {
      id: userSnap.id, // Always use the document ID
      ...data,
      location: location, // Ensure location is always present
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
      lastActive: data.lastActive instanceof Timestamp ? data.lastActive.toDate() : new Date(data.lastActive),
    } as UserProfile;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
}

/**
 * Update a user profile
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    
    await updateDoc(userRef, {
      ...updates,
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
  location: { lat: number; lng: number; address?: string }
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    
    await updateDoc(userRef, {
      location: {
        lat: location.lat,
        lng: location.lng,
        address: location.address,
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
export async function updateUserSkills(
  userId: string,
  skills: string[]
): Promise<void> {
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
export async function uploadProfilePhoto(
  userId: string,
  file: File
): Promise<string> {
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
      const location = data.location || { lat: 10.3157, lng: 123.8854, address: 'Cebu City, Philippines' };
      users.push({
        id: doc.id, // Always use the document ID
        ...data,
        location: location,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
        lastActive: data.lastActive instanceof Timestamp ? data.lastActive.toDate() : new Date(data.lastActive),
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
  radiusKm: number
): Promise<UserProfile[]> {
  try {
    // For MVP, fetch all users and filter by distance client-side
    // In production, use a geohash library for efficient geo queries
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);

    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const location = data.location || { lat: 10.3157, lng: 123.8854, address: 'Cebu City, Philippines' };
      const user = {
        id: doc.id, // Always use the document ID
        ...data,
        location: location,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
        lastActive: data.lastActive instanceof Timestamp ? data.lastActive.toDate() : new Date(data.lastActive),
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
