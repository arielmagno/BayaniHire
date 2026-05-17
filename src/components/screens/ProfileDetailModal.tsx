import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  Ban,
  Briefcase,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Flag,
  Handshake,
  Image,
  Loader2,
  MapPin,
  MessageSquare,
  Shield,
  Star,
  TrendingUp,
  UserX,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { resolveBrowseRole, browseRoleLabel } from '../../lib/browseProfileRole';
import { applyToJob, getFreelancerApplicationForJob, getMyJobPostings } from '../../lib/jobAPI';
import { blockUser, reportUser } from '../../lib/safetyFeatures';
import type { JobPosting, UserProfile } from '../../types/matching';
import { formatPHP } from '../../lib/utils';
import { Badge, Button, useErrorToast, useSuccessToast } from '../ui';
import { CertificationsTab } from './CertificationsTab';
import { PortfolioTab } from './PortfolioTab';
import { ReviewsTab } from './ReviewsTab';

interface ProfileDetailModalProps {
  profile: UserProfile;
  currentUser: UserProfile;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
  isMatched?: boolean; // New prop to show Messages tab
  onUnmatch?: () => void; // Unmatch callback for matched profiles
  defaultTab?: string; // Default tab to show (overview, portfolio, certifications, reviews)
  /** Deferred profile setup: quick peek only */
  browseOnlyMode?: boolean;
  onRequireCompleteProfile?: () => void;
  /**
   * How this profile appeared in browse (worker vs employer listing).
   * Helps dual-persona clarity in the peek modal.
   */
  listBrowseRole?: 'freelancer' | 'hiring-manager';
  /** When false, job Apply is hidden (guest / browse-only / non-worker viewer). */
  allowJobApply?: boolean;
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  profile,
  currentUser,
  onClose,
  onLike,
  onPass,
  isMatched = false,
  onUnmatch,
  defaultTab = 'overview',
  browseOnlyMode = false,
  onRequireCompleteProfile,
  listBrowseRole,
  allowJobApply = true,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Safely calculate distance with fallback
  const browseRole = resolveBrowseRole(profile);
  const effectiveListRole = listBrowseRole ?? browseRole;
  const personaBadge =
    effectiveListRole === 'freelancer'
      ? 'Worker'
      : effectiveListRole === 'hiring-manager'
        ? 'Client'
        : null;

  const [hirerJobs, setHirerJobs] = useState<JobPosting[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);

  const canApplyJobs =
    allowJobApply &&
    !!currentUser?.id &&
    currentUser.id !== 'guest' &&
    effectiveListRole === 'hiring-manager';

