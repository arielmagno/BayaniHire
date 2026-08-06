/**
 * User API - Firestore operations for user profiles
 */

import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type {
  AccountType,
  AvailabilityCalendar,
  Certification,
  PortfolioItem,
  SkillRate,
  UserProfile,
} from '../types/matching';
import { defaultAvailabilityCalendar } from './availabilityTodaySync';
import { db, storage } from './firebase';
import { compressImageFileToMaxBytes, STORAGE_IMAGE_MAX_BYTES } from './imageCompress';
import { FEATURE_FLAGS } from './featureFlags';
import { processReferralSignup } from './referralAPI';
import { generateReferralCode } from './referralUtils';
import { syncPublicProfileMirror } from './publicProfileMirror';
import { isNameLockedFields, normalizeNameForMatch } from './idNameMatch';
import {
  accountTypeToActiveView,
  legacyFieldsFromRoles,
  resolveActiveView,
  resolveRoles,
  rolesAndViewFromSelection,
  type ActiveView,
} from './roles';

/** Thrown when a second legal-name change is attempted. */
export class NameLockedError extends Error {
  constructor(message = 'Legal name can only be changed once.') {
    super(message);
    this.name = 'NameLockedError';
  }
}

function toOptionalDate(value: unknown): Date | undefined {
  if (value == null) return undefined;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  return undefined;
}

function normalizeCertification(raw: unknown): Certification | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id : '';
  if (!id) return null;
  const issueDate = toOptionalDate(r.issueDate) ?? new Date();
  const expiryDate = toOptionalDate(r.expiryDate);
  const relatedRaw = r.relatedSkills;
  const relatedSkills = Array.isArray(relatedRaw)
    ? relatedRaw.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : undefined;
  return {
    id,
    name: typeof r.name === 'string' ? r.name : 'Certification',
    issuer: typeof r.issuer === 'string' ? r.issuer : '',
    issueDate,
    expiryDate,
    credentialId: typeof r.credentialId === 'string' ? r.credentialId : undefined,
    imageUrl: typeof r.imageUrl === 'string' ? r.imageUrl : undefined,
    relatedSkills: relatedSkills && relatedSkills.length > 0 ? relatedSkills : undefined,
    verified: r.verified === true,
  };
}

function mapUserDocument(userSnap: DocumentSnapshot): UserProfile | null {
  if (!userSnap.exists()) {
    return null;
  }

  const data = userSnap.data();

  const location = data.location || {
    lat: 10.3157,
    lng: 123.8854,
    address: 'Cebu City, Philippines',
  };

  const toDate = (value: unknown): Date => {
    if (!value) return new Date();
    if (value instanceof Timestamp) return value.toDate();
    if (typeof value === 'string' || typeof value === 'number') return new Date(value);
    return new Date();
  };

  const idvRaw = data.identityVerificationStatus;
  const identityVerificationStatus =
    idvRaw === 'pending_review' || idvRaw === 'approved' || idvRaw === 'rejected' || idvRaw === 'none'
      ? idvRaw
      : undefined;

  const certificationsNormalized = Array.isArray(data.certifications)
    ? data.certifications.map(normalizeCertification).filter((c): c is Certification => c != null)
    : undefined;

  const skillsWithRatesNormalized = Array.isArray(data.skillsWithRates)
    ? data.skillsWithRates
        .map((entry): SkillRate | null => {
          if (!entry || typeof entry !== 'object') return null;
          const row = entry as Record<string, unknown>;
          const name =
            typeof row.name === 'string' && row.name.trim().length > 0 ? row.name.trim() : null;
          const rate = typeof row.rate === 'number' ? row.rate : Number(row.rate);
          const rateUnit: SkillRate['rateUnit'] =
            row.rateUnit === 'hr' ||
            row.rateUnit === 'day' ||
            row.rateUnit === 'project' ||
            row.rateUnit === 'negotiable'
              ? row.rateUnit
              : 'negotiable';
          const yearsOfExperience =
            typeof row.yearsOfExperience === 'number'
              ? row.yearsOfExperience
              : Number(row.yearsOfExperience ?? 0);
          if (!name || Number.isNaN(rate)) return null;
          if (rateUnit !== 'negotiable' && rate <= 0) return null;
          return {
            name,
            rate: rateUnit === 'negotiable' ? 0 : rate,
            rateUnit,
            yearsOfExperience: Number.isNaN(yearsOfExperience)
              ? 0
              : Math.max(0, yearsOfExperience),
          };
        })
        .filter((entry): entry is SkillRate => entry != null)
    : undefined;

  return {
    id: userSnap.id,
    ...data,
    location,
    createdAt: toDate(data.createdAt),
    lastActive: toDate(data.lastActive),
    roles: resolveRoles({
      roles: data.roles as UserProfile['roles'],
      type: data.type as UserProfile['type'],
      accountType: data.accountType as UserProfile['accountType'],
    }),
    activeView: resolveActiveView({
      activeView: data.activeView as UserProfile['activeView'],
      accountType: data.accountType as UserProfile['accountType'],
      type: data.type as UserProfile['type'],
    }),
    ...(certificationsNormalized !== undefined ? { certifications: certificationsNormalized } : {}),
    ...(skillsWithRatesNormalized !== undefined ? { skillsWithRates: skillsWithRatesNormalized } : {}),
    identityVerificationSubmittedAt: toOptionalDate(data.identityVerificationSubmittedAt),
    ...(identityVerificationStatus ? { identityVerificationStatus } : {}),
    identityVerificationRejectionReason:
      typeof data.identityVerificationRejectionReason === 'string'
        ? data.identityVerificationRejectionReason
        : undefined,
    nameEditCount:
      typeof data.nameEditCount === 'number' && Number.isFinite(data.nameEditCount)
        ? Math.max(0, Math.floor(data.nameEditCount))
        : undefined,
    nameLockedAt: toOptionalDate(data.nameLockedAt),
  } as UserProfile;
}

