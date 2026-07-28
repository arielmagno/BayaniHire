/**
 * Live countdown chip for upcoming bookings.
 */

import { Clock } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatBookingCountdown } from '../../lib/bookingCountdown';
import { cn } from '../../lib/utils';

interface BookingCountdownProps {
  target: Date | null | undefined;
  className?: string;
  /** Show only when confirmed / upcoming */
  active?: boolean;
}

export const BookingCountdown: React.FC<BookingCountdownProps> = ({
  target,
  className,
  active = true,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active || !target) return;
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [active, target]);

  if (!active || !target) return null;
  const label = formatBookingCountdown(target, now);
  if (!label) return null;

  const upcoming = target.getTime() > now;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11px] font-bold',
        upcoming ? 'bg-a50/15 text-a50' : 'bg-pos/15 text-pos',
        className,
      )}
    >
      <Clock className="h-3 w-3 shrink-0" aria-hidden />
      {label}
    </span>
  );
};

export default BookingCountdown;
