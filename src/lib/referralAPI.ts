/**
 * Referral Tracking API (Phase 2.4 - Revamp 2026)
 *
 * Handles referral code attribution and credit rewards
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { REFERRAL_REWARDS } from './referralUtils';

/**
 * Find user by referral code
 */
export async function getUserByReferralCode(referralCode: string): Promise<string | null> {
  try {
    // In production, create a Firestore index on referralCode field
    // For now, we'll do a simple doc lookup assuming referralCode is stored in user doc

    // This is a simplified version - in production, use a proper query
    // For now, return null and implement proper indexing later
    console.log('Looking up referral code:', referralCode);
    return null; // TODO: Implement proper Firestore query with index
  } catch (error) {
    console.error('Error finding user by referral code:', error);
    return null;
  }
}

/**
 * Process referral signup bonus
 * Called when a new user signs up with a referral code
 */
export async function processReferralSignup(
  newUserId: string,
  referralCode: string,
): Promise<boolean> {
  try {
    // Find referrer by code
    const referrerId = await getUserByReferralCode(referralCode);

    if (!referrerId) {
      console.log('Referral code not found:', referralCode);
      return false;
    }

    // 1. Give new user ₱20 bonus
    const newUserRef = doc(db, 'users', newUserId);
    await updateDoc(newUserRef, {
      referredBy: referrerId,
      referralSignupBonus: true,
      kbCreditBalance: increment(REFERRAL_REWARDS.NEW_USER_BONUS),
    });

    // 2. Give referrer ₱10 signup bonus
    const referrerRef = doc(db, 'users', referrerId);
    await updateDoc(referrerRef, {
      totalReferrals: increment(1),
      referralCreditsEarned: increment(REFERRAL_REWARDS.SIGNUP_BONUS),
      kbCreditBalance: increment(REFERRAL_REWARDS.SIGNUP_BONUS),
    });

    // 3. Create referral tracking document
    await addDoc(collection(db, 'referrals'), {
      referrerId,
      referredUserId: newUserId,
      referralCode,
      signupBonusAwarded: true,
      signupBonusAmount: REFERRAL_REWARDS.SIGNUP_BONUS,
      actionBonusAwarded: false,
      createdAt: serverTimestamp(),
    });

    console.log(`✅ Referral signup processed: ${referrerId} referred ${newUserId}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to process referral signup:', error);
    return false;
  }
}

/**
 * Process referral action bonus
 * Called when referred user makes their first booking or contact unlock
 */
export async function processReferralAction(userId: string): Promise<boolean> {
  try {
    // Check if user was referred
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return false;
    }

    const userData = userDoc.data();
    const referrerId = userData.referredBy;

    if (!referrerId) {
      return false; // User wasn't referred
    }

    if (userData.referralActionBonus) {
      return false; // Bonus already awarded
    }

    // 1. Mark action bonus as awarded for referred user
    await updateDoc(userRef, {
      referralActionBonus: true,
    });

    // 2. Give referrer ₱10 action bonus
    const referrerRef = doc(db, 'users', referrerId);
    await updateDoc(referrerRef, {
      referralCreditsEarned: increment(REFERRAL_REWARDS.FIRST_ACTION_BONUS),
      kbCreditBalance: increment(REFERRAL_REWARDS.FIRST_ACTION_BONUS),
    });

    // 3. Update referral tracking document
    // Find the referral doc for this pair
    // (Simplified - in production, add proper query)
    console.log(
      `✅ Referral action bonus awarded: ${referrerId} earned ₱${REFERRAL_REWARDS.FIRST_ACTION_BONUS}`,
    );

    return true;
  } catch (error) {
    console.error('❌ Failed to process referral action bonus:', error);
    return false;
  }
}

/**
 * Get referral stats for a user
 */
export async function getReferralStats(userId: string): Promise<{
  totalReferrals: number;
  creditsEarned: number;
  pendingBonuses: number;
}> {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return { totalReferrals: 0, creditsEarned: 0, pendingBonuses: 0 };
    }

    const data = userDoc.data();

    return {
      totalReferrals: data.totalReferrals || 0,
      creditsEarned: data.referralCreditsEarned || 0,
      pendingBonuses: 0, // TODO: Calculate from referrals collection
    };
  } catch (error) {
    console.error('Failed to get referral stats:', error);
    return { totalReferrals: 0, creditsEarned: 0, pendingBonuses: 0 };
  }
}