/**
 * Private contact details (email / phone). Stored at
 * /users/{uid}/private/contact — NOT on the public user doc — so only the
 * owner, an admin, or a matched counterparty can read them (P0-1 finding #1).
 */
export interface PrivateContact {
  email?: string;
  phone?: string;
  /** Full contact address — PII, so it lives here (not on the public doc). */
  contactAddress?: string;
}

function privateContactRef(userId: string) {
  return doc(db, 'users', userId, 'private', 'contact');
}

/** Write contact PII to the owner-only private subdoc (merge; skips blanks). */
export async function savePrivateContact(
  userId: string,
  contact: PrivateContact,
): Promise<void> {
  const payload = Object.fromEntries(
    Object.entries(contact).filter(([, v]) => v !== undefined && v !== ''),
  );
  if (Object.keys(payload).length === 0) return;
  await setDoc(
    privateContactRef(userId),
    { ...payload, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/**
 * Read contact PII from the private subdoc. Returns null when absent or when
 * the caller isn't allowed to read it (non-matched user → permission denied).
 */
export async function getPrivateContact(userId: string): Promise<PrivateContact | null> {
  try {
    const snap = await getDoc(privateContactRef(userId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      email: typeof d.email === 'string' ? d.email : undefined,
      phone: typeof d.phone === 'string' ? d.phone : undefined,
      contactAddress: typeof d.contactAddress === 'string' ? d.contactAddress : undefined,
    };
  } catch {
    // Rules deny reads for users who don't share a match — treat as "no contact".
    return null;
  }
}

/**
 * Create a new user profile in Firestore
 */
export async function createUserProfile(
  userId: string,
  data: {
    name: string;
    email: string;
    phone?: string; // set for phone/OTP signups (firebaseUser.phoneNumber)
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
    skillsWithRates: [],
    tagline: '',
    location: {
      lat: 10.3157, // Default to Cebu City
      lng: 123.8854,
      address: 'Cebu City, Philippines',
    },
    createdAt: new Date(),
    lastActive: new Date(),
    verificationTier: 1,
    // ✅ REVAMP 2026 Phase 2.4: Referral system fields
    referralCode: userReferralCode,
    totalReferrals: 0,
    referralCreditsEarned: 0,
    // Initialize availability calendar — open for work by default (Mon–Fri)
    availabilityCalendar: (() => {
      const cal = defaultAvailabilityCalendar();
      return {
        availableNow: true,
        blockedDates: cal.blockedDates,
        weeklySchedule: cal.weeklySchedule,
        lastUpdated: new Date(),
      };
    })(),
    isAvailable: true,
    reviewCount: 0,
  };

  // Required fields for Firestore security rules.
  // NOTE: contact PII (email/phone) is deliberately NOT written here — rules
  // reject it on the public doc. It goes to the private subdoc below.
  await setDoc(userRef, {
    ...profile,
    // Private user data fields required by rules
    kbCreditBalance: 500, // ✅ Initial credit balance required by security rules
    status: 'registered',
    isVerified: false,
    address: 'Cebu City, Philippines',
    displayName: data.name, // Required by rules
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
    'availabilityCalendar.lastUpdated': serverTimestamp(),
  });

  // Contact PII → owner-only private subdoc (match-gated reads).
  await savePrivateContact(userId, { email: data.email, phone: data.phone });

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
    return mapUserDocument(userSnap);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
}

/**
 * Own-profile loader: the public doc PLUS the owner-only private contact
 * (phone / email / contactAddress) merged back in. Use this for the signed-in
 * user so features that read those fields — e.g. profile-completion scoring —
 * see the values the user actually saved. Never use for OTHER users (their
 * private contact reads are denied unless matched).
 */
export async function getOwnUserProfile(userId: string): Promise<UserProfile | null> {
  const profile = await getUserProfile(userId);
  if (!profile) return null;
  const contact = await getPrivateContact(userId);
  if (!contact) return profile;
  return {
    ...profile,
    phone: contact.phone ?? profile.phone,
    email: contact.email ?? profile.email,
    contactAddress: contact.contactAddress ?? profile.contactAddress,
  };
}

/**
 * Live updates when the user document changes (e.g. availability toggle).
 */
export function subscribeUserProfile(
  userId: string,
  onProfile: (profile: UserProfile | null) => void,
): Unsubscribe {
  const userRef = doc(db, 'users', userId);
  return onSnapshot(
    userRef,
    (snap) => {
      onProfile(mapUserDocument(snap));
    },
    (err) => {
      console.error('subscribeUserProfile error:', err);
    },
  );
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

    // Check if availabilityCalendar exists, if not, initialize it as available
    if (!data.availabilityCalendar) {
      console.log(`📝 Initializing availabilityCalendar for user ${userId}`);
      const cal = defaultAvailabilityCalendar();
      await updateDoc(userRef, {
        availabilityCalendar: {
          availableNow: true,
          blockedDates: cal.blockedDates,
          weeklySchedule: cal.weeklySchedule,
          lastUpdated: serverTimestamp(),
        },
        isAvailable: true,
        lastActive: serverTimestamp(),
      });
    } else {
      // Migrate legacy signup calendars: unavailable + empty week → open Mon–Fri
      const cal = data.availabilityCalendar as AvailabilityCalendar;
      const schedule = cal.weeklySchedule;
      const hasSlots =
        schedule &&
        (['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const).some(
          (k) => Array.isArray(schedule[k]) && schedule[k]!.length > 0,
        );
      if (!hasSlots) {
        console.log(`📝 Migrating empty availabilityCalendar for user ${userId}`);
        const def = defaultAvailabilityCalendar();
        await updateDoc(userRef, {
          availabilityCalendar: {
            availableNow: cal.availableNow !== false,
            blockedDates: Array.isArray(cal.blockedDates) ? cal.blockedDates : [],
            weeklySchedule: def.weeklySchedule,
            lastUpdated: serverTimestamp(),
          },
          isAvailable: cal.availableNow !== false,
          lastActive: serverTimestamp(),
        });
      }
    }

    return true;
  } catch (error) {
    console.error('Error ensuring user profile exists:', error);
    return false;
  }
}

/**
 * Persist role choice after RoleSelectionScreen (before profile wizard).
 */
export async function updateUserRoleSelection(
  userId: string,
  role: 'freelancer' | 'hiring-manager' | 'both' | '',
): Promise<void> {
  if (role === 'both' && !FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED) {
    throw new Error(
      'Pansamantalang hindi available ang isang account na worker at employer. Pumili ng isang role, o gumawa ng hiwalay na account para sa kabila.',
    );
  }

  const userRef = doc(db, 'users', userId);

  if (role === '') {
    await updateDoc(userRef, {
      roles: deleteField(),
      activeView: deleteField(),
      accountType: deleteField(),
      type: deleteField(),
      lastActive: serverTimestamp(),
    });
    return;
  }

  // Phase 1: both capabilities by default when dual-role is enabled; selection sets starting activeView.
  const { roles, activeView } = rolesAndViewFromSelection(
    role,
    FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED,
  );
  const legacy = legacyFieldsFromRoles(roles, activeView);

  await updateDoc(userRef, {
    roles,
    activeView,
    accountType: legacy.accountType,
    type: legacy.type,
    lastActive: serverTimestamp(),
  });

  const snap = await getDoc(userRef);
  const mapped = mapUserDocument(snap);
  if (mapped) await syncPublicProfileMirror(userId, mapped);
}

/**
 * Update a user profile.
 * Legal `name` may change once; further attempts throw {@link NameLockedError}.
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>,
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      throw new Error('User profile not found');
    }
    const existing = existingSnap.data();
    const locked = isNameLockedFields({
      nameEditCount:
        typeof existing.nameEditCount === 'number' ? existing.nameEditCount : undefined,
      nameLockedAt: toOptionalDate(existing.nameLockedAt) ?? null,
    });

    // Filter out undefined values to prevent Firestore errors
    const cleanedUpdates: Record<string, unknown> = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined),
    );

    // Clients must not clear or forge lock fields directly
    delete cleanedUpdates.nameEditCount;
    delete cleanedUpdates.nameLockedAt;

    // Contact PII (email/phone) never goes on the public user doc — route it to
    // the owner-only private subdoc. `phoneNumber`/`contactAddress` are legacy
    // aliases; strip them too so a stray write can't hit the (now-forbidden) doc.
    const contactUpdate: PrivateContact = {};
    if (typeof cleanedUpdates.email === 'string') contactUpdate.email = cleanedUpdates.email;
    if (typeof cleanedUpdates.phone === 'string') contactUpdate.phone = cleanedUpdates.phone;
    else if (typeof cleanedUpdates.phoneNumber === 'string')
      contactUpdate.phone = cleanedUpdates.phoneNumber as string;
    if (typeof cleanedUpdates.contactAddress === 'string')
      contactUpdate.contactAddress = cleanedUpdates.contactAddress;
    delete cleanedUpdates.email;
    delete cleanedUpdates.phone;
    delete cleanedUpdates.phoneNumber;
    delete cleanedUpdates.contactAddress;
    if (
      contactUpdate.email !== undefined ||
      contactUpdate.phone !== undefined ||
      contactUpdate.contactAddress !== undefined
    ) {
      await savePrivateContact(userId, contactUpdate);
    }

    if (typeof cleanedUpdates.name === 'string') {
      const nextName = cleanedUpdates.name.trim().replace(/\s+/g, ' ');
      const prevName =
        typeof existing.name === 'string' ? existing.name.trim().replace(/\s+/g, ' ') : '';
      const nameChanged =
        normalizeNameForMatch(nextName) !== normalizeNameForMatch(prevName) ||
        nextName !== prevName;

      if (!nameChanged) {
        delete cleanedUpdates.name;
      } else if (locked) {
        throw new NameLockedError();
      } else {
        cleanedUpdates.name = nextName;
        cleanedUpdates.displayName = nextName;
        cleanedUpdates.nameEditCount = 1;
        cleanedUpdates.nameLockedAt = serverTimestamp();
      }
    }

    if (Object.keys(cleanedUpdates).length === 0) {
      return;
    }

    await updateDoc(userRef, {
      ...cleanedUpdates,
      lastActive: serverTimestamp(),
    });

    const snap = await getDoc(userRef);
    const mapped = mapUserDocument(snap);
    if (mapped) await syncPublicProfileMirror(userId, mapped);

    console.log('✅ User profile updated:', userId);
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

/**
 * Upload government ID after client-side OCR name match.
 * Marks identity as approved and bumps verification tier (min 2).
 */
export async function submitIdentityVerificationDocuments(
  userId: string,
  file: File,
  options?: { autoApprove?: boolean },
): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const jpegBlob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
  const storageRef = ref(storage, `identity-docs/${userId}/${Date.now()}.jpg`);
  await uploadBytes(storageRef, jpegBlob, { contentType: 'image/jpeg' });
  const downloadURL = await getDownloadURL(storageRef);

  const autoApprove = options?.autoApprove === true;
  if (autoApprove) {
    const snap = await getDoc(userRef);
    const currentTier =
      typeof snap.data()?.verificationTier === 'number' ? snap.data()!.verificationTier : 1;
    const nextTier = Math.max(2, Math.min(4, Math.floor(Number(currentTier) || 1)));
    await updateDoc(userRef, {
      identityVerificationIdURL: downloadURL,
      identityVerificationStatus: 'approved',
      identityVerificationSubmittedAt: serverTimestamp(),
      identityVerificationRejectionReason: deleteField(),
      verificationTier: nextTier,
      lastActive: serverTimestamp(),
    });
  } else {
    await updateDoc(userRef, {
      identityVerificationIdURL: downloadURL,
      identityVerificationStatus: 'pending_review',
      identityVerificationSubmittedAt: serverTimestamp(),
      identityVerificationRejectionReason: deleteField(),
      lastActive: serverTimestamp(),
    });
  }

  const mapped = mapUserDocument(await getDoc(userRef));
  if (mapped) await syncPublicProfileMirror(userId, mapped);
}

export async function uploadCertificationImage(
  userId: string,
  certificationId: string,
  file: File,
): Promise<string> {
  const jpegBlob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
  const storageRef = ref(storage, `certification-images/${userId}/${certificationId}.jpg`);
  await uploadBytes(storageRef, jpegBlob, { contentType: 'image/jpeg' });
  return getDownloadURL(storageRef);
}

/** Firestore rejects `undefined` in nested writes (arrays, maps). */
function certificationPlainForFirestore(cert: Certification): Record<string, unknown> {
  const row: Record<string, unknown> = {
    id: cert.id,
    name: cert.name,
    issuer: cert.issuer,
    issueDate: cert.issueDate,
    verified: cert.verified === true,
  };
  if (cert.credentialId?.trim()) row.credentialId = cert.credentialId.trim();
  if (cert.expiryDate != null && !Number.isNaN(new Date(cert.expiryDate).getTime())) {
    row.expiryDate = cert.expiryDate;
  }
  if (cert.imageUrl?.trim()) row.imageUrl = cert.imageUrl.trim();
  if (cert.relatedSkills && cert.relatedSkills.length > 0) row.relatedSkills = cert.relatedSkills;
  return row;
}

function portfolioItemPlainForFirestore(item: PortfolioItem): Record<string, unknown> {
  const row: Record<string, unknown> = {
    id: item.id,
    skillCategory: item.skillCategory,
    title: item.title,
    description: item.description,
    images: Array.isArray(item.images) ? item.images : [],
    completedDate: item.completedDate,
  };
  if (item.projectLocation?.trim()) row.projectLocation = item.projectLocation.trim();
  if (item.clientName?.trim()) row.clientName = item.clientName.trim();
  if (item.projectDuration?.trim()) row.projectDuration = item.projectDuration.trim();
  if (item.budgetRange?.trim()) row.budgetRange = item.budgetRange.trim();
  return row;
}

export async function mergeCertificationIntoProfile(userId: string, cert: Certification): Promise<void> {
  const existing = await getUserProfile(userId);
  const list: Certification[] = [...(existing?.certifications ?? [])];
  const idx = list.findIndex((c) => c.id === cert.id);
  if (idx >= 0) list[idx] = cert;
  else list.push(cert);
  const serialized = list.map((c) => certificationPlainForFirestore(c));
  await updateUserProfile(userId, { certifications: serialized as unknown as Certification[] });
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
    const jpegBlob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
    const storageRef = ref(storage, `profile-photos/${userId}/${Date.now()}.jpg`);
    await uploadBytes(storageRef, jpegBlob, { contentType: 'image/jpeg' });
    const downloadURL = await getDownloadURL(storageRef);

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
  calendar: Pick<AvailabilityCalendar, 'blockedDates' | 'weeklySchedule' | 'availableNow'>,
): Promise<void> {
  try {
    // Ensure profile exists and is properly initialized
    await ensureUserProfileExists(userId);

    const userRef = doc(db, 'users', userId);

    const snap = await getDoc(userRef);
    const prevAvail = snap.data()?.availability;
    const mergedAvailability = {
      ...(typeof prevAvail === 'object' && prevAvail !== null ? prevAvail : {}),
      availableNow: calendar.availableNow,
    };

    await updateDoc(userRef, {
      availabilityCalendar: {
        blockedDates: calendar.blockedDates,
        weeklySchedule: calendar.weeklySchedule,
        availableNow: calendar.availableNow,
        lastUpdated: serverTimestamp(),
      },
      isAvailable: calendar.availableNow,
      availability: mergedAvailability,
      lastActive: serverTimestamp(),
    });

    console.log('✅ Availability calendar updated:', userId);
  } catch (error) {
    console.error('Error updating availability calendar:', error);
    throw error;
  }
}

const ISO_BOOKING_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Merge accepted booking dates into the worker's blocked calendar (Firestore `availabilityCalendar.blockedDates`).
 */
export async function mergeBookingDatesIntoWorkerBlockedCalendar(
  workerId: string,
  bookingDateKeys: string[],
): Promise<void> {
  try {
    await ensureUserProfileExists(workerId);
    const userRef = doc(db, 'users', workerId);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;

    const data = snap.data();
    const cal = data?.availabilityCalendar as AvailabilityCalendar | undefined;
    const blocked = Array.isArray(cal?.blockedDates)
      ? cal.blockedDates.filter((x): x is string => typeof x === 'string')
      : [];
    const add = bookingDateKeys.filter((k) => ISO_BOOKING_DATE.test(k.trim()));
    const merged = [...new Set([...blocked, ...add])].sort();

    await updateDoc(userRef, {
      'availabilityCalendar.blockedDates': merged,
      'availabilityCalendar.lastUpdated': serverTimestamp(),
      lastActive: serverTimestamp(),
    });
  } catch (error) {
    console.error('mergeBookingDatesIntoWorkerBlockedCalendar', error);
    throw error;
  }
}

/**
 * Persist Hire / Offer active view (dual-role). Keeps legacy accountType mirror.
 */
export async function switchActiveView(userId: string, activeView: ActiveView): Promise<void> {
  await ensureUserProfileExists(userId);
  const userRef = doc(db, 'users', userId);
  const snap = await getDoc(userRef);
  const mapped = mapUserDocument(snap);
  const roles = resolveRoles(mapped);
  if (activeView === 'hire' && !roles.client) {
    throw new Error('This account cannot use Hire view yet.');
  }
  if (activeView === 'offer' && !roles.worker) {
    throw new Error('This account cannot use Offer services view yet.');
  }
  const legacy = legacyFieldsFromRoles(roles, activeView);
  await updateDoc(userRef, {
    activeView,
    accountType: legacy.accountType,
    type: legacy.type,
    lastActive: serverTimestamp(),
  });
  const refreshed = mapUserDocument(await getDoc(userRef));
  if (refreshed) await syncPublicProfileMirror(userId, refreshed);
}

/**
 * @deprecated Prefer switchActiveView. Kept as legacy accountType mirror writer.
 */
export async function switchAccountType(userId: string, accountType: AccountType): Promise<void> {
  await switchActiveView(userId, accountTypeToActiveView(accountType));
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

    const currentPortfolio = (userSnap.data().portfolioItems || []) as PortfolioItem[];
    const serializedExisting = currentPortfolio.map((p) => portfolioItemPlainForFirestore({ ...p, images: p.images ?? [] }));

    await updateDoc(userRef, {
      portfolioItems: [...serializedExisting, portfolioItemPlainForFirestore(newItem)],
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

    const serialized = currentPortfolio.map((p) =>
      portfolioItemPlainForFirestore({ ...p, images: p.images ?? [] }),
    );

    await updateDoc(userRef, {
      portfolioItems: serialized,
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
      portfolioItems: updatedPortfolio.map((p) => portfolioItemPlainForFirestore({ ...p, images: p.images ?? [] })),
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
    const jpegBlob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
    const storageRef = ref(storage, `portfolio-images/${userId}/${Date.now()}.jpg`);
    await uploadBytes(storageRef, jpegBlob, { contentType: 'image/jpeg' });
    const downloadURL = await getDownloadURL(storageRef);

    console.log('✅ Portfolio image uploaded:', downloadURL);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading portfolio image:', error);
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      const origin = window.location.origin;
      throw new Error(
        `Hindi na-upload ang larawan (${error instanceof Error ? error.message : 'network'}). ` +
          `Sa localhost, karaniwang kailangan ng CORS sa Firebase Storage bucket: idagdag ang ${origin} sa storage.cors.json ` +
          `pagkatapos i-run ang ./scripts/configure-storage-cors.sh (tingnan FIREBASE_STORAGE_CORS_SETUP.md).`,
      );
    }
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
