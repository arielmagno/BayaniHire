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
  DollarSign,
  Edit2,
  FileText,
  Languages,
  MapPin,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  Star,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { calculateProfileCompletion } from '../../lib/authGuards';
import {
  applyToggleToCalendar,
  defaultAvailabilityCalendar,
  effectiveOpenForWorkToday,
} from '../../lib/availabilityTodaySync';
import type { BookingRecord } from '../../lib/bookingAPI';
import { subscribeWorkerAllBookings } from '../../lib/bookingAPI';
import type { BookingPublicSnapshot } from '../../lib/bookingPublicSnapshot';
import { subscribeWorkerPublicBookingSnapshots } from '../../lib/bookingPublicSnapshot';
import { db } from '../../lib/firebase';
import {
  addPortfolioItem,
  getUserProfile,
  updateAvailabilityCalendar,
  updatePortfolioItem,
} from '../../lib/userAPI';
import { formatPHP } from '../../lib/utils';
import {
  Certification,
  JobApplication,
  JobPosting,
  PastHire,
  PortfolioItem,
  UserProfile,
} from '../../types/matching';
import { Avatar, Badge, useErrorToast, useSuccessToast } from '../ui';
import { StatsCard } from '../ui/GrabUI';
import { CertificationFormModal } from './CertificationFormModal';
import { DashboardTab } from './DashboardTab';
import { EditProfileModal } from './EditProfileModal';
import { PhotoUploadModal } from './PhotoUploadModal';
import { PortfolioProjectModal } from './PortfolioProjectModal';
import { ReviewRequestModal } from './ReviewRequestModal';
import { WorkerMgaTrabahoTab } from './WorkerMgaTrabahoTab';
import { WorkerPublicBookingsTab } from './WorkerPublicBookingsTab';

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

function reviewAuthorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