  useEffect(() => {
    if (browseOnlyMode || effectiveListRole !== 'hiring-manager') {
      setHirerJobs([]);
      return;
    }
    let cancelled = false;
    setJobsLoading(true);
    void getMyJobPostings(profile.id, 'active')
      .then((jobs) => {
        if (!cancelled) setHirerJobs(jobs);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setHirerJobs([]);
      })
      .finally(() => {
        if (!cancelled) setJobsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profile.id, effectiveListRole, browseOnlyMode]);

  useEffect(() => {
    if (!canApplyJobs || hirerJobs.length === 0) {
      setAppliedJobIds(new Set());
      return;
    }
    let cancelled = false;
    void (async () => {
      const next = new Set<string>();
      await Promise.all(
        hirerJobs.map(async (j) => {
          try {
            const app = await getFreelancerApplicationForJob(j.id, currentUser.id);
            if (app) next.add(j.id);
          } catch {
            /* ignore */
          }
        }),
      );
      if (!cancelled) setAppliedJobIds(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [hirerJobs, canApplyJobs, currentUser.id]);

  const viewerSkillsMatchJob = (job: JobPosting): boolean => {
    const req = job.skillsRequired ?? [];
    if (req.length === 0) return true;
    const have = new Set((currentUser.skills ?? []).map((s) => s.toLowerCase().trim()));
    return req.some((r) => have.has(r.toLowerCase().trim()));
  };

  const viewerMeetsExperience = (job: JobPosting): boolean => {
    if (job.yearsOfExperienceRequired == null) return true;
    const yoe = currentUser.yearsOfExperience;
    if (yoe == null) return false;
    return yoe >= job.yearsOfExperienceRequired;
  };

  const handleApplyToJob = async (job: JobPosting) => {
    if (!canApplyJobs) return;
    if (appliedJobIds.has(job.id)) return;
    if (!viewerSkillsMatchJob(job) || !viewerMeetsExperience(job)) {
      errorToast('Hindi pa tugma', 'Kailangan ang skills o karanasan sa post na ito.');
      return;
    }
    setApplyingJobId(job.id);
    try {
      await applyToJob(job.id, currentUser.id, `Application mula sa Swipe profile preview — ${job.title}.`);
      setAppliedJobIds((prev) => new Set(prev).add(job.id));
      successToast('Naipadala ang application', 'Titingnan ito ng client.');
    } catch (e) {
      errorToast('Hindi na-apply', e instanceof Error ? e.message : 'Subukan ulit.');
    } finally {
      setApplyingJobId(null);
    }
  };

  const revealPrivate = isMatched;
  const displayName = revealPrivate ? profile.name : browseRoleLabel(browseRole);

  const distance =
    currentUser?.location?.lat && profile?.location?.lat
      ? calculateDistance(
          currentUser.location.lat,
          currentUser.location.lng,
          profile.location.lat,
          profile.location.lng,
        )
      : 0; // Default to 0 if location data is missing

  // For MVP, use single photo if available
  const photos = profile.photoURL
    ? [profile.photoURL]
    : ['https://via.placeholder.com/400x600?text=No+Photo'];
  const [currentPhotoIndex, setCurrentPhotoIndex] = React.useState(0);
  // Auto-switch to messages tab if viewing a matched profile
  const [activeTab, setActiveTab] = useState<
    'overview' | 'portfolio' | 'certifications' | 'reviews' | 'messages'
  >((defaultTab as any) || (isMatched ? 'messages' : 'overview'));
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [reportReason, setReportReason] = useState<string>('');
  const [reportDescription, setReportDescription] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);

  const handleReport = async () => {
    if (!reportReason || !reportDescription.trim()) {
      alert('Please select a reason and provide a description');
      return;
    }

    setIsReporting(true);
    try {
      await reportUser(currentUser.id, profile.id, reportReason as any, reportDescription);
      alert('Report submitted successfully. Our team will review it shortly.');
      setShowReportModal(false);
      setReportReason('');
      setReportDescription('');
    } catch (error) {
      console.error('Error reporting user:', error);
      alert('Failed to submit report. Please try again.');
    } finally {
      setIsReporting(false);
    }
  };

  const handleBlock = async () => {
    setIsBlocking(true);
    try {
      await blockUser(currentUser.id, profile.id, 'Blocked via profile view');
      alert(
        `${profile.name} has been blocked. They will no longer appear in your recommendations.`,
      );
      setShowBlockConfirm(false);
      onClose(); // Close modal after blocking
    } catch (error) {
      console.error('Error blocking user:', error);
      alert('Failed to block user. Please try again.');
    } finally {
      setIsBlocking(false);
    }
  };

  if (browseOnlyMode) {
    return (
      <motion.div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="absolute inset-x-0 bottom-0 max-h-[85vh] bg-wh rounded-t-3xl overflow-hidden flex flex-col shadow-2xl"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-12 h-12 bg-wh backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-i0/5 transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6 text-i1" />
          </button>

          <div className="relative h-52 bg-i1/10 flex-shrink-0">
            <img
              src={photos[0]}
              alt={displayName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-i0/50 to-transparent" />
            {personaBadge ? (
              <div className="absolute bottom-4 left-4 z-20 inline-flex items-center px-4 py-2 rounded-full font-body text-xs font-bold tracking-tight bg-d60 text-wh border-2 border-d50 shadow-lg">
                {personaBadge}
              </div>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto p-6 pb-8 space-y-4">
            <div>
              <h2 className="font-brand text-2xl font-extrabold text-i0">{displayName}</h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-sm text-i2">
                <span className="inline-flex items-center gap-1 font-body font-semibold">
                  <MapPin className="w-4 h-4" />
                  {distance.toFixed(1)} km
                </span>
                {profile.rating != null ? (
                  <span className="inline-flex items-center gap-1 font-body font-semibold">
                    <Star className="w-4 h-4 fill-g50 text-g50" />
                    {profile.rating.toFixed(1)}
                  </span>
                ) : null}
              </div>
            </div>

            {profile.hourlyRate != null ? (
              <p className="font-body font-bold text-d60 text-lg">
                {formatPHP(profile.hourlyRate)}/hr
              </p>
            ) : null}

            {profile.skills.length > 0 ? (
              <div>
                <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide mb-2">
                  Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.slice(0, 8).map((skill) => (
                    <span
                      key={skill}
                      className="text-xs px-2.5 py-1 bg-d5 text-d70 rounded-full font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="font-body text-sm text-i1 leading-relaxed">
              Kumpletuhin ang profile mo para makita ang buong detalye, portfolio, at makipag-chat
              pagkatapos mag-match.
            </p>

            <div className="space-y-3 pt-2">
              <Button
                size="lg"
                fullWidth
                className="bg-d60 text-wh hover:bg-d50 font-body font-bold"
                onClick={() => {
                  onRequireCompleteProfile?.();
                  onClose();
                }}
              >
                Kumpletuhin ang profile
              </Button>
              <Button size="lg" fullWidth variant="outline" onClick={onClose}>
                Sarado
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="absolute inset-0 bg-white rounded-t-3xl overflow-hidden flex flex-col"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        style={{ top: '10%' }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-12 h-12 bg-wh backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-i0/5 transition-colors"
        >
          <X className="w-6 h-6 text-i1" />
        </button>

        {/* Report Button */}
        <button
          onClick={() => setShowReportModal(true)}
          className="absolute top-4 left-4 z-10 w-12 h-12 bg-wh backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-neg/10 transition-colors"
          title="Report user"
        >
          <Flag className="w-5 h-5 text-i1" />
        </button>

        {/* Photo Gallery */}
        <div className="relative h-80 bg-i1/10">
          <img
            src={photos[currentPhotoIndex]}
            alt={displayName}
            className="w-full h-full object-cover"
          />

          {personaBadge ? (
            <div className="absolute bottom-4 left-4 z-20 inline-flex items-center px-4 py-2 rounded-full font-body text-xs font-bold tracking-tight bg-d60 text-wh border-2 border-d50 shadow-lg pointer-events-none">
              {personaBadge}
            </div>
          ) : null}

          {/* Photo Indicators */}
          {photos.length > 1 && (
            <div className="absolute top-4 left-4 right-16 flex gap-1">
              {photos.map((_, index) => (
                <div
                  key={index}
                  className={`flex-1 h-1.5 rounded-full ${
                    index === currentPhotoIndex ? 'bg-wh' : 'bg-wh/30'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Photo Navigation */}
          {photos.length > 1 && (
            <div className="absolute inset-0 flex">
              <button
                className="flex-1"
                onClick={() => setCurrentPhotoIndex(Math.max(0, currentPhotoIndex - 1))}
              />
              <button
                className="flex-1"
                onClick={() =>
                  setCurrentPhotoIndex(Math.min(photos.length - 1, currentPhotoIndex + 1))
                }
              />
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-line bg-wh">
          <div className="flex overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-d60 text-d60'
                  : 'border-transparent text-i2 hover:text-i0'
              }`}
            >
              <FileText className="w-5 h-5" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'portfolio'
                  ? 'border-d60 text-d60'
                  : 'border-transparent text-i2 hover:text-i0'
              }`}
            >
              <Image className="w-5 h-5" />
              Portfolio
              {profile.portfolioItems && profile.portfolioItems.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.portfolioItems.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('certifications')}
              className={`flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'certifications'
                  ? 'border-d60 text-d60'
                  : 'border-transparent text-i2 hover:text-i0'
              }`}
            >
              <Award className="w-5 h-5" />
              Certifications
              {profile.certifications && profile.certifications.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.certifications.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'reviews'
                  ? 'border-d60 text-d60'
                  : 'border-transparent text-i2 hover:text-i0'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              Reviews
              {profile.testimonials && profile.testimonials.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.testimonials.length}
                </span>
              )}
            </button>
            {isMatched && (
              <button
                onClick={() => setActiveTab('messages')}
                className={`flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap border-b-2 transition-colors relative ${
                  activeTab === 'messages'
                    ? 'border-d60 text-d60'
                    : 'border-transparent text-d60 hover:text-d50'
                }`}
              >
                <MessageSquare className="w-5 h-5" />
                Messages
                {activeTab !== 'messages' && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-d60 rounded-full animate-pulse"></span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Safe Meetup Guidelines Banner */}
                <div className="bg-a50/10 border border-a50/30 rounded-2xl p-4">
                  <div className="flex items-start gap-3">
                    <Shield className="w-6 h-6 text-a50 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-brand font-bold text-i0 text-lg mb-1">Safety First</h4>
                      <p className="font-body text-base text-i1 leading-relaxed">
                        Always meet in public places, verify credentials, and share your location
                        with trusted contacts.
                      </p>
                    </div>
                  </div>
                </div>

                {effectiveListRole === 'hiring-manager' && (
                  <div className="rounded-2xl border border-line bg-d5/60 p-4">
                    <h3 className="font-brand text-lg font-bold text-i0 mb-3 flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-d60 shrink-0" />
                      Mga job post
                    </h3>
                    {jobsLoading ? (
                      <div className="flex items-center justify-center gap-2 py-8 text-i2">
                        <Loader2 className="w-6 h-6 animate-spin text-d60" />
                        <span className="font-body text-sm">Kinukuha ang mga post…</span>
                      </div>
                    ) : hirerJobs.length === 0 ? (
                      <p className="font-body text-sm text-i2">Walang aktibong job post sa ngayon.</p>
                    ) : (
                      <ul className="space-y-3">
                        {hirerJobs.map((job) => {
                          const skillsOk = viewerSkillsMatchJob(job);
                          const expOk = viewerMeetsExperience(job);
                          const eligible = skillsOk && expOk;
                          const applied = appliedJobIds.has(job.id);
                          const applying = applyingJobId === job.id;
                          return (
                            <li
                              key={job.id}
                              className="rounded-xl border border-line bg-wh p-4 space-y-3 shadow-sm"
                            >
                              <div>
                                <h4 className="font-body font-bold text-base text-i0">{job.title}</h4>
                                <p className="font-body text-sm text-i2 line-clamp-2 mt-1 leading-relaxed">
                                  {job.description}
                                </p>
                              </div>
                              {job.skillsRequired?.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {job.skillsRequired.map((s) => (
                                    <Badge key={s} variant="secondary" size="sm" className="font-body">
                                      {s}
                                    </Badge>
                                  ))}
                                </div>
                              ) : null}
                              <p className="font-body text-sm font-bold text-d60">
                                {formatPHP(job.budget.min)} – {formatPHP(job.budget.max)} ·{' '}
                                {job.budget.type}
                              </p>
                              {canApplyJobs ? (
                                applied ? (
                                  <p className="font-body text-sm font-bold text-pos">Naka-apply ka na</p>
                                ) : eligible ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="bg-a50 text-wh hover:bg-a60 font-body font-bold border-0"
                                    disabled={applying}
                                    onClick={() => void handleApplyToJob(job)}
                                  >
                                    {applying ? (
                                      <span className="flex items-center gap-2">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Nag-a-apply…
                                      </span>
                                    ) : (
                                      'Mag-apply'
                                    )}
                                  </Button>
                                ) : (
                                  <p className="font-body text-xs text-i3 leading-relaxed">
                                    Hindi pa tugma ang iyong skills o taon ng karanasan sa hinahanap sa post na
                                    ito.
                                  </p>
                                )
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {/* Header */}
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h2 className="font-brand text-3xl font-extrabold text-i0">{displayName}</h2>
                      <div className="flex items-center gap-2 mt-2 text-i2">
                        <MapPin className="w-5 h-5" />
                        <span className="font-body text-base font-semibold">
                          {distance.toFixed(1)} km away
                        </span>
                      </div>
                      {revealPrivate && profile.location.address ? (
                        <p className="font-body text-base text-i2 mt-1">
                          {profile.location.address}
                        </p>
                      ) : !revealPrivate ? (
                        <p className="font-body text-sm text-i3 mt-1">
                          Ang eksaktong address ay para lamang sa magkakatugma.
                        </p>
                      ) : null}
                    </div>
                    {profile.verificationTier && profile.verificationTier >= 2 && (
                      <Badge variant="success">
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Tier {profile.verificationTier}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Bio & Tagline */}
                {(profile.tagline || profile.bio) && (
                  <div>
                    {profile.tagline && (
                      <div className="flex items-center gap-2 mb-2">
                        <Briefcase className="w-5 h-5 text-i2" />
                        <p className="font-body text-base font-bold text-i0">{profile.tagline}</p>
                      </div>
                    )}
                    {profile.bio && (
                      <p className="font-body text-base text-i1 leading-relaxed">{profile.bio}</p>
                    )}
                  </div>
                )}

                {/* Years of Experience */}
                {profile.yearsOfExperience && (
                  <div className="flex items-center gap-3 px-5 py-4 bg-d10 rounded-2xl">
                    <Award className="w-6 h-6 text-d60" />
                    <span className="font-body font-bold text-base text-d60">
                      {profile.yearsOfExperience}{' '}
                      {profile.yearsOfExperience === 1 ? 'Year' : 'Years'} of Experience
                    </span>
                  </div>
                )}

                {/* Skills */}
                <div>
                  <h3 className="font-brand text-xl font-bold text-i0 mb-3">Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, idx) => {
                      // Alternate between brand colors for better visual hierarchy
                      const variants: Array<'default' | 'secondary' | 'success'> = [
                        'default',
                        'secondary',
                        'success',
                      ];
                      return (
                        <Badge key={skill} variant={variants[idx % 3]} size="md">
                          {skill}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                {/* Availability */}
                {profile.availability && (
                  <div>
                    <h3 className="font-brand text-xl font-bold text-i0 mb-3 flex items-center gap-2">
                      <Calendar className="w-6 h-6" />
                      Availability
                    </h3>
                    {profile.availability.availableNow && (
                      <div className="px-4 py-3 bg-pos/10 text-pos rounded-2xl text-base font-body font-bold inline-block">
                        Available Now
                      </div>
                    )}
                  </div>
                )}

                {/* Stats/Reputation */}
                {(profile.rating || profile.completionRate || profile.responseTime) && (
                  <div>
                    <h3 className="font-brand text-xl font-bold text-i0 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-6 h-6" />
                      Reputation
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {profile.rating && (
                        <div className="p-5 bg-i0/5 rounded-2xl text-center">
                          <div className="flex items-center justify-center gap-1 text-g50 mb-2">
                            <Star className="w-6 h-6 fill-current" />
                            <span className="font-brand text-3xl font-extrabold text-i0">
                              {profile.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="font-body text-base font-semibold text-i2">
                            Average Rating
                          </p>
                        </div>
                      )}
                      {profile.completionRate !== undefined && (
                        <div className="p-5 bg-i0/5 rounded-2xl text-center">
                          <p className="font-brand text-3xl font-extrabold text-i0 mb-2">
                            {profile.completionRate}%
                          </p>
                          <p className="font-body text-base font-semibold text-i2">
                            Completion Rate
                          </p>
                        </div>
                      )}
                      {profile.responseTime !== undefined && (
                        <div className="p-5 bg-i0/5 rounded-2xl text-center">
                          <div className="flex items-center justify-center gap-1 mb-2">
                            <Clock className="w-5 h-5 text-i2" />
                            <span className="font-brand text-3xl font-extrabold text-i0">
                              {profile.responseTime}h
                            </span>
                          </div>
                          <p className="font-body text-base font-semibold text-i2">Response Time</p>
                        </div>
                      )}
                      {/* Would hire again placeholder - will be calculated from reviews */}
                      {profile.completionRate && profile.completionRate > 90 && (
                        <div className="p-5 bg-pos/10 rounded-2xl text-center border-2 border-pos/30">
                          <p className="font-brand text-3xl font-extrabold text-pos mb-2">95%</p>
                          <p className="font-body text-base font-bold text-pos">Would Hire Again</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Languages & Service Areas */}
                {(profile.languages || profile.serviceAreas) && (
                  <div className="grid grid-cols-1 gap-4">
                    {profile.languages && profile.languages.length > 0 && (
                      <div>
                        <h4 className="font-body text-base font-bold text-i0 mb-2">Languages</h4>
                        <div className="flex flex-wrap gap-2">
                          {profile.languages.map((lang) => (
                            <Badge
                              key={lang}
                              variant="default"
                              className="bg-i0/5 text-i0 font-body font-semibold"
                            >
                              {lang}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {profile.serviceAreas && profile.serviceAreas.length > 0 && (
                      <div>
                        <h4 className="font-body text-base font-bold text-i0 mb-2">
                          Service Areas
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {profile.serviceAreas.map((area) => (
                            <Badge
                              key={area}
                              variant="default"
                              className="bg-i0/5 text-i0 font-body font-semibold"
                            >
                              <MapPin className="w-4 h-4 mr-1" />
                              {area}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Work History */}
                {profile.workHistory && profile.workHistory.length > 0 && (
                  <div>
                    <h3 className="font-brand text-xl font-bold text-i0 mb-3 flex items-center gap-2">
                      <Briefcase className="w-6 h-6" />
                      Work History
                    </h3>
                    <div className="space-y-3">
                      {profile.workHistory.map((work) => (
                        <div key={work.id} className="p-5 bg-i0/5 rounded-2xl">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-body font-bold text-base text-i0">{work.role}</h4>
                              {work.company && (
                                <p className="font-body text-base text-i2">{work.company}</p>
                              )}
                            </div>
                            {work.isCurrentJob && (
                              <Badge variant="success" size="sm">
                                Current
                              </Badge>
                            )}
                          </div>
                          <p className="font-body text-sm text-i2 mb-2">
                            {work.startDate.toLocaleDateString()} -{' '}
                            {work.endDate ? work.endDate.toLocaleDateString() : 'Present'}
                          </p>
                          {work.description && (
                            <p className="font-body text-base text-i1">{work.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Member Since */}
                <div className="text-center font-body text-base text-i2">
                  Member since {profile.createdAt.toLocaleDateString()}
                </div>
              </div>
            )}

            {/* Portfolio Tab */}
            {activeTab === 'portfolio' && (
              <PortfolioTab items={profile.portfolioItems || []} skills={profile.skills} />
            )}

            {/* Certifications Tab */}
            {activeTab === 'certifications' && (
              <CertificationsTab certifications={profile.certifications || []} />
            )}

            {/* Reviews Tab */}
            {activeTab === 'reviews' && (
              <ReviewsTab
                testimonials={profile.testimonials || []}
                overallRating={profile.rating || 0}
              />
            )}

            {/* Messages Tab - Only for matched users */}
            {activeTab === 'messages' && isMatched && (
              <div className="space-y-4">
                <div className="bg-d10 border border-d30 rounded-2xl p-4">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-6 h-6 text-d60 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-brand font-bold text-d60 text-lg mb-1">
                        Start a Conversation
                      </h4>
                      <p className="font-body text-base text-i1 leading-relaxed">
                        You matched with {profile.name}! Send them a message to get started.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Simple Message Interface */}
                <div className="space-y-3">
                  <div className="bg-i0/5 rounded-2xl p-5 text-center font-body text-base text-i2">
                    No messages yet. Say hello! 👋
                  </div>

                  {/* Message Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type a message..."
                      className="flex-1 h-14 px-5 bg-i0/5 rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 border-2 border-transparent focus:border-d60"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                          console.log('Send message:', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <button
                      className="px-6 h-14 bg-d60 text-wh rounded-2xl font-body font-bold text-base hover:bg-d50 transition-colors shadow-lg"
                      onClick={() => {
                        const input = document.querySelector(
                          'input[placeholder="Type a message..."]',
                        ) as HTMLInputElement;
                        if (input && input.value.trim()) {
                          console.log('Send message:', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Send
                    </button>
                  </div>

                  <p className="font-body text-sm text-i2 text-center">
                    💡 Tip: Start by introducing yourself and your project needs
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-6 bg-wh border-t border-line space-y-3">
          {isMatched ? (
            // Matched Profile Actions
            <>
              <Button
                size="lg"
                fullWidth
                onClick={() => setActiveTab('messages')}
                icon={<MessageSquare className="w-5 h-5" />}
                className="bg-d60 text-wh hover:bg-d50 shadow-lg font-body font-bold text-base"
              >
                Send Message
              </Button>

              {/* Unmatch Button */}
              {onUnmatch && (
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to unmatch with ${profile.name}? This cannot be undone.`,
                      )
                    ) {
                      onUnmatch();
                    }
                  }}
                  className="w-full py-3 text-base text-neg hover:text-neg/80 hover:bg-neg/10 font-body font-bold flex items-center justify-center gap-2 rounded-2xl transition-colors"
                >
                  <UserX className="w-5 h-5" />
                  Unmatch
                </button>
              )}
            </>
          ) : (
            // Non-matched Profile Actions
            <>
              <div className="flex gap-3">
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 font-body font-bold text-base border-2 border-line hover:border-i2 hover:bg-i0/5"
                  onClick={onPass}
                  icon={<Ban className="w-5 h-5" />}
                >
                  Pass
                </Button>
                <Button
                  size="lg"
                  className="flex-1 bg-d60 text-wh hover:bg-d50 font-body font-bold text-base shadow-lg"
                  onClick={onLike}
                  icon={<Handshake className="w-5 h-5" />}
                >
                  Like
                </Button>
              </div>

              {/* Block Button */}
              <button
                onClick={() => setShowBlockConfirm(true)}
                className="w-full py-3 text-base text-neg hover:text-neg/80 font-body font-bold flex items-center justify-center gap-2 hover:bg-neg/10 rounded-2xl transition-colors"
              >
                <UserX className="w-5 h-5" />
                Block {profile.name}
              </button>
            </>
          )}
        </div>

        {/* Floating Quick Message Button - Only for matched profiles on non-message tabs */}
        {isMatched && activeTab !== 'messages' && (
          <motion.button
            onClick={() => setActiveTab('messages')}
            className="fixed bottom-24 right-6 w-16 h-16 bg-d60 text-wh rounded-full shadow-2xl flex items-center justify-center z-30 hover:bg-d50 transition-all"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            <MessageSquare className="w-7 h-7" />
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-neg rounded-full border-2 border-wh animate-pulse"></span>
          </motion.button>
        )}

        {/* Report Modal */}
        <AnimatePresence>
          {showReportModal && (
            <motion.div
              className="absolute inset-0 bg-black/50 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReportModal(false)}
            >
              <motion.div
                className="bg-white rounded-2xl p-6 max-w-md w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900">Report User</h3>
                  <button onClick={() => setShowReportModal(false)}>
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for reporting
                    </label>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16A696] focus:border-transparent"
                    >
                      <option value="">Select a reason</option>
                      <option value="harassment">Harassment or threatening behavior</option>
                      <option value="fake-profile">Fake or impersonated profile</option>
                      <option value="inappropriate-content">Inappropriate content</option>
                      <option value="spam">Spam or commercial solicitation</option>
                      <option value="safety-concern">Safety concern</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={reportDescription}
                      onChange={(e) => setReportDescription(e.target.value)}
                      placeholder="Please provide details about this report..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16A696] focus:border-transparent resize-none"
                    />
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="flex gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-amber-800">
                        False reports may result in account suspension. Please only report genuine
                        concerns.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowReportModal(false)}
                      disabled={isReporting}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 bg-red-600 hover:bg-red-700"
                      onClick={handleReport}
                      disabled={isReporting || !reportReason || !reportDescription.trim()}
                    >
                      {isReporting ? 'Submitting...' : 'Submit Report'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Block Confirmation Modal */}
        <AnimatePresence>
          {showBlockConfirm && (
            <motion.div
              className="absolute inset-0 bg-black/50 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBlockConfirm(false)}
            >
              <motion.div
                className="bg-white rounded-2xl p-6 max-w-sm w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserX className="w-6 h-6 text-red-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Block {profile.name}?</h3>
                  <p className="text-base text-gray-600 mb-6">
                    They won't be able to see your profile or contact you. You can unblock them
                    later in settings.
                  </p>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowBlockConfirm(false)}
                      disabled={isBlocking}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 bg-red-600 hover:bg-red-700"
                      onClick={handleBlock}
                      disabled={isBlocking}
                    >
                      {isBlocking ? 'Blocking...' : 'Block'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
