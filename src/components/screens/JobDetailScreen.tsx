import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  CheckCircle,
  Clock,
  Edit2,
  Eye,
  MapPin,
  MessageSquare,
  MoreVertical,
  Trash2,
  TrendingUp,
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
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'accepted' | 'rejected'>(
    'all',
  );

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === 'all') return true;
    return app.status === filterStatus;
  });

  const pendingCount = applications.filter((app) => app.status === 'pending').length;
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
            Pending
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="success" size="sm">
            Accepted
          </Badge>
        );
      case 'rejected':
        return <Badge size="sm">Rejected</Badge>;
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

  return (
    <div className="min-h-screen bg-bg pb-32">
      {/* Header with Gradient */}
      <div className="sticky top-0 z-10 bg-gradient-to-br from-d60 via-d50 to-d60 shadow-xl">
        <div className="px-5 py-5">
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <h1 className="text-2xl font-brand font-extrabold text-white flex-1">📄 Job Details</h1>
            {job.status === 'active' && (
              <button
                onClick={() => setShowActions(!showActions)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
              >
                <MoreVertical className="w-5 h-5 text-white" />
              </button>
            )}
          </div>

          {/* Actions Menu */}
          <AnimatePresence>
            {showActions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="space-y-2 bg-white/10 p-2 rounded-xl">
                  <button
                    onClick={onEdit}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/20 transition-colors text-left"
                  >
                    <Edit2 className="w-5 h-5 text-white" />
                    <span className="font-body text-sm font-semibold text-white">Edit Job</span>
                  </button>
                  <button
                    onClick={onMarkAsFilled}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/20 transition-colors text-left"
                  >
                    <CheckCircle className="w-5 h-5 text-white" />
                    <span className="font-body text-sm font-semibold text-white">
                      Mark as Filled
                    </span>
                  </button>
                  <button
                    onClick={onCancel}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/20 transition-colors text-left"
                  >
                    <X className="w-5 h-5 text-white" />
                    <span className="font-body text-sm font-semibold text-white">Cancel Job</span>
                  </button>
                  <button
                    onClick={onDelete}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-neg/20 transition-colors text-left"
                  >
                    <Trash2 className="w-5 h-5 text-white" />
                    <span className="font-body text-sm font-semibold text-white">Delete Job</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-5 space-y-4">
        {/* Job Info Card with vibrant design */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 shadow-lg border-2 border-d60/20"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1 pr-3">
              <h2 className="text-2xl font-brand font-extrabold text-i0 mb-2 flex items-center gap-2">
                {job.title}
                {job.status === 'active' && <TrendingUp className="w-6 h-6 text-pos" />}
              </h2>
            </div>
            {getStatusBadge(job.status)}
          </div>

          {job.description && (
            <p className="font-body text-base text-i1 mb-5 leading-relaxed bg-d5 p-4 rounded-xl">
              {job.description}
            </p>
          )}

          {/* Skills */}
          <div className="flex flex-wrap gap-2 mb-4">
            {job.skillsRequired.map((skill) => (
              <Badge key={skill} variant="secondary" size="md">
                {skill}
              </Badge>
            ))}
          </div>

          {/* Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-i2">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span>{job.location.address || job.location.city || 'Location TBD'}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-i2">
              <Briefcase className="w-4 h-4 flex-shrink-0" />
              <span className="font-semibold text-d60">
                {formatPHP(job.budget.min)} - {formatPHP(job.budget.max)}
              </span>
              <span className="text-i3">/ {job.budget.type}</span>
            </div>

            {job.duration && (
              <div className="flex items-center gap-2 text-sm text-i2">
                <Clock className="w-4 h-4 flex-shrink-0" />
                <span>{job.duration}</span>
              </div>
            )}

            {job.startDate && (
              <div className="flex items-center gap-2 text-sm text-i2">
                <Calendar className="w-4 h-4 flex-shrink-0" />
                <span>Starts {formatDate(job.startDate)}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-i3">
              <Calendar className="w-4 h-4 flex-shrink-0" />
              <span>Posted {formatDate(job.postedAt)}</span>
            </div>
          </div>

          {/* Optional Requirements */}
          {(job.yearsOfExperienceRequired ||
            (job.certificationsRequired && job.certificationsRequired.length > 0)) && (
            <div className="mt-4 pt-4 border-t border-i4">
              <h3 className="text-sm font-semibold text-i0 mb-3">Requirements</h3>

              {job.yearsOfExperienceRequired && (
                <div className="flex items-center gap-2 text-sm text-i2 mb-2">
                  <Award className="w-4 h-4 flex-shrink-0" />
                  <span>{job.yearsOfExperienceRequired}+ years of experience</span>
                </div>
              )}

              {job.certificationsRequired && job.certificationsRequired.length > 0 && (
                <div>
                  <p className="text-sm text-i2 mb-2">Certifications:</p>
                  <div className="flex flex-wrap gap-2">
                    {job.certificationsRequired.map((cert) => (
                      <Badge key={cert} size="sm" variant="secondary">
                        <Award className="w-3 h-3 mr-1" />
                        {cert}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Stats with modern gradient cards */}
        <div className="grid grid-cols-3 gap-3">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-d10 to-d5 rounded-2xl p-4 shadow-md border border-d60/20"
          >
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 bg-d60 rounded-xl flex items-center justify-center mb-2">
                <Eye className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-brand font-extrabold text-d60">{job.viewsCount || 0}</p>
              <p className="text-xs font-body font-semibold text-i2">Views</p>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
            className="bg-gradient-to-br from-a10 to-a10/50 rounded-2xl p-4 shadow-md border border-a50/20"
          >
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 bg-a50 rounded-xl flex items-center justify-center mb-2">
                <Users className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-brand font-extrabold text-a50">{applications.length}</p>
              <p className="text-xs font-body font-semibold text-i2">Applicants</p>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-pos-bg to-pos-bg/50 rounded-2xl p-4 shadow-md border border-pos/20"
          >
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 bg-pos rounded-xl flex items-center justify-center mb-2">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-brand font-extrabold text-pos">{acceptedCount}</p>
              <p className="text-xs font-body font-semibold text-i2">Accepted</p>
            </div>
          </motion.div>
        </div>

        {/* Applicants Section with vibrant header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-white rounded-2xl p-5 shadow-lg border-2 border-line"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-d60 to-d50 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-brand font-extrabold text-xl text-i0 flex items-center gap-2">
                Mga Applicants 👥
              </h3>
              <p className="font-body text-sm text-i2">
                {applications.length} nag-apply • {pendingCount} pending
              </p>
            </div>
          </div>

          {/* Filter */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            {[
              { label: 'All', value: 'all' as const, count: applications.length },
              { label: 'Pending', value: 'pending' as const, count: pendingCount },
              { label: 'Accepted', value: 'accepted' as const, count: acceptedCount },
              { label: 'Rejected', value: 'rejected' as const },
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => setFilterStatus(filter.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  filterStatus === filter.value ? 'bg-d60 text-wh' : 'bg-i5 text-i2 hover:bg-i4'
                }`}
              >
                {filter.label}
                {filter.count !== undefined && filter.count > 0 && ` (${filter.count})`}
              </button>
            ))}
          </div>

          {/* Applicants List */}
          {filteredApplications.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-i3 mx-auto mb-2" />
              <p className="text-sm text-i2">
                {filterStatus === 'all' ? 'No applicants yet' : `No ${filterStatus} applicants`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApplications.map((application) => (
                <div
                  key={application.id}
                  className="p-4 border border-i4 rounded-xl hover:bg-i5 transition-colors"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <button
                      onClick={() => onViewApplicantProfile(application.freelancerId)}
                      className="w-12 h-12 rounded-full bg-i5 overflow-hidden flex-shrink-0"
                    >
                      {application.freelancerPhoto ? (
                        <img
                          src={application.freelancerPhoto}
                          alt={application.freelancerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-i2 font-semibold">
                          {application.freelancerName.charAt(0)}
                        </div>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <button
                        onClick={() => onViewApplicantProfile(application.freelancerId)}
                        className="font-semibold text-i0 hover:text-d60 mb-1 text-left"
                      >
                        {application.freelancerName}
                      </button>
                      <p className="text-xs text-i3 mb-2">
                        Applied {formatDate(application.appliedAt)}
                      </p>
                      {getApplicationStatusBadge(application.status)}
                    </div>
                  </div>

                  {application.coverLetter && (
                    <div className="mb-3 p-3 bg-i5 rounded-lg">
                      <p className="text-sm text-i1 italic">"{application.coverLetter}"</p>
                    </div>
                  )}

                  {application.proposedRate && (
                    <p className="text-sm text-i2 mb-3">
                      Proposed rate:{' '}
                      <span className="font-semibold text-d60">
                        {formatPHP(application.proposedRate)}
                      </span>
                    </p>
                  )}

                  {application.status === 'pending' &&
                    job.status === 'active' &&
                    !job.hiredFreelancerId && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => onRejectApplicant(application.id)}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => onMessageApplicant(application.freelancerId)}
                      >
                        <MessageSquare className="w-4 h-4 mr-1" />
                        Message
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-d60 hover:bg-d70 text-wh"
                        onClick={() => onAcceptApplicant(application.id)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Accept
                      </Button>
                    </div>
                  )}

                  {application.status === 'accepted' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => onMessageApplicant(application.freelancerId)}
                    >
                      <MessageSquare className="w-4 h-4 mr-1" />
                      Send Message
                    </Button>
                  )}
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
