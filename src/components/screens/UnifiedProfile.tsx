/**
 * UnifiedProfile Component (Phase 2.1 - Revamp 2026)
 *
 * Single profile component with role tab switching
 * Combines FreelancerProfile + HiringManagerProfile
 * Includes profile completion gamification
 */

import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  DollarSign,
  Edit2,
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
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/firebase';
import {
  copyReferralCode,
  generateReferralCode,
  REFERRAL_REWARDS,
  shareReferralCode,
} from '../../lib/referralUtils';
import { formatPHP } from '../../lib/utils';
import {
  JobApplication,
  JobPosting,
  PastHire,
  PortfolioItem,
  UserProfile,
} from '../../types/matching';
import { Avatar, Badge } from '../ui';
import { GrabBtn, StatsCard } from '../ui/GrabUI';
import { ApplicationsTab } from './ApplicationsTab';
import { DashboardTab } from './DashboardTab';
import { EditProfileModal } from './EditProfileModal';
import { PhotoUploadModal } from './PhotoUploadModal';

// Brand color gradients for profile backgrounds (when no photo uploaded)
const BRAND_GRADIENTS = [
  'from-d60 to-d80', // Dagat teal
  'from-a50 to-a60', // Apoy orange
  'from-g50 to-g60', // Araw gold
  'from-pos to-pos/80', // Pos green
  'from-d70 to-a50', // Dagat to Apoy
  'from-g50 to-d60', // Araw to Dagat
];

// Get consistent gradient for a user based on their ID
const getProfileGradient = (userId: string): string => {
  const index =
    userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % BRAND_GRADIENTS.length;
  return BRAND_GRADIENTS[index];
};

interface UnifiedProfileProps {
  profile: UserProfile;
  currentRole: 'freelancer' | 'employer';
  activeJobs?: JobPosting[];
  pastHires?: PastHire[];
  isOwnProfile?: boolean;
  onEdit?: () => void;
  onSettings?: () => void;
  onManageAvailability?: () => void;
  onAddPortfolio?: () => void;
  onAddCertification?: () => void;
  onSwitchRole?: (role: 'freelancer' | 'employer') => void;
  onPostJob?: () => void;
  onViewJob?: (jobId: string) => void;
  onViewAllJobs?: () => void;
  onMessage?: () => void;
  onBook?: () => void;
  onViewEarnings?: () => void;
  onViewPastJobs?: () => void;
}

