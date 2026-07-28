/**
 * Public profile mirror: `users` is write-canonical; `profiles/{uid}` holds
 * a safe public subset for Cloud Functions (FCM labels) and future public reads.
 */

import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { UserProfile } from '../types/matching';
import { db } from './firebase';
import { resolveActiveView, resolveRoles } from './roles';

export interface PublicProfileMirror {
  displayName: string;
  name: string;
  photoURL: string;
  roles: { worker: boolean; client: boolean };
  activeView: 'hire' | 'offer';
  rating?: number;
  reviewCount?: number;
  verificationTier?: number;
  isVerified: boolean;
  status: string;
  updatedAt: ReturnType<typeof serverTimestamp>;
}

export function buildPublicProfileMirror(
  profile: Pick<
    UserProfile,
    | 'name'
    | 'photoURL'
    | 'roles'
    | 'type'
    | 'accountType'
    | 'activeView'
    | 'rating'
    | 'reviewCount'
    | 'verificationTier'
  > & { isVerified?: boolean; status?: string },
): Omit<PublicProfileMirror, 'updatedAt'> & { updatedAt: ReturnType<typeof serverTimestamp> } {
  const name = (profile.name || 'Neighbor').trim() || 'Neighbor';
  const roles = resolveRoles(profile);
  return {
    displayName: name,
    name,
    photoURL: profile.photoURL || '',
    roles,
    activeView: resolveActiveView(profile),
    rating: typeof profile.rating === 'number' ? profile.rating : undefined,
    reviewCount: typeof profile.reviewCount === 'number' ? profile.reviewCount : undefined,
    verificationTier: profile.verificationTier,
    isVerified: profile.isVerified === true,
    status: typeof profile.status === 'string' ? profile.status : 'registered',
    updatedAt: serverTimestamp(),
  };
}

/** Best-effort mirror write; never fails the primary users write. */
export async function syncPublicProfileMirror(
  userId: string,
  profile: Parameters<typeof buildPublicProfileMirror>[0],
): Promise<void> {
  try {
    const mirror = buildPublicProfileMirror(profile);
    await setDoc(doc(db, 'profiles', userId), mirror, { merge: true });
  } catch (error) {
    console.warn('[publicProfileMirror] sync failed', userId, error);
  }
}
