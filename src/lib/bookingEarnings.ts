/**
 * Freelancer earnings from completed in-chat bookings + legacy job-post transactions.
 */

import type { BookingPricingMode } from './bookingPricing';
import type { BookingRecord } from './bookingAPI';
import type { EarningsSummary, Transaction } from '../types/matching';

const BOOKING_LEDGER_PREFIX = 'booking:';

export function bookingSyntheticTransactionId(bookingFirestoreId: string): string {
  return `${BOOKING_LEDGER_PREFIX}${bookingFirestoreId}`;
}

export function isBookingSyntheticLedgerId(transactionId: string): boolean {
  return transactionId.startsWith(BOOKING_LEDGER_PREFIX);
}

function bookingCompletionDate(b: BookingRecord): Date {
  return (b.jobCompletedAt ?? b.updatedAt).toDate();
}

function legacyConfirmedAt(t: Transaction): Date {
  return t.confirmedAt ?? t.initiatedAt;
}

function pricingModeLabel(mode: BookingPricingMode): string {
  switch (mode) {
    case 'full_day':
      return 'Booking · buong araw';
    case 'half_day':
      return 'Booking · kalahating araw';
    case 'hourly':
      return 'Booking · oras-oras';
    default:
      return 'Booking';
  }
}

function skillFromLegacyTransaction(t: Transaction): string {
  const raw = (t.jobTitle || '').trim();
  if (!raw) return 'Job post';
  return raw.split(/\s+/)[0] ?? 'Job post';
}

function addSkillAgg(
  map: Map<string, { earnings: number; jobCount: number }>,
  skill: string,
  amount: number,
): void {
  const cur = map.get(skill) ?? { earnings: 0, jobCount: 0 };
  map.set(skill, { earnings: cur.earnings + amount, jobCount: cur.jobCount + 1 });
}

export function completedBookingToSyntheticTransaction(args: {
  booking: BookingRecord;
  freelancerId: string;
  freelancerName: string;
  freelancerPhoto?: string;
  hirerName: string;
  hirerPhoto?: string;
}): Transaction | null {
  const { booking: b } = args;
  if (!b.id) return null;
  const hirerId = b.clientId;
  const completedAt = bookingCompletionDate(b);
  const desc = (b.description || '').trim();
  const jobTitle =
    desc.length > 80 ? `${desc.slice(0, 77)}…` : desc.length > 0 ? desc : 'Natapos na booking';

  const tx: Transaction = {
    id: bookingSyntheticTransactionId(b.id),
    jobId: b.id,
    jobTitle,
    hirerId,
    hirerName: args.hirerName,
    hirerPhoto: args.hirerPhoto,
    freelancerId: args.freelancerId,
    freelancerName: args.freelancerName,
    freelancerPhoto: args.freelancerPhoto,
    amount: Number.isFinite(b.totalSnapshot) ? b.totalSnapshot : 0,
    currency: 'PHP',
    paymentMethod: 'cash',
    status: 'confirmed',
    initiatedAt: b.createdAt.toDate(),
    confirmedAt: completedAt,
    isCashPayment: true,
    source: 'booking_snapshot',
    bookingId: b.id,
  };
  return tx;
}

