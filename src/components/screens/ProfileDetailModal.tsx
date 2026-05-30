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
  Heart,
  Image,
  Loader2,
  MapPin,
  MessageSquare,
  Shield,
  Star,
  Sparkles,
  TrendingUp,
  UserX,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { resolveBrowseRole } from '../../lib/browseProfileRole';
import { formatSkillOfferingRate } from '../../lib/skillOfferingFormat';
import {
  getSkillOfferingsForWorker,
  hirerHasSkillOfferingInterest,
  recordSkillOfferingInterest,
} from '../../lib/skillOfferingAPI';
import { applyToJob, getFreelancerApplicationForJob, getMyJobPostings } from '../../lib/jobAPI';
import { blockUser, reportUser } from '../../lib/safetyFeatures';
import type { JobPosting, SkillOffering, UserProfile } from '../../types/matching';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar, Badge, Button, useErrorToast, useSuccessToast } from '../ui';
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
  /** Hirer peeking a worker: express interest on skill offerings (optional) */
  skillInterestViewer?: { userId: string; displayName: string };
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
  skillInterestViewer,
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

  const [skillOfferings, setSkillOfferings] = useState<SkillOffering[]>([]);
  const [skillOfferingsLoading, setSkillOfferingsLoading] = useState(false);
  const [hirerInterestByOfferingId, setHirerInterestByOfferingId] = useState<
    Record<string, boolean>
  >({});
  const [skillInterestSubmittingId, setSkillInterestSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    if (browseOnlyMode || effectiveListRole !== 'freelancer' || !profile.id) {
      setSkillOfferings([]);
      setSkillOfferingsLoading(false);
      return;
    }
    let cancelled = false;
    setSkillOfferingsLoading(true);
    void getSkillOfferingsForWorker(profile.id)
      .then((list) => {
        if (!cancelled) setSkillOfferings(list);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setSkillOfferings([]);
      })
      .finally(() => {
        if (!cancelled) setSkillOfferingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profile.id, effectiveListRole, browseOnlyMode]);

  const skillOfferingIdsKey = useMemo(
    () => skillOfferings.map((o) => o.id).slice().sort().join('|'),
    [skillOfferings],
  );

  useEffect(() => {
    if (
      !skillInterestViewer ||
      effectiveListRole !== 'freelancer' ||
      skillOfferings.length === 0 ||
      profile.id === skillInterestViewer.userId
    ) {
      setHirerInterestByOfferingId({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const next: Record<string, boolean> = {};
      await Promise.all(
        skillOfferings.map(async (o) => {
          try {
            next[o.id] = await hirerHasSkillOfferingInterest(o.id, skillInterestViewer.userId);
          } catch {
            next[o.id] = false;
          }
        }),
      );
      if (!cancelled) setHirerInterestByOfferingId(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [skillInterestViewer?.userId, skillOfferingIdsKey, effectiveListRole, profile.id]);

  const handleRecordSkillInterest = useCallback(
    async (offeringId: string) => {
      if (!skillInterestViewer || profile.id === skillInterestViewer.userId) return;
      setSkillInterestSubmittingId(offeringId);
      try {
        await recordSkillOfferingInterest(
          offeringId,
          skillInterestViewer.userId,
          skillInterestViewer.displayName,
        );
        setHirerInterestByOfferingId((prev) => ({ ...prev, [offeringId]: true }));
        successToast('Naipadala ang interes', 'Makikita ito ng manggagawa.');
      } catch (e) {
        errorToast('Hindi naipadala', e instanceof Error ? e.message : 'Subukan ulit.');
      } finally {
        setSkillInterestSubmittingId(null);
      }
    },
    [skillInterestViewer, profile.id, successToast, errorToast],
  );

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
  const displayName = revealPrivate ? profile.name : formatPublicDisplayName(profile.name);

  const distance =
    currentUser?.location?.lat && profile?.location?.lat
      ? calculateDistance(
          currentUser.location.lat,
          currentUser.location.lng,
          profile.location.lat,
          profile.location.lng,
        )
      : 0; // Default to 0 if location data is missing

  // Build full photo carousel: profile photo first, then portfolio images
  const photos = React.useMemo(() => {
    const imgs: string[] = [];
    if (profile.photoURL) imgs.push(profile.photoURL);
    for (const item of profile.portfolioItems ?? []) {
      for (const img of item.images ?? []) {
        if (img && !imgs.includes(img)) imgs.push(img);
      }
    }
    return imgs;
  }, [profile.photoURL, profile.portfolioItems]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = React.useState(0);

  // Auto-switch to messages tab if viewing a matched profile
  const [activeTab, setActiveTab] = useState<
    'overview' | 'portfolio' | 'certifications' | 'reviews' | 'messages'
  >((defaultTab as any) || (isMatched ? 'messages' : 'overview'));
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [showUnmatchConfirm, setShowUnmatchConfirm] = useState(false);
  const [reportReason, setReportReason] = useState<string>('');
  const [reportDescription, setReportDescription] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [inlineMessage, setInlineMessage] = useState('');

  const handleReport = async () => {
    if (!reportReason || !reportDescription.trim()) {
      errorToast('Hindi kumpleto', 'Pumili ng dahilan at magbigay ng paliwanag.');
      return;
    }

    setIsReporting(true);
    try {
      await reportUser(currentUser.id, profile.id, reportReason as any, reportDescription);
      successToast('Naipadala ang ulat', 'Ire-review ito ng aming team.');
      setShowReportModal(false);
      setReportReason('');
      setReportDescription('');
    } catch (error) {
      console.error('Error reporting user:', error);
      errorToast('Hindi naisumite', 'Subukan ulit.');
    } finally {
      setIsReporting(false);
    }
  };

  const handleBlock = async () => {
    setIsBlocking(true);
    try {
      await blockUser(currentUser.id, profile.id, 'Blocked via profile view');
      successToast(`Na-block na si ${profile.name}`, 'Hindi na sila makikita sa iyong mga rekomendasyon.');
      setShowBlockConfirm(false);
      onClose();
    } catch (error) {
      console.error('Error blocking user:', error);
      errorToast('Hindi na-block', 'Subukan ulit.');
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
            {photos[0] ? (
              <img src={photos[0]} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-d10 to-d30">
                <Avatar name={displayName} size={80} />
              </div>
            )}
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
        className="absolute inset-x-0 bottom-0 top-[8%] bg-white rounded-t-3xl overflow-hidden flex flex-col"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          aria-label="Isara"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-12 h-12 bg-wh backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-i0/5 transition-colors"
        >
          <X className="w-6 h-6 text-i1" />
        </button>

        {/* Report Button */}
        <button
          type="button"
          aria-label="I-report ang user na ito"
          onClick={() => setShowReportModal(true)}
          className="absolute top-4 left-4 z-10 w-12 h-12 bg-wh backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-neg/10 transition-colors"
        >
          <Flag className="w-5 h-5 text-i1" />
        </button>

        {/* Hero Photo Section — full carousel: profile photo → portfolio */}
        <div
          className="relative flex-shrink-0 bg-i0 overflow-hidden"
          style={{ height: '380px' }}
        >
          {photos[currentPhotoIndex] ? (
            <img
              key={photos[currentPhotoIndex]}
              src={photos[currentPhotoIndex]}
              alt={`${displayName} — photo ${currentPhotoIndex + 1}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              {/* Ambient glows */}
              <div className="absolute -top-32 -right-32 w-96 h-96 bg-wh/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-32 -left-32 w-[30rem] h-[30rem] bg-d80/40 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-br from-d80 via-d60 to-d50" />
              {/* Glassmorphism initials */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative z-10 w-40 h-40 rounded-full border border-wh/20 bg-wh/10 backdrop-blur-md flex items-center justify-center shadow-2xl ring-1 ring-white/10">
                  <span className="font-brand font-extrabold text-7xl text-wh tracking-tight drop-shadow-lg">
                    {profile.initials || displayName.substring(0, 2).toUpperCase()}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Bottom gradient for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-i0/80 via-i0/10 to-transparent pointer-events-none" />

          {/* Photo strip indicators — always show when multiple photos */}
          {photos.length > 1 && (
            <div className="absolute top-3 left-4 right-4 flex gap-1 z-20 pointer-events-none">
              {photos.map((_, idx) => (
                <div
                  key={idx}
                  className={`flex-1 h-[3px] rounded-full transition-all duration-200 ${
                    idx === currentPhotoIndex
                      ? 'bg-wh shadow-[0_1px_4px_rgba(0,0,0,0.5)]'
                      : 'bg-wh/40'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Left / right tap navigation */}
          {photos.length > 1 && (
            <div className="absolute inset-0 flex z-10">
              <button
                type="button"
                aria-label="Previous photo"
                className="w-1/3 h-full"
                onClick={() => setCurrentPhotoIndex((i) => Math.max(0, i - 1))}
              />
              <button
                type="button"
                aria-label="Next photo"
                className="w-2/3 h-full"
                onClick={() => setCurrentPhotoIndex((i) => Math.min(photos.length - 1, i + 1))}
              />
            </div>
          )}

          {/* Persona badge */}
          {personaBadge ? (
            <div className="absolute bottom-16 left-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-body text-[11px] font-bold uppercase tracking-wide bg-d60 text-wh shadow-lg pointer-events-none">
              {personaBadge}
            </div>
          ) : null}

          {/* Rate badge */}
          {(profile.hourlyRate || profile.dailyRate) && (
            <div className="absolute bottom-16 right-4 z-20 flex items-baseline gap-1 bg-wh/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-lg pointer-events-none">
              <span className="font-brand font-extrabold text-xl text-g50">
                {profile.dailyRate != null ? formatPHP(profile.dailyRate) : formatPHP(profile.hourlyRate!)}
              </span>
              <span className="font-body text-xs text-i3 font-medium">
                {profile.dailyRate != null ? '/day' : '/hr'}
              </span>
            </div>
          )}

          {/* Photo counter pill (bottom-centre) */}
          {photos.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <span className="bg-i0/60 backdrop-blur-sm text-wh font-body font-bold text-xs px-3 py-1 rounded-full">
                {currentPhotoIndex + 1} / {photos.length}
              </span>
            </div>
          )}
        </div>

        {/* Tab Navigation — 2026: spring-animated indicator */}
        <div className="border-b border-line bg-wh">
          <div className="flex overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`relative flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap transition-colors ${
                activeTab === 'overview' ? 'text-d60' : 'text-i2 hover:text-i0'
              }`}
            >
              <FileText className="w-5 h-5" />
              Overview
              {activeTab === 'overview' && (
                <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
              )}
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`relative flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap transition-colors ${
                activeTab === 'portfolio' ? 'text-d60' : 'text-i2 hover:text-i0'
              }`}
            >
              <Image className="w-5 h-5" />
              Portfolio
              {profile.portfolioItems && profile.portfolioItems.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.portfolioItems.length}
                </span>
              )}
              {activeTab === 'portfolio' && (
                <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
              )}
            </button>
            <button
              onClick={() => setActiveTab('certifications')}
              className={`relative flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap transition-colors ${
                activeTab === 'certifications' ? 'text-d60' : 'text-i2 hover:text-i0'
              }`}
            >
              <Award className="w-5 h-5" />
              Certifications
              {profile.certifications && profile.certifications.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.certifications.length}
                </span>
              )}
              {activeTab === 'certifications' && (
                <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
              )}
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`relative flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap transition-colors ${
                activeTab === 'reviews' ? 'text-d60' : 'text-i2 hover:text-i0'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              Reviews
              {profile.testimonials && profile.testimonials.length > 0 && (
                <span className="ml-1 px-2.5 py-1 bg-d10 text-d60 text-sm font-bold rounded-full">
                  {profile.testimonials.length}
                </span>
              )}
              {activeTab === 'reviews' && (
                <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
              )}
            </button>
            {isMatched && (
              <button
                onClick={() => setActiveTab('messages')}
                className={`relative flex items-center gap-2 px-6 py-4 text-base font-body font-bold whitespace-nowrap transition-colors ${
                  activeTab === 'messages' ? 'text-d60' : 'text-d60/70 hover:text-d60'
                }`}
              >
                <MessageSquare className="w-5 h-5" />
                Messages
                {activeTab !== 'messages' && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-d60 rounded-full animate-pulse"></span>
                )}
                {activeTab === 'messages' && (
                  <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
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

                {/* Stats/Reputation — Brand 2026: semantic color tokens */}
                {(profile.rating || profile.completionRate || profile.responseTime) && (
                  <div>
                    <h3 className="font-brand text-xl font-bold text-i0 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-6 h-6 text-d60" />
                      Reputation
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {profile.rating && (
                        <div className="p-4 bg-g10 rounded-2xl text-center border border-g50/20">
                          <div className="flex items-center justify-center gap-1 text-g50 mb-1">
                            <Star className="w-5 h-5 fill-current" />
                            <span className="font-brand text-3xl font-extrabold text-i0">
                              {profile.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="font-body text-sm font-semibold text-i2">Avg Rating</p>
                        </div>
                      )}
                      {profile.completionRate !== undefined && (
                        <div className="p-4 bg-pos-bg rounded-2xl text-center border border-pos/20">
                          <p className="font-brand text-3xl font-extrabold text-pos mb-1">
                            {profile.completionRate}%
                          </p>
                          <p className="font-body text-sm font-semibold text-i2">Completion</p>
                        </div>
                      )}
                      {profile.responseTime !== undefined && (
                        <div className="p-4 bg-d5 rounded-2xl text-center border border-d30">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Clock className="w-4 h-4 text-d60" />
                            <span className="font-brand text-3xl font-extrabold text-d60">
                              {profile.responseTime}h
                            </span>
                          </div>
                          <p className="font-body text-sm font-semibold text-i2">Response</p>
                        </div>
                      )}
                      {profile.completionRate && profile.completionRate > 90 && (
                        <div className="p-4 bg-pos-bg rounded-2xl text-center border border-pos/30">
                          <p className="font-brand text-3xl font-extrabold text-pos mb-1">95%</p>
                          <p className="font-body text-sm font-bold text-pos">Rehire Rate</p>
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
              <div className="space-y-5">
                {effectiveListRole === 'freelancer' ? (
                  <div className="rounded-2xl border-2 border-line bg-wh p-3.5 shadow-sm">
                    <h3 className="font-brand mb-2 flex items-center gap-2 text-base font-bold text-i0">
                      <Sparkles className="h-5 w-5 shrink-0 text-a50" aria-hidden />
                      Mga alok
                    </h3>
                    {skillOfferingsLoading ? (
                      <p className="font-body text-sm text-i2">Naglo-load…</p>
                    ) : skillOfferings.length === 0 ? (
                      <p className="font-body text-sm leading-relaxed text-i2">
                        Walang naka-listang skill offering.
                      </p>
                    ) : (
                      <ul className="max-h-[40vh] space-y-2 overflow-y-auto pr-1">
                        {skillOfferings.map((o) => (
                          <li
                            key={o.id}
                            className="rounded-xl border border-line bg-d5/20 px-3 py-2.5"
                          >
                            <p className="font-brand text-sm font-bold leading-snug text-i0">{o.title}</p>
                            <p className="mt-0.5 font-body text-[11px] font-semibold text-a50">
                              {formatSkillOfferingRate(o)}
                              {o.serviceArea?.trim() ? ` · ${o.serviceArea.trim()}` : ''}
                            </p>
                            {skillInterestViewer ? (
                              <div className="mt-2">
                                <button
                                  type="button"
                                  disabled={
                                    hirerInterestByOfferingId[o.id] === true ||
                                    skillInterestSubmittingId === o.id ||
                                    profile.id === skillInterestViewer.userId
                                  }
                                  onClick={() => void handleRecordSkillInterest(o.id)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-a50 to-a60 px-3 py-1.5 font-body text-xs font-bold text-wh shadow-sm disabled:pointer-events-none disabled:opacity-55"
                                >
                                  <Heart
                                    className={`h-3.5 w-3.5 shrink-0 ${hirerInterestByOfferingId[o.id] ? 'fill-wh' : ''}`}
                                    aria-hidden
                                  />
                                  {skillInterestSubmittingId === o.id
                                    ? 'Ipinapadala…'
                                    : hirerInterestByOfferingId[o.id]
                                      ? 'Na-interesado ka na'
                                      : 'Interesado'}
                                </button>
                              </div>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
                <PortfolioTab items={profile.portfolioItems || []} skills={profile.skills} />
              </div>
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
                      value={inlineMessage}
                      onChange={(e) => setInlineMessage(e.target.value)}
                      className="flex-1 h-14 px-5 bg-i0/5 rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 border-2 border-transparent focus:border-d60"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && inlineMessage.trim()) {
                          setInlineMessage('');
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={!inlineMessage.trim()}
                      className="px-6 h-14 bg-d60 text-wh rounded-2xl font-body font-bold text-base hover:bg-d50 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => { if (inlineMessage.trim()) setInlineMessage(''); }}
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

        {/* Action Buttons — Brand 2026: Apoy for all conversion CTAs */}
        <div
          className="px-5 py-4 bg-wh border-t border-line space-y-3 flex-shrink-0 pb-nav"
        >
          {isMatched ? (
            <>
              <Button
                size="lg"
                fullWidth
                onClick={() => setActiveTab('messages')}
                icon={<MessageSquare className="w-5 h-5" />}
                className="bg-a50 hover:bg-a60 text-wh shadow-[0_6px_20px_rgba(255,95,31,0.35)] font-body font-bold"
              >
                Mag-Message
              </Button>
              {onUnmatch && (
                <button
                  type="button"
                  onClick={() => setShowUnmatchConfirm(true)}
                  className="w-full py-3 text-base text-neg hover:text-neg/80 hover:bg-neg/10 font-body font-bold flex items-center justify-center gap-2 rounded-2xl transition-colors"
                >
                  <UserX className="w-5 h-5" />
                  I-Unmatch
                </button>
              )}
            </>
          ) : (
            <>
              <div className="flex gap-3">
                {/* Pass — ghost/outline */}
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 font-body font-bold border-2 border-line text-i1 hover:border-i2 hover:bg-i0/5"
                  onClick={onPass}
                  icon={<Ban className="w-5 h-5" />}
                >
                  Pass
                </Button>
                {/* Like — Apoy (conversion CTA per brand guidelines) */}
                <Button
                  size="lg"
                  className="flex-1 bg-a50 hover:bg-a60 text-wh font-body font-bold shadow-[0_6px_20px_rgba(255,95,31,0.35)]"
                  onClick={onLike}
                  icon={<Handshake className="w-5 h-5" />}
                >
                  I-Like!
                </Button>
              </div>
              <button
                type="button"
                onClick={() => setShowBlockConfirm(true)}
                className="w-full py-3 text-sm text-i3 hover:text-neg font-body font-semibold flex items-center justify-center gap-2 hover:bg-neg/10 rounded-2xl transition-colors"
              >
                <UserX className="w-4 h-4" />
                I-Block si {profile.name}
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

        {/* Report Modal — 2026 Brand: bottom-sheet, no native select */}
        <AnimatePresence>
          {showReportModal && (
            <motion.div
              className="absolute inset-0 bg-black/60 flex items-end z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReportModal(false)}
            >
              <motion.div
                className="bg-wh rounded-t-3xl w-full max-h-[90vh] overflow-y-auto"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Handle */}
                <div className="flex justify-center pt-3 pb-1">
                  <div className="w-10 h-1 bg-line rounded-full" />
                </div>
                <div className="px-6 pb-8 pt-3">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-brand text-xl font-bold text-i0">I-Report ang User</h3>
                    <button
                      type="button"
                      aria-label="Isara"
                      onClick={() => setShowReportModal(false)}
                      className="w-10 h-10 rounded-full bg-d5 hover:bg-d10 flex items-center justify-center transition-colors"
                    >
                      <X className="w-5 h-5 text-i1" />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="font-body text-sm font-semibold text-i1 mb-3">Dahilan ng report</p>
                      <div className="space-y-2">
                        {[
                          { value: 'harassment', label: 'Harassment o banta' },
                          { value: 'fake-profile', label: 'Peke o impersonasyon' },
                          { value: 'inappropriate-content', label: 'Bastos na content' },
                          { value: 'spam', label: 'Spam o solicitation' },
                          { value: 'safety-concern', label: 'Alalahanin sa kaligtasan' },
                          { value: 'other', label: 'Iba pa' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setReportReason(opt.value)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 font-body text-sm font-semibold text-left transition-all',
                              reportReason === opt.value
                                ? 'bg-neg-bg border-neg text-neg'
                                : 'bg-wh border-line text-i1 hover:border-i2',
                            )}
                          >
                            <span
                              className={cn(
                                'w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center',
                                reportReason === opt.value ? 'border-neg bg-neg' : 'border-i3',
                              )}
                            >
                              {reportReason === opt.value && (
                                <span className="w-1.5 h-1.5 rounded-full bg-wh" />
                              )}
                            </span>
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-body text-sm font-semibold text-i1 mb-2">Paliwanag</p>
                      <textarea
                        value={reportDescription}
                        onChange={(e) => setReportDescription(e.target.value)}
                        placeholder="Ibigay ang detalye ng iyong report…"
                        rows={3}
                        className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 focus:border-d60 resize-none transition-all"
                      />
                    </div>
                    <div className="bg-a50/10 border border-a50/30 rounded-xl p-3 flex gap-2 items-start">
                      <AlertTriangle className="w-4 h-4 text-a50 flex-shrink-0 mt-0.5" />
                      <p className="font-body text-sm text-i1">Ang mga maling report ay maaaring magresulta sa suspension ng account.</p>
                    </div>
                    <div className="flex gap-3">
                      <Button type="button" variant="outline" className="flex-1" onClick={() => setShowReportModal(false)} disabled={isReporting}>Kanselahin</Button>
                      <Button type="button" className="flex-1 bg-neg hover:bg-neg/90 text-wh border-0" onClick={handleReport} disabled={isReporting || !reportReason || !reportDescription.trim()}>
                        {isReporting ? 'Isinusumite…' : 'Isumite'}
                      </Button>
                    </div>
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
              className="absolute inset-0 bg-black/60 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBlockConfirm(false)}
            >
              <motion.div
                className="bg-wh rounded-2xl p-6 max-w-sm w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="w-12 h-12 bg-neg-bg rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserX className="w-6 h-6 text-neg" />
                  </div>
                  <h3 className="font-brand text-xl font-bold text-i0 mb-2">I-Block si {profile.name}?</h3>
                  <p className="font-body text-base text-i1 mb-6 leading-relaxed">
                    Hindi na sila makakakita ng iyong profile o makakausap ka. Maaari mo silang i-unblock sa settings.
                  </p>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setShowBlockConfirm(false)} disabled={isBlocking}>Kanselahin</Button>
                    <Button type="button" className="flex-1 bg-neg hover:bg-neg/90 text-wh border-0" onClick={handleBlock} disabled={isBlocking}>
                      {isBlocking ? 'Bina-block…' : 'I-Block'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Unmatch Confirmation Modal */}
        <AnimatePresence>
          {showUnmatchConfirm && (
            <motion.div
              className="absolute inset-0 bg-black/60 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUnmatchConfirm(false)}
            >
              <motion.div
                className="bg-wh rounded-2xl p-6 max-w-sm w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="w-12 h-12 bg-neg-bg rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserX className="w-6 h-6 text-neg" />
                  </div>
                  <h3 className="font-brand text-xl font-bold text-i0 mb-2">I-Unmatch?</h3>
                  <p className="font-body text-base text-i1 mb-6 leading-relaxed">
                    Hindi na mababago ang pag-unmatch kay {profile.name}. Mawawala ang inyong chat history.
                  </p>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setShowUnmatchConfirm(false)}>Kanselahin</Button>
                    <Button type="button" className="flex-1 bg-neg hover:bg-neg/90 text-wh border-0" onClick={() => { setShowUnmatchConfirm(false); onUnmatch?.(); }}>
                      I-Unmatch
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
