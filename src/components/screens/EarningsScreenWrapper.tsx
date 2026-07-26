/**
 * EarningsScreenWrapper - Fetches real earnings data from backend
 * Wraps the EarningsScreen component with data fetching logic
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import {
  bookingSyntheticTransactionId,
  buildFreelancerEarningsFromBookingsAndLegacyTransactions,
} from '../../lib/bookingEarnings';
import {
  fetchClientCompletedBookingsForEarnings,
  fetchWorkerCompletedBookingsForEarnings,
  type BookingRecord,
} from '../../lib/bookingAPI';
import {
  createUserReportedEarning,
  getTransactions,
  verifyUserReportedEarning,
} from '../../lib/earningsAPI';
import { getUserProfile } from '../../lib/userAPI';
import type { EarningsSummary, Transaction } from '../../types/matching';
import { ErrorPanel, useErrorToast, useSuccessToast } from '../ui';
import { LogoBadge } from '../ui/Logo';
import { EarningsScreen } from './EarningsScreen';

interface EarningsScreenWrapperProps {
  onBack: () => void;
  onViewTransaction: (transactionId: string) => void;
  /** When opening from Mga Trabaho completed detail, highlights the ledger row */
  highlightBookingId?: string | null;
}

export const EarningsScreenWrapper: React.FC<EarningsScreenWrapperProps> = ({
  onBack,
  onViewTransaction,
  highlightBookingId,
}) => {
  const { profile } = useAuth();
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [completedBookings, setCompletedBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setIsLoading(true);
    setError(null);

    try {
      const [workerBookings, clientBookings, transactionsData] = await Promise.all([
        fetchWorkerCompletedBookingsForEarnings(profile.id),
        fetchClientCompletedBookingsForEarnings(profile.id),
        getTransactions(profile.id),
      ]);

      const bookingMap = new Map<string, BookingRecord>();
      for (const b of [...workerBookings, ...clientBookings]) {
        if (b.id) bookingMap.set(b.id, b);
      }
      const allBookings = Array.from(bookingMap.values());

      const freelancerLegacy = transactionsData.filter((tx) => tx.freelancerId === profile.id);

      const clientIds = [...new Set(workerBookings.map((b) => b.clientId))];
      const hirerProfilesEntries = await Promise.all(
        clientIds.map(async (cid) => {
          try {
            const p = await getUserProfile(cid);
            if (!p) return [cid, { name: 'Employer', photoURL: undefined as string | undefined }] as const;
            return [cid, { name: p.name || 'Employer', photoURL: p.photoURL || undefined }] as const;
          } catch {
            return [cid, { name: 'Employer', photoURL: undefined }] as const;
          }
        }),
      );

      const hirerProfiles = Object.fromEntries(hirerProfilesEntries) as Record<
        string,
        { name: string; photoURL?: string }
      >;

      const { summary: merged, transactions: ledger } =
        buildFreelancerEarningsFromBookingsAndLegacyTransactions({
          completedBookings: workerBookings,
          hirerProfiles,
          freelancerId: profile.id,
          freelancerName: profile.name || 'You',
          freelancerPhoto: profile.photoURL || undefined,
          freelancerLegacyTransactions: freelancerLegacy,
        });

      // Include client-side user_reported rows that aren't already in ledger
      const ledgerIds = new Set(ledger.map((tx) => tx.id));
      const extra = transactionsData.filter(
        (tx) =>
          !ledgerIds.has(tx.id) &&
          (tx.hirerId === profile.id || tx.freelancerId === profile.id),
      );
      const combined = [...ledger, ...extra].sort(
        (a, b) =>
          (b.confirmedAt ?? b.initiatedAt).getTime() - (a.confirmedAt ?? a.initiatedAt).getTime(),
      );

      setCompletedBookings(allBookings);
      setSummary(merged);
      setTransactions(combined);
    } catch (err) {
      console.error('Error fetching earnings data:', err);
      setError(t('earnings.loadError'));
    } finally {
      setIsLoading(false);
    }
  }, [profile?.id, profile?.name, profile?.photoURL, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!profile?.id) return;
    const interval = window.setInterval(() => {
      void load();
    }, 30000);
    return () => window.clearInterval(interval);
  }, [profile?.id, load]);

  const handleReport = async (bookingId: string, amount: number) => {
    if (!profile?.id) return;
    const booking = completedBookings.find((b) => b.id === bookingId);
    if (!booking) {
      errorToast(t('earnings.reportFailed'), t('earnings.bookingMissing'));
      return;
    }
    try {
      await createUserReportedEarning({
        booking,
        amount,
        reporterUserId: profile.id,
      });
      successToast(t('earnings.reportOk'), t('earnings.reportOkDesc'));
      await load();
    } catch (err) {
      const code = err instanceof Error ? err.message : String(err);
      errorToast(
        t('earnings.reportFailed'),
        code.includes('ALREADY_REPORTED')
          ? t('earnings.alreadyReported')
          : t('earnings.reportFailedDesc'),
      );
    }
  };

  const handleVerify = async (transactionId: string) => {
    if (!profile?.id) return;
    try {
      await verifyUserReportedEarning({
        transactionId,
        verifierUserId: profile.id,
      });
      successToast(t('earnings.verifyOk'), t('earnings.verifyOkDesc'));
      await load();
    } catch {
      errorToast(t('earnings.verifyFailed'), t('earnings.verifyFailedDesc'));
    }
  };

  if (isLoading) {
    return (
      <div
        data-presence="value"
        className="flex min-h-screen items-center justify-center bg-g10 font-body text-i0"
      >
        <div className="text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-g50" />
          <p className="font-medium text-i2">{t('earnings.loading')}</p>
        </div>
      </div>
    );
  }

  if (error || !summary || !profile?.id) {
    return (
      <div
        data-presence="value"
        className="flex min-h-screen items-center justify-center bg-g10 px-5 font-body text-i0"
      >
        <ErrorPanel
          showBrand
          title={t('earnings.loadErrorTitle')}
          description={error || t('earnings.loadError')}
          retryLabel={t('empty.retry')}
          onRetry={() => void load()}
          backLabel={t('empty.goBack')}
          onBack={onBack}
        />
      </div>
    );
  }

  return (
    <EarningsScreen
      summary={summary}
      transactions={transactions}
      currentUserId={profile.id}
      completedBookings={completedBookings}
      highlightTransactionId={
        highlightBookingId ? bookingSyntheticTransactionId(highlightBookingId) : null
      }
      onBack={onBack}
      onViewTransaction={onViewTransaction}
      onReportEarning={handleReport}
      onVerifyEarning={handleVerify}
    />
  );
};

export default EarningsScreenWrapper;