/** Merge bookings + freelancer-side legacy transactions into one summary + sorted ledger. */
export function buildFreelancerEarningsFromBookingsAndLegacyTransactions(args: {
  completedBookings: BookingRecord[];
  hirerProfiles: Record<string, { name: string; photoURL?: string }>;
  freelancerId: string;
  freelancerName: string;
  freelancerPhoto?: string;
  freelancerLegacyTransactions: Transaction[];
}): { summary: EarningsSummary; transactions: Transaction[] } {
  const { completedBookings, freelancerId, freelancerName, freelancerPhoto } = args;

  const bookingTxns: Transaction[] = [];
  const reportedBookingIds = new Set(
    args.freelancerLegacyTransactions
      .filter((t) => t.source === 'user_reported' && t.bookingId)
      .map((t) => t.bookingId as string),
  );

  for (const b of completedBookings) {
    if (b.id && reportedBookingIds.has(b.id)) continue; // prefer user-reported row
    const h = args.hirerProfiles[b.clientId];
    const syn = completedBookingToSyntheticTransaction({
      booking: b,
      freelancerId,
      freelancerName,
      freelancerPhoto,
      hirerName: h?.name ?? 'Employer',
      hirerPhoto: h?.photoURL,
    });
    if (syn) bookingTxns.push(syn);
  }

  const legacy = args.freelancerLegacyTransactions;
  const allLedgers = [...bookingTxns, ...legacy].sort(
    (a, b) => legacyConfirmedAt(b).getTime() - legacyConfirmedAt(a).getTime(),
  );

  const bookingConfirmedTotal = bookingTxns.reduce((s, t) => s + t.amount, 0);

  const legacyConfirmed = legacy.filter((t) => t.status === 'confirmed');
  const legacyPendingLike = legacy.filter((t) => t.status === 'pending' || t.status === 'paid');

  const legacyConfirmedTotal = legacyConfirmed.reduce((s, t) => s + t.amount, 0);
  const legacyPendingTotal = legacyPendingLike.reduce((s, t) => s + t.amount, 0);

  const pendingPayments = legacyPendingTotal;
  const confirmedPayments = bookingConfirmedTotal + legacyConfirmedTotal;
  const totalEarnings = confirmedPayments;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  let thisMonth = 0;
  let thisWeek = 0;

  for (const b of completedBookings) {
    if (b.id && reportedBookingIds.has(b.id)) continue;
    const d = bookingCompletionDate(b);
    const amt = Number.isFinite(b.totalSnapshot) ? b.totalSnapshot : 0;
    if (d >= startOfMonth) thisMonth += amt;
    if (d >= startOfWeek) thisWeek += amt;
  }

  for (const t of legacyConfirmed) {
    const d = legacyConfirmedAt(t);
    const amt = t.amount;
    if (d >= startOfMonth) thisMonth += amt;
    if (d >= startOfWeek) thisWeek += amt;
  }

  const byMonth: { month: string; earnings: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
    const monthName = monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    let monthEarnings = 0;

    for (const b of completedBookings) {
      if (b.id && reportedBookingIds.has(b.id)) continue;
      const dt = bookingCompletionDate(b);
      if (dt >= monthDate && dt <= monthEnd) {
        monthEarnings += Number.isFinite(b.totalSnapshot) ? b.totalSnapshot : 0;
      }
    }

    for (const t of legacyConfirmed) {
      const dt = legacyConfirmedAt(t);
      if (dt >= monthDate && dt <= monthEnd) {
        monthEarnings += t.amount;
      }
    }

    byMonth.push({ month: monthName, earnings: monthEarnings });
  }

  const skillMap = new Map<string, { earnings: number; jobCount: number }>();

  for (const b of completedBookings) {
    if (b.id && reportedBookingIds.has(b.id)) continue;
    const amt = Number.isFinite(b.totalSnapshot) ? b.totalSnapshot : 0;
    addSkillAgg(skillMap, pricingModeLabel(b.pricingMode), amt);
  }

  for (const t of legacyConfirmed) {
    addSkillAgg(skillMap, skillFromLegacyTransaction(t), t.amount);
  }

  const bySkill = [...skillMap.entries()]
    .map(([skill, v]) => ({ skill, earnings: v.earnings, jobCount: v.jobCount }))
    .sort((a, b) => b.earnings - a.earnings);

  const summary: EarningsSummary = {
    totalEarnings,
    pendingPayments,
    confirmedPayments,
    thisMonth,
    thisWeek,
    byMonth,
    bySkill,
  };

  return { summary, transactions: allLedgers };
}
