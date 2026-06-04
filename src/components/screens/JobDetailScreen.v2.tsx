import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle,
  Edit2,
  Eye,
  MapPin,
  MessageSquare,
  MoreVertical,
  Trash2,
  Users,
  X,
  Clock,
  TrendingUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { JobApplication, JobPosting } from '../../types/matching';
import { Badge, Button } from '../ui';

interface JobDetailScreenProps {
  job: JobPosting;
  applications: JobApplication[];
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAcceptApplicant: (applicationId: string) => void;
  onRejectApplicant: (applicationId: string) => void;
  onViewApplicantProfile: (freelancerId: string) => void;
  onMessageApplicant: (freelancerId: string) => void;
  onMarkAsFilled: () => void;
  onCancel: () => void;
}

export const JobDetailScreenV2: React.FC<JobDetailScreenProps> = ({
  job,
  applications,
  onBack,
  onEdit,
  onDelete,
  onAcceptApplicant,
  onRejectApplicant,
  onViewApplicantProfile,
  onMessageApplicant,
  onMarkAsFilled,
  onCancel,
}) => {
  const [showActions, setShowActions] = useState(false);
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'pending' | 'viewed' | 'shortlisted' | 'accepted' | 'rejected'
  >('all');

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === 'all') return true;
    return app.status === filterStatus;
  });

  const pendingCount = applications.filter((app) => app.status === 'pending').length;
  const viewedCount = applications.filter((app) => app.status === 'viewed').length;
  const shortlistedCount = applications.filter((app) => app.status === 'shortlisted').length;
  const acceptedCount = applications.filter((app) => app.status === 'accepted').length;

  const getStatusBadge = (status: JobPosting['status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="success">Active</Badge>;
      case 'filled':
        return <Badge className="bg-d60 text-wh">Filled</Badge>;
      case 'expired':
        return <Badge>Expired</Badge>;
      case 'cancelled':
        return <Badge>Cancelled</Badge>;
    }
  };

  const getApplicationStatusBadge = (status: JobApplication['status']) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" size="sm">
            Applied
          </Badge>
        );
      case 'viewed':
        return (
          <Badge variant="secondary" size="sm" className="bg-d5 text-d70">
            Viewed
          </Badge>
        );
      case 'shortlisted':
        return (
          <Badge variant="secondary" size="sm" className="bg-d5 text-d70">
            Shortlisted
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="success" size="sm">
            Accepted
          </Badge>
        );
      case 'rejected':
        return <Badge size="sm">Declined</Badge>;
      case 'withdrawn':
        return <Badge size="sm">Withdrawn</Badge>;
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const filterEmptyLabel =
    filterStatus === 'pending'
      ? 'applied'
      : filterStatus === 'viewed'
        ? 'viewed'
        : filterStatus === 'shortlisted'
          ? 'shortlisted'
          : filterStatus === 'accepted'
            ? 'accepted'
            : filterStatus === 'rejected'
              ? 'declined'
              : 'all';

  return (
    <div className="min-h-screen bg-bg pb-32">
      {/* Hero Header - Clean & Bold */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative bg-gradient-to-br from-d80 via-d60 to-d50 pt-6 pb-28 px-5"
      >
        {/* Navigation Bar */}
        <div className="flex items-center justify-between mb-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30 border border-white/30 transition-all shadow-lg"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </motion.button>

          <div className="flex items-center gap-3">
            {job.status === 'active' && (
              <>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onEdit}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30 border border-white/30 transition-all shadow-lg"
                  title="Edit Job"
                >
                  <Edit2 className="w-5 h-5 text-white" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowActions(!showActions)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30 border border-white/30 transition-all shadow-lg"
                  title="More actions"
                >
                  <MoreVertical className="w-5 h-5 text-white" />
                </motion.button>
              </>
            )}
          </div>
        </div>

        {/* Job Title & Meta */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative z-10 text-white"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-bold tracking-widest uppercase opacity-80">Job Posting</span>
            <span>•</span>
            {getStatusBadge(job.status)}
          </div>
          <h1 className="text-3xl font-brand font-extrabold tracking-tight leading-tight mb-3 drop-shadow-md">
            {job.title}
          </h1>
          <div className="flex items-center gap-3 text-sm text-white/85 font-medium">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>Posted {formatDate(job.postedAt)}</span>
            </div>
          </div>
        </motion.div>

        {/* Decorative blur elements */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      </motion.div>

      {/* Content Container */}
      <div className="px-5 -mt-20 relative z-20 space-y-5">
        {/* Quick Stats - Glanceable */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            {
              label: 'Views',
              value: job.viewsCount || 0,
              icon: <Eye className="w-5 h-5" />,
              color: 'text-d60',
              bg: 'bg-white',
              border: 'border-d20/50',
            },
            {
              label: 'Applied',
              value: applications.length,
              icon: <Users className="w-5 h-5" />,
              color: 'text-a50',
              bg: 'bg-white',
              border: 'border-a20/50',
            },
            {
              label: 'Accepted',
              value: acceptedCount,
              icon: <CheckCircle className="w-5 h-5" />,
              color: 'text-pos',
              bg: 'bg-white',
              border: 'border-pos/40',
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + idx * 0.05 }}
              whileHover={{ scale: 1.03 }}
              className={`rounded-2xl p-4 flex flex-col items-center text-center shadow-xl border ${stat.bg} ${stat.border}`}
            >
              <div className={`mb-2 ${stat.color}`}>{stat.icon}</div>
              <p className="text-2xl font-brand font-extrabold text-i0 leading-none mb-1">
                {stat.value}
              </p>
              <p className="text-xs font-bold uppercase tracking-wide text-i2">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Action Menu Dropdown */}
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              className="overflow-hidden"
            >
              <div className="bg-white rounded-2xl p-4 shadow-xl border border-line/40 space-y-2">
                <motion.button
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onMarkAsFilled}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-pos-light/20 border border-transparent hover:border-pos/30 transition-all text-left min-h-[44px]"
                >
                  <CheckCircle className="w-5 h-5 text-pos" />
                  <span className="font-body text-sm font-bold text-i0">Mark as Filled</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onCancel}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-i5 border border-transparent hover:border-line/40 transition-all text-left min-h-[44px]"
                >
                  <X className="w-5 h-5 text-i3" />
                  <span className="font-body text-sm font-bold text-i0">Cancel Job</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onDelete}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-neg-light/20 border border-transparent hover:border-neg/30 transition-all text-left min-h-[44px]"
                >
                  <Trash2 className="w-5 h-5 text-neg" />
                  <span className="font-body text-sm font-bold text-neg">Delete Job Posting</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Job Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-white rounded-3xl p-6 shadow-xl border border-line/40 space-y-6"
        >
          {/* Budget & Duration - Primary Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Budget */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4 p-4 bg-gradient-to-br from-d5/60 to-d5/30 border border-d20/50 rounded-2xl"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-d80 to-d60 flex items-center justify-center text-white shrink-0 shadow-md">
                <span className="font-brand font-extrabold text-xl">₱</span>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-i3 mb-1">Budget</p>
                <p className="text-lg font-brand font-extrabold text-i0 leading-none">
                  {formatPHP(job.budget.min)} - {formatPHP(job.budget.max)}
                </p>
                <p className="text-sm text-i2 font-medium mt-0.5">per {job.budget.type}</p>
              </div>
            </motion.div>

            {/* Location */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4 p-4 bg-gradient-to-br from-a10/40 to-a10/20 border border-a20/40 rounded-2xl"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-a50 to-a60 flex items-center justify-center text-white shrink-0 shadow-md">
                <MapPin className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-i3 mb-1">Location</p>
                <p className="text-sm font-bold text-i0 leading-tight break-words">
                  {job.location.address || job.location.city || 'Location TBD'}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Schedule (if exists) */}
          {(job.duration || job.startDate) && (
            <motion.div
              whileHover={{ scale: 1.01 }}
              className="flex items-center gap-4 p-4 bg-gradient-to-br from-i5/60 to-i5/30 border border-line/40 rounded-2xl"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-i2 to-i3 flex items-center justify-center text-white shrink-0 shadow-md">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-i3 mb-1">Schedule</p>
                <p className="text-sm font-bold text-i0 leading-tight">
                  {job.startDate ? `Starts ${formatDate(job.startDate)}` : ''}
                  {job.duration ? ` • ${job.duration}` : ''}
                </p>
              </div>
            </motion.div>
          )}

          <hr className="border-line/40" />

          {/* Description */}
          {job.description && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-i3 mb-3">What needs to be done</h3>
              <p className="font-body text-base text-i1 leading-relaxed">
                {job.description}
              </p>
            </div>
          )}

          {/* Skills Required */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-i3 mb-3">Skills needed</h3>
            <div className="flex flex-wrap gap-2">
              {job.skillsRequired.map((skill, idx) => (
                <motion.span
                  key={skill}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + idx * 0.03 }}
                  whileHover={{ scale: 1.05 }}
                  className="inline-flex items-center px-4 py-2.5 rounded-full text-sm font-bold bg-d5 border border-d20/50 text-d60 shadow-sm min-h-[36px]"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </div>

          {/* Requirements (if any) */}
          {(job.yearsOfExperienceRequired ||
            (job.certificationsRequired && job.certificationsRequired.length > 0)) && (
            <>
              <hr className="border-line/40" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-i3 mb-3">Requirements</h3>
                <div className="space-y-3">
                  {job.yearsOfExperienceRequired && (
                    <div className="flex items-center gap-3 text-sm font-semibold text-i1">
                      <div className="w-8 h-8 rounded-lg bg-d5 flex items-center justify-center">
                        <Award className="w-4 h-4 text-d60" />
                      </div>
                      <span>{job.yearsOfExperienceRequired}+ years of experience</span>
                    </div>
                  )}

                  {job.certificationsRequired && job.certificationsRequired.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {job.certificationsRequired.map((cert, idx) => (
                        <motion.span
                          key={cert}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.35 + idx * 0.03 }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-pos-light/30 border border-pos/30 text-pos"
                        >
                          <Award className="w-4 h-4" />
                          {cert}
                        </motion.span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </motion.div>

        {/* Applicants Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-3xl p-5 shadow-xl border border-line/40"
        >
          {/* Section Header */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 bg-gradient-to-br from-d80 to-d60 rounded-2xl flex items-center justify-center text-white shadow-md">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-brand font-extrabold text-xl text-i0">
                Applicants
              </h3>
              <p className="font-body text-sm text-i2 font-semibold">
                {applications.length} total • {pendingCount} new
              </p>
            </div>
          </div>

          {/* Filter Pills - Larger, easier to tap */}
          <div className="flex gap-2 mb-5 overflow-x-auto pb-2 scrollbar-hide">
            {[
              { label: 'All', value: 'all' as const, count: applications.length },
              { label: 'Applied', value: 'pending' as const, count: pendingCount },
              { label: 'Viewed', value: 'viewed' as const, count: viewedCount },
              { label: 'Shortlisted', value: 'shortlisted' as const, count: shortlistedCount },
              { label: 'Accepted', value: 'accepted' as const, count: acceptedCount },
              {
                label: 'Declined',
                value: 'rejected' as const,
                count: applications.filter((app) => app.status === 'rejected').length,
              },
            ].map((filter, idx) => (
              <motion.button
                key={filter.value}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + idx * 0.03 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterStatus(filter.value)}
                className={`relative flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 font-body font-bold text-sm transition-all duration-200 min-h-[44px] ${
                  filterStatus === filter.value
                    ? 'bg-d60 text-white shadow-md'
                    : 'bg-i5 border border-line/50 text-i2 hover:text-i1 hover:border-line'
                }`}
              >
                <span>{filter.label}</span>
                {filter.count !== undefined && filter.count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-extrabold transition-colors ${
                      filterStatus === filter.value ? 'bg-white text-d60' : 'bg-d10 text-d60'
                    }`}
                  >
                    {filter.count}
                  </span>
                )}
              </motion.button>
            ))}
          </div>

          {/* Applicants List */}
          {filteredApplications.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <div className="w-16 h-16 rounded-2xl bg-i5 flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-i3/60" />
              </div>
              <p className="text-sm font-bold text-i3">
                {filterStatus === 'all' ? 'No applicants yet' : `No ${filterEmptyLabel} applicants`}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {filteredApplications.map((application, idx) => (
                <motion.div
                  key={application.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + idx * 0.05 }}
                  whileHover={{ scale: 1.01, boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}
                  className="p-5 bg-gradient-to-br from-i5/40 to-i5/20 hover:from-i5/60 hover:to-i5/40 border border-line/40 rounded-2xl transition-all"
                >
                  {/* Applicant Header */}
                  <div className="flex items-start gap-4 mb-4">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onViewApplicantProfile(application.freelancerId)}
                      className="w-14 h-14 rounded-full bg-white overflow-hidden flex-shrink-0 border-2 border-line/50 shadow-md transition-transform"
                    >
                      {application.freelancerPhoto ? (
                        <img
                          src={application.freelancerPhoto}
                          alt={application.freelancerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-d80 to-d60 text-white font-brand font-bold text-xl">
                          {application.freelancerName.charAt(0)}
                        </div>
                      )}
                    </motion.button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                        <button
                          onClick={() => onViewApplicantProfile(application.freelancerId)}
                          className="font-brand font-extrabold text-lg text-i0 hover:text-d60 text-left transition-colors"
                        >
                          {application.freelancerName}
                        </button>
                        {getApplicationStatusBadge(application.status)}
                      </div>
                      <p className="text-xs font-semibold text-i3">
                        Applied {formatDate(application.appliedAt)}
                        {application.viewedAt && application.status !== 'pending'
                          ? ` • Reviewed ${formatDate(application.viewedAt)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  {/* Cover Letter */}
                  {application.coverLetter && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mb-4 p-4 bg-white border border-line/40 rounded-xl"
                    >
                      <p className="text-sm font-body font-medium text-i1 italic leading-relaxed">
                        "{application.coverLetter}"
                      </p>
                    </motion.div>
                  )}

                  {/* Proposed Rate & Actions */}
                  <div className="flex items-center justify-between flex-wrap gap-4 mt-4 pt-4 border-t border-line/40">
                    <div>
                      {application.proposedRate && (
                        <div>
                          <p className="text-xs font-semibold text-i3 mb-1">Proposed rate</p>
                          <p className="font-brand font-extrabold text-d60 text-lg">
                            {formatPHP(application.proposedRate)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 w-full sm:w-auto shrink-0 justify-end">
                      {['pending', 'viewed', 'shortlisted'].includes(application.status) &&
                        job.status === 'active' &&
                        !job.hiredFreelancerId && (
                          <>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="flex items-center gap-2 px-4 py-3 text-sm font-bold border-2 border-line/50 hover:bg-i5 text-i1 rounded-xl transition-all min-h-[44px]"
                              onClick={() => onRejectApplicant(application.id)}
                            >
                              <X className="w-4 h-4" />
                              Decline
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="flex items-center gap-2 px-4 py-3 text-sm font-bold border-2 border-d20 hover:bg-d5 text-d60 rounded-xl transition-all min-h-[44px]"
                              onClick={() => onMessageApplicant(application.freelancerId)}
                            >
                              <MessageSquare className="w-4 h-4" />
                              Message
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="flex items-center gap-2 px-4 py-3 text-sm font-bold bg-d60 hover:bg-d70 text-white rounded-xl shadow-md transition-all min-h-[44px]"
                              onClick={() => onAcceptApplicant(application.id)}
                            >
                              <CheckCircle className="w-4 h-4" />
                              Accept
                            </motion.button>
                          </>
                        )}

                      {application.status === 'accepted' && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold border-2 border-d20 hover:bg-d5 text-d60 rounded-xl transition-all min-h-[44px]"
                          onClick={() => onMessageApplicant(application.freelancerId)}
                        >
                          <MessageSquare className="w-4 h-4" />
                          Send Message
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default JobDetailScreenV2;
