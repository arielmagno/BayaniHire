/**
 * Live countdown helpers for confirmed bookings (home + profile).
 */

export function formatBookingCountdown(target: Date, nowMs: number = Date.now()): string {
  const diff = target.getTime() - nowMs;
  if (Number.isNaN(diff)) return '';
  if (diff <= 0) {
    const ago = Math.abs(diff);
    if (ago < 60 * 60 * 1000) return 'Started';
    if (ago < 24 * 60 * 60 * 1000) return 'In progress';
    return 'Past start';
  }
  const totalMin = Math.floor(diff / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h ${mins}m`;
  return `Starts in ${Math.max(1, mins)}m`;
}

export function bookingStartDate(booking: {
  scheduledAt?: { toDate?: () => Date } | Date | null;
}): Date | null {
  const raw = booking.scheduledAt;
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw.toDate === 'function') {
    try {
      const d = raw.toDate();
      return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
    } catch {
      return null;
    }
  }
  return null;
}
