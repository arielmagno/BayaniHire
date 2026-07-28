/**
 * QR check-in booking picker — choose a confirmed booking for on-site check-in.
 * Shown when opening QR check-in from shortcuts without a preselected booking.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, ChevronRight, MapPin, QrCode, Wrench } from 'lucide-react';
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
import { cn } from '../../lib/utils';
import type { TranslationKey } from '../../locales/translations';
import type { UserProfile } from '../../types/matching';
import { EmptyPanel } from '../ui/EmptyPanel';
import { Logo } from '../ui/Logo';
import { ScreenSkeleton } from '../ui/ScreenSkeleton';

const CHECKIN_ELIGIBLE: BookingStatus[] = ['confirmed', 'check_in_pending'];

export interface QRCheckinBookingPickerProps {
  currentUser: UserProfile;
  onBack: () => void;
  onSelect: (booking: BookingRecord) => void | Promise<void>;
  onPrimaryEmptyAction: () => void;
  emptyActionIsClient: boolean;
}

function statusTone(status: BookingStatus): string {
  if (status === 'check_in_pending') return 'bg-a10 text-a60';
  if (status === 'confirmed') return 'bg-d5 text-d70';
  return 'bg-bg text-i2';
}

export const QRCheckinBookingPicker: React.FC<QRCheckinBookingPickerProps> = ({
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
      setBookings(rows.filter((b) => CHECKIN_ELIGIBLE.includes(b.status)));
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
      <div data-tour="qr-checkin">
        <ScreenSkeleton variant="generic" />
      </div>
    );
  }

  return (
    <div
      data-presence="trust"
      data-tour="qr-checkin"
      className="flex min-h-dvh flex-col bg-d5 font-body text-i0"
    >
      <header className="shrink-0 border-b border-line bg-wh px-4 pb-3 pt-safe">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-wh text-i0 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            aria-label={t('common.back')}
          >
            <ChevronRight className="h-5 w-5 rotate-180" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <Logo size={18} showWordmark showTagline={false} />
            <p className="mt-0.5 truncate font-body text-xs text-i2">
              {t('qrCheckin.pickerSubtitle')}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-d5 text-d60">
            <QrCode className="h-5 w-5" aria-hidden />
          </span>
        </div>
        <h1 className="mt-3 font-brand text-[22px] font-extrabold tracking-tight text-i0">
          {t('qrCheckin.pickerTitle')}
        </h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-8">
        {sorted.length === 0 ? (
          <EmptyPanel
            icon={QrCode}
            title={t('qrCheckin.emptyTitle')}
            description={t('qrCheckin.emptyBody')}
            tip={
              <p className="text-left font-body text-xs leading-relaxed text-i2">
                {t('qrCheckin.emptyTip')}
              </p>
            }
            actionLabel={
              emptyActionIsClient
                ? t('qrCheckin.emptyCtaClient')
                : t('qrCheckin.emptyCtaWorker')
            }
            onAction={onPrimaryEmptyAction}
            actionVariant="primary"
            tone="operational"
          />
        ) : (
          <motion.ul
            variants={fadeUp}
            initial="hidden"
            animate="show"
            className="space-y-2.5"
            aria-label={t('qrCheckin.pickerTitle')}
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

                return (
                  <motion.li key={booking.id} layout>
                    <button
                      type="button"
                      disabled={Boolean(selectingId)}
                      onClick={() => void handleSelect(booking)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-[28px] border border-line bg-wh px-3.5 py-3 text-left shadow-sm transition-colors',
                        'hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                        busy && 'opacity-70',
                        selectingId && !busy && 'opacity-50',
                      )}
                    >
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                        <Wrench className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-brand text-[15px] font-bold leading-snug text-i0">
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
                          <span className="inline-flex rounded-full border border-line bg-bg px-2 py-0.5 font-body text-[11px] font-bold text-i2">
                            {roleLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 flex items-center gap-1 truncate font-body text-xs text-i2">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-d60" aria-hidden />
                          {whenLabel}
                        </p>
                        {booking.location ? (
                          <p className="mt-0.5 flex items-center gap-1 truncate font-body text-xs text-i2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-d60" aria-hidden />
                            {booking.location}
                          </p>
                        ) : null}
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-i3" aria-hidden />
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

export default QRCheckinBookingPicker;
