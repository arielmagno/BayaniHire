/**
 * Community referrals — consent-first recommendations.
 * Contact stays in private/contact; invite + claim use opaque tokens.
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { COLLECTIONS } from '../constants/firestore';
import type {
  CommunityReferral,
  CommunityReferralConsentState,
} from '../types/communityReferral';
import { compressImageFileToMaxBytes, STORAGE_IMAGE_MAX_BYTES } from './imageCompress';
import { db, storage } from './firebase';
import { createNotification } from './notificationAPI';

const CLAIM_TOKENS = 'communityReferralClaimTokens';

export interface CreateCommunityReferralInput {
  recommenderId: string;
  recommenderName?: string;
  /** Defaults to recommender (recommend for your own hire). */
  recipientUserId?: string;
  /** What work they did that you were satisfied with. */
  requestContext?: string;
  providerDisplayName: string;
  category: string;
  serviceArea: string;
  relationshipContext: string;
  photoURLs?: string[];
  privateContact: {
    email: string;
    phoneNumber?: string;
    notes?: string;
  };
}

export interface CommunityReferralListItem extends CommunityReferral {
  id: string;
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function buildCommunityReferralClaimPath(token: string): string {
  return `/recommend/claim/${encodeURIComponent(token)}`;
}

export function buildCommunityReferralClaimUrl(token: string): string {
  if (typeof window === 'undefined') return buildCommunityReferralClaimPath(token);
  return `${window.location.origin}${buildCommunityReferralClaimPath(token)}`;
}

export function buildCommunityReferralInviteMailto(options: {
  toEmail: string;
  providerDisplayName: string;
  recommenderName: string;
  claimUrl: string;
  category: string;
}): { href: string; subject: string; body: string } {
  const subject = `You're invited to HireHero — ${options.recommenderName} recommended you`;
  const body = [
    `Hi ${options.providerDisplayName},`,
    '',
    `${options.recommenderName} recommended you on HireHero for your ${options.category} work.`,
    'They want you to join so clients can find and book trusted workers like you.',
    '',
    'Create your free account and claim this recommendation here:',
    options.claimUrl,
    '',
    'Your contact stays private until you claim and consent.',
    '',
    '— HireHero',
  ].join('\n');

  const href = `mailto:${encodeURIComponent(options.toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { href, subject, body };
}

export async function uploadCommunityReferralPhoto(
  userId: string,
  file: File,
): Promise<string> {
  const blob = await compressImageFileToMaxBytes(file, STORAGE_IMAGE_MAX_BYTES);
  const storageRef = ref(storage, `community-referral-photos/${userId}/${Date.now()}.jpg`);
  await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  return getDownloadURL(storageRef);
}

async function queueCommunityReferralInvite(options: {
  referralId: string;
  recommenderId: string;
  recommenderName: string;
  toEmail: string;
  providerDisplayName: string;
  category: string;
  claimUrl: string;
  claimToken: string;
}): Promise<string> {
  const refDoc = await addDoc(collection(db, COLLECTIONS.COMMUNITY_REFERRAL_INVITES), {
    referralId: options.referralId,
    recommenderId: options.recommenderId,
    recommenderName: options.recommenderName,
    toEmail: options.toEmail,
    providerDisplayName: options.providerDisplayName,
    category: options.category,
    claimUrl: options.claimUrl,
    claimTokenHash: await sha256Hex(options.claimToken),
    status: 'queued',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return refDoc.id;
}

/**
 * Creates a private recommendation + invite token, queues email invite workflow.
 * Does not create a public provider profile.
 */
export async function createCommunityReferral(
  input: CreateCommunityReferralInput,
): Promise<{
  referralId: string;
  claimToken: string;
  claimUrl: string;
  inviteId: string;
  mailtoHref: string;
}> {
  const displayName = input.providerDisplayName.trim();
  const category = input.category.trim();
  const serviceArea = input.serviceArea.trim();
  const relationshipContext = input.relationshipContext.trim();
  const recipientUserId = input.recipientUserId?.trim() || input.recommenderId;
  const email = normalizeEmail(input.privateContact?.email || '');
  const recommenderName = (input.recommenderName || 'A HireHero client').trim().slice(0, 120);

  if (!input.recommenderId) throw new Error('recommenderId is required');
  if (!displayName) throw new Error('providerDisplayName is required');
  if (!category) throw new Error('category is required');
  if (!serviceArea) throw new Error('serviceArea is required');
  if (!relationshipContext) throw new Error('relationshipContext is required');
  if (!isValidEmail(email)) throw new Error('A valid email is required to invite them');

  const claimToken = randomToken();
  const claimTokenHash = await sha256Hex(claimToken);
  const claimUrl = buildCommunityReferralClaimUrl(claimToken);

  const payload: Record<string, unknown> = {
    recommenderId: input.recommenderId,
    recipientUserId,
    providerDisplayName: displayName.slice(0, 120),
    category: category.slice(0, 100),
    serviceArea: serviceArea.slice(0, 200),
    relationshipContext: relationshipContext.slice(0, 500),
    consentState: 'invited' satisfies CommunityReferralConsentState,
    claimTokenHash,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    invitedAt: serverTimestamp(),
  };
  const requestContext = input.requestContext?.trim();
  if (requestContext) payload.requestContext = requestContext.slice(0, 500);
  if (input.photoURLs?.length) payload.photoURLs = input.photoURLs.slice(0, 5);
  if (email.includes('@')) payload.inviteEmailDomain = email.split('@')[1];

  const refDoc = await addDoc(collection(db, COLLECTIONS.COMMUNITY_REFERRALS), payload);

  const privatePayload: Record<string, unknown> = {
    referralId: refDoc.id,
    email: email.slice(0, 200),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const phone = input.privateContact.phoneNumber?.trim().slice(0, 50);
  const notes = input.privateContact.notes?.trim().slice(0, 500);
  if (phone) privatePayload.phoneNumber = phone;
  if (notes) privatePayload.notes = notes;

  await setDoc(
    doc(db, COLLECTIONS.COMMUNITY_REFERRALS, refDoc.id, 'private', 'contact'),
    privatePayload,
  );

  await setDoc(doc(db, CLAIM_TOKENS, claimToken), {
    referralId: refDoc.id,
    claimTokenHash,
    createdBy: input.recommenderId,
    createdAt: serverTimestamp(),
    providerDisplayName: displayName.slice(0, 120),
    category: category.slice(0, 100),
    serviceArea: serviceArea.slice(0, 200),
    relationshipContext: relationshipContext.slice(0, 500),
    photoURLs: input.photoURLs?.slice(0, 5) ?? [],
    recommenderId: input.recommenderId,
    consentState: 'invited',
  });

  const inviteId = await queueCommunityReferralInvite({
    referralId: refDoc.id,
    recommenderId: input.recommenderId,
    recommenderName,
    toEmail: email,
    providerDisplayName: displayName,
    category,
    claimUrl,
    claimToken,
  });

  const { href: mailtoHref } = buildCommunityReferralInviteMailto({
    toEmail: email,
    providerDisplayName: displayName,
    recommenderName,
    claimUrl,
    category,
  });

  try {
    await createNotification(
      input.recommenderId,
      'community_referral',
      'Referral invite ready',
      `We prepared an invite for ${displayName}. Send it so they can claim and join HireHero.`,
      {
        referralId: refDoc.id,
        targetScreen: 'community-referrals',
        senderId: input.recommenderId,
        senderName: recommenderName,
      },
    );
  } catch (err) {
    console.warn('Referral notification failed (non-blocking):', err);
  }

  return {
    referralId: refDoc.id,
    claimToken,
    claimUrl,
    inviteId,
    mailtoHref,
  };
}

/** @deprecated Use createCommunityReferral */
export async function createCommunityReferralStub(
  input: CreateCommunityReferralInput,
): Promise<string> {
  const result = await createCommunityReferral(input);
  return result.referralId;
}

export async function sendCommunityReferralInvite(
  referralId: string,
): Promise<{ claimToken: string; claimUrl: string }> {
  const snap = await getDoc(doc(db, COLLECTIONS.COMMUNITY_REFERRALS, referralId));
  if (!snap.exists()) throw new Error('Referral not found');

  const data = snap.data() as CommunityReferral;
  if (data.consentState === 'claimed' || data.consentState === 'declined') {
    throw new Error('This referral can no longer be invited');
  }

  const claimToken = randomToken();
  const claimTokenHash = await sha256Hex(claimToken);

  await updateDoc(doc(db, COLLECTIONS.COMMUNITY_REFERRALS, referralId), {
    consentState: 'invited' satisfies CommunityReferralConsentState,
    claimTokenHash,
    invitedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, CLAIM_TOKENS, claimToken), {
    referralId,
    claimTokenHash,
    createdBy: data.recommenderId,
    createdAt: serverTimestamp(),
    providerDisplayName: data.providerDisplayName,
    category: data.category,
    serviceArea: data.serviceArea,
    relationshipContext: data.relationshipContext,
    photoURLs: data.photoURLs ?? [],
    recommenderId: data.recommenderId,
    consentState: 'invited',
  });

  return { claimToken, claimUrl: buildCommunityReferralClaimUrl(claimToken) };
}

export async function resolveCommunityReferralClaimToken(token: string): Promise<{
  referralId: string;
  referral: CommunityReferralListItem;
}> {
  const trimmed = token.trim();
  if (!trimmed) throw new Error('Missing claim token');

  const tokenSnap = await getDoc(doc(db, CLAIM_TOKENS, trimmed));
  if (!tokenSnap.exists()) throw new Error('Invite link is invalid or expired');

  const tokenData = tokenSnap.data();
  const referralId = String(tokenData?.referralId || '');
  if (!referralId) throw new Error('Invite link is invalid');

  const expectedHash = String(tokenData?.claimTokenHash || '');
  const actualHash = await sha256Hex(trimmed);
  if (expectedHash && expectedHash !== actualHash) {
    throw new Error('Invite link is invalid');
  }

  try {
    const referralSnap = await getDoc(doc(db, COLLECTIONS.COMMUNITY_REFERRALS, referralId));
    if (referralSnap.exists()) {
      const live = {
        id: referralSnap.id,
        ...(referralSnap.data() as CommunityReferral),
      };
      if (live.claimTokenHash && live.claimTokenHash !== actualHash) {
        throw new Error('This invite was replaced. Ask for a new link.');
      }
      return { referralId, referral: live };
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('replaced')) throw err;
    /* permission denied or missing — use token summary for invitees */
  }

  const referral: CommunityReferralListItem = {
    id: referralId,
    recommenderId: String(tokenData?.recommenderId || ''),
    providerDisplayName: String(tokenData?.providerDisplayName || 'Skilled person'),
    category: String(tokenData?.category || ''),
    serviceArea: String(tokenData?.serviceArea || ''),
    relationshipContext: String(tokenData?.relationshipContext || ''),
    photoURLs: Array.isArray(tokenData?.photoURLs) ? tokenData.photoURLs : [],
    consentState: (tokenData?.consentState as CommunityReferralConsentState) || 'invited',
    claimTokenHash: expectedHash || actualHash,
    createdAt: tokenData?.createdAt as Timestamp,
    updatedAt: tokenData?.createdAt as Timestamp,
  };

  return { referralId, referral };
}

export async function claimCommunityReferral(
  token: string,
  claimerUserId: string,
): Promise<string> {
  if (!claimerUserId) throw new Error('You must be signed in to claim');

  const { referralId, referral } = await resolveCommunityReferralClaimToken(token);

  if (referral.consentState === 'claimed') {
    if (referral.claimedProviderUserId === claimerUserId) return referralId;
    throw new Error('Someone already claimed this recommendation');
  }
  if (referral.consentState === 'declined' || referral.consentState === 'expired') {
    throw new Error('This recommendation is no longer available');
  }
  if (referral.recommenderId === claimerUserId) {
    throw new Error('You cannot claim your own recommendation');
  }

  await updateDoc(doc(db, COLLECTIONS.COMMUNITY_REFERRALS, referralId), {
    consentState: 'claimed' satisfies CommunityReferralConsentState,
    claimedProviderUserId: claimerUserId,
    claimedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return referralId;
}

export async function declineCommunityReferral(
  token: string,
  claimerUserId: string,
): Promise<void> {
  if (!claimerUserId) throw new Error('You must be signed in to decline');

  const { referralId, referral } = await resolveCommunityReferralClaimToken(token);

  if (referral.consentState === 'claimed') {
    throw new Error('Already claimed — cannot decline');
  }
  if (referral.consentState === 'declined') return;

  await updateDoc(doc(db, COLLECTIONS.COMMUNITY_REFERRALS, referralId), {
    consentState: 'declined' satisfies CommunityReferralConsentState,
    claimedProviderUserId: claimerUserId,
    declinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function listMyCommunityReferrals(
  userId: string,
): Promise<CommunityReferralListItem[]> {
  const q = query(
    collection(db, COLLECTIONS.COMMUNITY_REFERRALS),
    where('recommenderId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as CommunityReferral),
  }));
}

export async function listReceivedCommunityReferrals(
  userId: string,
): Promise<CommunityReferralListItem[]> {
  const q = query(
    collection(db, COLLECTIONS.COMMUNITY_REFERRALS),
    where('recipientUserId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as CommunityReferral),
  }));
}

export type { CommunityReferral, Timestamp };
