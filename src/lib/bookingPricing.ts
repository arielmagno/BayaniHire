import type { UserProfile } from '../types/matching';

export type BookingPricingMode = 'full_day' | 'half_day' | 'hourly';

export function effectiveHourlyRate(worker: UserProfile): number {
  if (worker.hourlyRate != null && worker.hourlyRate > 0) return worker.hourlyRate;
  if (worker.dailyRate != null && worker.dailyRate > 0) return Math.round(worker.dailyRate / 8);
  return 0;
}

export function effectiveDailyRate(worker: UserProfile): number {
  if (worker.dailyRate != null && worker.dailyRate > 0) return worker.dailyRate;
  const hr = effectiveHourlyRate(worker);
  if (hr > 0) return hr * 8;
  return 0;
}

/** Billable amount for one selected calendar day at the chosen mode. */
export function unitAmountForDay(
  worker: UserProfile,
  mode: BookingPricingMode,
  hoursPerSession: number,
): number {
  const hr = effectiveHourlyRate(worker);
  const day = effectiveDailyRate(worker);
  if (mode === 'full_day') {
    return day > 0 ? day : hr * 8;
  }
  if (mode === 'half_day') {
    return day > 0 ? Math.round(day / 2) : hr * 4;
  }
  const h = Math.min(24, Math.max(0.5, hoursPerSession));
  return Math.round(hr * h);
}

export function computeDurationHours(
  mode: BookingPricingMode,
  bookingDateCount: number,
  hoursPerSession: number,
): number {
  const n = Math.max(1, bookingDateCount);
  if (mode === 'hourly') {
    return Math.min(120, Math.max(0.5, hoursPerSession) * n);
  }
  if (mode === 'half_day') {
    return 4 * n;
  }
  return 8 * n;
}

export function estimateBookingTotal(
  worker: UserProfile,
  mode: BookingPricingMode,
  bookingDateCount: number,
  hoursPerSession: number,
): number {
  const unit = unitAmountForDay(worker, mode, hoursPerSession);
  return Math.round(unit * Math.max(1, bookingDateCount));
}

export function pricingModeLabelFil(mode: BookingPricingMode): string {
  switch (mode) {
    case 'full_day':
      return 'Buong araw';
    case 'half_day':
      return 'Kalahating araw';
    case 'hourly':
      return 'Kada oras';
  }
}
