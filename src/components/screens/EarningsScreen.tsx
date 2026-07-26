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
  TrendingUp,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { isBookingSyntheticLedgerId } from '../../lib/bookingEarnings';
import { EarningsSummary, Transaction } from '../../types/matching';
import { Badge, Button } from '../ui';
import { LogoBadge } from '../ui/Logo';

interface EarningsScreenProps {
  summary: EarningsSummary;
  transactions: Transaction[];
  highlightTransactionId?: string | null;
  onBack: () => void;
  onViewTransaction: (transactionId: string) => void;
}

export const EarningsScreen: React.FC<EarningsScreenProps> = ({
  summary,
  transactions,
  highlightTransactionId,
  onBack,
  onViewTransaction,
}) => {
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'all'>('month');
  const [showMonthlyBreakdown, setShowMonthlyBreakdown] = useState(false);
  const [showSkillBreakdown, setShowSkillBreakdown] = useState(false);

  useEffect(() => {
    if (!highlightTransactionId) return;
    const id = highlightTransactionId;
    const t = window.setTimeout(() => {
      const el = document.querySelector(`[data-ledger-id="${CSS.escape(id)}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => window.clearTimeout(t);
  }, [highlightTransactionId, transactions]);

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

  const getStatusBadge = (status: Transaction['status']) => {
    switch (status) {
      case 'confirmed':
        return (
          <Badge variant="success" size="sm">
            Confirmed
          </Badge>
        );
      case 'paid':
        return (
          <Badge size="sm" className="bg-g50 text-wh">
            Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" size="sm">
            Pending
          </Badge>
        );
      case 'disputed':
        return (
          <Badge size="sm" className="bg-neg text-wh">
            Disputed
          </Badge>
        );
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const currentAmount =
    timeFilter === 'week'
      ? summary.thisWeek
      : timeFilter === 'month'
        ? summary.thisMonth
        : summary.totalEarnings;

  return (
    <div data-presence="value" className="min-h-screen bg-g10 pb-32 font-body text-i0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-g50">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 flex items-center justify-center rounded-full bg-wh/20 backdrop-blur hover:bg-wh/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wh"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5 text-wh" />
            </button>
            <LogoBadge size={28} variant="white" />
            <h1 className="text-xl font-brand font-bold text-wh">Total Earnings</h1>
          </div>

          {/* Total Display */}
          <div className="text-center mb-4">
            <p className="text-sm text-wh/70 mb-2">
              {timeFilter === 'week'
                ? 'This Week'
                : timeFilter === 'month'
                  ? 'This Month'
                  : 'Total Earnings'}
            </p>
            <h2 className="text-4xl font-brand font-bold text-wh mb-4">
              {formatPHP(currentAmount)}
            </h2>

            {/* Time Filter */}
            <div className="flex gap-2 justify-center">
              {[
                { label: 'Week', value: 'week' as const },
                { label: 'Month', value: 'month' as const },
                { label: 'All Time', value: 'all' as const },
              ].map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setTimeFilter(filter.value)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    timeFilter === filter.value
                      ? 'bg-wh text-g60 shadow-sm'
                      : 'bg-wh/20 text-wh hover:bg-wh/30'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-5 space-y-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-wh rounded-card border border-line p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-g50" />
              <p className="text-xs text-i2 font-medium">Pending</p>
            </div>
            <p className="text-xs text-i3 mb-1">Job posts na may bayad (GCash/bangko) — walang escrow sa booking sa app.</p>
            <p className="font-brand text-2xl font-bold text-g60">{formatPHP(summary.pendingPayments)}</p>
          </div>

          <div className="bg-wh rounded-card border border-line p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-pos" />
              <p className="text-xs text-i2 font-medium">Natapos · kita</p>
            </div>
            <p className="text-xs text-i3 mb-1">Bookings na complete + job posts na kumpirmadong bayad.</p>
            <p className="font-brand text-2xl font-bold text-g60">{formatPHP(summary.confirmedPayments)}</p>
          </div>
        </div>

        {/* Monthly Breakdown */}
        <div className="bg-wh rounded-card border border-line p-5 shadow-sm">
          <button
            onClick={() => setShowMonthlyBreakdown(!showMonthlyBreakdown)}
            className="w-full flex items-center justify-between mb-3"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-d60" />
              <h3 className="font-semibold text-i0">Monthly Breakdown</h3>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-i2 transition-transform ${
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

        {/* By Skill Breakdown */}
        <div className="bg-wh rounded-card border border-line p-5 shadow-sm">
          <button
            onClick={() => setShowSkillBreakdown(!showSkillBreakdown)}
            className="w-full flex items-center justify-between mb-3"
          >
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-a50" />
              <h3 className="font-semibold text-i0">Kita ayon sa uri</h3>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-i2 transition-transform ${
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
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-i0">{item.skill}</span>
                    <span className="font-semibold text-d60">{formatPHP(item.earnings)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-i3">
                    <span>
                      {item.jobCount} job{item.jobCount > 1 ? 's' : ''}
                    </span>
                    <span>{formatPHP(Math.round(item.earnings / item.jobCount))} avg/job</span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="bg-wh rounded-card border border-line p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-i0">Lista ng kita</h3>
            <Button variant="ghost" size="sm">
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>

          <div className="space-y-3">
            {transactions.length === 0 ? (
              <div className="text-center py-8">
                <TrendingUp className="w-12 h-12 text-i3 mx-auto mb-2" />
                <p className="text-sm text-i2">Wala pang naitalang booking o job-post payment</p>
              </div>
            ) : (
              transactions.slice(0, 10).map((transaction) => {
                const isBookingRow = isBookingSyntheticLedgerId(transaction.id);
                const isHl = highlightTransactionId === transaction.id;
                const when = transaction.confirmedAt ?? transaction.initiatedAt;
                return (
                <button
                  key={transaction.id}
                  type="button"
                  data-ledger-id={transaction.id}
                  onClick={() => onViewTransaction(transaction.id)}
                  className={`w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-bg transition-colors text-left ${
                    isHl ? 'ring-2 ring-d60 ring-offset-2 bg-d5/50' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-bg overflow-hidden flex-shrink-0">
                    {transaction.hirerPhoto ? (
                      <img
                        src={transaction.hirerPhoto}
                        alt={transaction.hirerName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-i2 font-semibold">
                        {transaction.hirerName.charAt(0)}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-i0 truncate mb-1">{transaction.jobTitle}</p>
                    <div className="flex items-center gap-2">
                      {isBookingRow ? (
                        <CheckCircle className="w-4 h-4 text-pos" />
                      ) : (
                        getStatusIcon(transaction.status)
                      )}
                      <span className="text-xs text-i2">{transaction.hirerName}</span>
                      <span className="text-xs text-i3">•</span>
                      <span className="text-xs text-i3">
                        {isBookingRow ? 'Natapos: ' : ''}
                        {formatDate(when)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-i0 mb-1">{formatPHP(transaction.amount)}</p>
                    {isBookingRow ? (
                      <Badge variant="success" size="sm">
                        Natapos na booking
                      </Badge>
                    ) : (
                      getStatusBadge(transaction.status)
                    )}
                  </div>
                </button>
                );
              })
            )}
          </div>

          {transactions.length > 10 && (
            <button className="w-full mt-3 py-2 text-d60 hover:text-d70 font-medium text-sm">
              Tingnan ang lahat →
            </button>
          )}
        </div>

        {/* Disclaimer */}
        <div className="bg-g10 border border-g30 rounded-xl p-4">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-g60 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-i1 leading-relaxed">
                <strong className="font-semibold">Paalala:</strong> Hindi nagpo-process ng bayad ang HireHero.
                Ang halaga ng <strong>nagawang booking</strong> ay ang kasunduan sa trabaho kapag tinapos na — ayusin
                ninyo ang bayad nang direkta off-app. Kung may job-post payment sa listahan, depende iyan sa usapan
                (hal. GCash/bangko). Hindi kami bahagi sa hindi pagkakaunawaan sa bayad.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EarningsScreen;
