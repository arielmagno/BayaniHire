/** Prefill for Book worker after a chat rate offer is accepted. */

export type BookingAgreedRateUnit = 'hr' | 'day' | 'project' | 'negotiable' | 'fixed';

export interface BookingRatePrefill {
  agreedTotal: number;
  rateUnit?: BookingAgreedRateUnit;
}

export function mapChatRateUnitToBooking(
  unit?: string | null,
): BookingAgreedRateUnit | undefined {
  if (!unit) return undefined;
  if (unit === 'hour' || unit === 'hr') return 'hr';
  if (unit === 'day') return 'day';
  if (unit === 'milestone' || unit === 'project') return 'project';
  if (unit === 'fixed') return 'fixed';
  if (unit === 'negotiable') return 'negotiable';
  return 'negotiable';
}

export function bookingPrefillFromOffer(args: {
  amount: number;
  rateUnit?: string | null;
}): BookingRatePrefill | null {
  if (!Number.isFinite(args.amount) || args.amount <= 0) return null;
  return {
    agreedTotal: Math.round(args.amount),
    rateUnit: mapChatRateUnitToBooking(args.rateUnit),
  };
}
