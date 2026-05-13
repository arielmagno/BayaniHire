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
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { EarningsSummary, Transaction } from '../../types/matching';
import { Badge, Button } from '../ui';

interface EarningsScreenProps {
  summary: EarningsSummary;
  transactions: Transaction[];
  onBack: () => void;
  onViewTransaction: (transactionId: string) => void;
}

export const EarningsScreen: React.FC<EarningsScreenProps> = ({
  summary,
  transactions,
  onBack,
  onViewTransaction,
}) => {
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'all'>('month');
  const [showMonthlyBreakdown, setShowMonthlyBreakdown] = useState(false);
  const [showSkillBreakdown, setShowSkillBreakdown] = useState(false);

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
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-gradient-to-br from-d60 to-d70">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-wh/20 backdrop-blur hover:bg-wh/30 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-wh" />
            </button>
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
                      ? 'bg-wh text-d60 shadow-md'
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
          <div className="bg-wh rounded-2xl p-5 shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-g50" />
              <p className="text-xs text-i2 font-medium">Pending</p>
            </div>
            <p className="text-2xl font-bold text-i0">{formatPHP(summary.pendingPayments)}</p>
          </div>

          <div className="bg-wh rounded-2xl p-5 shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-pos" />
              <p className="text-xs text-i2 font-medium">Confirmed</p>
            </div>
            <p className="text-2xl font-bold text-i0">{formatPHP(summary.confirmedPayments)}</p>
          </div>
        </div>

        {/* Monthly Breakdown */}
        <div className="bg-wh rounded-2xl p-5 shadow-md">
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
        <div className="bg-wh rounded-2xl p-5 shadow-md">
          <button
            onClick={() => setShowSkillBreakdown(!showSkillBreakdown)}
            className="w-full flex items-center justify-between mb-3"
          >
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-a50" />
              <h3 className="font-semibold text-i0">By Skill</h3>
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
        <div className="bg-wh rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-i0">Recent Transactions</h3>
            <Button variant="ghost" size="sm">
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>

          <div className="space-y-3">
            {transactions.length === 0 ? (
              <div className="text-center py-8">
                <TrendingUp className="w-12 h-12 text-i3 mx-auto mb-2" />
                <p className="text-sm text-i2">No transactions yet</p>
              </div>
            ) : (
              transactions.slice(0, 10).map((transaction) => (
                <button
                  key={transaction.id}
                  onClick={() => onViewTransaction(transaction.id)}
                  className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-i5 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-i5 overflow-hidden flex-shrink-0">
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
                      {getStatusIcon(transaction.status)}
                      <span className="text-xs text-i2">{transaction.hirerName}</span>
                      <span className="text-xs text-i3">•</span>
                      <span className="text-xs text-i3">{formatDate(transaction.initiatedAt)}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-i0 mb-1">{formatPHP(transaction.amount)}</p>
                    {getStatusBadge(transaction.status)}
                  </div>
                </button>
              ))
            )}
          </div>

          {transactions.length > 10 && (
            <button className="w-full mt-3 py-2 text-d60 hover:text-d70 font-medium text-sm">
              View All Transactions →
            </button>
          )}
        </div>

        {/* Disclaimer */}
        <div className="bg-g10 border border-g30 rounded-xl p-4">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-g60 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-i1 leading-relaxed">
                <strong className="font-semibold">Payment Disclaimer:</strong> BayaniHire does not
                process payments or take any commission. All transactions are handled directly
                between you and the hiring manager. We are not liable for any payment disputes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EarningsScreen;
