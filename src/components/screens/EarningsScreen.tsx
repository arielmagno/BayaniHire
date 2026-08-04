import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronDown,
  Clock,
  Download,
  Plus,
  TrendingUp,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { isBookingSyntheticLedgerId } from '../../lib/bookingEarnings';
import type { BookingRecord } from '../../lib/bookingAPI';
import { formatPHP } from '../../lib/utils';
import type { EarningsSummary, Transaction } from '../../types/matching';
import { Badge, Button } from '../ui';
import { LogoBadge } from '../ui/Logo';

interface EarningsScreenProps {
  summary: EarningsSummary;
  transactions: Transaction[];
  currentUserId: string;
  completedBookings: BookingRecord[];
  highlightTransactionId?: string | null;
  onBack: () => void;
  onViewTransaction: (transactionId: string) => void;
  onReportEarning: (bookingId: string, amount: number) => Promise<void>;
  onVerifyEarning: (transactionId: string) => Promise<void>;
}

export const EarningsScreen: React.FC<EarningsScreenProps> = ({
  summary,
  transactions,
  currentUserId,
  completedBookings,
  highlightTransactionId,
  onBack,
  onViewTransaction,
  onReportEarning,
  onVerifyEarning,
}) => {
  const { t } = useTranslation();
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'all'>('month');
  const [showMonthlyBreakdown, setShowMonthlyBreakdown] = useState(false);
  const [showSkillBreakdown, setShowSkillBreakdown] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifyBusyId, setVerifyBusyId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!highlightTransactionId) return;
    const id = highlightTransactionId;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-ledger-id="${CSS.escape(id)}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [highlightTransactionId, transactions]);

  const reportedBookingIds = useMemo(
    () =>
      new Set(
        transactions
          .filter((tx) => tx.source === 'user_reported' && tx.bookingId)
          .map((tx) => tx.bookingId as string),
      ),
    [transactions],
  );

  const pickableBookings = useMemo(
    () => completedBookings.filter((b) => b.id && !reportedBookingIds.has(b.id)),
    [completedBookings, reportedBookingIds],
  );

  const getStatusIcon = (status: Transaction['status']) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="w-4 h-4 text-pos" />;
      case 'paid':
        return <Clock className="w-4 h-4 text-g50" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-i3" />;
      case 'disputed':
        return <AlertCircle className="w-4 h-4 text-neg" />;
    }
  };

  const getStatusBadge = (tx: Transaction) => {
    if (tx.source === 'user_reported') {
      if (tx.verificationStatus === 'counterparty_verified' || tx.status === 'confirmed') {
        return (
          <Badge variant="success" size="sm">
            {t('earnings.badgeVerified')}
          </Badge>
        );
      }
      return (
        <Badge variant="secondary" size="sm">
          {t('earnings.badgeUserReported')}
        </Badge>
      );
    }
    switch (tx.status) {
      case 'confirmed':
        return (
          <Badge variant="success" size="sm">
            {t('earnings.statusConfirmed')}
          </Badge>
        );
      case 'paid':
        return (
          <Badge size="sm" className="bg-g50 text-wh">
            {t('earnings.statusPaid')}
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" size="sm">
            {t('earnings.statusPending')}
          </Badge>
        );
      case 'disputed':
        return (
          <Badge size="sm" className="bg-neg text-wh">
            {t('earnings.statusDisputed')}
          </Badge>
        );
    }
  };

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

  const currentAmount =
    timeFilter === 'week'
      ? summary.thisWeek
      : timeFilter === 'month'
        ? summary.thisMonth
        : summary.totalEarnings;

  const visibleTx = showAll ? transactions : transactions.slice(0, 10);

  const canVerify = (tx: Transaction) =>
    tx.source === 'user_reported' &&
    tx.status === 'pending' &&
    tx.reportedByUserId != null &&
    tx.reportedByUserId !== currentUserId &&
    (tx.hirerId === currentUserId || tx.freelancerId === currentUserId);

  const submitReport = async () => {
    const amount = Math.round(Number(amountInput));
    if (!selectedBookingId || !(amount > 0)) return;
    setBusy(true);
    try {
      await onReportEarning(selectedBookingId, amount);
      setShowAdd(false);
      setSelectedBookingId('');
      setAmountInput('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-presence="value" className="min-h-screen bg-g10 pb-32 font-body text-i0">
      <div className="sticky top-0 z-10 bg-g50 pt-safe">
        <div className="px-5 py-4">
          <div className="mb-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-wh/20 backdrop-blur transition-colors hover:bg-wh/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wh"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-5 w-5 text-wh" />
            </button>
            <LogoBadge size={28} variant="white" />
            <h1 className="font-brand text-xl font-bold text-wh">{t('earnings.title')}</h1>
          </div>

          <div className="mb-4 text-center">
            <p className="mb-2 text-sm text-wh/70">
              {timeFilter === 'week'
                ? t('earnings.thisWeek')
                : timeFilter === 'month'
                  ? t('earnings.thisMonth')
                  : t('earnings.title')}
            </p>
            <h2 className="mb-4 font-brand text-4xl font-bold text-wh">
              {formatPHP(currentAmount)}
            </h2>

            <div className="flex justify-center gap-2">
              {(
                [
                  { labelKey: 'earnings.week' as const, value: 'week' as const },
                  { labelKey: 'earnings.month' as const, value: 'month' as const },
                  { labelKey: 'earnings.allTime' as const, value: 'all' as const },
                ] as const
              ).map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setTimeFilter(filter.value)}
                  className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
                    timeFilter === filter.value
                      ? 'bg-wh text-g60 shadow-sm'
                      : 'bg-wh/20 text-wh hover:bg-wh/30'
                  }`}
                >
                  {t(filter.labelKey)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => setShowAdd((v) => !v)}
        >
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          {t('earnings.addManual')}
        </Button>

        {showAdd && (
          <div className="space-y-3 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
            <p className="font-brand text-sm font-bold text-i0">{t('earnings.addManualTitle')}</p>
            <p className="font-body text-xs text-i2">{t('earnings.addManualDesc')}</p>
            {pickableBookings.length === 0 ? (
              <p className="font-body text-sm text-i2">{t('earnings.noBookingsToReport')}</p>
            ) : (
              <>
                <label className="block">
                  <span className="mb-1 block font-body text-xs font-semibold text-i2">
                    {t('earnings.pickBooking')}
                  </span>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => setSelectedBookingId(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 font-body text-base text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
                  >
                    <option value="">{t('earnings.pickBookingPlaceholder')}</option>
                    {pickableBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {(b.description || t('earnings.completedBooking')).slice(0, 48)} · ₱
                        {Math.round(b.totalSnapshot || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-body text-xs font-semibold text-i2">
                    {t('earnings.amountLabel')}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 font-brand text-lg font-bold text-g60 focus:outline-none focus:ring-2 focus:ring-d60"
                    placeholder="0"
                  />
                </label>
                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  disabled={busy || !selectedBookingId || !(Number(amountInput) > 0)}
                  onClick={() => void submitReport()}
                >
                  {busy ? t('common.loading') : t('earnings.submitReport')}
                </Button>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-card border border-line bg-wh p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2">
              <Clock className="h-4 w-4 text-g50" />
              <p className="text-xs font-medium text-i2">{t('earnings.pending')}</p>
            </div>
            <p className="mb-1 text-xs text-i3">{t('earnings.pendingHint')}</p>
            <p className="font-brand text-2xl font-bold text-g60">
              {formatPHP(summary.pendingPayments)}
            </p>
          </div>

          <div className="rounded-card border border-line bg-wh p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-pos" />
              <p className="text-xs font-medium text-i2">{t('earnings.confirmed')}</p>
            </div>
            <p className="mb-1 text-xs text-i3">{t('earnings.confirmedHint')}</p>
            <p className="font-brand text-2xl font-bold text-g60">
              {formatPHP(summary.confirmedPayments)}
            </p>
          </div>
        </div>

        <div className="rounded-card border border-line bg-wh p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowMonthlyBreakdown(!showMonthlyBreakdown)}
            className="mb-3 flex w-full min-h-11 items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-d60" />
              <h3 className="font-semibold text-i0">{t('earnings.monthlyBreakdown')}</h3>
            </div>
            <ChevronDown
              className={`h-5 w-5 text-i2 transition-transform ${
                showMonthlyBreakdown ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showMonthlyBreakdown && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-2"
            >
              {summary.byMonth.map((item) => (
                <div key={item.month} className="flex items-center justify-between py-2">
                  <span className="text-sm text-i2">{item.month}</span>
                  <span className="font-semibold text-i0">{formatPHP(item.earnings)}</span>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        <div className="rounded-card border border-line bg-wh p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowSkillBreakdown(!showSkillBreakdown)}
            className="mb-3 flex w-full min-h-11 items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-a50" />
              <h3 className="font-semibold text-i0">{t('earnings.byType')}</h3>
            </div>
            <ChevronDown
              className={`h-5 w-5 text-i2 transition-transform ${
                showSkillBreakdown ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showSkillBreakdown && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-3"
            >
              {summary.bySkill.map((item) => (
                <div key={item.skill} className="py-2">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-i0">{item.skill}</span>
                    <span className="font-semibold text-d60">{formatPHP(item.earnings)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-i3">
                    <span>
                      {item.jobCount} {item.jobCount > 1 ? t('earnings.jobs') : t('earnings.job')}
                    </span>
                    <span>
                      {formatPHP(Math.round(item.earnings / item.jobCount))} {t('earnings.avgPerJob')}
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        <div className="rounded-card border border-line bg-wh p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-i0">{t('earnings.ledger')}</h3>
            <Button variant="ghost" size="sm" type="button">
              <Download className="mr-1 h-4 w-4" />
              {t('earnings.export')}
            </Button>
          </div>

          <div className="space-y-3">
            {transactions.length === 0 ? (
              <div className="py-8 text-center">
                <TrendingUp className="mx-auto mb-2 h-12 w-12 text-i3" />
                <p className="text-sm text-i2">{t('earnings.empty')}</p>
              </div>
            ) : (
              visibleTx.map((transaction) => {
                const isBookingRow = isBookingSyntheticLedgerId(transaction.id);
                const isHl = highlightTransactionId === transaction.id;
                const when = transaction.confirmedAt ?? transaction.initiatedAt;
                return (
                  <div
                    key={transaction.id}
                    data-ledger-id={transaction.id}
                    className={`rounded-2xl p-4 ${
                      isHl ? 'bg-d5/50 ring-2 ring-d60 ring-offset-2' : 'hover:bg-bg'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onViewTransaction(transaction.id)}
                      className="flex w-full min-h-11 items-center gap-3 text-left"
                    >
                      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-bg">
                        {transaction.hirerPhoto ? (
                          <img
                            src={transaction.hirerPhoto}
                            alt={transaction.hirerName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-semibold text-i2">
                            {transaction.hirerName.charAt(0)}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="mb-1 truncate font-medium text-i0">{transaction.jobTitle}</p>
                        <div className="flex items-center gap-2">
                          {isBookingRow ? (
                            <CheckCircle className="h-4 w-4 text-pos" />
                          ) : (
                            getStatusIcon(transaction.status)
                          )}
                          <span className="text-xs text-i2">{transaction.hirerName}</span>
                          <span className="text-xs text-i3">•</span>
                          <span className="text-xs text-i3">
                            {isBookingRow ? `${t('earnings.completedPrefix')} ` : ''}
                            {formatDate(when)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="mb-1 font-semibold text-i0">{formatPHP(transaction.amount)}</p>
                        {isBookingRow ? (
                          <Badge variant="success" size="sm">
                            {t('earnings.badgeCompletedBooking')}
                          </Badge>
                        ) : (
                          getStatusBadge(transaction)
                        )}
                      </div>
                    </button>

                    {canVerify(transaction) && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        fullWidth
                        className="mt-3"
                        disabled={verifyBusyId === transaction.id}
                        onClick={() => {
                          setVerifyBusyId(transaction.id);
                          void onVerifyEarning(transaction.id).finally(() => setVerifyBusyId(null));
                        }}
                      >
                        {verifyBusyId === transaction.id
                          ? t('common.loading')
                          : t('earnings.verifyCta')}
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {transactions.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-3 w-full py-2 text-sm font-medium text-d60 hover:text-d70"
            >
              {showAll ? t('earnings.showLess') : t('earnings.viewAll')}
            </button>
          )}
        </div>

        <div className="rounded-xl border border-g30 bg-g10 p-4">
          <div className="flex gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-g60" />
            <p className="text-sm leading-relaxed text-i1">
              <strong className="font-semibold">{t('earnings.disclaimerTitle')}</strong>{' '}
              {t('earnings.disclaimerBody')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EarningsScreen;
