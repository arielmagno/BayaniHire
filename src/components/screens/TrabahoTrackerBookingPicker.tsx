/**
 * Job tracker booking picker — choose an active booking to track time on-site.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, ChevronRight, MapPin, Timer, Wrench } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  formatBookingWorkSummary,
  subscribeUserActiveBookings,
  type BookingRecord,
  type BookingStatus,
} from '../../lib/bookingAPI';
import { bookingStartDate } from '../../lib/bookingCountdown';
import { fadeUp } from '../../lib/motion';
import { cn, formatPHP } from '../../lib/utils';
import type { TranslationKey } from '../../locales/translations';
import type { UserProfile } from '../../types/matching';
import { EmptyPanel } from '../ui/EmptyPanel';
import { Logo } from '../ui/Logo';
import { ScreenSkeleton } from '../ui/ScreenSkeleton';

/** Bookings where work has started (or check-in is underway). */
const TRACKER_ELIGIBLE: BookingStatus[] = ['in_progress', 'check_in_pending'];

export interface TrabahoTrackerBookingPickerProps {
  currentUser: UserProfile;
  onBack: () => void;
  onSelect: (booking: BookingRecord) => void | Promise<void>;
  onPrimaryEmptyAction: () => void;
  emptyActionIsClient: boolean;
}

function statusTone(status: BookingStatus): string {
  if (status === 'in_progress') return 'bg-pos/10 text-pos';
  if (status === 'check_in_pending') return 'bg-a10 text-a60';
  return 'bg-bg text-i2';
}

export const TrabahoTrackerBookingPicker: React.FC<TrabahoTrackerBookingPickerProps> = ({
  currentUser,
  onBack,
  onSelect,
  onPrimaryEmptyAction,
  emptyActionIsClient,
}) => {
  const { t } = useTranslation();
  const [bookings, setBookings] = useState<BookingRecord[] | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeUserActiveBookings(currentUser.id, (rows) => {
      setBookings(rows.filter((b) => TRACKER_ELIGIBLE.includes(b.status)));
    });
    return unsub;
  }, [currentUser.id]);

  const sorted = useMemo(() => {
    if (!bookings) return [];
    return [...bookings].sort((a, b) => {
      const da = bookingStartDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const db = bookingStartDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  }, [bookings]);

  const handleSelect = async (booking: BookingRecord) => {
    if (!booking.id || selectingId) return;
    setSelectingId(booking.id);
    try {
      await onSelect(booking);
    } finally {
      setSelectingId(null);
    }
  };

  if (bookings === null) {
    return (
      <div data-tour="trabaho-tracker">
        <ScreenSkeleton variant="generic" />
      </div>
    );
  }

  return (
    <div
      data-presence="immersive"
      data-tour="trabaho-tracker"
      className="flex min-h-dvh flex-col bg-d90 font-body text-wh"
    >
      <header className="shrink-0 border-b border-wh/10 px-4 pb-3 pt-safe">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-wh/20 bg-wh/10 text-wh transition-colors hover:bg-wh/15 focus:outline-none focus:ring-2 focus:ring-d30"
            aria-label={t('common.back')}
          >
            <ChevronRight className="h-5 w-5 rotate-180" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <Logo size={18} showWordmark showTagline={false} variant="white" />
            <p className="mt-0.5 truncate font-body text-xs text-wh/65">
              {t('tracker.pickerSubtitle')}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-wh/10 text-d30">
            <Timer className="h-5 w-5" aria-hidden />
          </span>
        </div>
        <h1 className="mt-3 font-brand text-[22px] font-extrabold tracking-tight text-wh">
          {t('tracker.pickerTitle')}
        </h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-8">
        {sorted.length === 0 ? (
          <div className="mx-auto max-w-md">
            <EmptyPanel
              icon={Timer}
              title={t('tracker.emptyTitle')}
              description={t('tracker.emptyBody')}
              tip={
                <p className="rounded-[20px] border border-wh/15 bg-wh/10 px-3.5 py-3 text-left font-body text-xs leading-relaxed text-wh/75">
                  {t('tracker.emptyTip')}
                </p>
              }
              actionLabel={
                emptyActionIsClient ? t('tracker.emptyCtaClient') : t('tracker.emptyCtaWorker')
              }
              onAction={onPrimaryEmptyAction}
              actionVariant="primary"
              tone="immersive"
            />
          </div>
        ) : (
          <motion.ul
            variants={fadeUp}
            initial="hidden"
            animate="show"
            className="space-y-2.5"
            aria-label={t('tracker.pickerTitle')}
          >
            <AnimatePresence initial={false}>
              {sorted.map((booking) => {
                const when = bookingStartDate(booking);
                const whenLabel = when
                  ? when.toLocaleString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })
                  : t('qrCheckin.unscheduled');
                const roleLabel =
                  booking.workerId === currentUser.id
                    ? t('qrCheckin.roleWorker')
                    : t('qrCheckin.roleClient');
                const busy = selectingId === booking.id;
                const rate =
                  booking.hourlyRateSnapshot > 0
                    ? `${formatPHP(booking.hourlyRateSnapshot)}/hr`
                    : null;

                return (
                  <motion.li key={booking.id} layout>
                    <button
                      type="button"
                      disabled={Boolean(selectingId)}
                      onClick={() => void handleSelect(booking)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-[28px] border border-wh/15 bg-wh/10 px-3.5 py-3 text-left transition-colors',
                        'hover:bg-wh/15 focus:outline-none focus:ring-2 focus:ring-d30',
                        busy && 'opacity-70',
                        selectingId && !busy && 'opacity-50',
                      )}
                    >
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh">
                        <Wrench className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-brand text-[15px] font-bold leading-snug text-wh">
                          {formatBookingWorkSummary(booking, {
                            fallback: t('home.bookingSummaryFallback'),
                          })}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'inline-flex rounded-full px-2 py-0.5 font-body text-[11px] font-bold',
                              statusTone(booking.status),
                            )}
                          >
                            {t(`status.${booking.status}` as TranslationKey)}
                          </span>
                          <span className="inline-flex rounded-full border border-wh/20 bg-wh/5 px-2 py-0.5 font-body text-[11px] font-bold text-wh/80">
                            {roleLabel}
                          </span>
                          {rate ? (
                            <span className="inline-flex rounded-full border border-g30/40 bg-g10/20 px-2 py-0.5 font-brand text-[11px] font-extrabold text-g30">
                              {rate}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 flex items-center gap-1 truncate font-body text-xs text-wh/65">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-d30" aria-hidden />
                          {whenLabel}
                        </p>
                        {booking.location ? (
                          <p className="mt-0.5 flex items-center gap-1 truncate font-body text-xs text-wh/65">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-d30" aria-hidden />
                            {booking.location}
                          </p>
                        ) : null}
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-wh/50" aria-hidden />
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>
    </div>
  );
};

export default TrabahoTrackerBookingPicker;
