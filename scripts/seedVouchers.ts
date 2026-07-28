/**
 * Seed tier voucher / promo codes into Firestore.
 *
 * Each voucher grants a subscription tier for `durationDays`, is single-use per
 * user, and capped by `maxRedemptions`. Redemption happens client-side via
 * src/lib/voucherAPI.ts (guarded by firestore.rules).
 *
 * Usage:
 *   npx tsx scripts/seedVouchers.ts
 *
 * Edit the VOUCHERS list below, then re-run. Existing codes are overwritten
 * (redeemedBy/redeemedCount are reset), so avoid re-seeding live codes.
 */

import { initializeApp } from 'firebase/app';
import { doc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const configPath = resolve(__dirname, '../firebase-applet-config.json');
const firebaseConfig = JSON.parse(readFileSync(configPath, 'utf-8'));

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

interface SeedVoucher {
  code: string;
  tier: 'pro' | 'premier';
  durationDays: number;
  maxRedemptions: number;
  /** Optional ISO campaign end date. */
  expiresAt?: string;
}

// ── Edit your codes here ──────────────────────────────────────────────────────
const VOUCHERS: SeedVoucher[] = [
  { code: 'BAYANI-PRO', tier: 'pro', durationDays: 30, maxRedemptions: 500 },
  { code: 'BAYANI-VIP', tier: 'premier', durationDays: 30, maxRedemptions: 100 },
  { code: 'PASKO2026', tier: 'premier', durationDays: 30, maxRedemptions: 1000, expiresAt: '2027-01-15T00:00:00.000Z' },
];

async function main() {
  for (const v of VOUCHERS) {
    const code = v.code.trim().toUpperCase();
    await setDoc(doc(db, 'vouchers', code), {
      tier: v.tier,
      durationDays: v.durationDays,
      maxRedemptions: v.maxRedemptions,
      redeemedCount: 0,
      redeemedBy: [],
      active: true,
      expiresAt: v.expiresAt ?? null,
      createdAt: serverTimestamp(),
    });
    console.log(`✅ Seeded voucher ${code} → ${v.tier} (${v.durationDays}d, max ${v.maxRedemptions})`);
  }
  console.log(`\nDone. Seeded ${VOUCHERS.length} voucher(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Failed to seed vouchers:', err);
  process.exit(1);
});
