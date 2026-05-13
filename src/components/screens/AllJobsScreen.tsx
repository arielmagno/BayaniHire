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
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { JobPosting } from '../../types/matching';
import { Badge, Button } from '../ui';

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
    <div className="min-h-screen bg-gradient-to-b from-[#F8F9FA] to-[#EFF1F3] pb-32">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-wh shadow-lg">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-i5 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-i1" />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-brand font-bold text-i0">My Jobs</h1>
              <p className="text-sm text-i2">
                {activeTab === 'active'
                  ? `${activeJobs.length} active job${activeJobs.length !== 1 ? 's' : ''}`
                  : `${pastJobs.length} past job${pastJobs.length !== 1 ? 's' : ''}`}
              </p>
            </div>
            <Button size="sm" onClick={onPostJob} className="bg-d60 hover:bg-d70 text-wh">
              <Plus className="w-4 h-4 mr-1" />
              Post
            </Button>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 -mb-px">
            {[
              { label: 'Active', value: 'active' as const, count: activeJobs.length },
              { label: 'Past', value: 'past' as const, count: pastJobs.length },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`pb-3 px-4 font-semibold text-sm transition-all relative ${
                  activeTab === tab.value ? 'text-d60' : 'text-i2 hover:text-i0'
                }`}
              >
                {tab.label} ({tab.count})
                {activeTab === tab.value && (
                  <motion.div
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                    layoutId="job-tab-indicator"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sort Options */}
      <div className="px-5 py-4 bg-gradient-to-br from-wh to-i5/30 shadow-md">
        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          <Filter className="w-4 h-4 text-i2 flex-shrink-0" />
          {[
            { label: 'Recent', value: 'recent' as const },
            { label: 'Most Applicants', value: 'most-applicants' as const },
            { label: 'Most Viewed', value: 'most-viewed' as const },
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => setSortBy(option.value)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                sortBy === option.value
                  ? 'bg-gradient-to-r from-d60 to-d70 text-wh shadow-md'
                  : 'bg-wh text-i2 hover:bg-i5 hover:text-i0 shadow-sm'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-6">
        <AnimatePresence mode="wait">
          {displayedJobs.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-16"
            >
              <Briefcase className="w-16 h-16 text-i3 mx-auto mb-4" />
              <p className="text-i2 mb-1 font-medium">No {activeTab} jobs</p>
              <p className="text-sm text-i3 mb-4">
                {activeTab === 'active'
                  ? 'Post your first job to find freelancers'
                  : 'Completed and cancelled jobs will appear here'}
              </p>
              {activeTab === 'active' && (
                <Button onClick={onPostJob} className="bg-d60 hover:bg-d70 text-wh">
                  <Plus className="w-4 h-4 mr-2" />
                  Post a Job
                </Button>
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
                  onClick={() => onViewJob(job.id)}
                  className="w-full bg-gradient-to-br from-wh to-i5/20 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all text-left group"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 pr-3">
                      <h3 className="font-brand font-bold text-lg text-i0 mb-1">{job.title}</h3>
                      <p className="text-sm text-i2 line-clamp-2 mb-2">{job.description}</p>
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
                      <span className="font-semibold text-d60">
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
                  <div className="flex items-center justify-between pt-3 border-t border-i4">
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
                    <div className="mt-3 pt-3 border-t border-i4">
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
