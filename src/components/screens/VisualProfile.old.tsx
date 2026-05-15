/**
 * VisualProfile Component (Phase 4 Enhancement - Redesigned)
 *
 * Graphics-first profile with minimal text
 * Separate views for Worker vs Employer modes
 * Worker: Categorized portfolio by skills
 * Employer: Job history with details and reviews
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle,
  ChevronRight,
  Clock,
  Copy,
  Edit2,
  Eye,
  FileText,
  Gift,
  Languages,
  MapPin,
  MessageSquare,
  Plus,
  Settings,
  Share2,
  Star,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import { copyReferralCode, shareReferralCode } from '../../lib/referralUtils';
import { formatPHP } from '../../lib/utils';
import { JobPosting, PortfolioItem, UserProfile } from '../../types/matching';
import { GrabBtn } from '../ui/GrabUI';

interface VisualProfileProps {
  profile: UserProfile;
  currentRole: 'freelancer' | 'employer';
  activeJobs?: JobPosting[];
  pastJobs?: JobPosting[];
  isOwnProfile?: boolean;
  onEdit?: () => void;
  onSettings?: () => void;
  onManageAvailability?: () => void;
  onAddPortfolio?: () => void;
  onSwitchRole?: (role: 'freelancer' | 'employer') => void;
  onPostJob?: () => void;
  onViewAllJobs?: () => void;
  onViewJobDetail?: (jobId: string) => void;
  onMessage?: () => void;
  onBook?: () => void;
  onViewEarnings?: () => void;
}

export const VisualProfile: React.FC<VisualProfileProps> = ({
  profile,
  currentRole,
  activeJobs = [],
  pastJobs = [],
  isOwnProfile = false,
  onEdit,
  onSettings,
  onManageAvailability,
  onAddPortfolio,
  onSwitchRole,
  onPostJob,
  onViewAllJobs,
  onViewJobDetail,
  onMessage,
  onBook,
  onViewEarnings,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio' | 'reviews' | 'jobs'>(
    'about',
  );
  const [showCopied, setShowCopied] = useState(false);
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  const isFreelancer = currentRole === 'freelancer';
  const memberSinceText = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently';

  // Profile completion calculation
  const calculateCompletion = (): number => {
    let score = 0;
    if (profile.photoURL) score += 20;
    if (profile.bio && profile.bio.length > 50) score += 20;
    if (profile.hourlyRate) score += 15;
    if (profile.portfolioItems && profile.portfolioItems.length > 0) score += 25;
    if (profile.verificationTier && profile.verificationTier >= 2) score += 20;
    return score;
  };

  const completion = calculateCompletion();

  const handleCopyReferral = async () => {
    if (!profile.referralCode) return;
    await copyReferralCode(profile.referralCode);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  // Group portfolio by skill category
  const categorizedPortfolio = React.useMemo(() => {
    if (!profile.portfolioItems) return {};
    const grouped: Record<string, PortfolioItem[]> = {};
    
    profile.portfolioItems.forEach((item) => {
      const category = (item as any).category || 'Other Work';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(item);
    });
    
    return grouped;
  }, [profile.portfolioItems]);

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24">
      {/* 🎨 Hero Banner - Dagat gradient */}
      <div className="relative h-[200px] bg-gradient-to-br from-d80 to-d60 overflow-hidden">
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

        {/* Profile Photo - Centered below hero */}
        <div className="absolute bottom-[-36px] left-1/2 -translate-x-1/2 z-10">
          <div className="relative">
            <div className="w-[72px] h-[72px] rounded-full border-4 border-wh shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden bg-d20">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-d60 to-d80 text-wh font-brand font-bold text-2xl">
                  {profile.name.charAt(0)}
                </div>
              )}
            </div>

            {isOwnProfile && (
              <button
                onClick={() => alert('Change photo - Coming soon!')}
                className="absolute bottom-0 right-0 w-10 h-10 bg-d60 hover:bg-d70 rounded-full flex items-center justify-center shadow-md transition-colors"
              >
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
        {/* Name and Info - Centered */}
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-brand font-bold text-i0">{profile.name}</h1>
            {profile.age && (
              <span className="text-2xl font-brand font-bold text-i1">, {profile.age}</span>
            )}
            {isOwnProfile && onEdit && (
              <button
                onClick={onEdit}
                className="w-8 h-8 rounded-full bg-d10 hover:bg-d20 flex items-center justify-center transition-colors"
              >
                <Edit2 className="w-4 h-4 text-d60" />
              </button>
            )}
          </div>

          {profile.tagline && (
            <p className="text-sm text-d60 font-medium mb-2">{profile.tagline}</p>
          )}

          <div className="flex items-center justify-center gap-1.5 text-i2 mb-1">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">
              {profile.location?.address || profile.location?.city || 'Location not set'}
            </span>
          </div>

          {profile.memberSince && (
            <p className="text-xs text-i3">Member since {memberSinceText}</p>
          )}
        </div>

        {/* Role Switcher */}
        {isOwnProfile && onSwitchRole && (
          <div className="flex gap-2 mb-6 p-1 bg-bg border border-line rounded-xl">
            <button
              onClick={() => onSwitchRole('freelancer')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                isFreelancer ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              Manggagawa
            </button>
            <button
              onClick={() => onSwitchRole('employer')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                !isFreelancer ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
              }`}
            >
              <Users className="w-4 h-4" />
              Employer
            </button>
          </div>
        )}

        {/* Profile Completion */}
        {isOwnProfile && completion < 100 && isFreelancer && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-d5 border border-d30 rounded-lg p-4 mb-6"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-i0">Profile Completion</span>
              <span className="text-d60 font-bold">{completion}%</span>
            </div>

            <div className="w-full h-3 bg-white rounded-full overflow-hidden mb-3">
              <motion.div
                className="h-full bg-d60"
                initial={{ width: 0 }}
                animate={{ width: `${completion}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>

            <div className="space-y-2">
              {!profile.photoURL && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle className="h-4 w-4 text-i3" />
                  <span>Add photo → +20%</span>
                </div>
              )}
              {(!profile.portfolioItems || profile.portfolioItems.length === 0) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle className="h-4 w-4 text-i3" />
                  <span>Add portfolio → +25%</span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Referral Card */}
        {isOwnProfile && profile.referralCode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-g50 to-g60 rounded-2xl p-5 mb-6 shadow-xl relative overflow-hidden"
          >
            {/* Decorative Pattern */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-wh/10 rounded-full -mr-16 -mt-16" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-wh/10 rounded-full -ml-12 -mb-12" />

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Gift className="w-6 h-6 text-wh" />
                <span className="font-brand font-bold text-lg text-wh">Invite & Earn</span>
              </div>

              {/* Referral Code */}
              <button
                onClick={handleCopyReferral}
                className="w-full bg-wh/20 backdrop-blur-sm border-2 border-wh/40 rounded-xl p-4 mb-3 hover:bg-wh/30 transition-all active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-wh tracking-wider">
                    {profile.referralCode}
                  </span>
                  <Copy className={`w-5 h-5 ${showCopied ? 'text-pos' : 'text-wh'}`} />
                </div>
              </button>

              {showCopied && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-sm text-wh font-semibold mb-2"
                >
                  ✓ Copied!
                </motion.div>
              )}

              {/* Share Buttons */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <button
                  onClick={() => shareReferralCode(profile.referralCode!, 'viber')}
                  className="bg-[#7360F2] hover:bg-[#5d4ec4] text-wh rounded-xl py-3 font-semibold text-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" />
                  Viber
                </button>
                <button
                  onClick={() => shareReferralCode(profile.referralCode!, 'facebook')}
                  className="bg-[#1877F2] hover:bg-[#0c5bbe] text-wh rounded-xl py-3 font-semibold text-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" />
                  FB
                </button>
                <button
                  onClick={() => shareReferralCode(profile.referralCode!, 'whatsapp')}
                  className="bg-[#25D366] hover:bg-[#1ea952] text-wh rounded-xl py-3 font-semibold text-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" />
                  WA
                </button>
              </div>

              {/* Reward Amount */}
              <div className="text-center">
                <div className="text-3xl font-brand font-bold text-wh mb-1">₱20</div>
                <div className="text-sm text-wh/90">per friend signup</div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Action Buttons */}
        {!isOwnProfile ? (
          <div className="flex gap-3 mb-6">
            <button
              onClick={onMessage}
              className="flex-1 py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
            >
              <MessageSquare className="w-5 h-5" />
              Message
            </button>
            {isFreelancer && (
              <GrabBtn label="Book Now" icon={Briefcase} color="#12A898" onClick={onBook} className="flex-1" />
            )}
          </div>
        ) : (
          <div className="space-y-3 mb-6">
            {isFreelancer ? (
              <>
                <button
                  onClick={onManageAvailability}
                  className="w-full py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
                >
                  <Calendar className="w-5 h-5" />
                  Manage Availability
                </button>

                {onViewEarnings && (
                  <button
                    onClick={onViewEarnings}
                    className="w-full py-3 bg-bg hover:bg-d5 text-i1 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <TrendingUp className="w-4 h-4" />
                    View Earnings
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <>
                <GrabBtn label="Post a Job" icon={Plus} color="#6366F1" onClick={onPostJob} className="w-full" />

                {onViewAllJobs && activeJobs.length > 0 && (
                  <button
                    onClick={onViewAllJobs}
                    className="w-full py-3 bg-bg hover:bg-d5 text-i1 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Briefcase className="w-4 h-4" />
                    View Active Jobs ({activeJobs.length})
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* Availability Status (Freelancer only) */}
        {isFreelancer && profile.availabilityCalendar && (
          <div
            className={`mb-4 p-4 rounded-xl border-2 ${
              profile.availabilityCalendar.availableNow
                ? 'bg-pos/10 border-pos'
                : 'bg-i4/20 border-i4'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  profile.availabilityCalendar.availableNow ? 'bg-pos animate-pulse' : 'bg-i4'
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  profile.availabilityCalendar.availableNow ? 'text-pos' : 'text-i2'
                }`}
              >
                {profile.availabilityCalendar.availableNow
                  ? 'Available Now'
                  : 'Currently Unavailable'}
              </span>
            </div>
          </div>
        )}

        {/* Stats - Visual Cards */}
        {isFreelancer ? (
          <>
            <div className="grid grid-cols-3 gap-3 mb-6">
              {/* Rating */}
              <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-4 h-4 fill-g50 text-g50" />
                  <span className="text-xl font-brand font-bold text-i0">
                    {profile.rating?.toFixed(1) || 'N/A'}
                  </span>
                </div>
                <div className="text-xs text-i3">Rating</div>
                <div className="text-xs text-i2">{profile.reviewCount || 0} reviews</div>
              </div>

              {/* Completion */}
              <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <CheckCircle className="w-4 h-4 text-pos" />
                  <span className="text-xl font-brand font-bold text-i0">
                    {profile.completionRate || 0}%
                  </span>
                </div>
                <div className="text-xs text-i3">Completion</div>
                <div className="text-xs text-i2">success rate</div>
              </div>

              {/* Response */}
              <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Clock className="w-4 h-4 text-d60" />
                  <span className="text-xl font-brand font-bold text-i0">
                    {profile.responseTime ? `${profile.responseTime}h` : 'N/A'}
                  </span>
                </div>
                <div className="text-xs text-i3">Response</div>
                <div className="text-xs text-i2">avg time</div>
              </div>
            </div>

            {/* Hourly Rate - Big Visual Card */}
            {profile.hourlyRate && (
              <div className="bg-wh rounded-2xl p-5 mb-6 shadow-sm border border-line">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-i2 mb-1">Hourly Rate</p>
                    <p className="text-3xl font-brand font-bold text-d60">
                      {formatPHP(profile.hourlyRate)}
                      <span className="text-sm text-i2 font-normal">/hour</span>
                    </p>
                  </div>
                  <TrendingUp className="w-10 h-10 text-d60/30" />
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="grid grid-cols-3 gap-3 mb-6">
            {/* Active Jobs */}
            <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Briefcase className="w-4 h-4 text-[#6366F1]" />
                <span className="text-xl font-brand font-bold text-i0">
                  {activeJobs.length}
                </span>
              </div>
              <div className="text-xs text-i3">Active Jobs</div>
              <div className="text-xs text-i2">currently hiring</div>
            </div>

            {/* Total Hires */}
            <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
              <div className="flex items-center justify-center gap-1 mb-1">
                <CheckCircle className="w-4 h-4 text-pos" />
                <span className="text-xl font-brand font-bold text-i0">
                  {pastJobs.length}
                </span>
              </div>
              <div className="text-xs text-i3">Total Hires</div>
              <div className="text-xs text-i2">completed</div>
            </div>

            {/* Rating */}
            <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Star className="w-4 h-4 fill-g50 text-g50" />
                <span className="text-xl font-brand font-bold text-i0">
                  {profile.rating?.toFixed(1) || 'N/A'}
                </span>
              </div>
              <div className="text-xs text-i3">Rating</div>
              <div className="text-xs text-i2">employer rating</div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-5 border-b border-line overflow-x-auto scrollbar-hide">
            </div>
            <div className="text-xs text-i3">{profile.reviewCount || 0} reviews</div>
          </div>

          <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
            <div className="flex items-center justify-center gap-1 mb-1">
              <CheckCircle className="w-4 h-4 text-pos" />
              <span className="text-xl font-brand font-bold text-i0">
                {(profile as any).completedJobsCount || 0}
              </span>
            </div>
            <div className="text-xs text-i3">Jobs done</div>
          </div>

          <div className="bg-wh rounded-xl p-3 shadow-sm text-center border border-line">
            <div className="mb-1">
              <span className="text-xl font-brand font-bold text-d60">
                {isFreelancer && profile.hourlyRate
                  ? formatPHP(profile.hourlyRate)
                  : activeJobs?.length || 0}
              </span>
            </div>
            <div className="text-xs text-i3">{isFreelancer ? '/hour' : 'Active'}</div>
          </div>
        </div>

        {/* Profile Completion - Compact */}
        {isOwnProfile && completion < 100 && (
          <div className="bg-gradient-to-br from-g10 to-g10/50 border border-g50/30 rounded-xl p-4 mb-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-g60" />
                <span className="font-semibold text-sm text-i0">Profile: {completion}%</span>
              </div>
            </div>
            <div className="w-full h-2 bg-wh/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-g50 to-g60 rounded-full transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons - Softer Colors */}
        {isOwnProfile ? (
          <div className="space-y-2.5 mb-5">
            {isFreelancer && onManageAvailability && (
              <button
                onClick={onManageAvailability}
                className="w-full py-3 bg-d60 hover:bg-d70 text-wh rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Calendar className="w-5 h-5" />
                Manage Availability
              </button>
            )}

            {!isFreelancer && onPostJob && (
              <button
                onClick={onPostJob}
                className="w-full py-3 bg-[#6366F1] hover:bg-[#4F46E5] text-wh rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Plus className="w-5 h-5" />
                Post New Jobsss
              </button>
            )}

            {!isFreelancer && onViewAllJobs && (
              <button
                onClick={onViewAllJobs}
                className="w-full py-3 bg-wh border-2 border-[#6366F1] text-[#6366F1] rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-[#EEF2FF] transition-colors"
              >
                <FileText className="w-5 h-5" />
                View All Jobs
              </button>
            )}
          </div>
        ) : (
          <div className="flex gap-2.5 mb-5">
            <button
              onClick={onMessage}
              className="flex-1 py-3 bg-wh border-2 border-d60 text-d60 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
            >
              <MessageSquare className="w-5 h-5" />
              Message
            </button>
            <button
              onClick={onBook}
              className="flex-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Briefcase className="w-5 h-5" />
              Book
            </button>
          </div>
        )}

        {/* Referral Card - Compact */}
        {isOwnProfile && profile.referralCode && (
          <div className="bg-gradient-to-br from-g50 to-g60 rounded-xl p-4 mb-5 shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-wh/10 rounded-full -mr-12 -mt-12" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-wh" />
                  <span className="font-brand font-bold text-wh">Referral Code</span>
                </div>
                <span className="text-lg font-brand font-bold text-wh">₱20</span>
              </div>

              <button
                onClick={handleCopyReferral}
                className="w-full bg-wh/20 backdrop-blur-sm border border-wh/40 rounded-lg p-3 hover:bg-wh/30 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-bold text-wh">
                    {profile.referralCode}
                  </span>
                  <Copy className={`w-4 h-4 ${showCopied ? 'text-pos' : 'text-wh'}`} />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Tabs - Different for Worker vs Employer */}
        <div className="flex gap-1 bg-wh rounded-xl p-1 mb-5 shadow-sm border border-line">
          {isFreelancer ? (
            <>
              {(['about', 'portfolio', 'reviews'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all relative ${
                    activeTab === tab ? 'text-wh' : 'text-i2 hover:text-i0'
                  }`}
                >
                  {activeTab === tab && (
                    <motion.div
                      layoutId="tab-bg"
                      className="absolute inset-0 bg-d60 rounded-lg"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 capitalize">{tab}</span>
                </button>
              ))}
            </>
          ) : (
            <>
              {(['about', 'jobs', 'reviews'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all relative ${
                    activeTab === tab ? 'text-wh' : 'text-i2 hover:text-i0'
                  }`}
                >
                  {activeTab === tab && (
                    <motion.div
                      layoutId="tab-bg"
                      className="absolute inset-0 bg-[#6366F1] rounded-lg"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 capitalize">{tab}</span>
                </button>
              ))}
            </>
          )}
        </div>

        {/* Tab Content - Different for Worker vs Employer */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* About Tab - Same for both */}
            {activeTab === 'about' && (
              <div className="space-y-3">
                {profile.bio && (
                  <div className="bg-wh rounded-xl p-4 shadow-sm border border-line">
                    <p className="text-sm text-i1 leading-relaxed">{profile.bio}</p>
                  </div>
                )}

                {profile.skills && profile.skills.length > 0 && (
                  <div className="bg-wh rounded-xl p-4 shadow-sm border border-line">
                    <div className="flex items-center gap-2 mb-3">
                      <Award className="w-4 h-4 text-d60" />
                      <span className="font-semibold text-sm text-i0">Skills</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-1.5 bg-d5 text-d70 rounded-full text-xs font-semibold"
                        >
                          {skill}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {profile.languages && profile.languages.length > 0 && (
                  <div className="bg-wh rounded-xl p-4 shadow-sm border border-line">
                    <div className="flex items-center gap-2 mb-3">
                      <Languages className="w-4 h-4 text-d60" />
                      <span className="font-semibold text-sm text-i0">Languages</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.languages.map((lang, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-1.5 bg-i5 text-i0 rounded-full text-xs font-semibold"
                        >
                          {lang}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-wh rounded-xl p-3.5 shadow-sm border border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-i3" />
                    <span className="text-xs text-i2">Member since</span>
                  </div>
                  <span className="text-xs font-semibold text-i0">{memberSinceText}</span>
                </div>
              </div>
            )}

            {/* Portfolio Tab - Worker Only, Categorized by Skill */}
            {isFreelancer && activeTab === 'portfolio' && (
              <div className="space-y-4">
                {Object.keys(categorizedPortfolio).length > 0 ? (
                  Object.entries(categorizedPortfolio).map(([category, items]) => (
                    <div key={category} className="bg-wh rounded-xl p-4 shadow-sm border border-line">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-brand font-bold text-sm text-i0">{category}</h3>
                        <span className="text-xs text-i3">{items.length} items</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {items.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedPortfolioItem(item)}
                            className="aspect-square rounded-lg overflow-hidden bg-i5 shadow-sm border border-line hover:scale-105 transition-transform"
                          >
                            <img
                              src={(item as any).imageUrl || item.images[0]}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-wh rounded-xl p-10 text-center shadow-sm border border-line">
                    <Award className="w-10 h-10 text-i3 mx-auto mb-2" />
                    <p className="text-i2 text-sm mb-3">No portfolio yet</p>
                    {isOwnProfile && onAddPortfolio && (
                      <button
                        onClick={onAddPortfolio}
                        className="px-5 py-2 bg-d60 text-wh rounded-lg text-sm font-semibold hover:bg-d70 transition-colors"
                      >
                        Add Work
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Jobs Tab - Employer Only, Job History */}
            {!isFreelancer && activeTab === 'jobs' && (
              <div className="space-y-3">
                {(activeJobs && activeJobs.length > 0) || (pastJobs && pastJobs.length > 0) ? (
                  <>
                    {/* Active Jobs */}
                    {activeJobs && activeJobs.length > 0 && (
                      <div>
                        <h3 className="font-brand font-bold text-sm text-i0 mb-2 px-1">
                          Active Jobs ({activeJobs.length})
                        </h3>
                        <div className="space-y-2">
                          {activeJobs.slice(0, 3).map((job) => (
                            <button
                              key={job.id}
                              onClick={() => onViewJobDetail?.(job.id)}
                              className="w-full bg-wh rounded-xl p-4 shadow-sm border border-line hover:border-[#6366F1] transition-colors text-left"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <h4 className="font-brand font-bold text-sm text-i0 mb-1">
                                    {job.title}
                                  </h4>
                                  <p className="text-xs text-i2 line-clamp-2">
                                    {job.description}
                                  </p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 ml-2" />
                              </div>
                              <div className="flex items-center gap-4 text-xs text-i3">
                                <div className="flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  <span>{job.applicantsCount || 0} applied</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>
                                    {(job as any).createdAt
                                      ? new Date((job as any).createdAt).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                        })
                                      : 'Recent'}
                                  </span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Past Jobs */}
                    {pastJobs && pastJobs.length > 0 && (
                      <div className="mt-4">
                        <h3 className="font-brand font-bold text-sm text-i0 mb-2 px-1">
                          Past Jobs ({pastJobs.length})
                        </h3>
                        <div className="space-y-2">
                          {pastJobs.slice(0, 3).map((job) => (
                            <button
                              key={job.id}
                              onClick={() => onViewJobDetail?.(job.id)}
                              className="w-full bg-wh rounded-xl p-4 shadow-sm border border-line hover:border-i3 transition-colors text-left opacity-75"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <h4 className="font-brand font-bold text-sm text-i0 mb-1">
                                    {job.title}
                                  </h4>
                                  <p className="text-xs text-i2 line-clamp-1">
                                    {job.description}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 px-2 py-1 bg-pos-bg text-pos rounded-md text-xs font-semibold">
                                  <CheckCircle className="w-3 h-3" />
                                  Done
                                </div>
                              </div>
                              <div className="flex items-center gap-4 text-xs text-i3">
                                <div className="flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-g50 text-g50" />
                                  <span>{(job as any).reviewRating?.toFixed(1) || 'Not rated'}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-wh rounded-xl p-10 text-center shadow-sm border border-line">
                    <Briefcase className="w-10 h-10 text-i3 mx-auto mb-2" />
                    <p className="text-i2 text-sm mb-3">No jobs posted yet</p>
                    {isOwnProfile && onPostJob && (
                      <button
                        onClick={onPostJob}
                        className="px-5 py-2 bg-[#6366F1] text-wh rounded-lg text-sm font-semibold hover:bg-[#4F46E5] transition-colors"
                      >
                        Post First Job
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Reviews Tab - Both */}
            {activeTab === 'reviews' && (
              <div className="bg-wh rounded-xl p-8 text-center shadow-sm border border-line">
                <Star className="w-10 h-10 text-g50 mx-auto mb-2" />
                <p className="text-i2 text-sm">No reviews yet</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Portfolio Detail Modal */}
        {selectedPortfolioItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPortfolioItem(null)}
            className="fixed inset-0 bg-i0/80 backdrop-blur-sm z-50 flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-wh rounded-2xl overflow-hidden max-w-md w-full shadow-2xl"
            >
              <div className="relative aspect-square bg-i5">
                <img
                  src={(selectedPortfolioItem as any).imageUrl || selectedPortfolioItem.images[0]}
                  alt={selectedPortfolioItem.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <h3 className="font-brand font-bold text-lg text-i0 mb-2">
                  {selectedPortfolioItem.title}
                </h3>
                {selectedPortfolioItem.description && (
                  <p className="text-sm text-i2 mb-4">{selectedPortfolioItem.description}</p>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <div className="px-3 py-1 bg-d5 text-d70 rounded-full text-xs font-semibold">
                    {(selectedPortfolioItem as any).category || 'Portfolio'}
                  </div>
                  {selectedPortfolioItem.completedDate && (
                    <span className="text-xs text-i3">
                      {new Date(selectedPortfolioItem.completedDate).toLocaleDateString('en-US', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedPortfolioItem(null)}
                  className="w-full py-3 bg-d60 hover:bg-d70 text-wh rounded-xl font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
