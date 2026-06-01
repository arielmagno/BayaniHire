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

export const JobDetailScreen: React.FC<JobDetailScreenProps> = ({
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
      {/* Cover Header & Title Banner */}
      <div className="relative bg-gradient-to-br from-d80 via-d60 to-d50 pt-6 pb-24 px-5">
        {/* Floating Back and Actions buttons */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 backdrop-blur-md hover:bg-white/25 border border-white/20 transition-all shadow-sm"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          
          <div className="flex items-center gap-2">
            {job.status === 'active' && (
              <>
                <button
                  onClick={onEdit}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 backdrop-blur-md hover:bg-white/25 border border-white/20 transition-all shadow-sm"
                  title="Edit Job"
                >
                  <Edit2 className="w-4 h-4 text-white" />
                </button>
                <button
                  onClick={() => setShowActions(!showActions)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 backdrop-blur-md hover:bg-white/25 border border-white/20 transition-all shadow-sm"
                  title="More actions"
                >
                  <MoreVertical className="w-5 h-5 text-white" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Brand Banner Content */}
        <div className="relative z-10 text-white mt-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold tracking-widest uppercase opacity-75">Job Posting</span>
            <span>•</span>
            {getStatusBadge(job.status)}
          </div>
          <h1 className="text-3xl font-brand font-extrabold tracking-tight leading-tight mb-2 drop-shadow-sm">
            {job.title}
          </h1>
          <p className="text-xs text-white/75 font-body">
            Posted on {formatDate(job.postedAt)}
          </p>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-12 w-32 h-32 bg-white/5 rounded-full blur-xl pointer-events-none" />
      </div>

      {/* Content Container */}
      <div className="px-5 -mt-16 relative z-20 space-y-6">
        {/* Job Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-6 shadow-xl border border-line/45"
        >
          {/* Action Menu dropdown */}
          <AnimatePresence>
            {showActions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-4 border-b border-line/40 pb-4"
              >
                <div className="grid grid-cols-2 gap-2 bg-[#F6F8F8] p-2 rounded-2xl border border-line/40">
                  <button
                    onClick={onMarkAsFilled}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-wh border border-transparent hover:border-line/40 transition-colors text-left"
                  >
                    <CheckCircle className="w-4 h-4 text-pos" />
                    <span className="font-body text-xs font-semibold text-i1">Mark as Filled</span>
                  </button>
                  <button
                    onClick={onCancel}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-wh border border-transparent hover:border-line/40 transition-colors text-left"
                  >
                    <X className="w-4 h-4 text-i3" />
                    <span className="font-body text-xs font-semibold text-i1">Cancel Job</span>
                  </button>
                  <button
                    onClick={onDelete}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-neg/10 border border-transparent hover:border-neg/20 transition-colors text-left col-span-2"
                  >
                    <Trash2 className="w-4 h-4 text-neg" />
                    <span className="font-body text-xs font-bold text-neg">Delete Job Posting</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Job Description */}
          {job.description && (
            <div className="mb-6">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-i3 mb-2">Job Description</h3>
              <p className="font-body text-sm text-i1 leading-relaxed bg-[#F8FAFA] border border-line/30 p-4 rounded-2xl">
                {job.description}
              </p>
            </div>
          )}

          {/* Skills Required */}
          <div className="mb-6">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-i3 mb-2">Skills Needed</h3>
            <div className="flex flex-wrap gap-1.5">
              {job.skillsRequired.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-d5 border border-d20/40 text-d60 shadow-sm"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <hr className="border-line/45 my-5" />

          {/* Structured Details Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column: Budget & Duration */}
            <div className="space-y-4">
              {/* Compensation Panel */}
              <div className="flex items-center gap-3 p-3.5 bg-[#F6F8F8] border border-line/30 rounded-2xl">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-d80 to-d60 flex items-center justify-center text-white shrink-0">
                  <span className="font-brand font-extrabold text-lg">₱</span>
                </div>
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-i3">Budget / Offer</h4>
                  <p className="text-sm font-brand font-extrabold text-i0">
                    {formatPHP(job.budget.min)} - {formatPHP(job.budget.max)}
                    <span className="text-xs text-i2 font-normal lowercase ml-1">/ {job.budget.type}</span>
                  </p>
                </div>
              </div>

              {/* Timing Panel */}
              {(job.duration || job.startDate) && (
                <div className="flex items-center gap-3 p-3.5 bg-[#F6F8F8] border border-line/30 rounded-2xl">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-a50 to-a60 flex items-center justify-center text-white shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-i3">Schedule & Duration</h4>
                    <p className="text-xs font-semibold text-i1 leading-snug">
                      {job.startDate ? `Starts: ${formatDate(job.startDate)}` : ''}
                      {job.duration ? ` • ${job.duration}` : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Location Panel */}
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 bg-[#F6F8F8] border border-line/30 rounded-2xl h-full">
                <div className="w-10 h-10 rounded-xl bg-[#e0f2fe] border border-[#bae6fd] flex items-center justify-center text-[#0284c7] shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-i3">Meet-up & Location</h4>
                  <p className="text-xs font-semibold text-i1 mt-0.5 leading-snug break-words">
                    {job.location.address || job.location.city || 'Location TBD'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Requirements */}
          {(job.yearsOfExperienceRequired ||
            (job.certificationsRequired && job.certificationsRequired.length > 0)) && (
            <div className="mt-5 pt-5 border-t border-line/45">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-i3 mb-3">Requirements</h3>
              <div className="space-y-2">
                {job.yearsOfExperienceRequired && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-i1">
                    <Award className="w-4 h-4 text-d60 shrink-0" />
                    <span>Requires {job.yearsOfExperienceRequired}+ years of experience</span>
                  </div>
                )}

                {job.certificationsRequired && job.certificationsRequired.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {job.certificationsRequired.map((cert) => (
                      <span
                        key={cert}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#f0fdf4] border border-[#dcfce7] text-[#16a34a]"
                      >
                        <Award className="w-3 h-3 text-[#16a34a]" />
                        {cert}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>

        {/* Glassmorphic Stats Widgets */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              label: 'Views',
              value: job.viewsCount || 0,
              icon: <Eye className="w-5 h-5 text-d60" />,
              bg: 'bg-d5/40 border border-d20/35',
            },
            {
              label: 'Applicants',
              value: applications.length,
              icon: <Users className="w-5 h-5 text-a50" />,
              bg: 'bg-d5 border border-d20/35',
            },
            {
              label: 'Accepted',
              value: acceptedCount,
              icon: <CheckCircle className="w-5 h-5 text-pos" />,
              bg: 'bg-pos-bg/40 border border-pos/25',
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.05 * idx }}
              className={`rounded-2xl p-4 flex flex-col items-center justify-center text-center shadow-[0_4px_12px_rgba(0,0,0,0.03)] backdrop-blur-md ${stat.bg}`}
            >
              <div className="mb-2 p-1.5 rounded-xl bg-white shadow-sm border border-line/20 flex items-center justify-center">
                {stat.icon}
              </div>
              <p className="text-2xl font-brand font-extrabold text-i0 leading-none mb-1">
                {stat.value}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-i3">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Applicants Section */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-3xl p-5 shadow-xl border border-line/45"
        >
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-12 h-12 bg-gradient-to-br from-d80 to-d60 rounded-2xl flex items-center justify-center text-white shadow-sm border border-white/20">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-brand font-extrabold text-lg text-i0 flex items-center gap-1.5">
                Applicants 👥
              </h3>
              <p className="font-body text-xs text-i2 font-semibold">
                {applications.length} total • {pendingCount} new to review
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1.5 scrollbar-hide border-b border-line/35">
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
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => setFilterStatus(filter.value)}
                className={`relative flex min-h-[30px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1 font-body font-semibold text-[11px] transition-all duration-200 ${
                  filterStatus === filter.value
                    ? 'bg-d60 text-white font-bold'
                    : 'bg-[#F6F8F8] border border-line/45 text-i2 hover:text-i1'
                }`}
              >
                <span>{filter.label}</span>
                {filter.count !== undefined && filter.count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold transition-colors duration-200 ${
                    filterStatus === filter.value
                      ? 'bg-white text-d60'
                      : 'bg-d10 text-d60'
                  }`}>
                    {filter.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Applicants List */}
          {filteredApplications.length === 0 ? (
            <div className="text-center py-10">
              <Users className="w-10 h-10 text-i3/60 mx-auto mb-3" />
              <p className="text-xs font-semibold text-i3">
                {filterStatus === 'all' ? 'No applicants yet' : `No ${filterEmptyLabel} applicants`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApplications.map((application) => (
                <div
                  key={application.id}
                  className="p-4 bg-[#F8FAFA] hover:bg-[#F3F5F5] border border-line/30 rounded-2xl transition-all"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <button
                      onClick={() => onViewApplicantProfile(application.freelancerId)}
                      className="w-12 h-12 rounded-full bg-white overflow-hidden flex-shrink-0 border border-line/40 shadow-sm transition-transform hover:scale-105"
                    >
                      {application.freelancerPhoto ? (
                        <img
                          src={application.freelancerPhoto}
                          alt={application.freelancerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-d80 to-d60 text-white font-brand font-bold text-lg">
                          {application.freelancerName.charAt(0)}
                        </div>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <button
                          onClick={() => onViewApplicantProfile(application.freelancerId)}
                          className="font-brand font-bold text-base text-i0 hover:text-d60 text-left transition-colors font-semibold"
                        >
                          {application.freelancerName}
                        </button>
                        {getApplicationStatusBadge(application.status)}
                      </div>
                      <p className="text-[10px] font-semibold text-i3">
                        Applied {formatDate(application.appliedAt)}
                        {application.viewedAt && application.status !== 'pending'
                          ? ` • Reviewed ${formatDate(application.viewedAt)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  {application.coverLetter && (
                    <div className="mb-4 p-3 bg-white border border-line/25 rounded-xl">
                      <p className="text-xs font-body font-medium text-i1 italic leading-relaxed">
                        "{application.coverLetter}"
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between flex-wrap gap-3 mt-3 pt-3 border-t border-line/30">
                    <div>
                      {application.proposedRate && (
                        <p className="text-xs font-semibold text-i2">
                          Proposed rate:{' '}
                          <span className="font-brand font-extrabold text-d60 text-sm">
                            {formatPHP(application.proposedRate)}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex gap-1.5 w-full sm:w-auto shrink-0 justify-end">
                      {['pending', 'viewed', 'shortlisted'].includes(application.status) &&
                        job.status === 'active' &&
                        !job.hiredFreelancerId && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs font-semibold border-line/50 hover:bg-i5 rounded-xl h-9 px-3"
                            onClick={() => onRejectApplicant(application.id)}
                          >
                            <X className="w-3.5 h-3.5 mr-1 text-i3" />
                            Decline
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs font-semibold border-d20 hover:bg-d5 text-d60 rounded-xl h-9 px-3"
                            onClick={() => onMessageApplicant(application.freelancerId)}
                          >
                            <MessageSquare className="w-3.5 h-3.5 mr-1" />
                            Message
                          </Button>
                          <Button
                            size="sm"
                            className="text-xs font-bold bg-d60 hover:bg-d70 text-white rounded-xl h-9 px-3.5 shadow-sm shadow-d60/20"
                            onClick={() => onAcceptApplicant(application.id)}
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1" />
                            Accept
                          </Button>
                        </>
                      )}

                      {application.status === 'accepted' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs font-semibold border-d20 hover:bg-d5 text-d60 rounded-xl h-9 px-4"
                          onClick={() => onMessageApplicant(application.freelancerId)}
                        >
                          <MessageSquare className="w-3.5 h-3.5 mr-1" />
                          Send Message
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default JobDetailScreen;