export const UnifiedProfile: React.FC<UnifiedProfileProps> = ({
  profile,
  currentRole,
  activeJobs = [],
  pastHires = [],
  isOwnProfile = false,
  onEdit,
  onSettings,
  onManageAvailability,
  onAddPortfolio,
  onAddCertification,
  onSwitchRole,
  onPostJob,
  onViewJob,
  onViewAllJobs,
  onMessage,
  onBook,
  onViewEarnings,
  onViewPastJobs,
}) => {
  const { refreshProfile } = useAuth();

  // ✅ REVAMP 2026: Job tracking state
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);

  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'about'
    | 'applications'
    | 'jobs'
    | 'portfolio'
    | 'certifications'
    | 'reviews'
    | 'history'
  >(isOwnProfile ? 'dashboard' : 'about');

  const memberSinceText = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently joined';

  // ✅ REVAMP 2026: Profile completion calculation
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
  const isFreelancer = currentRole === 'freelancer';

  // ✅ REVAMP 2026 Phase 2.2: Benchmark comparison
  const getBenchmarkComparison = () => {
    if (!isFreelancer || !profile.skills || profile.skills.length === 0) return null;

    const primarySkill = profile.skills[0];
    const city = profile.location?.city || 'area mo';

    // Benchmark data (in production, fetch from Firestore aggregations)
    const benchmarks: Record<
      string,
      { avgRate: number; avgRating: number; avgCompletion: number }
    > = {
      Electrician: { avgRate: 400, avgRating: 4.5, avgCompletion: 75 },
      Elektrisyan: { avgRate: 400, avgRating: 4.5, avgCompletion: 75 },
      Plumber: { avgRate: 350, avgRating: 4.3, avgCompletion: 70 },
      Plomero: { avgRate: 350, avgRating: 4.3, avgCompletion: 70 },
      Carpenter: { avgRate: 380, avgRating: 4.4, avgCompletion: 72 },
      Karpintero: { avgRate: 380, avgRating: 4.4, avgCompletion: 72 },
      Welder: { avgRate: 450, avgRating: 4.6, avgCompletion: 78 },
      Painter: { avgRate: 300, avgRating: 4.2, avgCompletion: 68 },
      Mason: { avgRate: 420, avgRating: 4.5, avgCompletion: 74 },
      'A/C Repair': { avgRate: 500, avgRating: 4.7, avgCompletion: 80 },
    };

    const benchmark = benchmarks[primarySkill];
    if (!benchmark) return null;

    const comparisons = [];

    // Rate comparison
    if (profile.hourlyRate && profile.hourlyRate > benchmark.avgRate) {
      const percentHigher = Math.round(
        ((profile.hourlyRate - benchmark.avgRate) / benchmark.avgRate) * 100,
      );
      comparisons.push({
        metric: 'rate',
        message: `Kumikita ka ng ${percentHigher}% higit sa average na ${primarySkill} sa ${city}`,
        icon: TrendingUp,
        color: 'text-pos',
      });
    }

    // Rating comparison
    if (profile.rating && profile.rating > benchmark.avgRating) {
      const percentHigher = Math.round(
        ((profile.rating - benchmark.avgRating) / benchmark.avgRating) * 100,
      );
      comparisons.push({
        metric: 'rating',
        message: `Mas mataas ang rating mo ng ${percentHigher}% vs average na ${primarySkill}`,
        icon: Star,
        color: 'text-g50',
      });
    }

    // Completion comparison
    if (completion > benchmark.avgCompletion) {
      const percentHigher = Math.round(
        ((completion - benchmark.avgCompletion) / benchmark.avgCompletion) * 100,
      );
      comparisons.push({
        metric: 'completion',
        message: `Mas kumpleto ang profile mo ng ${percentHigher}% vs iba`,
        icon: CheckCircle2,
        color: 'text-d60',
      });
    }

    return comparisons.length > 0 ? comparisons : null;
  };

  const benchmarks = getBenchmarkComparison();

  // ✅ REVAMP 2026 Phase 2.4: Referral code state
  const [showReferralCopied, setShowReferralCopied] = useState(false);
  const referralCode = profile.referralCode || generateReferralCode(profile.name);

  const handleCopyReferral = async () => {
    const success = await copyReferralCode(referralCode);
    if (success) {
      setShowReferralCopied(true);
      setTimeout(() => setShowReferralCopied(false), 2000);
    }
  };

  // ✅ BRAND AUDIT 2026: Modal state for backend integration
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  const handlePhotoUploaded = async (photoURL: string) => {
    console.log('Photo uploaded:', photoURL);
    // Refresh profile from Firestore to get updated photo
    await refreshProfile();
  };

  const handleProfileSaved = (updatedData: Partial<UserProfile>) => {
    // Update local profile state if needed
    console.log('Profile updated:', updatedData);
    // In production, this would trigger a profile refresh
  };

  // ✅ REVAMP 2026: Real-time job tracking - Firestore listeners
  useEffect(() => {
    if (!isOwnProfile || !profile.id) return;

    // Listen to job applications for freelancer
    if (currentRole === 'freelancer') {
      const q = query(
        collection(db, 'job_applications'),
        where('freelancerId', '==', profile.id),
        orderBy('appliedAt', 'desc'),
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const apps = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as JobApplication[];
          setApplications(apps);
        },
        (error) => {
          console.error('Error fetching applications:', error);
        },
      );

      return () => unsubscribe();
    }

    // Listen to job postings for employer
    if (currentRole === 'employer') {
      const q = query(
        collection(db, 'jobs'),
        where('hirerId', '==', profile.id),
        orderBy('postedAt', 'desc'),
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const jobs = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as JobPosting[];
          setMyJobs(jobs);
        },
        (error) => {
          console.error('Error fetching jobs:', error);
        },
      );

      return () => unsubscribe();
    }
  }, [isOwnProfile, profile.id, currentRole]);

  // Calculate monthly stats for DashboardTab
  const calculateMonthlyStats = () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    if (currentRole === 'freelancer') {
      const thisMonth = applications.filter((app) => {
        const appDate = app.appliedAt?.toDate
          ? app.appliedAt.toDate()
          : app.appliedAt?.seconds
            ? new Date(app.appliedAt.seconds * 1000)
            : new Date();
        return appDate >= monthStart;
      });

      const hired = thisMonth.filter((app) => app.status === 'accepted');

      return {
        jobsApplied: thisMonth.length,
        hired: hired.length,
        successRate: thisMonth.length > 0 ? Math.round((hired.length / thisMonth.length) * 100) : 0,
        avgResponse: 3, // TODO: Calculate from actual response times
        totalEarned: hired.reduce((sum, app) => sum + (app.proposedRate || 0), 0),
      };
    } else {
      const thisMonth = myJobs.filter((job) => {
        const jobDate = (job.postedAt as any)?.toDate
          ? (job.postedAt as any).toDate()
          : (job.postedAt as any)?.seconds
            ? new Date((job.postedAt as any).seconds * 1000)
            : job.postedAt instanceof Date
              ? job.postedAt
              : new Date();
        return jobDate >= monthStart;
      });

      const filled = thisMonth.filter((job) => job.status === 'filled');

      return {
        jobsPosted: thisMonth.length,
        successfullyHired: filled.length,
        avgTimeToHire: 2, // TODO: Calculate from actual hire times
        totalApplicants: 0, // TODO: Count from applications
      };
    }
  };

  // Action handlers
  const handleCall = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  const handleMessage = (userId: string) => {
    // TODO: Navigate to chat with user
    console.log('Message user:', userId);
  };

  const handleViewJob = (jobId: string) => {
    if (onViewJob) onViewJob(jobId);
  };

  const handleViewApplicants = (jobId: string) => {
    if (onViewJob) onViewJob(jobId);
  };

  const handleEditJob = (jobId: string) => {
    // TODO: Navigate to edit job
    console.log('Edit job:', jobId);
  };

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24 bg-white">
      {/* ✅ REDESIGN: Full-width hero banner - uses uploaded photoURL */}
      <div className="relative">
        {/* Hero Banner Photo (same as profile photo) */}
        <div className="relative h-[340px] overflow-hidden">
          {profile.photoURL ? (
            <>
              <img
                src={profile.photoURL}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  console.error('Failed to load photo:', profile.photoURL);
                  // Hide image on error, show gradient fallback
                  e.currentTarget.style.display = 'none';
                }}
              />
              {/* Gradient overlay for readability */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-bg" />
            </>
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${getProfileGradient(profile.id)}`} />
          )}

          {/* Settings Button */}
          {isOwnProfile && onSettings && (
            <button
              onClick={onSettings}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-i0/80 backdrop-blur-sm hover:bg-i0/90 rounded-full flex items-center justify-center transition-colors"
            >
              <Settings className="w-5 h-5 text-wh" />
            </button>
          )}

          {/* Upload Photo Button - Updates both profile photo and hero banner */}
          {isOwnProfile && (
            <button
              onClick={() => setShowPhotoUpload(true)}
              className="absolute bottom-4 right-4 z-10 px-4 py-2 bg-wh/90 backdrop-blur-sm hover:bg-wh rounded-full flex items-center gap-2 text-i0 font-body font-semibold transition-colors shadow-lg"
            >
              <Camera className="w-4 h-4" />
              <span className="text-sm">Change Photo</span>
            </button>
          )}

          {/* Verification Badge */}
          {profile.verificationTier && profile.verificationTier >= 2 && (
            <div className="absolute top-4 left-4 flex items-center gap-1 px-3 py-1.5 bg-pos text-wh rounded-full text-sm font-semibold shadow-md">
              <CheckCircle2 className="w-3 w-3" />
              Verified
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-5 mt-6">
        {/* Name and Info */}
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-brand font-bold text-i0 leading-tight">{profile.name}</h1>
            {profile.age && (
              <span className="text-2xl font-brand font-bold text-i1 leading-tight">
                , {profile.age}
              </span>
            )}
            {/* ✅ REDESIGN: Inline edit icon */}
            {isOwnProfile && (
              <button
                onClick={() => setShowEditProfile(true)}
                className="ml-1 p-1.5 hover:bg-d10 rounded-full transition-colors"
                title="Edit profile"
              >
                <Edit2 className="w-5 h-5 text-d60" />
              </button>
            )}
          </div>

          {profile.tagline && (
            <p className="text-base font-body font-medium text-d60 mb-2">{profile.tagline}</p>
          )}

          <div className="flex items-center justify-center gap-1.5 text-i2 mb-1">
            <MapPin className="w-4 h-4" />
            <span className="text-base font-body">
              {profile.location?.address || profile.location?.city || 'Location not set'}
            </span>
          </div>

          {profile.memberSince && <p className="text-sm text-i3">Member since {memberSinceText}</p>}
        </div>

        {/* ✅ REVAMP 2026: Role Switcher */}
        {isOwnProfile && onSwitchRole && (
          <div className="flex gap-2 mb-6 p-1 bg-bg border border-line rounded-xl">
            <button
              onClick={() => onSwitchRole('freelancer')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold text-base transition-all ${
                isFreelancer ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              👷 Manggagawa
            </button>
            <button
              onClick={() => onSwitchRole('employer')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold text-base transition-all ${
                !isFreelancer ? 'bg-white text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
              }`}
            >
              <Building2 className="w-4 h-4" />
              🏗️ Employer
            </button>
          </div>
        )}

        {/* ✅ REMOVED: Edit Profile button - now inline with name */}

        {/* ✅ REDESIGN: Action Buttons with Dagat colors - MOVED TO TOP */}
        {isOwnProfile ? (
          <div className="space-y-3 mb-6">
            {isFreelancer ? (
              <>
                <button
                  onClick={onManageAvailability}
                  className="w-full py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-body font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
                >
                  <Calendar className="w-5 h-5" />
                  Manage Availability
                </button>

                {onViewEarnings && (
                  <button
                    onClick={onViewEarnings}
                    className="w-full py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-body font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
                  >
                    <TrendingUp className="w-5 h-5" />
                    View Earnings
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={onPostJob}
                  className="w-full py-3.5 bg-d60 hover:bg-d70 text-wh rounded-[14px] font-body font-semibold flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Post a Job
                </button>

                {onViewJob && myJobs.filter((j) => j.status === 'active').length > 0 && (
                  <button
                    onClick={() =>
                      onViewJob && onViewJob(myJobs.filter((j) => j.status === 'active')[0].id)
                    }
                    className="w-full py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-body font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
                  >
                    <Briefcase className="w-5 h-5" />
                    View Active Jobs ({myJobs.filter((j) => j.status === 'active').length})
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="flex gap-3 mb-6">
            <button
              onClick={onMessage}
              className="flex-1 py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
            >
              <MessageSquare className="w-5 h-5" />
              Message
            </button>
            {isFreelancer && (
              <GrabBtn
                label="Book Now"
                icon={Briefcase}
                color="dagat"
                onClick={onBook}
                className="flex-1"
              />
            )}
          </div>
        )}

        {/* Availability Status (Freelancer only) - WITH TOGGLE */}
        {isFreelancer && isOwnProfile && profile.availabilityCalendar && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <span className="font-body font-semibold text-base text-i0">Status</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  // TODO: Toggle availability status
                  console.log('Toggle to: Available Now');
                }}
                className={`flex-1 py-3 rounded-xl font-body font-semibold text-base transition-all ${
                  profile.availabilityCalendar.availableNow
                    ? 'bg-pos text-wh shadow-sm'
                    : 'bg-bg text-i2 hover:bg-d5'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      profile.availabilityCalendar.availableNow ? 'bg-wh animate-pulse' : 'bg-i3'
                    }`}
                  />
                  Available Now
                </div>
              </button>
              <button
                onClick={() => {
                  // TODO: Toggle availability status
                  console.log('Toggle to: Away');
                }}
                className={`flex-1 py-3 rounded-xl font-body font-semibold text-base transition-all ${
                  !profile.availabilityCalendar.availableNow
                    ? 'bg-i2 text-wh shadow-sm'
                    : 'bg-bg text-i2 hover:bg-d5'
                }`}
              >
                Away
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        {isFreelancer ? (
          <>
            <StatsCard
              stats={[
                {
                  label: 'Rating',
                  value: (
                    <div className="flex items-center gap-1 justify-center">
                      <Star className="w-5 h-5 fill-g50 text-g50" />
                      <span>{profile.rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  ),
                  sublabel: `${profile.reviewCount || 0} reviews`,
                },
                {
                  label: 'Completion',
                  value: `${profile.completionRate || 0}%`,
                  sublabel: 'success rate',
                },
                {
                  label: 'Response',
                  value: profile.responseTime ? `${profile.responseTime}h` : 'N/A',
                  sublabel: 'avg time',
                },
              ]}
              className="mb-6"
            />

            {/* Hourly Rate */}
            {profile.hourlyRate && (
              <div className="card-grab p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base text-i2 mb-1">Hourly Rate</p>
                    <p className="text-2xl font-brand font-bold text-d60">
                      {formatPHP(profile.hourlyRate)}
                      <span className="text-base text-i2 font-normal">/hour</span>
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-d60/30" />
                </div>
              </div>
            )}
          </>
        ) : (
          <StatsCard
            stats={[
              {
                label: 'Active Jobs',
                value: myJobs.filter((j) => j.status === 'active').length.toString(),
                sublabel: 'currently hiring',
              },
              {
                label: 'Total Hires',
                value: pastHires.length.toString(),
                sublabel: 'completed',
              },
              {
                label: 'Rating',
                value: (
                  <div className="flex items-center gap-1 justify-center">
                    <Star className="w-5 h-5 fill-g50 text-g50" />
                    <span>{profile.rating?.toFixed(1) || 'N/A'}</span>
                  </div>
                ),
                sublabel: 'employer rating',
              },
            ]}
            className="mb-6"
          />
        )}

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-5 border-b border-line overflow-x-auto scrollbar-hide">
          {isOwnProfile && isFreelancer ? (
            <>
              {[
                { id: 'dashboard', label: '📊 Dashboard' },
                {
                  id: 'applications',
                  label: '💼 Applications',
                  badge: applications.filter((a) => a.status !== 'rejected').length,
                },
                { id: 'about', label: 'About' },
                { id: 'portfolio', label: 'Portfolio' },
                { id: 'certifications', label: 'Certifications' },
                { id: 'reviews', label: 'Reviews' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative flex items-center gap-1 ${
                    activeTab === tab.id ? 'text-d60' : 'text-i2 hover:text-i1'
                  }`}
                >
                  {tab.label}
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-2 py-0.5 bg-a50 text-white rounded-full text-xs font-bold">
                      {tab.badge}
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </>
          ) : isOwnProfile && !isFreelancer ? (
            <>
              {[
                { id: 'dashboard', label: '📊 Dashboard' },
                {
                  id: 'jobs',
                  label: '📋 My Jobs',
                  badge: myJobs.filter((j) => j.status === 'active').length,
                },
                { id: 'about', label: 'About' },
                { id: 'history', label: 'History' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative flex items-center gap-1 ${
                    activeTab === tab.id ? 'text-d60' : 'text-i2 hover:text-i1'
                  }`}
                >
                  {tab.label}
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-2 py-0.5 bg-a50 text-white rounded-full text-xs font-bold">
                      {tab.badge}
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </>
          ) : isFreelancer ? (
            <>
              {['about', 'portfolio', 'certifications', 'reviews'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as typeof activeTab)}
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative ${
                    activeTab === tab ? 'text-d60' : 'text-i2 hover:text-i1'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {activeTab === tab && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </>
          ) : (
            <>
              {['about', 'jobs', 'history'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as typeof activeTab)}
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative ${
                    activeTab === tab ? 'text-d60' : 'text-i2 hover:text-i1'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {activeTab === tab && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </>
          )}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* Dashboard Tab - Overview with quick actions */}
            {activeTab === 'dashboard' && isOwnProfile && (
              <>
                <DashboardTab
                  mode={currentRole}
                  applications={applications}
                  myJobs={myJobs}
                  monthlyStats={calculateMonthlyStats()}
                  onViewAllApplications={() => setActiveTab('applications')}
                  onViewAllJobs={onViewAllJobs}
                  onCallEmployer={handleCall}
                  onMessageEmployer={handleMessage}
                  onViewApplicants={handleViewApplicants}
                  onEditJob={handleEditJob}
                  onPostJob={onPostJob}
                  onViewEarnings={onViewEarnings}
                  onViewMessages={() => console.log('Navigate to messages')}
                />

                {/* Referral Section - Only in Dashboard */}
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gradient-to-br from-g10 to-g5 border border-g50 rounded-2xl p-5 mt-6 shadow-md"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Gift className="w-5 h-5 text-g50" />
                    <h3 className="font-brand font-bold text-lg text-i0">I-refer ang BayaniHire</h3>
                  </div>

                  <p className="text-base font-body text-i1 mb-4">
                    Kumita ng{' '}
                    <span className="font-brand font-bold text-g60">
                      ₱{REFERRAL_REWARDS.SIGNUP_BONUS}
                    </span>{' '}
                    per signup +{' '}
                    <span className="font-brand font-bold text-g60">
                      ₱{REFERRAL_REWARDS.FIRST_ACTION_BONUS}
                    </span>{' '}
                    kapag gumamit sila
                  </p>

                  {/* Referral Code Display */}
                  <div className="relative mb-3">
                    <input
                      type="text"
                      value={referralCode}
                      readOnly
                      className="w-full px-4 py-3.5 bg-wh border-2 border-g50 rounded-xl font-mono font-bold text-center text-lg text-i0 focus:outline-none focus:ring-2 focus:ring-g50"
                    />
                    <button
                      onClick={handleCopyReferral}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-g50 hover:bg-g60 text-wh rounded-lg transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {/* Copied Confirmation */}
                    <AnimatePresence>
                      {showReferralCopied && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute -top-10 left-1/2 -translate-x-1/2 bg-pos text-wh px-3 py-1 rounded-full text-xs font-semibold shadow-lg"
                        >
                          ✓ Copied!
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Share Buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <button
                      onClick={() => shareReferralCode(referralCode, 'viber')}
                      className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
                    >
                      <Share2 className="w-5 h-5" />
                      <span className="text-sm font-semibold">Viber</span>
                    </button>
                    <button
                      onClick={() => shareReferralCode(referralCode, 'facebook')}
                      className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
                    >
                      <Share2 className="w-5 h-5" />
                      <span className="text-sm font-semibold">Facebook</span>
                    </button>
                    <button
                      onClick={() => shareReferralCode(referralCode, 'whatsapp')}
                      className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
                    >
                      <Share2 className="w-5 h-5" />
                      <span className="text-sm font-semibold">WhatsApp</span>
                    </button>
                  </div>

                  {/* Referral Stats */}
                  {profile.totalReferrals !== undefined && profile.totalReferrals > 0 && (
                    <div className="pt-3 border-t border-g30">
                      <div className="flex items-center justify-between text-base">
                        <span className="text-i2">Total na-refer:</span>
                        <span className="font-bold text-g60">{profile.totalReferrals} tao</span>
                      </div>
                      {profile.referralCreditsEarned !== undefined && (
                        <div className="flex items-center justify-between text-base mt-1">
                          <span className="text-i2">Kumita mula sa referral:</span>
                          <span className="font-bold text-g60">
                            ₱{profile.referralCreditsEarned}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </>
            )}

            {/* Applications Tab - Job application tracker for freelancers */}
            {activeTab === 'applications' && isOwnProfile && currentRole === 'freelancer' && (
              <ApplicationsTab
                applications={applications}
                onCall={handleCall}
                onMessage={handleMessage}
                onViewJob={handleViewJob}
              />
            )}

            {activeTab === 'about' && (
              <div className="space-y-6">
                {/* Bio */}
                {profile.bio && (
                  <div>
                    <h3 className="font-brand font-bold text-i0 mb-3">About</h3>
                    <p className="text-i1 leading-relaxed">{profile.bio}</p>
                  </div>
                )}

                {/* Skills (Freelancer only) */}
                {isFreelancer && profile.skills && profile.skills.length > 0 && (
                  <div>
                    <h3 className="font-brand font-bold text-i0 mb-3">Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1.5 bg-d5 text-d70 rounded-full text-sm font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Languages */}
                {profile.languages && profile.languages.length > 0 && (
                  <div>
                    <h3 className="font-brand font-bold text-i0 mb-3">Languages</h3>
                    <div className="flex items-center gap-2 text-i1">
                      <Languages className="w-5 h-5 text-d60" />
                      <span>{profile.languages.join(', ')}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'portfolio' && isFreelancer && (
              <div className="space-y-6">
                {profile.portfolioItems && profile.portfolioItems.length > 0 ? (
                  (() => {
                    // ✅ REDESIGN: Group portfolio by skills
                    const portfolioBySkill: Record<string, PortfolioItem[]> = {};

                    profile.portfolioItems.forEach((item) => {
                      // Use skill name from profile or fallback
                      const skill = (profile.skills && profile.skills[0]) || 'General';
                      if (!portfolioBySkill[skill]) {
                        portfolioBySkill[skill] = [];
                      }
                      portfolioBySkill[skill].push(item);
                    });

                    return Object.entries(portfolioBySkill).map(([skill, items]) => (
                      <div key={skill} className="space-y-3">
                        <h3 className="font-brand font-bold text-lg text-i0 flex items-center gap-2">
                          <Briefcase className="w-5 h-5 text-d60" />
                          {skill}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {items.map((item) => (
                            <motion.button
                              key={item.id}
                              onClick={() => setSelectedPortfolioItem(item)}
                              className="relative group overflow-hidden rounded-xl"
                              whileTap={{ scale: 0.97 }}
                            >
                              {item.images && item.images.length > 0 ? (
                                <>
                                  <img
                                    src={item.images[0]}
                                    alt={item.title}
                                    className="w-full h-40 object-cover"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-i0/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                  <div className="absolute bottom-0 left-0 right-0 p-3 text-wh transform translate-y-full group-hover:translate-y-0 transition-transform">
                                    <p className="font-body font-semibold text-sm line-clamp-1">
                                      {item.title}
                                    </p>
                                  </div>
                                </>
                              ) : (
                                <div className="w-full h-40 bg-d10 flex items-center justify-center">
                                  <FileText className="w-8 h-8 text-d60" />
                                </div>
                              )}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    ));
                  })()
                ) : (
                  <div className="text-center py-12">
                    <p className="text-i2 mb-4">No portfolio items yet</p>
                    {isOwnProfile && onAddPortfolio && (
                      <button
                        onClick={onAddPortfolio}
                        className="text-d60 font-body font-semibold flex items-center gap-2 mx-auto"
                      >
                        <Plus className="w-4 h-4" />
                        Add Portfolio Item
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'certifications' && isFreelancer && (
              <div className="space-y-3">
                {profile.certifications && profile.certifications.length > 0 ? (
                  profile.certifications.map((cert) => (
                    <div key={cert.id} className="card-grab p-4">
                      <div className="flex items-start gap-3">
                        <Award className="w-5 h-5 text-g50 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-i0">{cert.name}</h4>
                          {cert.issuer && <p className="text-base text-i2">{cert.issuer}</p>}
                          {cert.issueDate && (
                            <p className="text-sm text-i3 mt-1">
                              {new Date(cert.issueDate).getFullYear()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <p className="text-i2 mb-4">No certifications yet</p>
                    {isOwnProfile && onAddCertification && (
                      <button
                        onClick={onAddCertification}
                        className="text-d60 font-semibold flex items-center gap-2 mx-auto"
                      >
                        <Plus className="w-4 h-4" />
                        Add Certification
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reviews' && isFreelancer && (
              <div className="space-y-4">
                {profile.testimonials && profile.testimonials.length > 0 ? (
                  profile.testimonials.map((testimonial) => (
                    <div key={testimonial.id} className="card-grab p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Avatar src={undefined} name={testimonial.clientName} size={40} />
                        <div className="flex-1">
                          <h4 className="font-semibold text-i0">{testimonial.clientName}</h4>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < testimonial.rating ? 'fill-g50 text-g50' : 'text-i4'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-i1">{testimonial.comment}</p>
                      {testimonial.completedDate && (
                        <p className="text-xs text-i3 mt-2">
                          {new Date(testimonial.completedDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <p className="text-i2">No reviews yet</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'jobs' && !isFreelancer && (
              <div className="space-y-6">
                {/* Active Jobs - Compact Preview (Top 3) */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-brand font-extrabold text-i0 flex items-center gap-2">
                      💼 My Job Posts
                    </h3>
                    {myJobs.filter((j) => j.status === 'active').length > 3 && (
                      <button
                        onClick={onViewAllJobs}
                        className="text-sm font-bold text-d60 hover:text-d70 flex items-center gap-1"
                      >
                        View All ({myJobs.filter((j) => j.status === 'active').length})
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {myJobs.filter((j) => j.status === 'active').length > 0 ? (
                    <>
                      <div className="space-y-3">
                        <AnimatePresence>
                          {myJobs
                            .filter((j) => j.status === 'active')
                            .slice(0, 3)
                            .map((job, index) => (
                              <motion.div
                                key={job.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="bg-white rounded-xl p-4 shadow-sm border-2 border-line hover:border-d60/30 hover:shadow-md transition-all"
                              >
                                {/* Header Row */}
                                <div className="flex items-start justify-between mb-3">
                                  <div className="flex-1">
                                    <h4 className="text-base font-brand font-bold text-i0 mb-1 line-clamp-1">
                                      {job.title}
                                    </h4>
                                    <p className="text-sm text-i2 line-clamp-1">
                                      {job.description}
                                    </p>
                                  </div>
                                  {job.status === 'active' && (
                                    <Badge variant="success" className="flex-shrink-0 ml-2">
                                      🔥 Active
                                    </Badge>
                                  )}
                                </div>

                                {/* Compact Stats Row */}
                                <div className="flex items-center gap-4 mb-3 text-sm">
                                  <div className="flex items-center gap-1.5 text-g50">
                                    <DollarSign className="w-4 h-4" />
                                    <span className="font-bold">
                                      {formatPHP(job.budget.min)}-{formatPHP(job.budget.max)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-a50">
                                    <Users className="w-4 h-4" />
                                    <span className="font-semibold">
                                      {job.applicantsCount || 0}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-d60">
                                    <Zap className="w-4 h-4" />
                                    <span className="font-semibold">
                                      {job.viewsCount || 0} views
                                    </span>
                                  </div>
                                </div>

                                {/* Quick Actions */}
                                {isOwnProfile && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => setSelectedJob(job)}
                                      className="flex-1 py-2.5 bg-gradient-to-r from-d60 to-d50 text-white rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md transition-shadow"
                                    >
                                      <Users className="w-4 h-4" />
                                      Applicants
                                    </button>
                                    <button
                                      onClick={() => handleEditJob(job.id)}
                                      className="px-4 py-2.5 bg-white border-2 border-d60 text-d60 rounded-lg font-bold text-sm hover:bg-d5 transition-colors"
                                    >
                                      ✏️
                                    </button>
                                  </div>
                                )}
                              </motion.div>
                            ))}
                        </AnimatePresence>
                      </div>

                      {/* View All Button */}
                      {myJobs.filter((j) => j.status === 'active').length > 3 && (
                        <motion.button
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 }}
                          onClick={onViewAllJobs}
                          className="w-full mt-3 py-4 bg-gradient-to-r from-d10 to-d5 border-2 border-d60/20 text-d60 rounded-xl font-bold text-base hover:from-d60 hover:to-d50 hover:text-white transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                        >
                          <Briefcase className="w-5 h-5" />
                          View All Jobs ({myJobs.filter((j) => j.status === 'active').length})
                          <ChevronRight className="w-5 h-5" />
                        </motion.button>
                      )}
                    </>
                  ) : (
                    <div className="bg-white rounded-2xl p-8 text-center border-2 border-dashed border-line">
                      <Briefcase className="w-12 h-12 text-i3 mx-auto mb-3" />
                      <p className="text-base text-i2 font-semibold mb-2">Wala pang job posts</p>
                      {isOwnProfile && onPostJob && (
                        <button
                          onClick={onPostJob}
                          className="mt-3 px-6 py-3 bg-gradient-to-r from-a50 to-a60 text-white rounded-xl font-bold shadow-md"
                        >
                          Post Your First Job
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Past Jobs */}
                {pastHires.length > 0 && (
                  <div>
                    <h3 className="font-brand font-bold text-lg text-i0 mb-3 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-i3" />
                      Completed Jobs
                    </h3>
                    <div className="space-y-3">
                      {pastHires.slice(0, 3).map((hire) => (
                        <div key={hire.id} className="card-grab p-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-d10 rounded-full flex items-center justify-center">
                              <CheckCircle className="w-5 h-5 text-d60" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-body font-semibold text-base text-i0">
                                {hire.jobTitle}
                              </h4>
                              <p className="text-sm font-body text-i2">
                                {new Date(hire.completedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-g50 text-g50" />
                              <span className="font-brand font-bold text-i0">
                                {hire.workerRating || 5.0}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {pastHires.length > 3 && onViewPastJobs && (
                      <button
                        onClick={onViewPastJobs}
                        className="w-full mt-3 py-2 text-d60 font-body font-semibold flex items-center justify-center gap-2 hover:bg-d5 rounded-lg transition-colors"
                      >
                        View All ({pastHires.length})
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && !isFreelancer && (
              <div className="space-y-3">
                {pastHires.length > 0 ? (
                  pastHires.map((hire) => (
                    <div key={hire.id} className="card-grab p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Avatar src={hire.workerPhoto} name={hire.workerName} size={40} />
                        <div className="flex-1">
                          <h4 className="font-semibold text-i0">{hire.workerName}</h4>
                          <p className="text-sm text-i2">{hire.jobTitle}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-g50 text-g50" />
                            <span className="font-semibold text-i0">{hire.rating}</span>
                          </div>
                        </div>
                      </div>
                      {hire.review && <p className="text-sm text-i1 mt-2">{hire.review}</p>}
                      {hire.completedDate && (
                        <p className="text-xs text-i3 mt-2">
                          Completed {new Date(hire.completedDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <p className="text-i2">No hiring history yet</p>
                  </div>
                )}
              </div>
            )}

            {/* ✅ MOVED AFTER ABOUT: Profile Completion Gamification */}
            {isOwnProfile && completion < 100 && isFreelancer && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-d5 border border-d30 rounded-lg p-4 mt-6"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-body font-semibold text-base text-i0">
                    Profile Completion
                  </span>
                  <span className="font-brand font-bold text-xl text-d60">{completion}%</span>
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
                      <CheckCircle2 className="h-4 w-4 text-i3" />
                      <span className="font-body">
                        Mag-upload ng litrato → +20% (3× mas maraming mensahe)
                      </span>
                    </div>
                  )}
                  {(!profile.bio || profile.bio.length <= 50) && (
                    <div className="flex items-center gap-2 text-sm text-i2">
                      <CheckCircle2 className="h-4 w-4 text-i3" />
                      <span>I-complete ang bio → +20% (mas kilala ka ng clients)</span>
                    </div>
                  )}
                  {!profile.hourlyRate && (
                    <div className="flex items-center gap-2 text-sm text-i2">
                      <CheckCircle2 className="h-4 w-4 text-i3" />
                      <span>I-set ang hourly rate → +15% (mas madali mag-book)</span>
                    </div>
                  )}
                  {(!profile.portfolioItems || profile.portfolioItems.length === 0) && (
                    <div className="flex items-center gap-2 text-sm text-i2">
                      <CheckCircle2 className="h-4 w-4 text-i3" />
                      <span>Magdagdag ng portfolio → +25% (mas trusted ka)</span>
                    </div>
                  )}
                  {(!profile.verificationTier || profile.verificationTier < 2) && (
                    <div className="flex items-center gap-2 text-sm text-i2">
                      <CheckCircle2 className="h-4 w-4 text-i3" />
                      <span>I-verify ang account → +20% (unlock Verified badge)</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ✅ MOVED AFTER ABOUT: Benchmark Comparison */}
            {isOwnProfile && benchmarks && benchmarks.length > 0 && isFreelancer && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gradient-to-br from-g10 to-g5 border border-g50 rounded-lg p-4 mt-6"
              >
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-5 h-5 text-g50" />
                  <h3 className="font-brand font-bold text-lg text-i0">Ikaw ay Nangunguna! 🎉</h3>
                </div>

                <div className="space-y-2">
                  {benchmarks.map((benchmark, idx) => {
                    const Icon = benchmark.icon;
                    return (
                      <div key={idx} className="flex items-start gap-2">
                        <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${benchmark.color}`} />
                        <p className="text-sm font-body text-i1 leading-relaxed">
                          {benchmark.message}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 pt-3 border-t border-g30">
                  <p className="text-xs text-i2">
                    Ang data ay base sa lahat ng {profile.skills?.[0] || 'workers'} sa{' '}
                    {profile.location?.city || 'iyong area'}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Referral Section moved to Dashboard tab */}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ✅ BRAND AUDIT 2026: Backend Integration Modals */}
      <PhotoUploadModal
        isOpen={showPhotoUpload}
        onClose={() => setShowPhotoUpload(false)}
        userId={profile.id}
        onPhotoUploaded={handlePhotoUploaded}
      />

      <EditProfileModal
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        user={profile}
        onSave={handleProfileSaved}
      />

      {/* ✅ REDESIGN: Portfolio Detail Modal */}
      <AnimatePresence>
        {selectedPortfolioItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-i0/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedPortfolioItem(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-wh rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Image Gallery */}
              {selectedPortfolioItem.images && selectedPortfolioItem.images.length > 0 && (
                <div className="grid grid-cols-1 gap-1">
                  {selectedPortfolioItem.images.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`${selectedPortfolioItem.title} ${idx + 1}`}
                      className="w-full h-64 object-cover"
                    />
                  ))}
                </div>
              )}

              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-brand font-bold text-i0 mb-2">
                      {selectedPortfolioItem.title}
                    </h2>
                  </div>
                  <button
                    onClick={() => setSelectedPortfolioItem(null)}
                    className="ml-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-bg transition-colors"
                  >
                    <span className="text-2xl text-i2">×</span>
                  </button>
                </div>

                {selectedPortfolioItem.description && (
                  <p className="text-base font-body text-i1 mb-4 leading-relaxed">
                    {selectedPortfolioItem.description}
                  </p>
                )}

                {selectedPortfolioItem.completedDate && (
                  <p className="text-sm font-body text-i3">
                    Completed: {new Date(selectedPortfolioItem.completedDate).toLocaleDateString()}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ✅ REDESIGN: Job Detail Modal */}
      <AnimatePresence>
        {selectedJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-i0/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedJob(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-wh rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-brand font-bold text-i0 mb-2">
                      {selectedJob.title}
                    </h2>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="px-3 py-1 bg-d10 text-d60 rounded-full text-sm font-body font-semibold">
                        {selectedJob.status || 'Active'}
                      </span>
                      <span className="font-brand font-bold text-lg text-d60">
                        {formatPHP(selectedJob.budget.min)} - {formatPHP(selectedJob.budget.max)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedJob(null)}
                    className="ml-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-bg transition-colors"
                  >
                    <span className="text-2xl text-i2">×</span>
                  </button>
                </div>

                {selectedJob.description && (
                  <div className="mb-4">
                    <h3 className="font-brand font-bold text-lg text-i0 mb-2">Description</h3>
                    <p className="text-base font-body text-i1 leading-relaxed">
                      {selectedJob.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm font-body text-i3 mb-1">Location</p>
                    <p className="text-base font-body text-i0">
                      {selectedJob.location.city || selectedJob.location.address}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-body text-i3 mb-1">Posted</p>
                    <p className="text-base font-body text-i0">
                      {new Date(selectedJob.postedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {selectedJob.skillsRequired && selectedJob.skillsRequired.length > 0 && (
                  <div className="mb-4">
                    <h3 className="font-brand font-bold text-lg text-i0 mb-2">Skills Required</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedJob.skillsRequired.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-bg text-i0 rounded-full text-sm font-body"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UnifiedProfile;
