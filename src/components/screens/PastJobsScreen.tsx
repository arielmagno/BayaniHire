import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Filter,
  MessageSquare,
  Star,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { PastHire } from '../../types/matching';
import { Badge, Button } from '../ui';

interface PastJobsScreenProps {
  jobs: PastHire[];
  onBack: () => void;
  onViewDetails: (jobId: string) => void;
  onContactClient: (clientId: string) => void;
  onRateJob?: (jobId: string) => void;
}

export const PastJobsScreen: React.FC<PastJobsScreenProps> = ({
  jobs,
  onBack,
  onViewDetails,
  onContactClient,
  onRateJob,
}) => {
  const [sortBy, setSortBy] = useState<'recent' | 'highest-paid' | 'highest-rated'>('recent');
  const [showFilters, setShowFilters] = useState(false);

  const sortedJobs = [...jobs].sort((a, b) => {
    switch (sortBy) {
      case 'recent':
        return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();
      case 'highest-paid':
        return b.amountPaid - a.amountPaid;
      case 'highest-rated':
        return (b.ratingFromHirer || 0) - (a.ratingFromHirer || 0);
      default:
        return 0;
    }
  });

  const totalEarnings = jobs
    .filter((job) => job.status === 'completed')
    .reduce((sum, job) => sum + job.amountPaid, 0);

  const averageRating =
    jobs
      .filter((job) => job.ratingFromHirer)
      .reduce((sum, job) => sum + (job.ratingFromHirer || 0), 0) /
      jobs.filter((job) => job.ratingFromHirer).length || 0;

  const completedCount = jobs.filter((job) => job.status === 'completed').length;

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const calculateDuration = (startDate: Date, endDate: Date) => {
    const days = Math.ceil(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
    );
    if (days === 1) return '1 day';
    if (days < 7) return `${days} days`;
    const weeks = Math.floor(days / 7);
    if (weeks === 1) return '1 week';
    if (weeks < 4) return `${weeks} weeks`;
    const months = Math.floor(days / 30);
    return months === 1 ? '1 month' : `${months} months`;
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-wh border-b border-i4">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-i5 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-i1" />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-brand font-bold text-i0">Past Jobs</h1>
              <p className="text-sm text-i2">
                {completedCount} completed job{completedCount !== 1 ? 's' : ''}
              </p>
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${
                showFilters ? 'bg-d60 text-wh' : 'hover:bg-i5 text-i1'
              }`}
            >
              <Filter className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Options */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex gap-2 pb-3">
                  {[
                    { label: 'Most Recent', value: 'recent' as const },
                    { label: 'Highest Paid', value: 'highest-paid' as const },
                    { label: 'Highest Rated', value: 'highest-rated' as const },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setSortBy(option.value)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        sortBy === option.value ? 'bg-d60 text-wh' : 'bg-i5 text-i2 hover:bg-i4'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Stats */}
      <div className="px-5 py-5">
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-wh rounded-2xl p-4 shadow-md text-center">
            <p className="text-2xl font-bold text-i0 mb-1">{completedCount}</p>
            <p className="text-xs text-i2">Jobs</p>
          </div>
          <div className="bg-wh rounded-2xl p-4 shadow-md text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Star className="w-4 h-4 fill-g50 text-g50" />
              <p className="text-2xl font-bold text-i0">{averageRating.toFixed(1)}</p>
            </div>
            <p className="text-xs text-i2">Avg Rating</p>
          </div>
          <div className="bg-wh rounded-2xl p-4 shadow-md text-center">
            <p className="text-xl font-bold text-i0 mb-1">{formatPHP(totalEarnings)}</p>
            <p className="text-xs text-i2">Total</p>
          </div>
        </div>

        {/* Jobs List */}
        {sortedJobs.length === 0 ? (
          <div className="text-center py-16 bg-wh rounded-2xl">
            <Briefcase className="w-16 h-16 text-i3 mx-auto mb-4" />
            <p className="text-i2 mb-1 font-medium">No past jobs yet</p>
            <p className="text-sm text-i3">Completed jobs will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedJobs.map((job) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-wh rounded-2xl p-5 shadow-md hover:shadow-lg transition-shadow border border-transparent"
              >
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-i5 overflow-hidden flex-shrink-0">
                    {job.freelancerPhoto ? (
                      <img
                        src={job.freelancerPhoto}
                        alt={job.freelancerName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-i2 font-semibold">
                        {job.freelancerName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-brand font-bold text-lg text-i0 mb-1 truncate">
                      {job.jobTitle}
                    </h3>
                    <p className="text-sm text-i2 mb-2">with {job.freelancerName}</p>
                    <div className="flex items-center gap-2">
                      {job.status === 'completed' ? (
                        <Badge variant="success" size="sm">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Completed
                        </Badge>
                      ) : (
                        <Badge size="sm" className="bg-i3 text-wh">
                          Cancelled
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-d60 mb-1">{formatPHP(job.amountPaid)}</p>
                  </div>
                </div>

                {/* Job Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-i2">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    <span>
                      {formatDate(job.startDate)} - {formatDate(job.endDate)}
                    </span>
                    <span className="text-i3">•</span>
                    <span>{calculateDuration(job.startDate, job.endDate)}</span>
                  </div>
                </div>

                {/* Rating */}
                {job.ratingFromHirer ? (
                  <div className="mb-4 p-3 bg-i5 rounded-xl">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= job.ratingFromHirer! ? 'fill-g50 text-g50' : 'text-i3'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-semibold text-i0">
                        {job.ratingFromHirer.toFixed(1)}
                      </span>
                    </div>
                    {job.reviewFromHirer && (
                      <p className="text-sm text-i2 italic">"{job.reviewFromHirer}"</p>
                    )}
                  </div>
                ) : (
                  onRateJob &&
                  job.status === 'completed' && (
                    <div className="mb-4 p-3 bg-g10 border border-g30 rounded-xl">
                      <p className="text-sm text-i2 mb-2">Waiting for client to rate this job</p>
                    </div>
                  )
                )}

                {/* Your Rating */}
                {job.ratingFromFreelancer && (
                  <div className="mb-4 p-3 border border-i4 rounded-xl">
                    <p className="text-xs text-i3 mb-1">Your rating:</p>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3 h-3 ${
                              star <= job.ratingFromFreelancer! ? 'fill-g50 text-g50' : 'text-i3'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-i2">{job.ratingFromFreelancer.toFixed(1)}</span>
                    </div>
                    {job.reviewFromFreelancer && (
                      <p className="text-sm text-i2 italic mt-2">"{job.reviewFromFreelancer}"</p>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onViewDetails(job.jobId)}
                  >
                    View Details
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1"
                    onClick={() => onContactClient(job.freelancerId)}
                  >
                    <MessageSquare className="w-4 h-4 mr-1" />
                    Contact
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PastJobsScreen;
