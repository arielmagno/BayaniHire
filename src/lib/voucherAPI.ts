/**
 * Tier voucher redemption.
 *
 * Vouchers live in the `vouchers` collection (doc id = uppercased code). A code
 * grants a subscription tier for a fixed number of days, is limited to a total
 * number of redemptions, and is single-use per user. Redemption atomically:
 *   1. validates + records the redemption on the voucher doc, and
 *   2. sets `premiumTier` + `premiumUntil` on the user doc.
 *
 * Voucher docs are expected to be created out-of-band (admin/console/seed):
 *   vouchers/BAYANI-PRO {
 *     tier: 'pro' | 'premier',
 *     durationDays: 30,
 *     maxRedemptions: 100,
 *     redeemedCount: 0,
 *     redeemedBy: [],
 *     active: true,
 *     expiresAt?: <ISO string>   // optional campaign end
 *   }
 */

import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firestore';
import type { PremiumTier } from './featureFlags';
import { db } from './firebase';

export type VoucherErrorCode =
  | 'empty'
  | 'invalid'
  | 'alreadyUsed'
  | 'exhausted'
  | 'expired';

export class VoucherError extends Error {
  code: VoucherErrorCode;
  constructor(code: VoucherErrorCode) {
    super(code);
    this.name = 'VoucherError';
    this.code = code;
  }
}

export interface VoucherRedemption {
  tier: PremiumTier;
  /** ISO expiry of the granted tier. */
  premiumUntil: string;
  durationDays: number;
}

interface VoucherDoc {
  tier?: PremiumTier;
  durationDays?: number;
  maxRedemptions?: number;
  redeemedCount?: number;
  redeemedBy?: string[];
  active?: boolean;
  expiresAt?: string | null;
}

/** Normalize user input into a canonical code (doc id). */
export function normalizeVoucherCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export async function redeemVoucher(userId: string, rawCode: string): Promise<VoucherRedemption> {
  const code = normalizeVoucherCode(rawCode);
  if (!code) throw new VoucherError('empty');
  if (!userId) throw new VoucherError('invalid');

  const voucherRef = doc(db, COLLECTIONS.VOUCHERS, code);
  const userRef = doc(db, COLLECTIONS.USERS, userId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(voucherRef);
    if (!snap.exists()) throw new VoucherError('invalid');

    const v = snap.data() as VoucherDoc;
    const tier = v.tier;
    const durationDays = Number(v.durationDays);

    if (v.active === false || (tier !== 'pro' && tier !== 'premier') || !Number.isFinite(durationDays) || durationDays <= 0) {
      throw new VoucherError('invalid');
    }
    if (v.expiresAt) {
      const campaignEnd = Date.parse(v.expiresAt);
      if (Number.isFinite(campaignEnd) && campaignEnd <= Date.now()) {
        throw new VoucherError('expired');
      }
    }

    const redeemedBy = Array.isArray(v.redeemedBy) ? v.redeemedBy : [];
    if (redeemedBy.includes(userId)) throw new VoucherError('alreadyUsed');

    const redeemedCount = Number(v.redeemedCount) || 0;
    const maxRedemptions = Number(v.maxRedemptions);
    if (Number.isFinite(maxRedemptions) && redeemedCount >= maxRedemptions) {
      throw new VoucherError('exhausted');
    }

    const premiumUntil = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

    tx.update(voucherRef, {
      redeemedBy: [...redeemedBy, userId],
      redeemedCount: redeemedCount + 1,
      lastRedeemedAt: serverTimestamp(),
    });
    tx.update(userRef, {
      premiumTier: tier,
      premiumUntil,
      premiumSource: code,
      lastActive: serverTimestamp(),
    });

    return { tier, premiumUntil, durationDays };
  });
}
