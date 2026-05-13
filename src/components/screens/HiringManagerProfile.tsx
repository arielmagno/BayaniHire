import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Edit2,
  MapPin,
  Star,
  Settings,
  Briefcase,
  Users,
  TrendingUp,
  Plus,
  ChevronRight,
  Building2,
  Globe,
  Calendar,
  Clock,
  MessageSquare,
  CheckCircle,
  X,
  Eye,
} from 'lucide-react';
import { UserProfile, JobPosting, PastHire } from '../../types/matching';
import { Avatar } from '../ui';
import { GrabBtn, StatsCard } from '../ui/GrabUI';
import { formatPHP } from '../../lib/utils';

interface HiringManagerProfileProps {
  profile: UserProfile;
  activeJobs?: JobPosting[];
  pastHires?: PastHire[];
  isOwnProfile?: boolean;
  onEdit?: () => void;
  onSettings?: () => void;
  onPostJob?: () => void;
  onSwitchToFreelancer?: () => void;
  onViewJob?: (jobId: string) => void;
  onMessage?: () => void;
}

export const HiringManagerProfile: React.FC<HiringManagerProfileProps> = ({
  profile,
  activeJobs = [],
  pastHires = [],
  isOwnProfile = false,
  onEdit,
  onSettings,
  onPostJob,
  onSwitchToFreelancer,
  onViewJob,
  onMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'jobs' | 'history'>('about');

  const memberSinceText = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently joined';

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24">
      {/* Hero Section */}
      <div className="relative h-[200px] bg-gradient-to-br from-a50 to-a70 overflow-hidden">
        {/* Decorative Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 border-2 border-wh rounded-full" />
          <div className="absolute bottom-8 left-8 w-24 h-24 border-2 border-wh rounded-full" />
        </div>

        {/* Settings Button */}
        {isOwnProfile && onSettings && (
          <button
            onClick={onSettings}
            className="absolute top-4 right-4 z-10 w-10 h-10 bg-wh/20 backdrop-blur-sm hover:bg-wh/30 rounded-full flex items-center justify-center transition-colors"
          >
            <Settings className="w-5 h-5 text-wh" />
          </button>
        )}

        {/* Avatar */}
        <div className="absolute bottom-[-36px] left-1/2 -translate-x-1/2 z-10">
          <div className="relative">
            <Avatar
              src={profile.photoURL}
              name={profile.name}
              size={72}
              className="border-4 border-wh shadow-[0_4px_20px_rgba(0,0,0,0.15)]"
            />

            {isOwnProfile && (
              <button className="absolute bottom-0 right-0 w-10 h-10 bg-a50 hover:bg-a60 rounded-full flex items-center justify-center shadow-md transition-colors">
                <Camera className="w-5 h-5 text-wh" />
              </button>
            )}

            {profile.verificationTier && profile.verificationTier >= 2 && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 bg-pos text-wh rounded-full text-xs font-semibold shadow-md">
                <CheckCircle className="w-3 h-3" />
                Verified
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 mt-12">
        {/* Name and Info */}
        <div className="text-center mb-4">
          <h1 className="text-2xl font-brand font-bold text-i0 mb-1">{profile.name}</h1>
          
          {profile.companyInfo?.companyName && (
            <p className="text-sm text-a60 font-medium mb-2 flex items-center justify-center gap-1">
              <Building2 className="w-4 h-4" />
              {profile.companyInfo.companyName}
            </p>
          )}
          
          <div className="flex items-center justify-center gap-1.5 text-i2 mb-1">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">{profile.location.address || profile.location.city || 'Location not set'}</span>
          </div>

          {profile.memberSince && (
            <p className="text-xs text-i3">Member since {memberSinceText}</p>
          )}
        </div>

        {/* Account Type Badge */}
        <div className="flex justify-center mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-a10 rounded-full">
            <Users className="w-4 h-4 text-a60" />
            <span className="text-sm font-semibold text-a60">Hiring Manager</span>
          </div>
        </div>

        {/* Action Buttons */}
        {isOwnProfile ? (
          <div className="space-y-3 mb-6">
            <GrabBtn
              icon={Plus}
              color="apoy"
              onClick={onPostJob}
              className="w-full"
            >
              Post a Job
            </GrabBtn>

            <button
              onClick={onEdit}
              className="w-full py-3.5 bg-wh border-2 border-a50 text-a60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-a10 transition-colors"
            >
              <Edit2 className="w-5 h-5" />
              Edit Profile
            </button>

            {onSwitchToFreelancer && (
              <button
                onClick={onSwitchToFreelancer}
                className="w-full py-3 bg-bg hover:bg-d5 text-i1 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Switch to Freelancer
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="mb-6">
            <GrabBtn
              icon={MessageSquare}
              color="apoy"
              onClick={onMessage}
              className="w-full"
            >
              Send Message
            </GrabBtn>
          </div>
        )}

        {/* Stats */}
        <StatsCard
          stats={[
            {
              label: 'Rating',
              value: (
                <div className="flex items-center gap-1 justify-center">
                  <Star className="w-5 h-5 fill-g50 text-g50" />
                  <span>{profile.ratingAsHirer?.toFixed(1) || 'N/A'}</span>
                </div>
              ),
              sublabel: 'as hirer',
            },
            {
              label: 'Jobs Posted',
              value: profile.totalJobsPosted || 0,
              sublabel: 'total',
            },
            {
              label: 'Hires',
              value: profile.totalHires || 0,
              sublabel: 'completed',
            },
          ]}
          className="mb-6"
        />

        {/* Active Jobs Count */}
        {isOwnProfile && (
          <div className="card-grab p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-i2 mb-1">Active Job Postings</p>
                <p className="text-2xl font-brand font-bold text-a60">
                  {activeJobs.filter(job => job.status === 'active').length}
                </p>
              </div>
              <Briefcase className="w-8 h-8 text-a60/30" />
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-5 border-b border-line overflow-x-auto scrollbar-hide">
          {['about', 'jobs', 'history'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`pb-3 font-semibold text-sm whitespace-nowrap transition-colors relative ${
                activeTab === tab ? 'text-a60' : 'text-i2'
              }`}
            >
              {tab === 'jobs' ? 'Active Jobs' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              {activeTab === tab && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-a60 rounded-full"
                  layoutId="hirer-tab-indicator"
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'about' && (
            <AboutTab profile={profile} isOwnProfile={isOwnProfile} onEdit={onEdit} />
          )}

          {activeTab === 'jobs' && (
            <JobsTab
              jobs={activeJobs}
              isOwnProfile={isOwnProfile}
              onViewJob={onViewJob}
              onPostJob={onPostJob}
            />
          )}

          {activeTab === 'history' && (
            <HistoryTab pastHires={pastHires} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// About Tab Component
interface AboutTabProps {
  profile: UserProfile;
  isOwnProfile: boolean;
  onEdit?: () => void;
}

const AboutTab: React.FC<AboutTabProps> = ({ profile, isOwnProfile, onEdit }) => {
  return (
    <motion.div
      key="about"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {/* Bio */}
      {profile.bio && (
        <div className="card-grab p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-brand font-semibold text-i0">About</h3>
            {isOwnProfile && onEdit && (
              <button onClick={onEdit} className="p-2 hover:bg-d5 rounded-full transition-colors">
                <Edit2 className="w-4 h-4 text-i2" />
              </button>
            )}
          </div>
          <p className="text-sm text-i1 leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {/* Company Info */}
      {profile.companyInfo && (
        <div className="card-grab p-5">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-5 h-5 text-a60" />
            <h3 className="font-brand font-semibold text-i0">Company Information</h3>
          </div>

          <div className="space-y-3">
            {profile.companyInfo.companyName && (
              <div>
                <p className="text-xs text-i2 mb-1">Company Name</p>
                <p className="text-sm text-i0 font-medium">{profile.companyInfo.companyName}</p>
              </div>
            )}

            {profile.companyInfo.industry && (
              <div>
                <p className="text-xs text-i2 mb-1">Industry</p>
                <p className="text-sm text-i0 font-medium">{profile.companyInfo.industry}</p>
              </div>
            )}

            {profile.companyInfo.companySize && (
              <div>
                <p className="text-xs text-i2 mb-1">Company Size</p>
                <p className="text-sm text-i0 font-medium">{profile.companyInfo.companySize} employees</p>
              </div>
            )}

            {profile.companyInfo.website && (
              <div>
                <p className="text-xs text-i2 mb-1">Website</p>
                <a
                  href={profile.companyInfo.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-d60 hover:text-d70 font-medium flex items-center gap-1"
                >
                  <Globe className="w-4 h-4" />
                  {profile.companyInfo.website}
                </a>
              </div>
            )}

            {profile.companyInfo.description && (
              <div>
                <p className="text-xs text-i2 mb-1">Description</p>
                <p className="text-sm text-i1 leading-relaxed">{profile.companyInfo.description}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Skills Looking For */}
      {profile.skills && profile.skills.length > 0 && (
        <div className="card-grab p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-brand font-semibold text-i0">
              Looking For
              <span className="text-xs text-i2 ml-2 font-normal">({profile.skills.length})</span>
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill, index) => (
              <span
                key={index}
                className="px-3 py-1.5 bg-a10 text-a70 rounded-full text-sm font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Jobs Tab Component
interface JobsTabProps {
  jobs: JobPosting[];
  isOwnProfile: boolean;
  onViewJob?: (jobId: string) => void;
  onPostJob?: () => void;
}

const JobsTab: React.FC<JobsTabProps> = ({ jobs, isOwnProfile, onViewJob, onPostJob }) => {
  const activeJobs = jobs.filter(job => job.status === 'active');

  return (
    <motion.div
      key="jobs"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {isOwnProfile && onPostJob && (
        <button
          onClick={onPostJob}
          className="w-full py-4 border-2 border-dashed border-a60 rounded-xl flex items-center justify-center gap-2 text-a60 font-semibold hover:bg-a10 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Post New Job
        </button>
      )}

      {activeJobs.length > 0 ? (
        activeJobs.map((job) => (
          <div key={job.id} className="card-grab p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="font-brand font-semibold text-i0 mb-1">{job.title}</h3>
                <div className="flex items-center gap-2 text-xs text-i2">
                  <MapPin className="w-3 h-3" />
                  <span>{job.location.city || job.location.address}</span>
                </div>
              </div>
              <span className="text-lg font-brand font-bold text-a60">
                {formatPHP(job.budget.min)}-{formatPHP(job.budget.max)}
              </span>
            </div>

            <p className="text-sm text-i1 line-clamp-2 mb-3">{job.description}</p>

            {/* Skills */}
            <div className="flex flex-wrap gap-2 mb-3">
              {job.skillsRequired.slice(0, 3).map((skill, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-d5 text-d70 rounded text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
              {job.skillsRequired.length > 3 && (
                <span className="px-2 py-1 bg-d5 text-d70 rounded text-xs font-medium">
                  +{job.skillsRequired.length - 3} more
                </span>
              )}
            </div>

            {/* Metadata */}
            <div className="flex items-center gap-4 text-xs text-i3 mb-3">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Posted {new Date(job.postedAt).toLocaleDateString()}
              </span>
              {job.applicantsCount !== undefined && (
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {job.applicantsCount} applicants
                </span>
              )}
              {job.viewsCount !== undefined && (
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  {job.viewsCount} views
                </span>
              )}
            </div>

            {onViewJob && (
              <button
                onClick={() => onViewJob(job.id)}
                className="w-full py-2.5 bg-a10 hover:bg-a20 text-a60 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
              >
                View Details
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ))
      ) : (
        <div className="card-grab p-8 text-center">
          <Briefcase className="w-16 h-16 text-i3 mx-auto mb-4" />
          <p className="text-i2 mb-2">No active jobs</p>
          {isOwnProfile && onPostJob && (
            <>
              <p className="text-sm text-i3 mb-4">Post your first job to find skilled freelancers</p>
              <GrabBtn icon={Plus} color="apoy" onClick={onPostJob}>
                Post a Job
              </GrabBtn>
            </>
          )}
        </div>
      )}
    </motion.div>
  );
};

// History Tab Component
interface HistoryTabProps {
  pastHires: PastHire[];
}

const HistoryTab: React.FC<HistoryTabProps> = ({ pastHires }) => {
  return (
    <motion.div
      key="history"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {pastHires.length > 0 ? (
        pastHires.map((hire) => (
          <div key={hire.id} className="card-grab p-5">
            <div className="flex items-start gap-3 mb-3">
              <Avatar
                src={hire.freelancerPhoto}
                name={hire.freelancerName}
                size={48}
              />
              <div className="flex-1">
                <h3 className="font-brand font-semibold text-i0 mb-1">{hire.freelancerName}</h3>
                <p className="text-sm text-i2 mb-2">{hire.jobTitle}</p>
                
                <div className="flex items-center gap-3 text-xs text-i3">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(hire.startDate).toLocaleDateString()} - {new Date(hire.endDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <span className="text-sm font-semibold text-pos">{formatPHP(hire.amountPaid)}</span>
            </div>

            {/* Rating from Freelancer */}
            {hire.ratingFromFreelancer && (
              <div className="mb-3">
                <p className="text-xs text-i2 mb-1">Rating from freelancer:</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= hire.ratingFromFreelancer! ? 'fill-g50 text-g50' : 'text-i4'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Review from Freelancer */}
            {hire.reviewFromFreelancer && (
              <div className="p-3 bg-d5 rounded-lg mb-3">
                <p className="text-sm text-i1 italic">"{hire.reviewFromFreelancer}"</p>
              </div>
            )}

            {/* Your Rating */}
            {hire.ratingFromHirer && (
              <div>
                <p className="text-xs text-i2 mb-1">Your rating:</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= hire.ratingFromHirer! ? 'fill-g50 text-g50' : 'text-i4'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {hire.status === 'cancelled' && (
              <div className="mt-3 px-3 py-1.5 bg-neg/10 text-neg rounded-lg text-xs font-semibold inline-flex items-center gap-1">
                <X className="w-3 h-3" />
                Cancelled
              </div>
            )}
          </div>
        ))
      ) : (
        <div className="card-grab p-8 text-center">
          <Clock className="w-16 h-16 text-i3 mx-auto mb-4" />
          <p className="text-i2 mb-2">No hiring history yet</p>
          <p className="text-sm text-i3">Your completed hires will appear here</p>
        </div>
      )}
    </motion.div>
  );
};