function coerceToDate(value: unknown): Date | undefined {
  if (value == null) return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'object' && 'toDate' in (value as object)) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      try {
        const d = fn.call(value);
        return d instanceof Date && !Number.isNaN(d.getTime()) ? d : undefined;
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

function ProfileAboutContent({
  profile,
  isOwnProfile,
  isFreelancer,
  onEditProfile,
}: {
  profile: UserProfile;
  isOwnProfile: boolean;
  isFreelancer: boolean;
  onEditProfile: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-brand font-bold text-i0">About</h3>
          {isOwnProfile && isFreelancer ? (
            <button
              type="button"
              onClick={onEditProfile}
              className="flex items-center gap-1 text-sm font-body font-semibold text-d60 hover:text-d70"
            >
              <Edit2 className="h-4 w-4" />
              I-edit ang detalye
            </button>
          ) : null}
        </div>
        {profile.bio ? (
          <p className="text-i1 font-body leading-relaxed">{profile.bio}</p>
        ) : isOwnProfile && isFreelancer ? (
          <p className="text-sm text-i2 font-body">
            Walang bio pa — pindutin ang I-edit para magdagdag ng tungkol sa&apos;yo, skills, rate, at
            lokasyon.
          </p>
        ) : (
          <p className="text-sm text-i3 font-body">Walang nilalaman ang profile na ito.</p>
        )}
      </div>

      {isFreelancer && profile.yearsOfExperience != null && profile.yearsOfExperience > 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-wh p-4">
          <Award className="mt-0.5 h-6 w-6 shrink-0 text-d60" />
          <div>
            <p className="font-body text-xs font-bold uppercase tracking-wide text-i2">Experience</p>
            <p className="font-brand mt-1 text-lg font-semibold text-i0">
              {profile.yearsOfExperience} taon sa larangan
            </p>
          </div>
        </div>
      ) : null}

      {!isFreelancer ? (
        <div className="space-y-4 rounded-2xl border border-line bg-bg/50 p-4">
          <h3 className="font-brand font-bold text-i0">Impormasyon (makikita ng manggagawa)</h3>
          {profile.phone ? (
            <p className="font-body text-i1">
              <span className="font-semibold text-i0">Mobile: </span>
              {profile.phone}
            </p>
          ) : (
            <p className="text-sm text-i3 font-body">Magdagdag ng mobile sa Edit Profile.</p>
          )}
          {profile.preferredPaymentMethod ? (
            <p className="font-body text-i1">
              <span className="font-semibold text-i0">Gustong bayad: </span>
              {profile.preferredPaymentMethod.toUpperCase()}
            </p>
          ) : null}
          {profile.contactAddress || profile.location?.city ? (
            <p className="font-body text-i1">
              <span className="font-semibold text-i0">Lugar / meet-up: </span>
              {profile.contactAddress || profile.location?.city}
            </p>
          ) : null}
        </div>
      ) : null}

      {isFreelancer && profile.skills && profile.skills.length > 0 ? (
        <div>
          <h3 className="mb-3 font-brand font-bold text-i0">Skills</h3>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-d5 px-3 py-1.5 text-sm font-medium text-d70"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {isFreelancer && profile.serviceAreas && profile.serviceAreas.length > 0 ? (
        <div>
          <h3 className="mb-3 font-brand font-bold text-i0">Service areas</h3>
          <div className="flex flex-wrap gap-2">
            {profile.serviceAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-d30 bg-d10 px-3 py-1.5 text-sm font-medium text-d70"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {isFreelancer && profile.languages && profile.languages.length > 0 ? (
        <div>
          <h3 className="mb-3 font-brand font-bold text-i0">Languages</h3>
          <div className="flex items-center gap-2 text-i1">
            <Languages className="h-5 w-5 text-d60" />
            <span>{profile.languages.join(', ')}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Own freelancer: hero-style block above Dashboard / Mga Trabaho tabs */
function ProfileAboutHighlight({
  profile,
  onEditProfile,
}: {
  profile: UserProfile;
  onEditProfile: () => void;
}) {
  const skills = profile.skills ?? [];
  const areas = profile.serviceAreas ?? [];
  const langs = profile.languages ?? [];
  const bio = profile.bio?.trim();
  const hasAny = skills.length > 0 || areas.length > 0 || langs.length > 0 || Boolean(bio);

  if (!hasAny) {
    return (
      <section
        className="mb-6 overflow-hidden rounded-2xl border-2 border-dashed border-d60/35 bg-gradient-to-br from-d5/45 via-wh to-wh p-5 shadow-sm"
        aria-label="About — incomplete"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-brand text-base font-bold text-i0">I-highlight ang expertise mo</p>
            <p className="mt-1 max-w-xl font-body text-sm leading-relaxed text-i2">
              Magdagdag ng <strong className="font-semibold text-i1">skills</strong>,{' '}
              <strong className="font-semibold text-i1">service area</strong>, at{' '}
              <strong className="font-semibold text-i1">wika</strong> — lalabas ito rito bago ang Dashboard
              at mas madaling magtiwala ang employer sa&apos;yo.
            </p>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="shrink-0 rounded-[14px] bg-a50 px-5 py-3 font-body text-sm font-bold text-wh shadow-[0_8px_24px_-4px_rgba(255,95,31,0.45)] transition-colors hover:bg-a60"
          >
            I-edit ang profile
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="mb-6 overflow-hidden rounded-2xl border-2 border-d60/30 bg-wh shadow-[0_18px_50px_-22px_rgba(12,168,152,0.5)] ring-1 ring-line/70"
      aria-label="About highlight"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-d80 via-d60 to-d50 px-4 py-4 sm:px-5">
        <div
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-body text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">
              About you
            </p>
            <h2 className="mt-1 font-brand text-xl font-extrabold leading-tight text-wh sm:text-[1.4rem]">
              Skills, sakop, at wika
            </h2>
            <p className="mt-1 max-w-md font-body text-xs leading-snug text-white/85">
              Nakikitang ito ng mga employer bago buksan ang Dashboard o Mga Trabaho.
            </p>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[14px] border-2 border-white/45 bg-white/15 px-3.5 py-2.5 font-body text-xs font-bold text-wh backdrop-blur-[2px] transition-colors hover:bg-white/25"
          >
            <Edit2 className="h-3.5 w-3.5" aria-hidden />
            I-edit
          </button>
        </div>
      </div>

      <div className="space-y-5 bg-gradient-to-b from-d5/20 via-wh to-bg/30 px-4 py-5 sm:px-5">
        {bio ? (
          <blockquote className="border-l-[3px] border-d60 pl-3.5 font-body text-[15px] leading-relaxed text-i1">
            {bio}
          </blockquote>
        ) : null}

        {skills.length > 0 ? (
          <div>
            <p className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">Skills</p>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-d60/25 bg-gradient-to-b from-d5 to-d5/70 px-3.5 py-1.5 font-body text-sm font-bold text-d80 shadow-sm"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {areas.length > 0 ? (
          <div>
            <p className="mb-2 flex items-center gap-1.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-d60" aria-hidden />
              Service areas
            </p>
            <div className="flex flex-wrap gap-2">
              {areas.map((area) => (
                <span
                  key={area}
                  className="rounded-xl border border-line bg-wh px-3 py-1.5 font-body text-sm font-semibold text-i0 shadow-sm"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {langs.length > 0 ? (
          <div className="flex items-start gap-3 rounded-[14px] border border-g50/30 bg-g10/60 px-3.5 py-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-g50/25 text-g60"
              aria-hidden
            >
              <Languages className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">Languages</p>
              <p className="mt-1 font-body text-sm font-semibold leading-snug text-i0">
                {langs.join(' · ')}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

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
  onViewEarnings?: (bookingId?: string) => void;
  onViewPastJobs?: () => void;
  /** Open in-app verification flow (ID / safety checks) */
  onManageVerification?: () => void;
  onOpenChatWithUser?: (userId: string) => void | Promise<void>;
  onOpenExistingChat?: (conversationId: string, otherUserId: string) => void;
  /** When viewing another person's freelancer profile: whether booking is allowed (clients only). */
  viewerCanBook?: boolean;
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
  onAddCertification,
  onSwitchRole,
  onPostJob,
  onViewJob,
  onViewAllJobs,
  onMessage,
  onBook,
  onViewEarnings,
  onViewPastJobs,
  onOpenChatWithUser,
  onManageVerification,
  onOpenExistingChat,
  viewerCanBook = true,
}) => {
  const { refreshProfile } = useAuth();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // ✅ REVAMP 2026: Job tracking state
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'about' | 'jobs' | 'portfolio' | 'certifications' | 'reviews' | 'history'
  >(isOwnProfile ? 'dashboard' : 'about');

  const memberSinceText = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently joined';

  const completion = calculateProfileCompletion(profile);
  const isFreelancer = currentRole === 'freelancer';
  const identityVerifiedByTier = (profile.verificationTier ?? 0) >= 2;
  const identityPendingReview =
    !identityVerifiedByTier && profile.identityVerificationStatus === 'pending_review';
  const identityRejected =
    !identityVerifiedByTier && profile.identityVerificationStatus === 'rejected';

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
    const benchmarkDaily = benchmark.avgRate * 8;
    const myDaily =
      profile.dailyRate && profile.dailyRate > 0
        ? profile.dailyRate
        : (profile.hourlyRate ?? 0) * 8;

    if (myDaily > 0 && myDaily > benchmarkDaily) {
      const percentHigher = Math.round(((myDaily - benchmarkDaily) / benchmarkDaily) * 100);
      comparisons.push({
        metric: 'rate',
        message: `Mas mataas ang araw-araw mong rate ng ~${percentHigher}% vs karaniwang ${primarySkill} sa ${city}`,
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

  const [workerBookings, setWorkerBookings] = useState<BookingRecord[]>([]);
  const [workerBookingsLoading, setWorkerBookingsLoading] = useState(false);
  const [bookingEmployerNames, setBookingEmployerNames] = useState<Record<string, string>>({});
  const [visitorPublicSnapshots, setVisitorPublicSnapshots] = useState<BookingPublicSnapshot[]>([]);
  const [visitorPublicLoading, setVisitorPublicLoading] = useState(false);

  useEffect(() => {
    if (isOwnProfile && currentRole === 'freelancer' && activeTab === 'about') {
      setActiveTab('dashboard');
    }
  }, [isOwnProfile, currentRole, activeTab]);

  useEffect(() => {
    if (!isOwnProfile || currentRole !== 'freelancer' || !profile.id) {
      setWorkerBookings([]);
      setWorkerBookingsLoading(false);
      return;
    }
    setWorkerBookingsLoading(true);
    const unsub = subscribeWorkerAllBookings(profile.id, (rows) => {
      setWorkerBookings(rows);
      setWorkerBookingsLoading(false);
    });
    return () => unsub();
  }, [isOwnProfile, currentRole, profile.id]);

  useEffect(() => {
    const ids = [...new Set(workerBookings.map((b) => b.clientId))];
    let cancelled = false;
    ids.forEach((cid) => {
      void (async () => {
        try {
          const p = await getUserProfile(cid);
          if (!cancelled && p?.name) {
            setBookingEmployerNames((prev) => ({ ...prev, [cid]: p.name }));
          }
        } catch {
          /* ignore */
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [workerBookings]);

  const freelancerBookingNextReminder = useMemo(() => {
    if (!isOwnProfile || !isFreelancer) return null;

    const incoming = [...workerBookings]
      .filter((b) => b.status === 'pending_worker' || b.status === 'pending')
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))[0];

    if (incoming) {
      const name = bookingEmployerNames[incoming.clientId] ?? 'Employer';
      return {
        title: 'May booking na naghihintay',
        subtitle: `${name} — buksan ang Mga Trabaho para tumugon.`,
        kind: 'incoming' as const,
        onOpen: () => setActiveTab('jobs'),
      };
    }

    const wip = [...workerBookings]
      .filter((b) => b.status === 'in_progress')
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))[0];

    if (wip) {
      const name = bookingEmployerNames[wip.clientId] ?? 'Employer';
      return {
        title: 'May booking na ginagawa',
        subtitle: `${name} — tingnan ang detalye sa Mga Trabaho.`,
        kind: 'wip' as const,
        onOpen: () => setActiveTab('jobs'),
      };
    }

    return null;
  }, [bookingEmployerNames, isFreelancer, isOwnProfile, workerBookings]);

  /** Employer/clients browsing a freelancer profile: public BayaniHire work history snapshots */
  useEffect(() => {
    if (isOwnProfile || !isFreelancer || !profile.id) {
      setVisitorPublicSnapshots([]);
      setVisitorPublicLoading(false);
      return;
    }
    setVisitorPublicLoading(true);
    const unsub = subscribeWorkerPublicBookingSnapshots(profile.id, (rows) => {
      setVisitorPublicSnapshots(rows);
      setVisitorPublicLoading(false);
    });
    return () => unsub();
  }, [isFreelancer, isOwnProfile, profile.id]);

  const [showPortfolioEditor, setShowPortfolioEditor] = useState(false);
  const [portfolioEditTarget, setPortfolioEditTarget] = useState<PortfolioItem | null>(null);

  const openNewPortfolioProject = () => {
    setPortfolioEditTarget(null);
    setShowPortfolioEditor(true);
  };

  const openEditPortfolioProject = (item: PortfolioItem) => {
    setPortfolioEditTarget(item);
    setShowPortfolioEditor(true);
  };

  const handlePortfolioPersist = async (item: PortfolioItem) => {
    if (!profile.id) return;
    try {
      const existingIds = new Set((profile.portfolioItems || []).map((p) => p.id));
      if (portfolioEditTarget && existingIds.has(item.id)) {
        await updatePortfolioItem(profile.id, item.id, item);
      } else {
        const rest: Omit<PortfolioItem, 'id'> = {
          skillCategory: item.skillCategory,
          title: item.title,
          description: item.description,
          images: item.images,
          projectLocation: item.projectLocation,
          completedDate: item.completedDate,
          clientName: item.clientName,
          projectDuration: item.projectDuration,
          budgetRange: item.budgetRange,
        };
        await addPortfolioItem(profile.id, rest);
      }
      await refreshProfile();
      successToast('Na-save ang portfolio', 'Mas makikita ito ng mga kliyente.');
    } catch (e) {
      console.error(e);
      errorToast('Hindi na-save', 'Subukan ulit.');
      throw e;
    }
  };

  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [showReviewRequestModal, setShowReviewRequestModal] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showCertificationModal, setShowCertificationModal] = useState(false);
  const [certificationEditing, setCertificationEditing] = useState<Certification | null>(null);
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  const handlePhotoUploaded = async (photoURL: string) => {
    console.log('Photo uploaded:', photoURL);
    // Refresh profile from Firestore to get updated photo
    await refreshProfile();
  };

  const handleProfileSaved = async (_updatedData: Partial<UserProfile>) => {
    await refreshProfile();
  };

  const [availBusy, setAvailBusy] = useState(false);

  const persistAvailability = async (wantOpen: boolean) => {
    if (!isOwnProfile || !profile.id) return;
    setAvailBusy(true);
    try {
      const baseCal = profile.availabilityCalendar ?? defaultAvailabilityCalendar();
      const next = applyToggleToCalendar(baseCal, wantOpen);
      await updateAvailabilityCalendar(profile.id, {
        blockedDates: next.blockedDates,
        weeklySchedule: next.weeklySchedule,
        availableNow: next.availableNow,
      });
      await refreshProfile();
      successToast(
        wantOpen ? 'Available ngayon' : 'Naka-Away ka',
        wantOpen
          ? 'Naka-sync sa kalendaryo — handa kang tumanggap ng trabaho ngayong araw.'
          : 'Naka-sync sa kalendaryo — hindi ka makikita bilang available ngayong araw.',
      );
    } catch (err) {
      console.error(err);
      errorToast('Hindi na-update', 'Subukan ulit.');
    } finally {
      setAvailBusy(false);
    }
  };

  const openForWorkToday =
    profile.availabilityCalendar != null
      ? effectiveOpenForWorkToday(profile.availabilityCalendar)
      : profile.isAvailable !== false && profile.availability?.availableNow !== false;

  // ✅ REVAMP 2026: Real-time job tracking / public employer listings
  useEffect(() => {
    if (!profile.id) return;
    const unsubs: Array<() => void> = [];

    if (isOwnProfile && currentRole === 'freelancer') {
      const q = query(
        collection(db, 'jobApplications'),
        where('freelancerId', '==', profile.id),
        orderBy('appliedAt', 'desc'),
      );
      unsubs.push(
        onSnapshot(
          q,
          (snapshot) => {
            const apps = snapshot.docs.map((doc) => ({
              ...doc.data(),
              id: doc.id,
            })) as JobApplication[];
            setApplications(apps);
          },
          (error) => {
            console.error('Error fetching applications:', error);
          },
        ),
      );
    }

    if (currentRole === 'employer') {
      const q = query(
        collection(db, 'jobs'),
        where('hirerId', '==', profile.id),
        orderBy('postedAt', 'desc'),
      );
      unsubs.push(
        onSnapshot(
          q,
          (snapshot) => {
            const jobs = snapshot.docs.map((doc) => ({
              ...doc.data(),
              id: doc.id,
            })) as JobPosting[];
            setMyJobs(jobs);
          },
          (error) => {
            console.error('Error fetching jobs:', error);
          },
        ),
      );
    }

    return () => unsubs.forEach((fn) => fn());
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

  const handleMessage = async (userId: string) => {
    if (onOpenChatWithUser) {
      await onOpenChatWithUser(userId);
      return;
    }
    console.warn('Open chat: pass onOpenChatWithUser from parent');
  };

  const handleViewJob = (jobId: string) => {
    if (onViewJob) onViewJob(jobId);
  };

  const reviewRequestMessage = `Kumusta! Tapos na po ang trabaho natin sa BayaniHire. Pwede po bang humingi ng review sa profile ko? Pinapasalamatan ko kayo — ${profile.name}`;

  const profileDashboardCompletion =
    isOwnProfile && completion < 100 ? (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-d5 border border-d30 rounded-lg p-4 mt-4"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="font-body font-semibold text-base text-i0">Kumpletuhin ang profile</span>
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
          {isFreelancer ? (
            <>
              {!profile.photoURL && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span className="font-body">
                    Mag-upload ng litrato → +20% (3× mas maraming mensahe)
                  </span>
                </div>
              )}
              {(!profile.bio || profile.bio.length < 20) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>I-expand ang bio (About) — minimum 20 character → +20%</span>
                </div>
              )}
              {(!profile.skills || profile.skills.length < 1) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Magdagdag ng skill sa profile setup → +15%</span>
                </div>
              )}
              {!profile.dailyRate && !(profile.hourlyRate != null && profile.hourlyRate > 0) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>I-set ang araw-araw o oras-oras na rate → +15%</span>
                </div>
              )}
              {(!profile.portfolioItems || profile.portfolioItems.length === 0) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Magdagdag ng portfolio (kahit isang project) → +15%</span>
                </div>
              )}
              {(!profile.verificationTier || profile.verificationTier < 2) &&
                profile.identityVerificationStatus !== 'pending_review' && (
                  <div className="flex items-center gap-2 text-sm text-i2">
                    <CheckCircle2 className="h-4 w-4 text-i3" />
                    <span>Mag-verify (ID) para sa trust badge — opsyonal</span>
                  </div>
                )}
              {profile.identityVerificationStatus === 'pending_review' &&
                (!profile.verificationTier || profile.verificationTier < 2) && (
                  <div className="flex items-center gap-2 text-sm text-i2">
                    <CheckCircle2 className="h-4 w-4 text-a50" />
                    <span>Naka-submit na ang ID — naghihintay ng admin review</span>
                  </div>
                )}
            </>
          ) : (
            <>
              {!profile.photoURL?.trim() && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Mag-upload ng litrato → mas mataas ang tiwala</span>
                </div>
              )}
              {(!profile.bio || profile.bio.length < 10) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Ikwento ang negosyo mo sa About (min. 10 character) → +25%</span>
                </div>
              )}
              {(!profile.phone || !profile.phone.trim()) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Magdagdag ng mobile number → +15%</span>
                </div>
              )}
              {!profile.preferredPaymentMethod && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Pumili ng preferred payment sa Settings/Edit → +10%</span>
                </div>
              )}
              {(!profile.contactAddress || !profile.contactAddress.trim()) && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Magdagdag ng contact / billing address → +10%</span>
                </div>
              )}
              {profile.bio && profile.bio.length >= 10 && profile.bio.length < 30 && (
                <div className="flex items-center gap-2 text-sm text-i2">
                  <CheckCircle2 className="h-4 w-4 text-i3" />
                  <span>Mas detalyadong About (30+ character) → +5%</span>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    ) : null;

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24">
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

          {/* Settings — Dagat gradient (brand trust / identity) */}
          {isOwnProfile && onSettings && (
            <button
              onClick={onSettings}
              type="button"
              className="absolute top-4 right-4 z-10 w-11 h-11 rounded-xl bg-gradient-to-br from-d80 to-d60 hover:from-d70 hover:to-d50 shadow-[0_6px_20px_rgba(12,168,152,0.45)] border border-white/35 flex items-center justify-center transition-all"
              aria-label="Mga setting"
            >
              <Settings className="w-5 h-5 text-white drop-shadow-sm" strokeWidth={2.2} />
            </button>
          )}

          {/* Upload Photo Button - Updates both profile photo and hero banner */}
          {isOwnProfile && (
            <button
              onClick={() => setShowPhotoUpload(true)}
              className="absolute bottom-4 right-4 z-10 px-4 py-2.5 bg-white shadow-lg ring-1 ring-line hover:bg-d5 rounded-xl flex items-center gap-2 text-i0 font-body font-bold transition-colors"
            >
              <Camera className="w-4 h-4 text-d60" />
              <span className="text-sm">Change Photo</span>
            </button>
          )}

          {/* Identity verification badge / pending (own profile only for pending) */}
          {identityVerifiedByTier ? (
            <div className="absolute top-4 left-4 flex items-center gap-1 px-3 py-1.5 bg-pos text-white rounded-full text-sm font-semibold shadow-md">
              <CheckCircle2 className="w-3 h-3" />
              Verified
            </div>
          ) : isOwnProfile && identityPendingReview ? (
            <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1.5 bg-a50 text-white rounded-full text-xs font-bold shadow-md">
              <Clock className="w-3.5 h-3.5" />
              Pending review
            </div>
          ) : null}
        </div>
      </div>

      {/* Content */}
      <div className="px-5 mt-6">
        {isOwnProfile && isFreelancer && !identityVerifiedByTier ? (
          identityPendingReview ? (
            <div className="mb-4 rounded-2xl border border-a50/45 bg-a50/12 px-4 py-3 shadow-sm">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Clock className="w-6 h-6 shrink-0 text-a50 mt-0.5" />
                  <div>
                    <p className="font-brand font-bold text-i0">
                      Profile verification: Pending review
                    </p>
                    <p className="text-sm text-i2 mt-1 font-body leading-relaxed">
                      Nasa admin na ang iyong ID. Karaniwang 24–48 oras ang review. Lalabas ang
                      Verified badge kapag naaprubahan na at na-update ng admin ang iyong tier.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : identityRejected ? (
            <div className="mb-4 rounded-2xl border border-neg/35 bg-neg/5 px-4 py-3 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Shield className="w-6 h-6 shrink-0 text-neg mt-0.5" />
                  <div>
                    <p className="font-brand font-bold text-i0">
                      Hindi naaprubahan ang ID submission
                    </p>
                    {profile.identityVerificationRejectionReason ? (
                      <p className="text-sm text-i2 mt-1 font-body">
                        {profile.identityVerificationRejectionReason}
                      </p>
                    ) : (
                      <p className="text-sm text-i2 mt-1 font-body">
                        Pakitingnan na tugma ang pangalan sa profile sa ID, at muling mag-upload ng
                        malinaw na larawan.
                      </p>
                    )}
                  </div>
                </div>
                {onManageVerification ? (
                  <button
                    type="button"
                    onClick={onManageVerification}
                    className="shrink-0 rounded-xl bg-d60 px-4 py-2.5 font-body font-semibold text-wh hover:bg-d70"
                  >
                    Muling mag-submit ng ID
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mb-4 rounded-2xl border border-d60/40 bg-gradient-to-br from-d10 to-wh px-4 py-3 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3 min-w-0">
                  <Shield className="w-6 h-6 shrink-0 text-d60 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-brand font-bold text-i0">
                      Beripikasyon ng profile (government ID)
                    </p>
                    <p className="text-sm text-i2 mt-1 font-body leading-relaxed">
                      Mag-upload ng valid ID para mas mataas ang tiwala ng mga kliyente. Dapat{' '}
                      <strong className="text-i0">tumugma ang pangalan sa ID</strong> sa profile:{' '}
                      <strong className="text-i0">{profile.name}</strong>.
                    </p>
                  </div>
                </div>
                {onManageVerification ? (
                  <button
                    type="button"
                    onClick={onManageVerification}
                    className="shrink-0 rounded-xl bg-d60 px-4 py-2.5 font-body font-semibold text-wh hover:bg-d70"
                  >
                    Mag-upload ng ID
                  </button>
                ) : null}
              </div>
            </div>
          )
        ) : null}

        {/* Name and Info */}
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-3xl font-brand font-bold text-i0 leading-tight">{profile.name}</h1>
            {profile.age && (
              <span className="text-3xl font-brand font-bold text-i1 leading-tight">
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
            <MapPin className="w-5 h-5 shrink-0" />
            <span className="text-lg font-body font-medium">
              {profile.location?.city || profile.location?.address || 'Hindi pa nakatakda'}
            </span>
          </div>

          {isFreelancer && !isOwnProfile ? (
            <div className="mx-auto mb-5 flex max-w-lg w-full flex-col items-center gap-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-body text-xs font-bold ${openForWorkToday
                    ? 'border-pos/35 bg-pos-bg text-pos'
                    : 'border-line bg-wh text-i1'
                    }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${openForWorkToday ? 'bg-pos shadow-[0_0_0_3px_rgba(22,160,87,0.25)]' : 'bg-i3'
                      }`}
                    aria-hidden
                  />
                  {openForWorkToday ? 'Available ngayon' : 'Away ngayon'}
                </span>
              </div>
              {(() => {
                const raw = profile.availabilityCalendar?.lastUpdated;
                const lu = coerceToDate(raw as unknown);
                return lu ? (
                  <p className="text-center font-body text-[11px] font-medium text-i3">
                    Huling sync:{' '}
                    {lu.toLocaleString('en-PH', { dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                ) : null;
              })()}
            </div>
          ) : null}

          {isFreelancer && isOwnProfile ? (
            <div className="mx-auto mb-4 mt-2 flex w-full max-w-md justify-center px-1">
              <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-wh px-3 py-2.5 shadow-sm">
                <div className="min-w-0 flex-1 text-left">
                  <p className="font-brand text-sm font-semibold leading-tight text-i0">
                    Handa para sa trabaho
                  </p>
                  <p className="mt-0.5 font-body text-xs leading-snug text-i2">
                    {openForWorkToday
                      ? 'Available ngayon — naka-sync sa kalendaryo mo.'
                      : 'Away ngayon — naka-block ang petsa ngayon sa kalendaryo.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={openForWorkToday}
                  aria-busy={availBusy}
                  disabled={availBusy}
                  onClick={() => void persistAvailability(!openForWorkToday)}
                  className={`relative h-8 w-[3rem] shrink-0 rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 disabled:opacity-50 ${openForWorkToday ? 'bg-d60' : 'bg-i3/35'
                    }`}
                >
                  <span
                    className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-[left] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${openForWorkToday ? 'left-[calc(100%-1.5rem-0.2rem)]' : 'left-[0.2rem]'
                      }`}
                  />
                </button>
              </div>
            </div>
          ) : null}

          {profile.memberSince && (
            <p className="text-base text-i3 font-body">Member since {memberSinceText}</p>
          )}
        </div>

        {/* Dual-role: two prominent persona cards */}
        {isOwnProfile && profile.type === 'both' && onSwitchRole && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            <motion.button
              type="button"
              layout
              onClick={() => onSwitchRole('freelancer')}
              className={`text-left rounded-2xl border-2 p-4 transition-all shadow-sm ${isFreelancer
                ? 'border-a50 bg-wh ring-2 ring-a30/70'
                : 'border-line bg-wh/90 hover:bg-d5 hover:border-d30'
                }`}
            >
              <span className="inline-flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wide text-i2 mb-2">
                <Briefcase className="w-4 h-4 text-d60" />
                Manggagawa
              </span>
              <p className="font-brand font-extrabold text-lg text-i0 leading-tight">
                Iyong trabaho · skills · rate
              </p>
              <p className="font-body text-sm text-i2 mt-1">
                Pamamalakad bilang bayani sa komunidad
              </p>
            </motion.button>
            <motion.button
              type="button"
              layout
              onClick={() => onSwitchRole('employer')}
              className={`text-left rounded-2xl border-2 p-4 transition-all shadow-sm ${!isFreelancer
                ? 'border-a50 bg-wh ring-2 ring-a30/70'
                : 'border-line bg-wh/90 hover:bg-d5 hover:border-d30'
                }`}
            >
              <span className="inline-flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wide text-i2 mb-2">
                <Building2 className="w-4 h-4 text-d60" />
                Employer
              </span>
              <p className="font-brand font-extrabold text-lg text-i0 leading-tight">
                Mga post · hiring · meet-up
              </p>
              <p className="font-body text-sm text-i2 mt-1">
                Hanap ng tulong para sa bahay o proyekto
              </p>
            </motion.button>
          </div>
        )}

        {/* Single-role: no switcher — user sees one persona only */}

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
        ) : null}

        {/* Stats + rate (freelancer) — hirers: rate → trust stats → conversion CTAs */}
        {isFreelancer ? (
          <>
            {!isOwnProfile &&
              ((profile.dailyRate != null && profile.dailyRate > 0) ||
                (profile.hourlyRate != null && profile.hourlyRate > 0)) ? (
              <div className="mb-5 rounded-2xl border-2 border-d60/30 bg-gradient-to-br from-d5/80 via-wh to-wh p-5 shadow-[0_14px_44px_-18px_rgba(8,87,77,0.45)] ring-1 ring-line">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-body text-[11px] font-bold uppercase tracking-wider text-i2">
                      {profile.dailyRate != null && profile.dailyRate > 0
                        ? 'Araw-araw na rate'
                        : 'Rate'}
                    </p>
                    <p className="mt-1 font-brand text-[1.75rem] font-extrabold leading-none tracking-tight text-d80">
                      {profile.dailyRate != null && profile.dailyRate > 0
                        ? formatPHP(profile.dailyRate, 'day')
                        : formatPHP(profile.hourlyRate!, 'hr')}
                    </p>
                  </div>
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-d60 text-wh shadow-md shadow-d60/40"
                    aria-hidden
                  >
                    <TrendingUp className="h-6 w-6" strokeWidth={2.25} />
                  </div>
                </div>
              </div>
            ) : null}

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
              className={!isOwnProfile ? 'mb-5' : 'mb-6'}
            />

            {isOwnProfile &&
              ((profile.dailyRate != null && profile.dailyRate > 0) ||
                (profile.hourlyRate != null && profile.hourlyRate > 0)) ? (
              <div className="card-grab p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base text-i2 mb-1">Araw-araw na rate</p>
                    <p className="text-2xl font-brand font-bold text-d60">
                      {profile.dailyRate != null && profile.dailyRate > 0
                        ? formatPHP(profile.dailyRate, 'day')
                        : formatPHP(profile.hourlyRate!, 'hr')}
                    </p>
                    {!(profile.dailyRate != null && profile.dailyRate > 0) ? (
                      <p className="text-xs text-i3 mt-1 font-body">
                        Legacy oras-oras — i-update sa Araw-araw sa Edit Profile
                      </p>
                    ) : null}
                  </div>
                  <TrendingUp className="w-8 h-8 text-d60/30" />
                </div>
              </div>
            ) : null}

            {!isOwnProfile ? (
              <div className="mb-8 space-y-3">
                {viewerCanBook ? (
                  <button
                    type="button"
                    onClick={onBook}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-a50 px-4 py-[15px] font-body text-base font-bold text-wh shadow-[0_10px_32px_-6px_rgba(255,95,31,0.55)] transition-colors hover:bg-a60 active:scale-[0.99] active:bg-a60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-a50/50 focus-visible:ring-offset-2"
                  >
                    <Briefcase className="size-5 shrink-0 stroke-[2.25]" aria-hidden />
                    Book Now
                  </button>
                ) : (
                  <div className="rounded-2xl border border-line bg-d5/60 px-4 py-3.5 text-center">
                    <p className="font-body text-sm font-bold text-i1">Booking: employers lamang</p>
                    <p className="mt-1 font-body text-xs leading-relaxed text-i2">
                      Mag-sign in bilang hiring manager o employer para mag-book ng manggagawa.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onMessage}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-d60 bg-wh py-[13px] font-body font-semibold text-d60 transition-colors hover:bg-d5 active:bg-d10"
                >
                  <MessageSquare className="size-5 shrink-0" aria-hidden />
                  Message
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <>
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
            {!isOwnProfile ? (
              <div className="mb-8">
                <button
                  type="button"
                  onClick={onMessage}
                  className="w-full py-3.5 rounded-2xl bg-wh border-2 border-d60 text-d60 hover:bg-d5 font-body font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <MessageSquare className="w-5 h-5 shrink-0" aria-hidden />
                  Message
                </button>
              </div>
            ) : null}
          </>
        )}

        {isOwnProfile && isFreelancer ? (
          <ProfileAboutHighlight profile={profile} onEditProfile={() => setShowEditProfile(true)} />
        ) : null}

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-5 border-b border-line overflow-x-auto scrollbar-hide pb-1">
          {isOwnProfile && isFreelancer ? (
            <>
              {[
                { id: 'dashboard', label: '📊 Dashboard' },
                {
                  id: 'jobs',
                  label: '🧰 Mga Trabaho',
                  badge:
                    workerBookings.filter(
                      (b) => b.status === 'pending_worker' || b.status === 'pending',
                    ).length + applications.filter((a) => a.status !== 'rejected').length,
                },
                { id: 'portfolio', label: 'Portfolio' },
                { id: 'certifications', label: 'Certifications' },
                { id: 'reviews', label: 'Reviews' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`relative flex min-h-[48px] shrink-0 flex-nowrap items-center gap-1 whitespace-nowrap pb-3 px-1 font-semibold text-sm transition-colors ${activeTab === tab.id ? 'text-d60' : 'text-i2 hover:text-i1'
                    }`}
                >
                  {tab.label}
                  {'badge' in tab && typeof tab.badge === 'number' && tab.badge > 0 ? (
                    <span className="rounded-full bg-a50 px-2 py-0.5 text-xs font-bold leading-none text-wh">
                      {tab.badge}
                    </span>
                  ) : null}
                  {activeTab === tab.id ? (
                    <motion.div
                      layoutId={`profile-tabline-${profile.id}-${tab.id}`}
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  ) : null}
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
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative flex items-center gap-1 ${activeTab === tab.id ? 'text-d60' : 'text-i2 hover:text-i1'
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
                      layoutId={`profile-tabline-${profile.id}-${tab.id}`}
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </>
          ) : isFreelancer ? (
            <>
              {(
                [
                  { id: 'about' as const, label: 'About' },
                  { id: 'jobs' as const, label: '📋 Mga booking' },
                  { id: 'portfolio' as const, label: 'Portfolio' },
                  { id: 'certifications' as const, label: 'Certifications' },
                  { id: 'reviews' as const, label: 'Reviews' },
                ] satisfies ReadonlyArray<{ id: typeof activeTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative ${activeTab === tab.id ? 'text-d60' : 'text-i2 hover:text-i1'
                    }`}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId={`profile-tabline-${profile.id}-${tab.id}`}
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
                  className={`pb-3 px-1 font-semibold text-sm whitespace-nowrap transition-colors relative ${activeTab === tab ? 'text-d60' : 'text-i2 hover:text-i1'
                    }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {activeTab === tab && (
                    <motion.div
                      layoutId={`profile-tabline-${profile.id}-${tab}`}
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
              <DashboardTab
                mode={currentRole}
                applications={applications}
                myJobs={myJobs}
                monthlyStats={calculateMonthlyStats()}
                freelancerNextBooking={freelancerBookingNextReminder ?? undefined}
                onOpenWorkerJobs={() => setActiveTab('jobs')}
                onViewAllJobs={onViewAllJobs}
                onPostJob={onPostJob}
                onViewEarnings={() => {
                  void onViewEarnings?.();
                }}
                onViewMessages={onMessage}
                profileCompletion={profileDashboardCompletion}
              />
            )}

            {/* Applications Tab - Job application tracker for freelancers */}
            {activeTab === 'jobs' && isOwnProfile && currentRole === 'freelancer' && (
              <WorkerMgaTrabahoTab
                bookings={workerBookings}
                employerNames={bookingEmployerNames}
                applications={applications}
                bookingsLoading={workerBookingsLoading}
                onCall={handleCall}
                onMessage={handleMessage}
                onViewJob={handleViewJob}
                onViewBookingInEarnings={
                  onViewEarnings ? (bookingId: string) => onViewEarnings(bookingId) : undefined
                }
              />
            )}

            {activeTab === 'jobs' && !isOwnProfile && currentRole === 'freelancer' && (
              <WorkerPublicBookingsTab
                snapshots={visitorPublicSnapshots}
                loading={visitorPublicLoading}
              />
            )}

            {activeTab === 'about' && !(isOwnProfile && isFreelancer) && (
              <ProfileAboutContent
                profile={profile}
                isOwnProfile={isOwnProfile}
                isFreelancer={isFreelancer}
                onEditProfile={() => setShowEditProfile(true)}
              />
            )}

            {activeTab === 'portfolio' && isFreelancer && (
              <div className="space-y-6">
                {isOwnProfile && profile.portfolioItems && profile.portfolioItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openNewPortfolioProject()}
                    className="w-full py-3.5 rounded-2xl border-2 border-d60 bg-wh text-d60 font-body font-bold flex items-center justify-center gap-2 hover:bg-d5 transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                    Bagong portfolio project
                  </button>
                )}

                {profile.portfolioItems && profile.portfolioItems.length > 0 ? (
                  (() => {
                    const portfolioBySkill: Record<string, PortfolioItem[]> = {};
                    profile.portfolioItems.forEach((item) => {
                      const bucket = item.skillCategory?.trim() || 'Portfolio';
                      if (!portfolioBySkill[bucket]) {
                        portfolioBySkill[bucket] = [];
                      }
                      portfolioBySkill[bucket].push(item);
                    });

                    return Object.entries(portfolioBySkill).map(([skill, items]) => (
                      <div key={skill || 'uncat'} className="space-y-3">
                        <h3 className="font-brand font-bold text-lg text-i0 flex items-center gap-2">
                          <Briefcase className="w-5 h-5 text-d60" />
                          {skill}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {items.map((item, ii) => (
                            <motion.button
                              key={item.id?.trim() ? item.id : `${skill}-item-${ii}`}
                              type="button"
                              onClick={() => setSelectedPortfolioItem(item)}
                              className="relative group overflow-hidden rounded-xl text-left"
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
                                    {item.projectLocation ? (
                                      <p className="text-xs text-wh/90 line-clamp-1 flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3 shrink-0" />
                                        {item.projectLocation}
                                      </p>
                                    ) : null}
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
                    <p className="text-i2 mb-4 font-body">Wala pang portfolio</p>
                    {isOwnProfile && (
                      <button
                        type="button"
                        onClick={() => openNewPortfolioProject()}
                        className="text-d60 font-body font-semibold flex items-center gap-2 mx-auto"
                      >
                        <Plus className="w-4 h-4" />
                        Magdagdag ng unang project
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'certifications' && isFreelancer && (
              <div className="space-y-3">
                <p className="text-sm text-i2 font-body leading-relaxed">
                  Mga NC / TESDA at katulad — magdagdag ng detalye, petsa ng pag-expire, kaugnay na
                  skills, at larawan ng certificate. Hiwalay ito sa{' '}
                  <strong className="text-i0">government ID verification</strong> sa banner sa itaas
                  ng profile.
                </p>
                {isOwnProfile && profile.certifications && profile.certifications.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCertificationEditing(null);
                        setShowCertificationModal(true);
                        onAddCertification?.();
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-d60 px-4 py-2.5 font-body font-semibold text-wh hover:bg-d70"
                    >
                      <Plus className="w-4 h-4" />
                      Magdagdag ng certification
                    </button>
                  </div>
                ) : null}

                {profile.certifications && profile.certifications.length > 0 ? (
                  [...profile.certifications]
                    .sort(
                      (a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime(),
                    )
                    .map((cert) => {
                      const expired =
                        cert.expiryDate != null && new Date(cert.expiryDate) < new Date();
                      return (
                        <div key={cert.id} className="card-grab p-4">
                          <div className="flex gap-3">
                            {cert.imageUrl ? (
                              <img
                                src={cert.imageUrl}
                                alt=""
                                className="h-20 w-20 shrink-0 rounded-lg object-cover border border-line"
                              />
                            ) : (
                              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-line bg-d10">
                                <Award className="h-8 w-8 text-d60" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-i0">{cert.name}</h4>
                                {cert.verified ? (
                                  <span className="rounded-full bg-pos/15 px-2 py-0.5 text-xs font-bold text-pos border border-pos/30">
                                    Admin verified
                                  </span>
                                ) : null}
                                {expired ? (
                                  <span className="rounded-full bg-i0/10 px-2 py-0.5 text-xs font-bold text-i2">
                                    Expired
                                  </span>
                                ) : null}
                              </div>
                              {cert.issuer ? (
                                <p className="text-sm text-i2 mt-0.5">{cert.issuer}</p>
                              ) : null}
                              <p className="text-xs text-i3 mt-1 font-body">
                                Issued{' '}
                                {cert.issueDate
                                  ? new Date(cert.issueDate).toLocaleDateString('en-PH', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  })
                                  : '—'}
                                {cert.expiryDate
                                  ? ` · Expires ${new Date(cert.expiryDate).toLocaleDateString(
                                    'en-PH',
                                    {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                    },
                                  )}`
                                  : ''}
                              </p>
                              {cert.credentialId ? (
                                <p className="text-xs text-i3 font-mono mt-0.5">
                                  {cert.credentialId}
                                </p>
                              ) : null}
                              {cert.relatedSkills && cert.relatedSkills.length > 0 ? (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {cert.relatedSkills.map((s) => (
                                    <span
                                      key={s}
                                      className="rounded-full bg-d5 px-2 py-0.5 text-[11px] font-semibold text-d70 border border-d30/50"
                                    >
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                              {isOwnProfile ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCertificationEditing(cert);
                                    setShowCertificationModal(true);
                                  }}
                                  className="mt-3 text-sm font-semibold text-d60 hover:text-d70"
                                >
                                  I-edit
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      );
                    })
                ) : (
                  <div className="text-center py-12">
                    <p className="text-i2 mb-4 font-body">Wala pang certification</p>
                    {isOwnProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCertificationEditing(null);
                          setShowCertificationModal(true);
                          onAddCertification?.();
                        }}
                        className="text-d60 font-semibold flex items-center gap-2 mx-auto"
                      >
                        <Plus className="w-4 h-4" />
                        Magdagdag ng certification
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reviews' && isFreelancer && (
              <div className="space-y-4">
                {isOwnProfile && (
                  <div className="card-grab p-4 border-2 border-d30/40">
                    <div className="flex items-start gap-3">
                      <MessageSquare className="w-6 h-6 text-d60 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-brand font-semibold text-i0">
                          Humingi ng review matapos ang trabaho
                        </h4>
                        <p className="text-sm text-i2 mt-1 font-body leading-relaxed">
                          Pumili ng nakaraang kwentuhan sa BayaniHire Chat at ipadala ang draft doon
                          — pwede rin kopyahin lang kung mas gusto mo.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowReviewRequestModal(true)}
                          className="mt-3 px-4 py-2.5 rounded-xl bg-d60 text-wh text-sm font-body font-semibold hover:bg-d70"
                        >
                          Pumili ng kliyente at ipadala
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {profile.testimonials && profile.testimonials.length > 0 ? (
                  profile.testimonials.map((testimonial) => (
                    <div key={testimonial.id} className="card-grab p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Avatar
                          src={undefined}
                          initials={reviewAuthorInitials(testimonial.clientName)}
                          size={40}
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-i0">{testimonial.clientName}</h4>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${i < testimonial.rating ? 'fill-g50 text-g50' : 'text-i4'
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
                                key={job.id || `job-${index}`}
                                role={isOwnProfile && onViewJob ? 'button' : undefined}
                                tabIndex={isOwnProfile && onViewJob ? 0 : undefined}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => {
                                  if (isOwnProfile && onViewJob && job.id) {
                                    onViewJob(job.id);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (
                                    !isOwnProfile ||
                                    !onViewJob ||
                                    !job.id ||
                                    (e.key !== 'Enter' && e.key !== ' ')
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  onViewJob(job.id);
                                }}
                                className={`bg-wh rounded-xl p-4 shadow-sm border border-line transition-all ${isOwnProfile && onViewJob
                                  ? 'cursor-pointer hover:border-d60/40 hover:shadow-md active:scale-[0.99]'
                                  : ''
                                  }`}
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
                                      {job.budget.min === job.budget.max
                                        ? formatPHP(job.budget.min)
                                        : `${formatPHP(job.budget.min)}–${formatPHP(job.budget.max)}`}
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

                                {isOwnProfile && onViewJob && job.id ? (
                                  <div className="pt-3 border-t border-line flex items-center justify-center gap-1.5 text-sm font-extrabold font-body text-d60">
                                    View job detail
                                    <ChevronRight className="w-4 h-4" />
                                  </div>
                                ) : null}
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

            {activeTab === 'dashboard' &&
              isOwnProfile &&
              benchmarks &&
              benchmarks.length > 0 &&
              isFreelancer && (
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

      {isOwnProfile ? (
        <CertificationFormModal
          isOpen={showCertificationModal}
          onClose={() => {
            setShowCertificationModal(false);
            setCertificationEditing(null);
          }}
          userId={profile.id}
          profileSkills={profile.skills ?? []}
          initialCert={certificationEditing}
          onSaved={() => refreshProfile()}
        />
      ) : null}

      <PortfolioProjectModal
        isOpen={showPortfolioEditor}
        userId={profile.id}
        skills={profile.skills || []}
        initial={portfolioEditTarget}
        onClose={() => {
          setShowPortfolioEditor(false);
          setPortfolioEditTarget(null);
        }}
        onSave={(item) => void handlePortfolioPersist(item)}
      />

      <ReviewRequestModal
        isOpen={showReviewRequestModal}
        onClose={() => setShowReviewRequestModal(false)}
        workerId={profile.id}
        workerName={profile.name}
        draftMessage={reviewRequestMessage}
        onOpenExistingChat={onOpenExistingChat}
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

                {selectedPortfolioItem.skillCategory ? (
                  <p className="text-sm font-body text-i2 mb-2">
                    <span className="font-semibold text-i0">Skill: </span>
                    {selectedPortfolioItem.skillCategory}
                  </p>
                ) : null}

                {selectedPortfolioItem.projectLocation ? (
                  <p className="text-sm font-body text-i2 mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-d60 shrink-0" />
                    <span>{selectedPortfolioItem.projectLocation}</span>
                  </p>
                ) : null}

                {isOwnProfile && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => {
                        const item = selectedPortfolioItem;
                        setSelectedPortfolioItem(null);
                        openEditPortfolioProject(item);
                      }}
                      className="flex-1 min-w-[140px] py-3 rounded-xl bg-d60 text-wh font-body font-semibold hover:bg-d70"
                    >
                      I-edit ang project
                    </button>
                  </div>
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
