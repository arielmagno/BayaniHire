/**
 * EarningsScreenWrapper - Fetches real earnings data from backend
 * Wraps the EarningsScreen component with data fetching logic
 */

import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  bookingSyntheticTransactionId,
  buildFreelancerEarningsFromBookingsAndLegacyTransactions,
} from '../../lib/bookingEarnings';
import { fetchWorkerCompletedBookingsForEarnings } from '../../lib/bookingAPI';
import { getTransactions } from '../../lib/earningsAPI';
import type { EarningsSummary, Transaction } from '../../types/matching';
import { getUserProfile } from '../../lib/userAPI';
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
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.id) return;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [completedBookings, transactionsData] = await Promise.all([
          fetchWorkerCompletedBookingsForEarnings(profile.id),
          getTransactions(profile.id),
        ]);

        const freelancerLegacy = transactionsData.filter((t) => t.freelancerId === profile.id);

        const clientIds = [...new Set(completedBookings.map((b) => b.clientId))];
        const hirerProfilesEntries = await Promise.all(
          clientIds.map(async (cid) => {
            try {
              const p = await getUserProfile(cid);
              if (!p) return [cid, { name: 'Employer', photoURL: '' as string | undefined }] as const;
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
            completedBookings,
            hirerProfiles,
            freelancerId: profile.id,
            freelancerName: profile.name || 'You',
            freelancerPhoto: profile.photoURL || undefined,
            freelancerLegacyTransactions: freelancerLegacy,
          });

        setSummary(merged);
        setTransactions(ledger);
      } catch (err) {
        console.error('Error fetching earnings data:', err);
        setError('Failed to load earnings data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [profile?.id]);

  // Polling for real-time updates (every 30 seconds)
  useEffect(() => {
    if (!profile?.id) return;

    const interval = setInterval(async () => {
      try {
        const [completedBookings, transactionsData] = await Promise.all([
          fetchWorkerCompletedBookingsForEarnings(profile.id),
          getTransactions(profile.id),
        ]);

        const freelancerLegacy = transactionsData.filter((t) => t.freelancerId === profile.id);

        const clientIds = [...new Set(completedBookings.map((b) => b.clientId))];
        const hirerProfilesEntries = await Promise.all(
          clientIds.map(async (cid) => {
            try {
              const p = await getUserProfile(cid);
              if (!p) return [cid, { name: 'Employer', photoURL: undefined }] as const;
              return [
                cid,
                { name: p.name || 'Employer', photoURL: p.photoURL || undefined },
              ] as const;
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
            completedBookings,
            hirerProfiles,
            freelancerId: profile.id,
            freelancerName: profile.name || 'You',
            freelancerPhoto: profile.photoURL || undefined,
            freelancerLegacyTransactions: freelancerLegacy,
          });

        setSummary(merged);
        setTransactions(ledger);
      } catch (err) {
        console.error('Error polling earnings data:', err);
      }
    }, 30000); // Poll every 30 seconds

    return () => clearInterval(interval);
  }, [profile?.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-4" />
          <p className="text-i2 font-medium">Loading earnings data...</p>
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-16 h-16 bg-neg/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-bold text-i0 mb-2">Unable to load earnings</h3>
          <p className="text-i2 mb-4">{error || 'An unexpected error occurred.'}</p>
          <button
            onClick={onBack}
            className="px-6 py-2 bg-d60 text-wh rounded-xl font-semibold hover:bg-d70 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <EarningsScreen
      summary={summary}
      transactions={transactions}
      highlightTransactionId={
        highlightBookingId ? bookingSyntheticTransactionId(highlightBookingId) : null
      }
      onBack={onBack}
      onViewTransaction={onViewTransaction}
    />
  );
};

export default EarningsScreenWrapper;
