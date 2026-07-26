import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  MapPin,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { JobPosting } from '../../types/matching';
import { Badge } from '../ui';
import { LogoBadge } from '../ui/Logo';

interface AllJobsScreenProps {
  activeJobs: JobPosting[];
  pastJobs: JobPosting[];
  onBack: () => void;
  onPostJob: () => void;
  onViewJob: (jobId: string) => void;
}

export const AllJobsScreen: React.FC<AllJobsScreenProps> = ({
  activeJobs,
  pastJobs,
  onBack,
  onPostJob,
  onViewJob,
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'past'>('active');
  const [sortBy, setSortBy] = useState<'recent' | 'most-applicants' | 'most-viewed'>('recent');

  const sortJobs = (jobs: JobPosting[]) => {
    return [...jobs].sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
        case 'most-applicants':
          return (b.applicantsCount || 0) - (a.applicantsCount || 0);
        case 'most-viewed':
          return (b.viewsCount || 0) - (a.viewsCount || 0);
        default:
          return 0;
      }
    });
  };

  const displayedJobs = sortJobs(activeTab === 'active' ? activeJobs : pastJobs);

  const getStatusBadge = (status: JobPosting['status']) => {
    switch (status) {
      case 'active':
        return (
          <Badge variant="success" size="sm">
            Active
          </Badge>
        );
      case 'filled':
        return (
          <Badge size="sm" className="bg-d60 text-wh">
            Filled
          </Badge>
        );
      case 'expired':
        return <Badge size="sm">Expired</Badge>;
      case 'cancelled':
        return <Badge size="sm">Cancelled</Badge>;
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div data-presence="operational" className="min-h-screen bg-bg pb-32 font-body">
      {/* Header with Enhanced Gradient */}
      <div className="sticky top-0 z-10 bg-d70 shadow-xl">
        <div className="px-5 py-6">
          <div className="flex items-center gap-3 mb-5">
            <button
              onClick={onBack}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-d80 text-wh transition-colors hover:bg-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5 text-wh" />
            </button>
            <LogoBadge size={28} variant="white" />
            <div className="flex-1 min-w-0">
              <h1 className="flex items-center gap-2 font-brand text-2xl font-extrabold text-wh">
                <Briefcase className="h-6 w-6" /> Aking mga Trabaho
              </h1>
              <p className="mt-1 text-sm font-medium text-wh/90">
                {activeTab === 'active'
                  ? `${activeJobs.length} active • Nag-hahanap ng workers`
                  : `${pastJobs.length} completed • Tapos na!`}
              </p>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onPostJob}
              className={`flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 font-body text-sm font-bold text-wh transition-colors ${
                displayedJobs.length === 0 ? 'bg-d60 hover:bg-d70' : 'bg-a50 shadow-apoy hover:bg-a60'
              }`}
            >
              <Plus className="w-4 h-4" />
              Post Job
            </motion.button>
          </div>

          {/* Modern Tab Design */}
          <div className="flex gap-2 rounded-xl bg-d80 p-1 shadow-inner">
            {[
              { label: 'Active', value: 'active' as const, count: activeJobs.length },
              { label: 'Past', value: 'past' as const, count: pastJobs.length },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex-1 py-3 px-4 font-body font-bold text-sm transition-all rounded-lg ${
                  activeTab === tab.value
                    ? 'bg-wh text-d60 shadow-sm scale-105'
                    : 'text-wh/80 hover:text-wh hover:bg-d60'
                }`}
              >
                {tab.label} <span className="font-extrabold">({tab.count})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Enhanced Sort Options */}
      <div className="sticky top-[156px] z-[9] border-b border-line bg-wh px-5 py-4">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-2 mr-2 flex-shrink-0">
            <Filter className="w-4 h-4 text-d60" />
            <span className="font-body text-xs font-extrabold text-i1 uppercase tracking-wide">
              Sort:
            </span>
          </div>
          {[
            { label: 'Recent', value: 'recent' as const },
            { label: 'Most Applicants', value: 'most-applicants' as const },
            { label: 'Most Viewed', value: 'most-viewed' as const },
          ].map((option) => (
            <motion.button
              key={option.value}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSortBy(option.value)}
              className={`px-4 py-2.5 rounded-xl font-body text-sm font-bold whitespace-nowrap transition-all ${
                sortBy === option.value
                  ? 'bg-d60 text-wh shadow-md scale-105'
                  : 'bg-d5 text-d60 hover:bg-d10 border border-d30'
              }`}
            >
              {option.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-6">
        <AnimatePresence mode="wait">
          {displayedJobs.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center py-16 px-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[28px] bg-d60 shadow-card"
              >
                <Briefcase className="w-12 h-12 text-wh" />
              </motion.div>
              <h3 className="font-brand text-2xl font-bold text-i0 mb-3">
                {activeTab === 'active' ? 'Wala pang jobs' : 'Walang past jobs'}
              </h3>
              <p className="text-base text-i2 mb-6 leading-relaxed max-w-sm mx-auto">
                {activeTab === 'active'
                  ? 'Post your first job para makahanap ng skilled workers!'
                  : 'Completed and cancelled jobs will show up here'}
              </p>
              {activeTab === 'active' && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={onPostJob}
                  className="mx-auto flex min-h-11 items-center gap-2 rounded-2xl bg-a50 px-8 py-4 font-body text-base font-extrabold text-wh shadow-apoy transition-colors hover:bg-a60"
                >
                  <Sparkles className="w-5 h-5" />
                  Post Your First Job
                </motion.button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="jobs-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {displayedJobs.map((job, index) => (
                <motion.button
                  key={job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onViewJob(job.id)}
                  className="relative w-full overflow-hidden rounded-[28px] border border-line bg-wh p-5 text-left premium-shadow transition-all hover:border-d30 hover:shadow-card"
                >
                  {/* Gradient Accent on Hover */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-d60 opacity-0 hover:opacity-100 transition-opacity" />
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 pr-3">
                      <h3 className="font-brand font-bold text-lg text-i0 mb-1 flex items-center gap-2">
                        {job.title}
                        {job.status === 'active' && job.viewsCount && job.viewsCount > 50 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-a10 px-2 py-0.5 text-xs font-bold text-a60">
                            <TrendingUp className="w-3 h-3" />
                            HOT
                          </span>
                        )}
                      </h3>
                      {job.description && (
                        <p className="font-body text-sm text-i2 line-clamp-2 mb-2">
                          {job.description}
                        </p>
                      )}
                    </div>
                    {getStatusBadge(job.status)}
                  </div>

                  {/* Skills */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {job.skillsRequired.slice(0, 3).map((skill) => (
                      <Badge key={skill} size="sm" variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                    {job.skillsRequired.length > 3 && (
                      <Badge size="sm" variant="secondary">
                        +{job.skillsRequired.length - 3}
                      </Badge>
                    )}
                  </div>

                  {/* Job Info */}
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center gap-2 text-sm text-i2">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">
                        {job.location.address || job.location.city || 'Location TBD'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-i2">
                      <Briefcase className="w-3 h-3 flex-shrink-0" />
                      <span className="font-brand font-semibold text-g60">
                        {formatPHP(job.budget.min)} - {formatPHP(job.budget.max)}
                      </span>
                      <span className="text-i3">/ {job.budget.type}</span>
                    </div>

                    {job.duration && (
                      <div className="flex items-center gap-2 text-sm text-i2">
                        <Clock className="w-3 h-3 flex-shrink-0" />
                        <span>{job.duration}</span>
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center justify-between border-t border-line pt-3">
                    <div className="flex items-center gap-4 text-xs text-i3">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {job.applicantsCount || 0} applicant
                        {(job.applicantsCount || 0) !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {job.viewsCount || 0} view{(job.viewsCount || 0) !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(job.postedAt)}
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3" />
                  </div>

                  {/* Hired Indicator */}
                  {job.status === 'filled' && job.hiredFreelancerId && (
                    <div className="mt-3 border-t border-line pt-3">
                      <div className="flex items-center gap-2 text-sm text-pos">
                        <CheckCircle className="w-4 h-4" />
                        <span className="font-medium">Position filled</span>
                      </div>
                    </div>
                  )}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AllJobsScreen;
