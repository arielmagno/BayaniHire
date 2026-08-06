/**
 * UnifiedProfile Component (Phase 2.1 - Revamp 2026)
 *
 * Single profile component with role tab switching
 * Combines FreelancerProfile + HiringManagerProfile
 * Includes profile completion gamification
 */

import { collection, doc, getDoc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Bell,
  Briefcase,
  Building2,
  Crown,
  Calendar,
  Camera,
  CheckCircle,
  CheckCircle2,
  Images,
  ChevronRight,
  Clock,
  DollarSign,
  Edit2,
  FileText,
  Heart,
  Languages,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useTranslation } from '../../context/TranslationContext';
import { calculateProfileCompletion, getProfileCompletion } from '../../lib/authGuards';
import { resolveActiveTier } from '../../lib/featureFlags';
import { getTierOverride } from '../../lib/tierAccess';
import { isDualRoleProfile, resolveRoles } from '../../lib/roles';
import {
  applyToggleToCalendar,
  defaultAvailabilityCalendar,
  describeNextAvailableBookingDay,
  effectiveOpenForWorkToday,
} from '../../lib/availabilityTodaySync';
import type { BookingRecord } from '../../lib/bookingAPI';
import { formatBookingWorkSummary, subscribeWorkerAllBookings } from '../../lib/bookingAPI';
import type { BookingPublicSnapshot } from '../../lib/bookingPublicSnapshot';
import { subscribeWorkerPublicBookingSnapshots } from '../../lib/bookingPublicSnapshot';
import { db } from '../../lib/firebase';
import { getSentInvitations } from '../../lib/invitationAPI';
import { subscribeToMatches } from '../../lib/matchingAPI';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import {
  resolvePrimaryWorkerSkill,
  resolveWorkerSkills,
} from '../../lib/profileSkills';
import {
  resolveClientBio,
  resolveClientTagline,
  resolveSeekingSkills,
  resolveWorkerBio,
  resolveWorkerTagline,
} from '../../lib/roleProfileIntro';
import {
  formatResponseTimeLabel,
  refreshUserResponseTime,
} from '../../lib/responseTime';
import {
  countSkillOfferingInterestsForWorker,
  deleteSkillOffering,
  getClientInterestedOfferingIds,
  getSkillOffering,
  getSkillOfferingInterestCount,
  getSkillOfferingsForWorker,
  hirerHasSkillOfferingInterest,
  recordSkillOfferingInterest,
} from '../../lib/skillOfferingAPI';
import { formatSkillOfferingRate } from '../../lib/skillOfferingFormat';
import { getPrivateContact, type PrivateContact } from '../../lib/userAPI';
import { LocationChip } from '../ui/LocationChip';
import {
  addPortfolioItem,
  deletePortfolioItem,
  getUserProfile,
  updateAvailabilityCalendar,
  updatePortfolioItem,
} from '../../lib/userAPI';
import { cn, formatPHP } from '../../lib/utils';
import {
  Certification,
  JobApplication,
  JobInvitation,
  JobPosting,
  Match,
  PastHire,
  PortfolioItem,
  SkillOffering,
  UserProfile,
} from '../../types/matching';
import { Avatar, Badge, useErrorToast, useSuccessToast } from '../ui';
import { ImageLightbox } from '../ui/ImageLightbox';
import { StatsCard } from '../ui/GrabUI';
import { Logo } from '../ui/Logo';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { ProfileCompletionCard } from '../home/ProfileCompletionCard';
import { formatNextBookingLabel, bookingTrackMeta, ProfileCommandHub } from './ProfileCommandHub';
import { CertificationFormModal } from './CertificationFormModal';
import { DashboardTab } from './DashboardTab';
import { ProfileSavedCard } from './ProfileSavedCard';
import { ModeToggle } from './ModeToggle';
import { PhotoUploadModal } from './PhotoUploadModal';
import { PortfolioProjectModal } from './PortfolioProjectModal';
import { ConfirmDialog } from '../modals/ConfirmDialog';
import { ReviewRequestModal } from './ReviewRequestModal';
import { WorkerPublicBookingsTab } from './WorkerPublicBookingsTab';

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
  privacyLimited = false,
}: {
  profile: UserProfile;
  isOwnProfile: boolean;
  isFreelancer: boolean;
  onEditProfile: () => void;
  privacyLimited?: boolean;
}) {
  // Contact PII lives in the private subdoc (P0-1). It resolves for the owner,
  // an admin, or a matched counterparty; otherwise getPrivateContact returns
  // null (rules deny the read), so nothing sensitive leaks.
  const [contact, setContact] = useState<PrivateContact | null>(null);
  useEffect(() => {
    if (privacyLimited || !profile.id) {
      setContact(null);
      return;
    }
    let alive = true;
    getPrivateContact(profile.id).then((c) => {
      if (alive) setContact(c);
    });
    return () => {
      alive = false;
    };
  }, [profile.id, privacyLimited]);

  const displayName = privacyLimited
    ? formatPublicDisplayName(profile.name)
    : profile.name?.trim() || 'User';
  const headline = isFreelancer
    ? resolveWorkerTagline(profile)
    : resolveClientTagline(profile);
  const bio = isFreelancer ? resolveWorkerBio(profile) : resolveClientBio(profile);
  const seekingSkills = !isFreelancer ? resolveSeekingSkills(profile) : [];

  const aboutText = isFreelancer ? bio : undefined;

  const clientHasIntro =
    Boolean(displayName) || Boolean(headline) || Boolean(bio) || seekingSkills.length > 0;

  const workerSkills = isFreelancer ? resolveWorkerSkills(profile) : [];

  return (
    <div className="space-y-5">
      {/* Importance order: hire-critical first, contact last */}
      {isFreelancer ? (
        <>
          {workerSkills.length > 0 ? (
            <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-brand text-lg font-bold text-i0">Skills</h3>
                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="flex items-center gap-1 text-sm font-body font-semibold text-d60 hover:text-d70"
                  >
                    <Edit2 className="h-4 w-4" />
                    Edit
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {workerSkills.map((skill) => (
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

          {profile.yearsOfExperience != null && profile.yearsOfExperience > 0 ? (
            <div className="flex items-start gap-3 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
              <Award className="mt-0.5 h-6 w-6 shrink-0 text-d60" />
              <div>
                <p className="font-body text-sm font-bold uppercase tracking-wider text-i2">
                  Experience
                </p>
                <p className="mt-1 font-brand text-lg font-bold text-i0">
                  {profile.yearsOfExperience} years of experience
                </p>
              </div>
            </div>
          ) : null}

          {!privacyLimited && profile.serviceAreas && profile.serviceAreas.length > 0 ? (
            <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
              <h3 className="mb-3 font-brand text-lg font-bold text-i0">Serviceable areas</h3>
              <div className="flex flex-wrap gap-2">
                {profile.serviceAreas.map((area) => (
                  <span
                    key={area}
                    className="rounded-full border border-line bg-bg px-3 py-1.5 text-sm font-medium text-i1"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-[28px] border border-line bg-wh p-5 shadow-sm">
            <h3 className="mb-3 font-brand text-lg font-bold text-i0">About</h3>
            {headline ? (
              <p className="mb-2 font-body font-semibold text-i0">{headline}</p>
            ) : null}
            {aboutText ? (
              <p className="font-body leading-relaxed text-i1">{aboutText}</p>
            ) : isOwnProfile ? (
              <p className="font-body text-sm text-i2">
                No bio yet — tap Edit to add details about yourself.
              </p>
            ) : (
              <p className="font-body text-sm text-i3">This profile has no content yet.</p>
            )}
          </div>

          {profile.languages && profile.languages.length > 0 ? (
            <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 font-brand text-lg font-bold text-i0">
                <Languages className="h-5 w-5 text-d60" />
                Languages
              </h3>
              <p className="font-body text-i1">{profile.languages.join(' · ')}</p>
            </div>
          ) : null}
        </>
      ) : (
        <div className="overflow-hidden rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <h3 className="mb-3 font-brand text-lg font-bold text-i0">About this client</h3>
          {clientHasIntro ? (
            <dl className="space-y-4">
              {seekingSkills.length > 0 ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Skills needed
                  </dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {seekingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-d30/40 bg-d5 px-3 py-1.5 font-body text-sm font-bold text-d70"
                      >
                        {skill}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                  Name
                </dt>
                <dd className="mt-1 font-brand text-base font-bold text-i0">{displayName}</dd>
              </div>
              {headline ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Hiring headline
                  </dt>
                  <dd className="mt-1 font-body font-semibold text-i0">{headline}</dd>
                </div>
              ) : null}
              {isOwnProfile ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Location
                  </dt>
                  <dd className="mt-1.5">
                    <LocationChip variant="light" />
                  </dd>
                </div>
              ) : (profile.contactAddress || profile.location?.city) && !privacyLimited ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Meet-up / area
                  </dt>
                  <dd className="mt-1 font-body text-i1">
                    {profile.contactAddress || profile.location?.city}
                  </dd>
                </div>
              ) : null}
              {bio ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Bio
                  </dt>
                  <dd className="mt-1 font-body leading-relaxed text-i1">{bio}</dd>
                </div>
              ) : isOwnProfile ? (
                <p className="font-body text-sm text-i2">
                  No bio yet — add one in Edit profile under Name &amp; Intro.
                </p>
              ) : null}
              {profile.preferredPaymentMethod ? (
                <div>
                  <dt className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Preferred pay
                  </dt>
                  <dd className="mt-1 font-body text-i1">
                    {profile.preferredPaymentMethod === 'gcash'
                      ? 'GCash'
                      : profile.preferredPaymentMethod === 'maya'
                        ? 'Maya'
                        : profile.preferredPaymentMethod === 'bank'
                          ? 'Bank transfer'
                          : 'Cash'}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <p className="font-body text-sm text-i3">
              This client hasn’t added a short intro yet.
            </p>
          )}
        </div>
      )}

      <div className="space-y-3 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="font-brand font-bold text-i0">
          {privacyLimited ? 'Contact (after match)' : 'Contact'}
        </h3>
        {!privacyLimited ? (
          <>
            {contact?.email ? (
              <p className="font-body text-i1">
                <span className="font-semibold text-i0">Email: </span>
                {contact.email}
              </p>
            ) : isOwnProfile ? (
              <p className="font-body text-sm text-i3">Add email in Edit Profile.</p>
            ) : null}
            {contact?.phone ? (
              <p className="font-body text-i1">
                <span className="font-semibold text-i0">Mobile: </span>
                {contact.phone}
              </p>
            ) : isOwnProfile ? (
              <p className="font-body text-sm text-i3">Add mobile in Edit Profile.</p>
            ) : null}
          </>
        ) : (
          <p className="font-body text-sm leading-relaxed text-i3">
            Email, mobile, and exact address unlock after you match.
          </p>
        )}
      </div>
    </div>
  );
}

/** Own freelancer or employer: hero-style block above Dashboard / Mga Trabaho tabs */
function ProfileAboutHighlight({
  profile,
  onEditProfile,
  isFreelancer,
}: {
  profile: UserProfile;
  onEditProfile: () => void;
  isFreelancer: boolean;
}) {
  if (isFreelancer) {
    const skills = resolveWorkerSkills(profile);
    const areas = profile.serviceAreas ?? [];
    const langs = profile.languages ?? [];
    const bio = resolveWorkerBio(profile);
    const hasAny = skills.length > 0 || areas.length > 0 || langs.length > 0 || Boolean(bio);

    if (!hasAny) {
      return (
        <section
          className="mb-6 overflow-hidden rounded-2xl border-2 border-dashed border-d30 bg-d5 p-5 shadow-sm"
          aria-label="About — incomplete"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-brand text-base font-bold text-i0">Highlight your expertise</p>
              <p className="mt-1 max-w-xl font-body text-sm leading-relaxed text-i2">
                Add your <strong className="font-semibold text-i1">skills</strong>,{' '}
                <strong className="font-semibold text-i1">service area</strong>, and{' '}
                <strong className="font-semibold text-i1">languages</strong> — they appear here
                above the Dashboard so employers trust you faster.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className="shrink-0 rounded-[14px] bg-a50 px-5 py-3 font-body text-sm font-bold text-wh shadow-[0_8px_24px_-4px_rgba(255,95,31,0.45)] transition-colors hover:bg-a60"
            >
              Edit Profile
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
        <div className="relative overflow-hidden bg-d70 px-4 py-4 sm:px-5">
          <div
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-wh/10 blur-2xl"
            aria-hidden
          />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-body text-sm font-bold uppercase tracking-[0.14em] text-wh/80">
                About you
              </p>
              <h2 className="mt-1 font-brand text-xl font-extrabold leading-tight text-wh sm:text-[1.4rem]">
                Skills, service areas &amp; languages
              </h2>
              <p className="mt-1 max-w-md font-body text-sm leading-snug text-wh/85">
                Employers see this before opening your Dashboard or Jobs.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-wh/45 bg-wh/15 px-3.5 py-3 font-body text-sm font-bold text-wh transition-colors hover:bg-wh/25 min-h-[44px]"
            >
              <Edit2 className="h-4 w-4" aria-hidden />
              Edit Profile
            </button>
          </div>
        </div>

        <div className="space-y-5 bg-wh px-4 py-5 sm:px-5">
          {skills.length > 0 ? (
            <div>
              <p className="mb-2 font-body text-sm font-bold uppercase tracking-wide text-i3">
                Skills
              </p>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-d20 bg-d5 px-3.5 py-1.5 font-body text-sm font-bold text-d80 shadow-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {areas.length > 0 ? (
            <div>
              <p className="mb-2 flex items-center gap-1.5 font-body text-sm font-bold uppercase tracking-wide text-i3">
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

          {bio ? (
            <blockquote className="border-l-[3px] border-d60 pl-3.5 font-body text-[15px] leading-relaxed text-i1">
              {bio}
            </blockquote>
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
                <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                  Languages
                </p>
                <p className="mt-1 font-body text-sm font-semibold leading-snug text-i0">
                  {langs.join(' · ')}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  } else {
    // Employer About / Bio Highlight block
    const bio = resolveClientBio(profile);
    const payment = profile.preferredPaymentMethod;
    const address = profile.contactAddress || profile.location?.city || profile.location?.address;
    const phone = profile.phone;
    const seeking = resolveSeekingSkills(profile);
    const hasAny =
      Boolean(bio) ||
      Boolean(payment) ||
      Boolean(address) ||
      Boolean(phone) ||
      seeking.length > 0;

    if (!hasAny) {
      return (
        <section
          className="mb-6 overflow-hidden rounded-2xl border-2 border-dashed border-d30 bg-d5 p-5 shadow-sm"
          aria-label="About — incomplete"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-brand text-base font-bold text-i0">
                Introduce your hiring profile
              </p>
              <p className="mt-1 max-w-xl font-body text-sm leading-relaxed text-i2">
                Add an <strong className="font-semibold text-i1">about bio</strong>, your{' '}
                <strong className="font-semibold text-i1">preferred payment method</strong>, and{' '}
                <strong className="font-semibold text-i1">meet-up address</strong> — they appear
                here so candidates trust you faster.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className="shrink-0 rounded-[14px] bg-d60 px-5 py-3 font-body text-sm font-bold text-wh shadow-[0_8px_24px_-4px_rgba(12,168,152,0.45)] transition-colors hover:bg-d70"
            >
              Edit Profile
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
        <div className="relative overflow-hidden bg-d70 px-4 py-4 sm:px-5">
          <div
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-wh/10 blur-2xl"
            aria-hidden
          />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-body text-sm font-bold uppercase tracking-[0.14em] text-wh/80">
                Company &amp; Home Bio
              </p>
              <h2 className="mt-1 font-brand text-xl font-extrabold leading-tight text-wh sm:text-[1.4rem]">
                Hiring description &amp; preferences
              </h2>
              <p className="mt-1 max-w-md font-body text-sm leading-snug text-wh/85">
                Matched workers see this to understand your project needs.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-wh/45 bg-wh/15 px-3.5 py-3 font-body text-sm font-bold text-wh transition-colors hover:bg-wh/25 min-h-[44px]"
            >
              <Edit2 className="h-4 w-4" aria-hidden />
              Edit Profile
            </button>
          </div>
        </div>

        <div className="space-y-5 bg-wh px-4 py-5 sm:px-5">
          {seeking.length > 0 ? (
            <div>
              <p className="mb-2 font-body text-sm font-bold uppercase tracking-wide text-i3">
                Skills needed
              </p>
              <div className="flex flex-wrap gap-2">
                {seeking.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-d20 bg-d5 px-3.5 py-1.5 font-body text-sm font-bold text-d80 shadow-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {address ? (
              <div className="flex items-start gap-3 rounded-[14px] border border-line bg-wh p-3.5 shadow-sm">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60"
                  aria-hidden
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                    Meet-up address
                  </p>
                  <p className="mt-1 font-body text-sm font-semibold text-i0 leading-snug">
                    {address}
                  </p>
                </div>
              </div>
            ) : null}

            {payment ? (
              <div className="flex items-start gap-3 rounded-[14px] border border-line bg-wh p-3.5 shadow-sm">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-g50/20 text-g60"
                  aria-hidden
                >
                  <DollarSign className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                    Payment method
                  </p>
                  <p className="mt-1 font-body text-sm font-semibold text-i0 leading-snug">
                    {payment.toUpperCase()}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {bio ? (
            <blockquote className="border-l-[3px] border-d60 pl-3.5 font-body text-[15px] leading-relaxed text-i1">
              {bio}
            </blockquote>
          ) : null}

          {phone ? (
            <div className="flex items-start gap-3 rounded-[14px] border border-line bg-wh p-3.5 shadow-sm">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pos/15 text-pos"
                aria-hidden
              >
                <Languages className="h-5 w-5 rotate-90" />
              </div>
              <div className="min-w-0">
                <p className="font-body text-sm font-bold uppercase tracking-wide text-i2">
                  Mobile / Contact (matched only)
                </p>
                <p className="mt-1 font-body text-sm font-semibold text-i0 leading-snug">
                  {phone}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  }
}

interface UnifiedProfileProps {
  profile: UserProfile;
  currentRole: 'freelancer' | 'employer';
  activeJobs?: JobPosting[];
  pastHires?: PastHire[];
  isOwnProfile?: boolean;
  onEdit?: () => void;
  /** Deep-link profile strength items to edit sections / tabs */
  onCompletionAction?: (
    action: NonNullable<
      ReturnType<typeof getProfileCompletion>['items'][number]['action']
    >,
  ) => void;
  /** Open this tab once when mounting / when focus changes (portfolio, certs). */
  initialTab?: 'portfolio' | 'certifications' | 'overview' | 'dashboard';
  onInitialTabConsumed?: () => void;
  onSettings?: () => void;
  onManageAvailability?: () => void;
  onAddPortfolio?: () => void;
  onAddCertification?: () => void;
  onSwitchRole?: (role: 'freelancer' | 'employer') => void;
  onPostJob?: () => void;
  /** Own freelancer profile: open multi-step skill / service offering wizard */
  onCreateSkillOffering?: () => void;
  /** Own freelancer: edit existing offering (e.g. opens wizard with draft) */
  onEditSkillOffering?: (offering: SkillOffering) => void;
  /** Bump to refetch skillOfferings after wizard publish (Firestore subcollection). */
  offeringsRefreshTick?: number;
  /** Own freelancer: inbox of hirers who tapped Interesado on skill offerings */
  onOpenSkillInterestInbox?: () => void;
  onViewJob?: (jobId: string) => void;
  onViewAllJobs?: () => void;
  onViewSentInvitations?: () => void;
  onInviteToJob?: () => void;
  pendingApplicationJobTitle?: string;
  onReviewPendingApplication?: () => void;
  onMessage?: () => void;
  onBook?: () => void;
  onViewEarnings?: (bookingId?: string) => void;
  onViewPastJobs?: () => void;
  onViewSkillOfferingDetail?: (offering: SkillOffering, interestCount: number) => void;
  onViewBookingDetail?: (booking: BookingRecord, employerName: string) => void;
  onViewApplicationDetail?: (app: JobApplication) => void;
  /** Open in-app verification flow (ID / safety checks) */
  onManageVerification?: () => void;
  /** Own worker: open bookings / requests list */
  onOpenMyBookings?: () => void;
  /** Own profile: open the saved "Interests" collection (jobs / workers). */
  onOpenSaved?: () => void;
  /** Hirer viewing another user's freelancer profile: express interest on a skill offering */
  skillInterestViewer?: { userId: string; displayName: string };
  onOpenChatWithUser?: (userId: string) => void | Promise<void>;
  onOpenExistingChat?: (conversationId: string, otherUserId: string) => void;
  /** When viewing another person's freelancer profile: whether booking is allowed (clients only). */
  viewerCanBook?: boolean;
  /** When viewing another person: restrict PII & tabs until mutually matched on Swipe. */
  visitorPrivacyLimited?: boolean;
  visitorCanMessage?: boolean;
  /** Matched hirer: open chat with a draft about this skill offering */
  onInquireSkillOffering?: (offering: SkillOffering) => void | Promise<void>;
  /** Navigation callbacks for Swipe-to-Match redirect */
  onSwipeToMatch?: () => void;
  onProfileClick?: (profileId: string) => void;
  onBack?: () => void;
  /** Own profile: open the pricing page from the tier badge. */
  onUpgrade?: () => void;
}

export const UnifiedProfile: React.FC<UnifiedProfileProps> = ({
  profile,
  currentRole,
  activeJobs = [],
  pastHires = [],
  isOwnProfile = false,
  onEdit,
  onCompletionAction,
  initialTab,
  onInitialTabConsumed,
  onSettings,
  onUpgrade,
  onManageAvailability,
  onAddCertification,
  onSwitchRole,
  onPostJob,
  onCreateSkillOffering,
  onEditSkillOffering,
  offeringsRefreshTick = 0,
  onOpenSkillInterestInbox,
  onViewJob,
  onViewAllJobs,
  onViewSentInvitations,
  onInviteToJob,
  pendingApplicationJobTitle,
  onReviewPendingApplication,
  onMessage,
  onBook,
  onViewEarnings,
  onViewPastJobs,
  onViewSkillOfferingDetail,
  onViewBookingDetail,
  onViewApplicationDetail,
  onOpenChatWithUser,
  onManageVerification,
  onOpenMyBookings,
  onOpenSaved,
  onOpenExistingChat,
  viewerCanBook = true,
  skillInterestViewer,
  visitorPrivacyLimited = false,
  visitorCanMessage = true,
  onInquireSkillOffering,
  onSwipeToMatch,
  onProfileClick,
  onBack,
}) => {
  const { refreshProfile } = useAuth();
  const { t, language } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const containerRef = useRef<HTMLDivElement>(null);

  // ✅ REVAMP 2026: Job tracking state
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);
  const [jobPostingsMap, setJobPostingsMap] = useState<Record<string, JobPosting>>({});

  // Interested Offerings state (for clients)
  const [interestedOfferings, setInterestedOfferings] = useState<
    Array<{ offering: SkillOffering; worker: UserProfile | null }>
  >([]);
  const [interestedOfferingsLoading, setInterestedOfferingsLoading] = useState(false);
  const [sentInvitations, setSentInvitations] = useState<JobInvitation[]>([]);
  const [myMatches, setMyMatches] = useState<Match[]>([]);
  const { unreadCount: unreadNotificationsCount, openDrawer } = useNotifications();

  const [activeTab, setActiveTab] = useState<
    | 'overview' // own-profile worker: merges dashboard + jobs
    | 'dashboard' // kept for hirer own-profile
    | 'about'
    | 'jobs'
    | 'interests' // new: user's swiped/feed interests
    | 'portfolio'
    | 'certifications'
    | 'reviews'
    | 'settings' // new: edit profile + availability + verification
    | 'history'
    | 'offerings'
  >(isOwnProfile ? (currentRole === 'freelancer' ? 'overview' : 'dashboard') : 'about');

  const isFreelancer = currentRole === 'freelancer';
  const hirerOwnProfile =
    isOwnProfile &&
    (profile.accountType === 'hiring-manager' ||
      profile.type === 'client' ||
      profile.type === 'both');
  /** Own client OR anyone viewing this profile as a client (public job list) */
  const loadHirerJobs =
    !isFreelancer &&
    (isOwnProfile ||
      profile.accountType === 'hiring-manager' ||
      profile.type === 'client' ||
      profile.type === 'both' ||
      resolveRoles(profile).client);
  const privacyLimited = !isOwnProfile && visitorPrivacyLimited;
  const heroName = privacyLimited ? formatPublicDisplayName(profile.name) : profile.name;
  const heroHeadline =
    (isFreelancer ? resolveWorkerTagline(profile) : resolveClientTagline(profile)) ||
    (isFreelancer ? resolvePrimaryWorkerSkill(profile) : undefined) ||
    undefined;
  const heroLocationLine = privacyLimited
    ? profile.location?.city || 'Location — shared after matching'
    : profile.location?.city || profile.location?.address || 'Location not set';
  const identityVerifiedByTier = (profile.verificationTier ?? 0) >= 2;
  const identityPendingReview =
    !identityVerifiedByTier && profile.identityVerificationStatus === 'pending_review';
  const identityRejected =
    !identityVerifiedByTier && profile.identityVerificationStatus === 'rejected';

  // Build hero image array: profile photo first, then portfolio images
  const images = React.useMemo(() => {
    const imgs: string[] = [];
    if (profile.photoURL) imgs.push(profile.photoURL);
    for (const p of profile.portfolioItems ?? []) {
      for (const img of p.images ?? []) {
        if (img && !imgs.includes(img)) imgs.push(img);
      }
    }
    return imgs;
  }, [profile]);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoLightboxOpen, setPhotoLightboxOpen] = useState(false);

  const visitorNextAvailableLine = useMemo(() => {
    if (isOwnProfile || !isFreelancer) return null;
    return describeNextAvailableBookingDay(profile.availabilityCalendar ?? undefined, language);
  }, [isOwnProfile, isFreelancer, profile.availabilityCalendar, language]);

  // ✅ REVAMP 2026 Phase 2.2: Benchmark comparison
  const getBenchmarkComparison = () => {
    if (!isFreelancer || resolveWorkerSkills(profile).length === 0) return null;

    const primarySkill = resolvePrimaryWorkerSkill(profile)!;
    const city = profile.location?.city || 'your area';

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
        message: `Your daily rate is ~${percentHigher}% above the average ${primarySkill} in ${city}`,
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
        message: `Your rating is ${percentHigher}% higher than the average ${primarySkill}`,
        icon: Star,
        color: 'text-g50',
      });
    }

    // Completion comparison
    const completionPct = calculateProfileCompletion(
      profile,
      isFreelancer ? 'freelancer' : 'hiring-manager',
    );
    if (completionPct > benchmark.avgCompletion) {
      const percentHigher = Math.round(
        ((completionPct - benchmark.avgCompletion) / benchmark.avgCompletion) * 100,
      );
      comparisons.push({
        metric: 'completion',
        message: `Your profile is ${percentHigher}% more complete than others`,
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
  const [skillOfferings, setSkillOfferings] = useState<SkillOffering[]>([]);
  const [skillOfferingInterest, setSkillOfferingInterest] = useState<Record<string, number>>({});
  const [skillOfferingsLoading, setSkillOfferingsLoading] = useState(false);
  const [liveResponseHours, setLiveResponseHours] = useState<number | null>(
    profile.responseTime ?? null,
  );

  const completionResult = useMemo(
    () =>
      getProfileCompletion(profile, isFreelancer ? 'freelancer' : 'hiring-manager', {
        hasServiceOffering: skillOfferings.length > 0,
        hasJobPost:
          myJobs.length > 0 ||
          (typeof profile.totalJobsPosted === 'number' && profile.totalJobsPosted > 0) ||
          (typeof profile.activeJobsCount === 'number' && profile.activeJobsCount > 0),
      }),
    [profile, isFreelancer, skillOfferings.length, myJobs.length],
  );
  const completion = completionResult.percent;
  const [hirerInterestByOfferingId, setHirerInterestByOfferingId] = useState<
    Record<string, boolean>
  >({});
  const [skillInterestSubmittingId, setSkillInterestSubmittingId] = useState<string | null>(null);
  const [skillInboxCount, setSkillInboxCount] = useState(0);
  const sentInvitationSummary = useMemo(
    () => ({
      total: sentInvitations.length,
      pending: sentInvitations.filter((invitation) => invitation.status === 'pending').length,
      accepted: sentInvitations.filter((invitation) => invitation.status === 'accepted').length,
    }),
    [sentInvitations],
  );

  const visitorPublicWorkSnapshots = useMemo(() => {
    return visitorPublicSnapshots.filter(
      (s) => s.bookingStatus === 'in_progress' || s.bookingStatus === 'completed',
    );
  }, [visitorPublicSnapshots]);

  useEffect(() => {
    if (
      !isOwnProfile ||
      !isFreelancer ||
      !profile.id ||
      !onOpenSkillInterestInbox ||
      activeTab !== 'dashboard'
    ) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const n = await countSkillOfferingInterestsForWorker(profile.id);
        if (!cancelled) setSkillInboxCount(n);
      } catch {
        if (!cancelled) setSkillInboxCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, isFreelancer, profile.id, onOpenSkillInterestInbox, activeTab]);

  useEffect(() => {
    if (!hirerOwnProfile || !profile.id) {
      setSentInvitations([]);
      return;
    }

    let cancelled = false;
    void getSentInvitations(profile.id)
      .then((rows) => {
        if (!cancelled) setSentInvitations(rows);
      })
      .catch((error) => {
        console.error('Failed to load sent invitations:', error);
        if (!cancelled) setSentInvitations([]);
      });

    return () => {
      cancelled = true;
    };
  }, [hirerOwnProfile, profile.id]);

  useEffect(() => {
    if (isOwnProfile && currentRole === 'freelancer' && activeTab === 'about') {
      setActiveTab('overview');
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
      .filter((b) => b.status === 'pending_worker' || b.status === 'pending' || b.status === 'changes_requested')
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))[0];

    if (incoming) {
      const name = bookingEmployerNames[incoming.clientId] ?? 'Client';
      const track = bookingTrackMeta(incoming);
      return {
        title: formatNextBookingLabel(incoming),
        subtitle: `${name} — needs your reply`,
        kind: 'incoming' as const,
        start: track.start,
        location: track.location,
        showCountdown: track.showCountdown,
        onOpen: () => onViewBookingDetail?.(incoming, name),
      };
    }

    const wip = [...workerBookings]
      .filter((b) =>
        ['confirmed', 'check_in_pending', 'in_progress'].includes(b.status),
      )
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))[0];

    if (wip) {
      const name = bookingEmployerNames[wip.clientId] ?? 'Client';
      const track = bookingTrackMeta(wip);
      return {
        title: formatNextBookingLabel(wip),
        subtitle:
          wip.status === 'check_in_pending'
            ? `${name} — verified start`
            : wip.status === 'confirmed'
              ? `${name} — confirmed`
              : `${name} — in progress`,
        kind: 'wip' as const,
        start: track.start,
        location: track.location,
        showCountdown: track.showCountdown,
        onOpen: () => onViewBookingDetail?.(wip, name),
      };
    }

    return null;
  }, [bookingEmployerNames, isFreelancer, isOwnProfile, onViewBookingDetail, workerBookings]);

  /** Employer/clients browsing a freelancer profile: public HireHero work history snapshots */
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

  useEffect(() => {
    if (!profile.id || profile.id === 'guest') return;
    let cancelled = false;
    setLiveResponseHours(profile.responseTime ?? null);
    void refreshUserResponseTime(profile.id)
      .then((result) => {
        if (!cancelled) setLiveResponseHours(result.hours);
      })
      .catch(() => {
        /* keep cached profile.responseTime */
      });
    return () => {
      cancelled = true;
    };
  }, [profile.id, profile.responseTime]);

  useEffect(() => {
    if (!isFreelancer || !profile.id) {
      setSkillOfferings([]);
      setSkillOfferingInterest({});
      setSkillOfferingsLoading(false);
      return;
    }
    let cancelled = false;
    setSkillOfferingsLoading(true);
    void (async () => {
      try {
        const list = await getSkillOfferingsForWorker(profile.id);
        if (cancelled) return;
        setSkillOfferings(list);
        if (!isOwnProfile) {
          setSkillOfferingInterest({});
          return;
        }
        const counts: Record<string, number> = {};
        await Promise.all(
          list.map(async (o) => {
            try {
              counts[o.id] = await getSkillOfferingInterestCount(o.id);
            } catch {
              counts[o.id] = 0;
            }
          }),
        );
        if (!cancelled) setSkillOfferingInterest(counts);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setSkillOfferings([]);
          setSkillOfferingInterest({});
        }
      } finally {
        if (!cancelled) setSkillOfferingsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isFreelancer, profile.id, isOwnProfile, offeringsRefreshTick]);

  const handleDeleteSkillOffering = useCallback(
    async (offering: SkillOffering) => {
      if (!profile.id) return;
      try {
        await deleteSkillOffering(offering.id, profile.id);
        setSkillOfferings((prev) => prev.filter((o) => o.id !== offering.id));
        setSkillOfferingInterest((prev) => {
          const next = { ...prev };
          delete next[offering.id];
          return next;
        });
        successToast('Service removed', 'Your list has been updated.');
      } catch (e) {
        errorToast('Not removed', e instanceof Error ? e.message : 'Try again.');
        throw e;
      }
    },
    [profile.id, successToast, errorToast],
  );

  const handleDeletePortfolioItem = useCallback(
    async (item: PortfolioItem) => {
      if (!profile.id) return;
      try {
        await deletePortfolioItem(profile.id, item.id);
        setSelectedPortfolioItem(null);
        await refreshProfile();
        successToast('Portfolio removed', '');
      } catch (e) {
        errorToast('Not removed', e instanceof Error ? e.message : 'Try again.');
      }
    },
    [profile.id, refreshProfile, successToast, errorToast],
  );

  const skillOfferingIdsKey = useMemo(
    () =>
      skillOfferings
        .map((o) => o.id)
        .slice()
        .sort()
        .join('|'),
    [skillOfferings],
  );

  useEffect(() => {
    if (isOwnProfile || !isFreelancer || !skillInterestViewer || skillOfferings.length === 0) {
      setHirerInterestByOfferingId({});
      return;
    }
    if (profile.id === skillInterestViewer.userId) {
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
  }, [isOwnProfile, isFreelancer, profile.id, skillInterestViewer?.userId, skillOfferingIdsKey]);

  const visitorFreelancerNavTabs = useMemo((): { id: typeof activeTab; label: string }[] | null => {
    if (isOwnProfile || !isFreelancer) return null;
    const tabs: { id: typeof activeTab; label: string }[] = [{ id: 'about', label: 'About' }];
    const hasPortfolioOnly = (profile.portfolioItems?.length ?? 0) > 0;
    if (hasPortfolioOnly) tabs.push({ id: 'portfolio', label: 'Portfolio' });
    if (skillOfferingsLoading || skillOfferings.length > 0) {
      tabs.push({ id: 'offerings', label: 'Services' });
    }
    if (visitorPublicLoading || visitorPublicWorkSnapshots.length > 0) {
      tabs.push({ id: 'jobs', label: 'Bookings' });
    }
    if ((profile.certifications?.length ?? 0) > 0) {
      tabs.push({ id: 'certifications', label: t('cert.tabLabel') });
    }
    if ((profile.testimonials?.length ?? 0) > 0) {
      tabs.push({ id: 'reviews', label: 'Reviews' });
    }
    return tabs;
  }, [
    isOwnProfile,
    isFreelancer,
    skillOfferingsLoading,
    skillOfferings.length,
    profile.portfolioItems,
    profile.certifications,
    profile.testimonials,
    visitorPublicLoading,
    visitorPublicWorkSnapshots.length,
    t,
  ]);

  useEffect(() => {
    if (isOwnProfile) return;
    if (isFreelancer) {
      if (!visitorFreelancerNavTabs?.length) return;
      if (!visitorFreelancerNavTabs.some((t) => t.id === activeTab)) {
        setActiveTab(visitorFreelancerNavTabs[0].id);
      }
      return;
    }
    if (privacyLimited) {
      const allowed: Array<typeof activeTab> = ['about', 'jobs'];
      if (!allowed.includes(activeTab)) setActiveTab('about');
    }
  }, [isOwnProfile, isFreelancer, visitorFreelancerNavTabs, privacyLimited, activeTab]);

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
        successToast('Interest sent', 'The worker will be notified.');
      } catch (e) {
        errorToast('Not sent', e instanceof Error ? e.message : 'Try again.');
      } finally {
        setSkillInterestSubmittingId(null);
      }
    },
    [skillInterestViewer, profile.id, successToast, errorToast],
  );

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
      successToast('Portfolio saved', 'Clients can now see your work.');
    } catch (e) {
      console.error(e);
      // Rethrow so the modal keeps its saving spinner off, stays open, and shows
      // the single upload/save error toast (avoids a duplicate toast here).
      throw e;
    }
  };

  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [showReviewRequestModal, setShowReviewRequestModal] = useState(false);
  const [showCertificationModal, setShowCertificationModal] = useState(false);
  const [certificationEditing, setCertificationEditing] = useState<Certification | null>(null);
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState<PortfolioItem | null>(null);
  const [pendingDeletePortfolio, setPendingDeletePortfolio] = useState<PortfolioItem | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  const handlePhotoUploaded = async (photoURL: string) => {
    console.log('Photo uploaded:', photoURL);
    // Refresh profile from Firestore to get updated photo
    await refreshProfile();
  };

  const openEditProfile = () => {
    onEdit?.();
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
        wantOpen ? t('profile.availOpenToast') : t('profile.availAwayToast'),
        wantOpen ? t('profile.availOpenToastDesc') : t('profile.availAwayToastDesc'),
      );
    } catch (err) {
      console.error(err);
      errorToast(t('profile.availFailTitle'), t('profile.availFailDesc'));
    } finally {
      setAvailBusy(false);
    }
  };

  const openForWorkToday =
    profile.availabilityCalendar != null
      ? effectiveOpenForWorkToday(profile.availabilityCalendar)
      : profile.isAvailable !== false && profile.availability?.availableNow !== false;

  // Scroll to + gently highlight any element by id, after a short delay so the
  // target has rendered (e.g. after a tab switch). Returns the pending timer id.
  const scrollHighlightId = useCallback(
    (
      elementId: string,
      opts?: { block?: ScrollLogicalPosition; onDone?: () => void; delay?: number },
    ): number => {
      return window.setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: opts?.block ?? 'start' });
          el.classList.remove('field-focus-highlight');
          void el.offsetWidth; // restart the animation if re-triggered
          el.classList.add('field-focus-highlight');
          window.setTimeout(() => el.classList.remove('field-focus-highlight'), 2400);
        }
        opts?.onDone?.();
      }, opts?.delay ?? 350);
    },
    [],
  );

  // Scroll to + gently highlight a profile tab section (Portfolio / Certifications).
  // Shared by the checklist deep-link (initialTab) and the on-page "Continue
  // setup" card so both feel identical.
  const runSectionHighlight = useCallback(
    (tab: 'portfolio' | 'certifications', onDone?: () => void): number =>
      scrollHighlightId(`profile-section-${tab}`, { block: 'start', onDone }),
    [scrollHighlightId],
  );

  useEffect(() => {
    if (!isOwnProfile || !initialTab) return;
    const tab = initialTab;
    setActiveTab(tab);

    // Portfolio / Certifications deep-links (from the Profile-strength checklist)
    // scroll to and gently highlight the section so the user sees what to add.
    if (tab !== 'portfolio' && tab !== 'certifications') {
      onInitialTabConsumed?.();
      return;
    }

    // Consume AFTER scrolling — clearing focus flips `initialTab`, which would
    // otherwise re-run this effect and cancel the timer before it fires.
    const timer = runSectionHighlight(tab, () => onInitialTabConsumed?.());
    return () => window.clearTimeout(timer);
  }, [isOwnProfile, initialTab, onInitialTabConsumed, runSectionHighlight]);

  useEffect(() => {
    if (!isOwnProfile) return;
    let focus: string | null = null;
    try {
      focus = sessionStorage.getItem('bh_profile_focus_my_jobs');
      if (focus === '1') {
        sessionStorage.removeItem('bh_profile_focus_my_jobs');
      }
    } catch {
      return;
    }
    if (focus !== '1') return;
    setActiveTab('overview'); // jobs now live inside Overview tab
    if (profile.type === 'both' && onSwitchRole) {
      onSwitchRole('employer');
    }
  }, [isOwnProfile, profile.id, profile.type, onSwitchRole]);

  // ✅ REVAMP 2026: Real-time job tracking / public employer listings
  useEffect(() => {
    if (!profile.id) return;
    const unsubs: Array<() => void> = [];
    setMyJobs([]);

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

    if (loadHirerJobs) {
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
  }, [isOwnProfile, profile.id, currentRole, loadHirerJobs]);

  // Load job details for all applications to display actual job titles
  useEffect(() => {
    if (applications.length === 0) return;
    const jobIds = Array.from(new Set(applications.map((app) => app.jobId).filter(Boolean)));
    if (jobIds.length === 0) return;

    const fetchJobDetails = async () => {
      const newMap = { ...jobPostingsMap };
      let updated = false;
      await Promise.all(
        jobIds.map(async (id) => {
          if (newMap[id]) return; // already fetched
          try {
            const jobRef = doc(db, 'jobs', id);
            const jobSnap = await getDoc(jobRef);
            if (jobSnap.exists()) {
              newMap[id] = { id: jobSnap.id, ...jobSnap.data() } as JobPosting;
              updated = true;
            }
          } catch (e) {
            console.error('Error fetching job details for preview mapping:', e);
          }
        }),
      );
      if (updated) {
        setJobPostingsMap(newMap);
      }
    };

    fetchJobDetails();
  }, [applications]);

  // Load user's matches (to determine mutual interests)
  useEffect(() => {
    if (!profile.id || !isOwnProfile) return;

    const unsubscribe = subscribeToMatches(profile.id, (matches) => {
      setMyMatches(matches);
    });

    return () => {
      unsubscribe();
    };
  }, [profile.id, isOwnProfile]);

  // Load client's interested skill offerings (Feed interests)
  useEffect(() => {
    if (!profile.id || isFreelancer || !isOwnProfile) return;

    let active = true;
    async function loadInterestedOfferings() {
      setInterestedOfferingsLoading(true);
      try {
        const ids = await getClientInterestedOfferingIds(profile.id);
        if (!active) return;
        if (ids.length === 0) {
          setInterestedOfferings([]);
          return;
        }

        // Fetch each offering and its worker profile in parallel
        const data = await Promise.all(
          ids.map(async (id) => {
            const offering = await getSkillOffering(id);
            if (!offering) return null;
            try {
              const worker = await getUserProfile(offering.workerId);
              return { offering, worker };
            } catch (err) {
              console.error('Error fetching worker profile for offering:', offering.workerId, err);
              return { offering, worker: null };
            }
          }),
        );

        if (active) {
          setInterestedOfferings(
            data.filter(
              (item): item is { offering: SkillOffering; worker: UserProfile | null } =>
                item !== null,
            ),
          );
        }
      } catch (error) {
        console.error('Error loading interested offerings:', error);
      } finally {
        if (active) {
          setInterestedOfferingsLoading(false);
        }
      }
    }

    void loadInterestedOfferings();
    return () => {
      active = false;
    };
  }, [profile.id, isFreelancer, isOwnProfile]);

  // Calculate monthly stats for DashboardTab
  const calculateMonthlyStats = () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const responseHours = liveResponseHours ?? profile.responseTime;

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
        avgResponse: responseHours ?? undefined,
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

  const reviewRequestMessage = useMemo(
    () => t('reviewRequest.draft', { name: profile.name }),
    [t, profile.name],
  );

  const handleCompletionItemAction = (
    action: NonNullable<(typeof completionResult.items)[number]['action']>,
  ) => {
    if (onCompletionAction) {
      if (action === 'portfolio' || action === 'certifications') {
        setActiveTab(action);
        runSectionHighlight(action);
        return;
      }
      onCompletionAction(action);
      return;
    }
    switch (action) {
      case 'edit-profile':
      case 'edit-intro':
      case 'edit-photo':
      case 'edit-location':
      case 'edit-skills':
      case 'edit-phone':
      case 'edit-payment':
      case 'edit-address':
        openEditProfile();
        break;
      case 'portfolio':
        setActiveTab('portfolio');
        runSectionHighlight('portfolio');
        break;
      case 'certifications':
        setActiveTab('certifications');
        runSectionHighlight('certifications');
        break;
      case 'offering':
        onCreateSkillOffering?.();
        break;
      case 'post-job':
        onPostJob?.();
        break;
      case 'verification':
        onManageVerification?.();
        break;
      case 'availability':
        onManageAvailability?.();
        break;
      default:
        break;
    }
  };

  const profileDashboardCompletion = isOwnProfile ? (
    <div className="mt-4">
      <ProfileCompletionCard
        completion={completionResult}
        onContinue={() => handleCompletionItemAction('edit-profile')}
        onItemAction={handleCompletionItemAction}
      />
    </div>
  ) : null;

  // ── Computed verification nudge (rendered inside DashboardTab) ───────────────
  const verificationBannerNode =
    isOwnProfile && isFreelancer && !identityVerifiedByTier ? (
      identityPendingReview ? null : identityRejected ? (
        <div className="flex items-center gap-3 rounded-2xl border border-neg/35 bg-neg/5 px-4 py-3 mb-2">
          <Shield className="w-5 h-5 text-neg flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-brand font-bold text-sm text-i0">ID not approved</p>
            <p className="font-body text-sm text-i2 mt-0.5">
              {profile.identityVerificationRejectionReason ||
                'Please check your name and upload a clear ID.'}
            </p>
          </div>
          {onManageVerification && (
            <button
              type="button"
              onClick={onManageVerification}
              className="flex-shrink-0 rounded-xl bg-d60 px-3 py-3 font-body text-sm font-bold text-wh hover:bg-d70 min-h-[44px]"
            >
              Resubmit
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onManageVerification}
          className="w-full flex items-center gap-3 rounded-2xl border border-d30 bg-d5 px-4 py-3 mb-2 text-left transition-colors"
        >
          <Shield className="w-5 h-5 text-d60 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-brand font-bold text-sm text-i0">Verify your ID</p>
            <p className="font-body text-sm text-i2 mt-0.5">
              +60% visibility · Upload a valid government ID
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-i2 flex-shrink-0" />
        </button>
      )
    ) : null;

  return (
    <>
      <div
        ref={containerRef}
        data-presence="operational"
        className={`min-h-screen bg-bg overflow-y-auto font-body text-i0 ${!isOwnProfile && isFreelancer ? 'pb-36' : 'pb-28'}`}
      >
        {/* Share-ready Kapít hero — solid role backsplash paints through avatar */}
        <header data-tour="profile-header" className="border-b border-line bg-wh">
          <div className={cn('relative', isFreelancer ? 'bg-d30' : 'bg-a20')}>
            {/* Chrome — dark ink on mid-tone role fills (d30 / a20) */}
            <div className="relative z-10 flex items-center gap-2 px-4 pb-2 pt-safe">
              {!isOwnProfile && onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-d90/20 bg-wh/40 text-d90 transition-colors hover:bg-wh/60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                </button>
              ) : null}
              <div className="min-w-0 flex-1">
                <Logo
                  size={20}
                  showWordmark
                  showTagline={false}
                  variant={isFreelancer ? 'color' : 'on-apoy'}
                />
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {isOwnProfile && profile.id ? (
                  <button
                    type="button"
                    onClick={openDrawer}
                    className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-d90/20 bg-wh/40 text-d90 transition-colors hover:bg-wh/60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                    {unreadNotificationsCount > 0 ? (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neg px-1 font-body text-[10px] font-bold text-wh ring-2 ring-wh">
                        {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                      </span>
                    ) : null}
                  </button>
                ) : null}
                {onSettings ? (
                  <button
                    type="button"
                    onClick={onSettings}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-d90/20 bg-wh/40 text-d90 transition-colors hover:bg-wh/60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                    aria-label="Settings"
                  >
                    <Settings className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                  </button>
                ) : null}
                {isOwnProfile && profile.id ? (
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/worker/${profile.id}`;
                      if (navigator.share) {
                        void navigator.share({ title: `${profile.name} — HireHero`, url });
                      } else {
                        void navigator.clipboard.writeText(url);
                        successToast('Link copied!', 'Share your profile link with clients.');
                      }
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-d90/20 bg-wh/40 text-d90 transition-colors hover:bg-wh/60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                    aria-label="Share profile"
                  >
                    <Share2 className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Identity lives fully on the backsplash — paint to avatar bottom */}
            <div className="relative z-10 px-5 pb-5 pt-5">
              <div className="flex items-end gap-3.5">
                <div className="relative shrink-0">
                  {images.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setPhotoLightboxOpen(true)}
                      aria-label={
                        images.length > 1
                          ? `View photos (${images.length})`
                          : 'View photo'
                      }
                      className="rounded-full focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                    >
                      <div className="rounded-full bg-wh p-1 shadow-sm">
                        <Avatar
                          src={images[photoIndex]}
                          name={heroName}
                          size={88}
                          verified={identityVerifiedByTier}
                          profileComplete={isOwnProfile && completionResult.isComplete}
                        />
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-full bg-wh p-1 shadow-sm">
                      <Avatar
                        src={undefined}
                        name={heroName}
                        size={88}
                        verified={identityVerifiedByTier}
                        profileComplete={isOwnProfile && completionResult.isComplete}
                      />
                    </div>
                  )}

                  {/* Obvious "more photos" indicator on the photo itself. */}
                  {images.length > 1 && !privacyLimited ? (
                    <span
                      className="pointer-events-none absolute left-0 top-0 flex items-center gap-0.5 rounded-full bg-i0/75 px-1.5 py-0.5 font-body text-[10px] font-extrabold text-wh shadow-sm"
                      aria-hidden
                    >
                      <Images className="h-3 w-3" />
                      {images.length}
                    </span>
                  ) : null}

                  {isOwnProfile ? (
                    <button
                      type="button"
                      onClick={() => setShowPhotoUpload(true)}
                      className="absolute -bottom-0.5 -right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-wh bg-d60 text-wh shadow-sm focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                      aria-label="Change photo"
                    >
                      <Camera className="h-4 w-4" aria-hidden />
                    </button>
                  ) : null}
                </div>

                {/* Full-size photo preview (with ‹ › nav when multiple). */}
                <ImageLightbox
                  src={photoLightboxOpen ? images[photoIndex] ?? null : null}
                  images={
                    photoLightboxOpen
                      ? privacyLimited
                        ? images.slice(0, 1)
                        : images
                      : undefined
                  }
                  index={photoIndex}
                  onIndexChange={setPhotoIndex}
                  alt={heroName}
                  onClose={() => setPhotoLightboxOpen(false)}
                />

                <div className="min-w-0 flex-1 pb-0.5">
                  {/* Compact tier badge — sits above the name, no extra row. */}
                  {isOwnProfile
                    ? (() => {
                        const tier = getTierOverride() ?? resolveActiveTier(profile);
                        const tierName =
                          tier === 'premier' ? 'Premier' : tier === 'pro' ? 'Pro' : 'Free';
                        return (
                          <button
                            type="button"
                            onClick={onUpgrade}
                            disabled={!onUpgrade}
                            className="mb-1 inline-flex items-center gap-1 rounded-full bg-wh/55 px-2 py-0.5 text-d90 transition-colors hover:bg-wh/75 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-1 focus:ring-offset-transparent disabled:cursor-default"
                          >
                            <Crown className="h-3 w-3 text-a50" aria-hidden />
                            <span className="font-body text-[10px] font-extrabold uppercase tracking-wide">
                              Bayani{tierName}
                            </span>
                            {tier !== 'premier' && onUpgrade ? (
                              <span className="font-body text-[10px] font-extrabold text-a50">
                                Upgrade →
                              </span>
                            ) : null}
                          </button>
                        );
                      })()
                    : null}
                  <div className="flex items-start gap-1.5">
                    <h1 className="min-w-0 flex-1 font-brand text-[26px] font-extrabold leading-tight tracking-tight text-d90">
                      {heroName}
                    </h1>
                    {isOwnProfile ? (
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label="Edit profile"
                        onClick={() => openEditProfile()}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-d90/70 transition-colors hover:bg-d90/10 hover:text-d90 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-transparent"
                      >
                        <Edit2 className="h-4 w-4" aria-hidden />
                      </motion.button>
                    ) : null}
                  </div>

                  {heroHeadline ? (
                    <p className="mt-1 font-brand text-[15px] font-bold leading-snug tracking-tight text-d90/80">
                      {heroHeadline}
                    </p>
                  ) : null}

                  {isFreelancer &&
                  ((profile.rating != null && profile.rating > 0) ||
                    (profile.testimonials?.length ?? profile.reviewCount ?? 0) > 0) ? (
                    <div className="mt-1.5 flex items-center gap-1 font-body text-sm text-d90/75">
                      <Star className="h-3.5 w-3.5 fill-g50 text-g50" aria-hidden />
                      <span className="font-brand font-extrabold text-d90">
                        {(profile.rating ?? 0).toFixed(1)}
                      </span>
                      <span className="text-d90/55">
                        · {profile.testimonials?.length ?? profile.reviewCount ?? 0} reviews
                      </span>
                    </div>
                  ) : null}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {!isOwnProfile ||
                    !(isDualRoleProfile(profile) || profile.type === 'both') ||
                    !onSwitchRole ? (
                      <span
                        className={cn(
                          'inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-xs font-bold text-wh',
                          isFreelancer ? 'bg-d60' : 'bg-a50',
                        )}
                      >
                        {isFreelancer ? (
                          <Briefcase className="h-3.5 w-3.5" aria-hidden />
                        ) : (
                          <Building2 className="h-3.5 w-3.5" aria-hidden />
                        )}
                        {isFreelancer ? t('profile.roleWorker') : t('profile.roleClient')}
                      </span>
                    ) : null}

                    {isFreelancer &&
                    ((profile.dailyRate && profile.dailyRate > 0) ||
                      (profile.hourlyRate && profile.hourlyRate > 0)) ? (
                      <span className="inline-flex min-h-9 items-center rounded-full bg-wh px-2.5 py-1 font-brand text-sm font-extrabold text-g60">
                        {profile.dailyRate && profile.dailyRate > 0
                          ? formatPHP(profile.dailyRate, 'day')
                          : formatPHP(profile.hourlyRate!, 'hr')}
                      </span>
                    ) : null}

                    {!isOwnProfile && isFreelancer ? (
                      <span
                        className={cn(
                          'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 py-1 font-body text-xs font-bold',
                          openForWorkToday
                            ? 'border-pos/40 bg-wh/70 text-pos'
                            : 'border-d90/20 bg-wh/50 text-d90/70',
                        )}
                      >
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full',
                            openForWorkToday ? 'bg-pos' : 'bg-i3',
                          )}
                          aria-hidden
                        />
                        {openForWorkToday ? t('profile.availOpen') : t('profile.availAway')}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Meta below the colored hero */}
          <div className="px-5 pb-4 pt-3">
            <div className="flex items-start gap-1.5 text-sm text-i2">
              <MapPin
                className={cn('mt-0.5 h-4 w-4 shrink-0', isFreelancer ? 'text-d60' : 'text-a50')}
                aria-hidden
              />
              <span className="font-body font-semibold leading-snug">{heroLocationLine}</span>
            </div>

            {images.length > 1 && !privacyLimited ? (
              <div className="mt-3 flex items-center gap-1.5">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    aria-label={`Photo ${idx + 1} of ${images.length}`}
                    className={cn(
                      'h-1.5 rounded-full transition-all duration-150',
                      idx === photoIndex
                        ? cn('w-6', isFreelancer ? 'bg-d60' : 'bg-a50')
                        : 'w-2 bg-i3/40',
                    )}
                  />
                ))}
              </div>
            ) : null}

            {/* Own dual-role: Client → Worker (same order + animation as Home) */}
            {isOwnProfile &&
            (isDualRoleProfile(profile) || profile.type === 'both') &&
            onSwitchRole ? (
              <div className="mt-4">
                <p className="mb-2 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                  {t('profile.roleSwitchLabel')}
                </p>
                <ModeToggle
                  currentMode={isFreelancer ? 'worker' : 'client'}
                  onChange={(mode) => {
                    onSwitchRole(mode === 'client' ? 'employer' : 'freelancer');
                  }}
                />
              </div>
            ) : null}

            {/* Availability — real switch, not a static segmented display */}
            {isOwnProfile && isFreelancer ? (
              <div
                className={cn(
                  'mt-3 flex w-full min-h-[56px] items-center gap-3 rounded-[20px] border px-3.5 py-3',
                  openForWorkToday ? 'border-pos/30 bg-pos/5' : 'border-line bg-bg',
                  availBusy && 'opacity-60',
                )}
              >
                <button
                  type="button"
                  disabled={availBusy}
                  onClick={() => void persistAvailability(!openForWorkToday)}
                  className="min-w-0 flex-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 rounded-xl"
                >
                  <p className="font-brand text-[15px] font-extrabold tracking-tight text-i0">
                    {t('profile.openForWork')}
                  </p>
                  <p className="mt-0.5 font-body text-xs leading-snug text-i2">
                    {openForWorkToday
                      ? t('profile.openForWorkOn')
                      : t('profile.openForWorkOff')}
                  </p>
                </button>
                <ToggleSwitch
                  checked={openForWorkToday}
                  onChange={(next) => void persistAvailability(next)}
                  disabled={availBusy}
                  label={t('profile.openForWork')}
                  size="md"
                />
              </div>
            ) : null}

            {/* Completion nudge — compact under identity */}
            {isOwnProfile && completion < 100 ? (
              <button
                type="button"
                onClick={() => {
                  // Land on the tab that hosts the checklist, then scroll to +
                  // highlight it (same feel as the Home profile-strength card).
                  setActiveTab('overview');
                  scrollHighlightId('profile-completion-card', { block: 'center' });
                }}
                className={cn(
                  'mt-3 flex w-full min-h-11 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
                  isFreelancer
                    ? 'border-d30/40 bg-d5 hover:bg-d10 focus:ring-d60'
                    : 'border-a30/40 bg-a10 hover:bg-a20 focus:ring-a50',
                )}
                aria-label={`Profile ${completion}% complete — tap to see tips`}
              >
                <div className="relative h-9 w-9 shrink-0">
                  <svg className="h-9 w-9 -rotate-90" viewBox="0 0 56 56" aria-hidden>
                    <circle
                      cx="28"
                      cy="28"
                      r="23"
                      fill="none"
                      strokeWidth="5"
                      className={isFreelancer ? 'stroke-d30/40' : 'stroke-a30/40'}
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="23"
                      fill="none"
                      strokeWidth="5"
                      stroke={isFreelancer ? 'var(--color-d60)' : 'var(--color-a50)'}
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 23}`}
                      strokeDashoffset={2 * Math.PI * 23 * (1 - completion / 100)}
                    />
                  </svg>
                  <span
                    className={cn(
                      'absolute inset-0 flex items-center justify-center font-brand text-[10px] font-extrabold',
                      isFreelancer ? 'text-d70' : 'text-a60',
                    )}
                  >
                    {completion}%
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-body text-sm font-bold text-i0">{t('profile.completeProfile')}</p>
                  <p className="font-body text-xs text-i2">{t('profile.completeProfileHint')}</p>
                </div>
                <ChevronRight
                  className={cn('h-4 w-4 shrink-0', isFreelancer ? 'text-d60' : 'text-a50')}
                  aria-hidden
                />
              </button>
            ) : null}

            {/* Essentials: role-aware — clients don't show worker bio/skills here */}
            {((isFreelancer && resolveWorkerBio(profile)) ||
              (isFreelancer && resolveWorkerSkills(profile).length > 0) ||
              (!isFreelancer && resolveClientBio(profile)) ||
              (!isFreelancer && profile.preferredPaymentMethod)) && (
              <div className="mt-4 space-y-2.5 border-t border-line pt-3">
                {isFreelancer && resolveWorkerBio(profile) ? (
                  <p className="line-clamp-3 whitespace-pre-line font-body text-sm leading-relaxed text-i1">
                    {resolveWorkerBio(profile)}
                  </p>
                ) : null}
                {!isFreelancer && resolveClientBio(profile) ? (
                  <p className="line-clamp-3 whitespace-pre-line font-body text-sm leading-relaxed text-i1">
                    {resolveClientBio(profile)}
                  </p>
                ) : null}
                {isFreelancer && resolveWorkerSkills(profile).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {resolveWorkerSkills(profile).slice(0, 6).map((skill) => (
                      <span
                        key={skill}
                        className="min-h-9 rounded-full border border-d30/20 bg-d5 px-3 py-1.5 font-body text-sm font-semibold text-d70"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : null}
                {!isFreelancer && profile.preferredPaymentMethod ? (
                  <p className="rounded-xl border border-line bg-bg px-3 py-2.5 font-body text-sm text-i1">
                    <span className="font-semibold text-i0">Preferred pay: </span>
                    {profile.preferredPaymentMethod === 'gcash'
                      ? 'GCash'
                      : profile.preferredPaymentMethod === 'maya'
                        ? 'Maya'
                        : profile.preferredPaymentMethod === 'bank'
                          ? 'Bank transfer'
                          : 'Cash'}
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <div id="profile-content" className="px-5 mt-5">
          {/* Own profile: Home-aligned command hub */}
          {isOwnProfile ? (
            <div className="mb-6" id="profile-completion-card">
              <ProfileCommandHub
                role={isFreelancer ? 'worker' : 'client'}
                completion={completionResult}
                activeJobsCount={
                  isFreelancer
                    ? workerBookings.filter((b) =>
                        ['pending_worker', 'pending', 'confirmed', 'check_in_pending', 'in_progress'].includes(
                          b.status,
                        ),
                      ).length
                    : myJobs.filter((j) => j.status === 'active').length
                }
                totalHires={pastHires.length}
                rating={profile.rating}
                reviewCount={profile.testimonials?.length ?? profile.reviewCount ?? 0}
                nextBookingLabel={
                  isFreelancer && freelancerBookingNextReminder
                    ? `${freelancerBookingNextReminder.title}${
                        freelancerBookingNextReminder.subtitle
                          ? ` — ${freelancerBookingNextReminder.subtitle}`
                          : ''
                      }`
                    : isFreelancer && workerBookings[0]
                      ? formatNextBookingLabel(workerBookings[0])
                      : null
                }
                nextBookingStart={
                  isFreelancer && freelancerBookingNextReminder?.showCountdown
                    ? freelancerBookingNextReminder.start
                    : null
                }
                nextBookingLocation={
                  isFreelancer && freelancerBookingNextReminder?.location
                    ? freelancerBookingNextReminder.location
                    : null
                }
                nextJobTitle={
                  !isFreelancer
                    ? myJobs.find((j) => j.status === 'active')?.title ?? null
                    : null
                }
                onCompletionAction={handleCompletionItemAction}
                onPrimaryWorkflow={() => {
                  if (isFreelancer) onCreateSkillOffering?.();
                  else onPostJob?.();
                }}
                onSecondaryWorkflow={() => {
                  if (isFreelancer) {
                    onOpenMyBookings?.();
                    return;
                  }
                  setActiveTab('jobs');
                }}
                onOpenActiveWork={() => {
                  if (isFreelancer) {
                    if (freelancerBookingNextReminder?.onOpen) {
                      freelancerBookingNextReminder.onOpen();
                      return;
                    }
                    const nextBooking =
                      workerBookings.find((b) =>
                        [
                          'pending_worker',
                          'pending',
                          'changes_requested',
                          'confirmed',
                          'check_in_pending',
                          'in_progress',
                        ].includes(b.status),
                      ) || workerBookings[0];
                    if (nextBooking && onViewBookingDetail) {
                      const name = bookingEmployerNames[nextBooking.clientId] ?? 'Client';
                      onViewBookingDetail(nextBooking, name);
                      return;
                    }
                    onOpenMyBookings?.();
                    return;
                  }
                  setActiveTab('jobs');
                }}
                onViewEarnings={onViewEarnings ? () => void onViewEarnings() : undefined}
              />
            </div>
          ) : null}

          {/* Visitor trust stats only */}
          {!isOwnProfile && isFreelancer ? (
            <>
              <StatsCard
                stats={[
                  {
                    label: 'Rating',
                    value: (
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-5 w-5 fill-g50 text-g50" />
                        <span>{profile.rating?.toFixed(1) || 'N/A'}</span>
                      </div>
                    ),
                    sublabel: `${profile.testimonials?.length || 0} reviews`,
                  },
                  {
                    label: 'Completion',
                    value: '100%',
                    sublabel: 'success rate',
                  },
                  {
                    label: 'Response',
                    value:
                      liveResponseHours != null
                        ? liveResponseHours < 1
                          ? `${Math.max(1, Math.round(liveResponseHours * 60))}m`
                          : `${liveResponseHours}h`
                        : '—',
                    sublabel:
                      liveResponseHours != null
                        ? formatResponseTimeLabel(liveResponseHours).replace(/^Usually replies in ~/, '')
                        : 'No data yet',
                  },
                ]}
                className="mb-5"
              />

              {resolveWorkerSkills(profile).length > 0 ? (
                <div className="mb-6">
                  <p className="mb-3 font-brand text-xs font-extrabold uppercase tracking-widest text-i2">
                    Top Skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resolveWorkerSkills(profile).slice(0, 6).map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-d60/20 bg-d5 px-3 py-1.5 font-body text-sm font-semibold text-d80 shadow-sm"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {visitorNextAvailableLine ? (
                <div className="mb-5 flex gap-3 rounded-2xl border-2 border-d30 bg-d5 px-4 py-4 shadow-sm">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-d60 text-wh shadow-md shadow-d60/30"
                    aria-hidden
                  >
                    <Calendar className="h-6 w-6" strokeWidth={2.25} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-xs font-bold uppercase tracking-wider text-i2">
                      Next available
                    </p>
                    <p className="mt-1 font-body text-base font-semibold leading-snug text-i0">
                      {visitorNextAvailableLine}
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {!isOwnProfile && !isFreelancer ? (
            <section className="mb-6 overflow-hidden rounded-[28px] border border-line bg-wh p-5 shadow-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="font-brand text-xl font-extrabold text-i0">
                    {myJobs.filter((j) => j.status === 'active').length}
                  </p>
                  <p className="mt-0.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    Open jobs
                  </p>
                </div>
                <div className="border-x border-line">
                  <p className="font-brand text-xl font-extrabold text-i0">
                    {pastHires.length || myJobs.filter((j) => j.status === 'filled').length}
                  </p>
                  <p className="mt-0.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    Hires
                  </p>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 font-brand text-xl font-extrabold text-i0">
                    {profile.rating != null && profile.rating > 0 ? (
                      <>
                        <Star className="h-4 w-4 fill-g50 text-g50" aria-hidden />
                        {profile.rating.toFixed(1)}
                      </>
                    ) : (
                      '—'
                    )}
                  </p>
                  <p className="mt-0.5 font-body text-[11px] font-bold uppercase tracking-wide text-i3">
                    Rating
                  </p>
                </div>
              </div>
              {onMessage && visitorCanMessage ? (
                <button
                  type="button"
                  onClick={onMessage}
                  className="mt-4 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-a50 bg-a50 font-body text-base font-bold text-wh transition-transform active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                >
                  <MessageSquare className="h-5 w-5 shrink-0" aria-hidden />
                  Message
                </button>
              ) : null}
            </section>
          ) : null}

          {/* Tab Navigation — sticky on scroll */}
          <div className="flex gap-2 items-center overflow-x-auto scrollbar-hide sticky top-0 z-20 bg-wh/95 backdrop-blur-sm -mx-5 px-5 py-3 mb-4 border-b border-line/40">
            {isOwnProfile && isFreelancer ? (
              <div className="flex items-center w-full justify-between gap-2">
                <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                  {[
                    { id: 'overview', label: '✦ Summary' },
                    { id: 'portfolio', label: 'Portfolio' },
                    { id: 'interests', label: 'Interests' },
                    { id: 'reviews', label: 'Reviews' },
                  ].map((tab) => (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as typeof activeTab)}
                      className={`relative flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 font-body font-semibold text-xs transition-all duration-200 ${
                        activeTab === tab.id
                          ? 'text-wh font-bold z-10'
                          : 'text-i2 hover:text-i1'
                      }`}
                    >
                      {activeTab === tab.id && (
                        <motion.div
                          layoutId={`profile-tab-bg-${profile.id}`}
                          className={`absolute inset-0 rounded-full ${isFreelancer ? 'bg-d70' : 'bg-a50'}`}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </motion.button>
                  ))}
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className={`relative flex min-h-[36px] items-center justify-center rounded-full px-3 py-1.5 transition-all duration-200 ${
                    activeTab === 'settings'
                      ? 'text-wh font-bold z-10'
                      : 'text-i2 hover:text-i1'
                  }`}
                  aria-label="Settings"
                >
                  {activeTab === 'settings' && (
                    <motion.div
                      layoutId={`profile-tab-bg-${profile.id}`}
                      className={`absolute inset-0 rounded-full ${isFreelancer ? 'bg-d70' : 'bg-a50'}`}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Settings className="w-4 h-4 relative z-10" />
                </motion.button>
              </div>
            ) : isOwnProfile && !isFreelancer ? (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {[
                  { id: 'dashboard', label: '✦ Summary' },
                  {
                    id: 'jobs',
                    label: 'My Jobs',
                    badge: myJobs.filter((j) => j.status === 'active').length,
                  },
                  { id: 'interests', label: 'Interests' },
                  { id: 'history', label: 'History' },
                ].map((tab) => (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`relative flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 font-body font-semibold text-xs transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'text-wh font-bold z-10'
                        : 'text-i2 hover:text-i1'
                    }`}
                  >
                    {activeTab === tab.id && (
                      <motion.div
                        layoutId={`profile-tab-bg-${profile.id}`}
                        className={`absolute inset-0 rounded-full ${isFreelancer ? 'bg-d70' : 'bg-a50'}`}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      {tab.label}
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold transition-colors duration-200 ${
                            activeTab === tab.id
                              ? isFreelancer
                                ? 'bg-wh text-d60'
                                : 'bg-wh text-a60'
                              : 'bg-a50 text-wh'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </span>
                  </motion.button>
                ))}
              </div>
            ) : isFreelancer ? (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {(visitorFreelancerNavTabs ?? []).map((tab) => (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 font-body font-semibold text-xs transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'text-wh font-bold z-10'
                        : 'text-i2 hover:text-i1'
                    }`}
                  >
                    {activeTab === tab.id && (
                      <motion.div
                        layoutId={`profile-tab-bg-${profile.id}`}
                        className={`absolute inset-0 rounded-full ${isFreelancer ? 'bg-d70' : 'bg-a50'}`}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {(privacyLimited
                  ? (['about', 'jobs'] as const)
                  : (['about', 'jobs', 'history'] as const)
                ).map((tab) => (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    key={tab}
                    onClick={() => setActiveTab(tab as typeof activeTab)}
                    className={`relative flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 font-body font-semibold text-xs transition-all duration-200 ${
                      activeTab === tab
                        ? 'text-wh font-bold z-10'
                        : 'text-i2 hover:text-i1'
                    }`}
                  >
                    {activeTab === tab && (
                      <motion.div
                        layoutId={`profile-tab-bg-${profile.id}`}
                        className="absolute inset-0 rounded-full bg-d60"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">
                      {tab === 'jobs' ? 'Jobs' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </span>
                  </motion.button>
                ))}
              </div>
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
              {/* ── Overview Tab: Dashboard + Jobs Summary + Certs (own-profile worker) ── */}
              {(activeTab === 'overview' || activeTab === 'dashboard') && isOwnProfile && (
                <div className="space-y-6">
                  {onOpenSaved ? <ProfileSavedCard onOpen={onOpenSaved} /> : null}
                  <DashboardTab
                    mode={currentRole}
                    applications={applications}
                    myJobs={myJobs}
                    monthlyStats={calculateMonthlyStats()}
                    freelancerNextBooking={freelancerBookingNextReminder ?? undefined}
                    onOpenWorkerJobs={() => setActiveTab('overview')}
                    onViewAllJobs={onViewAllJobs}
                    onViewSentInvitations={onViewSentInvitations}
                    onPostJob={onPostJob}
                    onViewEarnings={() => {
                      void onViewEarnings?.();
                    }}
                    onViewMessages={onMessage}
                    profileCompletion={
                      completionResult.percent < 100 ? null : profileDashboardCompletion
                    }
                    verificationBannerNode={verificationBannerNode}
                    skillInterestInbox={
                      isFreelancer && onOpenSkillInterestInbox
                        ? { count: skillInboxCount, onOpen: onOpenSkillInterestInbox }
                        : undefined
                    }
                    sentInvitationsSummary={
                      hirerOwnProfile && onViewSentInvitations
                        ? {
                            ...sentInvitationSummary,
                            onOpen: onViewSentInvitations,
                          }
                        : undefined
                    }
                    myJobsSection={
                      currentRole === 'freelancer' ? (
                        <div className="rounded-2xl border border-line bg-wh p-5 shadow-xs divide-y divide-line/60 space-y-5">
                          {/* Skill Offerings Section */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-line/45 pb-3">
                              <h3 className="font-brand font-black text-base text-i0 flex items-center gap-2">
                                <Sparkles className="size-4.5 text-d60" />
                                Skill Offerings
                              </h3>
                              {onCreateSkillOffering && (
                                <button
                                  type="button"
                                  onClick={onCreateSkillOffering}
                                  className="font-body text-sm font-black text-a50 bg-a10/60 hover:bg-a50/15 border border-a50/20 px-4 py-2.5 rounded-full transition-all active:scale-95 cursor-pointer min-h-[44px]"
                                >
                                  + Add
                                </button>
                              )}
                            </div>

                            {skillOfferingsLoading ? (
                              <div className="flex justify-center py-4">
                                <Loader2 className="size-5 animate-spin text-d60" />
                              </div>
                            ) : skillOfferings.length === 0 ? (
                              <div className="text-center py-4 bg-bg/50 rounded-xl border border-dashed border-line">
                                <p className="font-body text-xs text-i3 font-semibold">
                                  No active service offerings.
                                </p>
                              </div>
                            ) : (
                              <div className="divide-y divide-line/40">
                                {skillOfferings.slice(0, 3).map((o) => {
                                  const interestCount = skillOfferingInterest[o.id] ?? 0;
                                  return (
                                    <button
                                      key={o.id}
                                      type="button"
                                      onClick={() => onViewSkillOfferingDetail?.(o, interestCount)}
                                      className="w-full text-left py-3 flex items-center justify-between gap-3 group first:pt-1 last:pb-1"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="font-brand text-sm font-bold text-i0 truncate group-hover:text-d60 transition-colors">
                                          {o.title}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                          <span className="font-brand text-xs font-black text-g50 bg-g10 px-2 py-0.5 rounded-md border border-g30/10">
                                            {formatSkillOfferingRate(o)}
                                          </span>
                                          <span className="inline-flex items-center gap-1 font-body text-[10px] text-i3 font-semibold">
                                            <Users className="size-3 text-i3 shrink-0" />
                                            {interestCount} interesado
                                          </span>
                                        </div>
                                      </div>
                                      <ChevronRight className="size-4 text-i3 group-hover:text-i1 transition-colors" />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* My Jobs Section */}
                          {(() => {
                            type JobItem =
                              | { kind: 'booking'; data: BookingRecord; sortMs: number }
                              | { kind: 'application'; data: JobApplication; sortMs: number };

                            const getAppliedAtMs = (app: JobApplication): number => {
                              const v = app.appliedAt;
                              if (!v) return 0;
                              if (v instanceof Date) return v.getTime();
                              if (
                                typeof v === 'object' &&
                                'toDate' in v &&
                                typeof v.toDate === 'function'
                              ) {
                                return ((v as any).toDate() as Date).getTime();
                              }
                              if (
                                typeof v === 'object' &&
                                'seconds' in v &&
                                typeof (v as any).seconds === 'number'
                              ) {
                                return (v as any).seconds * 1000;
                              }
                              return 0;
                            };

                            const list: JobItem[] = [];
                            const bookingJobIds = new Set(
                              workerBookings
                                .map((b) => b.jobId || b.sourceJobId)
                                .filter((id): id is string => Boolean(id)),
                            );
                            const bookingAppIds = new Set(
                              workerBookings
                                .map((b) => b.applicationId)
                                .filter((id): id is string => Boolean(id)),
                            );

                            workerBookings.forEach((b) => {
                              list.push({
                                kind: 'booking',
                                data: b,
                                sortMs: b.updatedAt?.toMillis?.() || 0,
                              });
                            });
                            applications.forEach((app) => {
                              // Accepted apps that already became bookings — don't double-list
                              if (
                                app.status === 'accepted' &&
                                (bookingAppIds.has(app.id) || bookingJobIds.has(app.jobId))
                              ) {
                                return;
                              }
                              list.push({
                                kind: 'application',
                                data: app,
                                sortMs: getAppliedAtMs(app),
                              });
                            });

                            list.sort((a, b) => b.sortMs - a.sortMs);
                            const previewLimit = 5;
                            const topJobs = list.slice(0, previewLimit);
                            const hasMoreJobs = list.length > previewLimit;

                            const counts = { pending: 0, active: 0, completed: 0 };
                            workerBookings.forEach((b) => {
                              const s = b.status;
                              if (s === 'pending_worker' || s === 'pending') counts.pending++;
                              else if (
                                s === 'confirmed' ||
                                s === 'check_in_pending' ||
                                s === 'in_progress'
                              )
                                counts.active++;
                              else if (s === 'completed') counts.completed++;
                            });
                            applications.forEach((app) => {
                              if (
                                app.status === 'accepted' &&
                                (bookingAppIds.has(app.id) || bookingJobIds.has(app.jobId))
                              ) {
                                return;
                              }
                              const s = app.status;
                              if (s === 'pending' || s === 'viewed' || s === 'shortlisted')
                                counts.pending++;
                              else if (s === 'accepted') counts.active++;
                            });

                            const getBookingDateLine = (b: BookingRecord): string => {
                              if (b.bookingDateKeys && b.bookingDateKeys.length > 0) {
                                const head = b.bookingDateKeys.slice(0, 3).join(' · ');
                                return b.bookingDateKeys.length > 3 ? `${head}…` : head;
                              }
                              return `${b.bookingDays} day${b.bookingDays !== 1 ? 's' : ''}`;
                            };

                            return (
                              <div className="pt-5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between border-b border-line/40 pb-3 gap-2">
                                  <h3 className="font-brand font-black text-base text-i0 flex items-center gap-2">
                                    <Briefcase className="size-4.5 text-d60" />
                                    My Jobs
                                  </h3>
                                  <span className="font-body text-sm font-bold text-i2 bg-bg border border-line/50 px-3 py-2 rounded-full min-h-[36px]">
                                    Pending ({counts.pending}) · Active ({counts.active}) · Done (
                                    {counts.completed})
                                  </span>
                                </div>

                                {workerBookingsLoading ? (
                                  <div className="flex justify-center py-4">
                                    <Loader2 className="size-5 animate-spin text-d60" />
                                  </div>
                                ) : topJobs.length === 0 ? (
                                  <div className="text-center py-4 bg-bg/50 rounded-xl border border-dashed border-line">
                                    <p className="font-body text-xs text-i3 font-semibold">
                                      No past or current jobs.
                                    </p>
                                  </div>
                                ) : (
                                  <div className="divide-y divide-line/40">
                                    {topJobs.map((item, idx) => {
                                      if (item.kind === 'booking') {
                                        const b = item.data;
                                        const empName =
                                          bookingEmployerNames[b.clientId] ?? 'Employer';
                                        const workTitle = formatBookingWorkSummary(b, {
                                          maxLen: 64,
                                          fallback: empName,
                                        });
                                        const isPending =
                                          b.status === 'pending_worker' || b.status === 'pending';
                                        const isActive =
                                          b.status === 'confirmed' ||
                                          b.status === 'check_in_pending' ||
                                          b.status === 'in_progress';
                                        const isDone = b.status === 'completed';

                                        let statusBg = 'bg-bg text-i2 border-line/60';
                                        let statusLabel = 'Archived';
                                        if (isPending) {
                                          statusBg = 'bg-a10 text-a60 border-a30/20';
                                          statusLabel = 'Incoming';
                                        } else if (isActive) {
                                          statusBg = 'bg-pos-bg text-pos border-pos/40';
                                          statusLabel =
                                            b.status === 'in_progress'
                                              ? 'WIP'
                                              : b.status === 'check_in_pending'
                                                ? 'Check-In Pending'
                                                : 'Scheduled';
                                        } else if (isDone) {
                                          statusBg = 'bg-pos-bg text-pos border-pos/40';
                                          statusLabel = 'Done';
                                        }

                                        return (
                                          <button
                                            key={`bk-${b.id || idx}`}
                                            type="button"
                                            onClick={() => onViewBookingDetail?.(b, empName)}
                                            className="w-full text-left py-3 flex items-center justify-between gap-3 group first:pt-1 last:pb-1"
                                          >
                                            <div className="min-w-0 flex-1">
                                              <div className="flex items-center gap-1.5 flex-wrap">
                                                <span
                                                  className={`rounded-full border px-2 py-0.5 font-brand text-[9px] font-black uppercase tracking-wider ${statusBg}`}
                                                >
                                                  {statusLabel}
                                                </span>
                                                {b.completionRating != null && (
                                                  <span className="flex items-center gap-0.5 font-body text-[10px] font-bold text-i0 bg-g10/40 px-1.5 py-0.5 rounded border border-g30/10">
                                                    <Star className="size-3 fill-g50 text-g50" />
                                                    {b.completionRating}
                                                  </span>
                                                )}
                                              </div>
                                              <p className="mt-1.5 font-brand text-sm font-bold text-i0 truncate group-hover:text-d60 transition-colors">
                                                {workTitle}
                                              </p>
                                              <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-body font-semibold text-i3">
                                                <span className="truncate">
                                                  {empName}
                                                  {getBookingDateLine(b)
                                                    ? ` · ${getBookingDateLine(b)}`
                                                    : ''}
                                                </span>
                                                <span className="font-brand text-xs font-black text-g50 shrink-0">
                                                  {formatPHP(b.totalSnapshot)}
                                                </span>
                                              </div>
                                            </div>
                                            <ChevronRight className="size-4 text-i3 group-hover:text-i1 transition-colors" />
                                          </button>
                                        );
                                      } else {
                                        const app = item.data;
                                        const jobDetails = jobPostingsMap[app.jobId];
                                        const title =
                                          jobDetails?.title ||
                                          app.jobTitle ||
                                          (app as { skillCategory?: string }).skillCategory ||
                                          'Job Application';
                                        const shortDesc = (
                                          jobDetails?.description ||
                                          app.coverLetter ||
                                          ''
                                        )
                                          .replace(/\s+/g, ' ')
                                          .trim();
                                        const empName =
                                          jobDetails?.hirerName || app.employerName || 'Employer';
                                        const budget = jobDetails?.budget || app.budget;

                                        let statusBg = 'bg-g10 text-g60 border-g50/30';
                                        let statusLabel = 'Waiting';
                                        if (app.status === 'accepted') {
                                          statusBg = 'bg-pos-bg text-pos border-pos/40';
                                          statusLabel = 'Accepted';
                                        } else if (app.status === 'rejected') {
                                          statusBg = 'bg-neg-bg text-neg border-neg/40';
                                          statusLabel = 'Declined';
                                        } else if (app.status === 'withdrawn') {
                                          statusBg = 'bg-bg text-i2 border-line/60';
                                          statusLabel = 'Withdrawn';
                                        } else if (
                                          app.status === 'viewed' ||
                                          app.status === 'shortlisted'
                                        ) {
                                          statusBg = 'bg-d5 text-d70 border-d30/30';
                                          statusLabel =
                                            app.status === 'viewed' ? 'Viewed' : 'Shortlisted';
                                        }

                                        return (
                                          <button
                                            key={`app-${app.id || idx}`}
                                            type="button"
                                            onClick={() => onViewApplicationDetail?.(app)}
                                            className="w-full text-left py-3 flex items-center justify-between gap-3 group first:pt-1 last:pb-1"
                                          >
                                            <div className="min-w-0 flex-1">
                                              <div className="flex items-center gap-1.5 flex-wrap">
                                                <span
                                                  className={`rounded-full border px-2 py-0.5 font-brand text-[9px] font-black uppercase tracking-wider ${statusBg}`}
                                                >
                                                  {statusLabel}
                                                </span>
                                              </div>
                                              <p className="mt-1.5 font-brand text-sm font-bold text-i0 truncate group-hover:text-d60 transition-colors">
                                                {title}
                                              </p>
                                              {shortDesc ? (
                                                <p className="mt-0.5 font-body text-[11px] text-i3 line-clamp-1">
                                                  {shortDesc}
                                                </p>
                                              ) : null}
                                              <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-body font-semibold text-i3">
                                                <span>{empName}</span>
                                                {typeof budget?.min === 'number' &&
                                                  typeof budget?.max === 'number' && (
                                                    <span className="font-brand text-xs font-black text-g50">
                                                      {formatPHP(budget.min)}–
                                                      {formatPHP(budget.max)}
                                                    </span>
                                                  )}
                                              </div>
                                            </div>
                                            <ChevronRight className="size-4 text-i3 group-hover:text-i1 transition-colors" />
                                          </button>
                                        );
                                      }
                                    })}
                                    {hasMoreJobs && onOpenMyBookings ? (
                                      <button
                                        type="button"
                                        onClick={() => onOpenMyBookings()}
                                        className="w-full py-3 text-center font-body text-xs font-bold text-d60 hover:text-d70"
                                      >
                                        View all ({list.length})
                                      </button>
                                    ) : null}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      ) : undefined
                    }
                  />
                </div>
              )}

              {activeTab === 'jobs' && !isOwnProfile && currentRole === 'freelancer' && (
                <WorkerPublicBookingsTab
                  snapshots={visitorPublicSnapshots}
                  loading={visitorPublicLoading}
                  visitorUpworkStyle
                />
              )}

              {activeTab === 'offerings' && !isOwnProfile && currentRole === 'freelancer' && (
                <div className="space-y-4 pb-4">
                  {skillOfferingsLoading ? (
                    <p className="font-body text-sm text-i2">Loading offerings…</p>
                  ) : skillOfferings.length === 0 ? (
                    <div className="rounded-[28px] border border-dashed border-line bg-bg px-4 py-10 text-center">
                      <Sparkles className="mx-auto h-10 w-10 text-i3 opacity-70" aria-hidden />
                      <p className="mt-3 font-brand text-base font-bold text-i0">
                        No public offerings yet
                      </p>
                      <p className="mt-1 font-body text-sm text-i2">
                        Check back later or view Bookings for work history.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-4">
                      {skillOfferings.map((o, idx) => {
                        const tags = o.skills.slice(0, 4);
                        const extraTags = Math.max(0, o.skills.length - tags.length);
                        return (
                          <li
                            key={`${o.id}-${idx}`}
                            className="rounded-[28px] border border-line bg-wh p-5 shadow-sm"
                          >
                            <div className="min-w-0 space-y-3">
                              <div>
                                <p className="font-brand text-lg font-bold leading-snug text-i0">
                                  {o.title}
                                </p>
                                <p className="mt-1.5 font-body text-sm font-semibold text-d60">
                                  {formatSkillOfferingRate(o)}
                                </p>
                                {o.serviceArea?.trim() ? (
                                  <p className="mt-1 flex items-center gap-1.5 font-body text-sm text-i2">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-d60" aria-hidden />
                                    {o.serviceArea.trim()}
                                  </p>
                                ) : null}
                              </div>

                              {tags.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {tags.map((sk) => (
                                    <span
                                      key={sk}
                                      className="rounded-full border border-line bg-bg px-2.5 py-1 font-body text-xs font-medium text-i2"
                                    >
                                      {sk}
                                    </span>
                                  ))}
                                  {extraTags > 0 ? (
                                    <span className="rounded-full border border-line bg-bg px-2.5 py-1 font-body text-xs font-semibold text-i3">
                                      +{extraTags}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>

                            {(visitorCanMessage && onInquireSkillOffering) ||
                            (skillInterestViewer && !visitorCanMessage) ? (
                              <div className="mt-5 border-t border-line pt-4">
                                {visitorCanMessage && onInquireSkillOffering ? (
                                  <button
                                    type="button"
                                    onClick={() => void onInquireSkillOffering(o)}
                                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-d60 bg-wh px-4 font-body text-sm font-bold text-d70 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                                  >
                                    <MessageSquare className="h-4 w-4 shrink-0" aria-hidden />
                                    Inquire
                                  </button>
                                ) : null}
                                {skillInterestViewer && !visitorCanMessage ? (
                                  <button
                                    type="button"
                                    disabled={
                                      hirerInterestByOfferingId[o.id] === true ||
                                      skillInterestSubmittingId === o.id ||
                                      profile.id === skillInterestViewer.userId
                                    }
                                    onClick={() => void handleRecordSkillInterest(o.id)}
                                    className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-d60 bg-d5 px-4 font-body text-sm font-bold text-d70 transition-colors hover:bg-d10 disabled:pointer-events-none disabled:opacity-55"
                                  >
                                    <Heart
                                      className={`h-4 w-4 shrink-0 ${hirerInterestByOfferingId[o.id] ? 'fill-d60 text-d60' : ''}`}
                                      aria-hidden
                                    />
                                    {skillInterestSubmittingId === o.id
                                      ? 'Sending…'
                                      : hirerInterestByOfferingId[o.id]
                                        ? 'Already interested'
                                        : 'Interested'}
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === 'about' && !(isOwnProfile && isFreelancer) && (
                <ProfileAboutContent
                  profile={profile}
                  isOwnProfile={isOwnProfile}
                  isFreelancer={isFreelancer}
                  onEditProfile={() => openEditProfile()}
                  privacyLimited={privacyLimited}
                />
              )}

              {activeTab === 'portfolio' && isFreelancer && (
                <div className="space-y-6" id="profile-section-portfolio">
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => openNewPortfolioProject()}
                      className="w-full py-3.5 rounded-2xl border-2 border-d60 bg-wh text-d60 font-body font-bold flex items-center justify-center gap-2 hover:bg-d5 transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                      New portfolio project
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
                            {items.map((item, ii) => {
                              // Safely coerce Firestore Timestamp or string to Date
                              const rawDate = (item as { completedDate?: unknown }).completedDate;
                              const completedDate = coerceToDate(rawDate);
                              const completedStr = completedDate
                                ? completedDate.toLocaleDateString('en-PH', {
                                    year: 'numeric',
                                    month: 'short',
                                  })
                                : null;
                              const cardSolids = ['bg-d60', 'bg-a50', 'bg-g50', 'bg-pos'];
                              const grad = cardSolids[ii % cardSolids.length];

                              return (
                                <motion.button
                                  key={item.id?.trim() ? item.id : `${skill}-item-${ii}`}
                                  type="button"
                                  onClick={() => {
                                    if (!privacyLimited) {
                                      setSelectedPortfolioItem(item);
                                    }
                                  }}
                                  className="flex flex-col overflow-hidden rounded-2xl border border-line bg-wh shadow-sm hover:shadow-md hover:border-d30 cursor-pointer transition-all text-left"
                                  whileTap={{ scale: 0.97 }}
                                >
                                  {/* Image / gradient header */}
                                  <div className="relative h-36 w-full overflow-hidden flex-shrink-0">
                                    {item.images && item.images.length > 0 ? (
                                      <img
                                        src={item.images[0]}
                                        alt={item.title || 'Portfolio'}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div
                                        className={`w-full h-full ${grad} flex items-center justify-center`}
                                      >
                                        <FileText className="w-8 h-8 text-wh/40" />
                                      </div>
                                    )}

                                    {/* Image count badge */}
                                    {item.images && item.images.length > 1 && (
                                      <span className="absolute top-2 right-2 flex items-center gap-0.5 bg-i0/60 backdrop-blur-sm text-wh rounded-lg px-1.5 py-0.5 font-body text-xs font-bold">
                                        +{item.images.length - 1}
                                      </span>
                                    )}

                                    {/* Skill chip overlay on image bottom */}
                                    {item.skillCategory && (
                                      <div className="absolute bottom-0 left-0 right-0 px-2 pt-6 pb-1.5 bg-gradient-to-t from-i0/70 to-transparent">
                                        <span className="font-body text-xs font-bold text-wh/90">
                                          {item.skillCategory}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Info body */}
                                  <div className="p-2.5 flex-1 flex flex-col gap-1">
                                    <p className="font-brand font-bold text-sm text-i0 leading-tight line-clamp-2">
                                      {item.title || 'No title'}
                                    </p>
                                    {item.description ? (
                                      <p className="font-body text-xs text-i2 leading-relaxed line-clamp-2">
                                        {item.description}
                                      </p>
                                    ) : null}
                                    {(item.projectLocation || completedStr) && (
                                      <div className="flex items-center gap-1 mt-auto pt-1">
                                        {item.projectLocation ? (
                                          <>
                                            <MapPin className="w-2.5 h-2.5 text-i3 flex-shrink-0" />
                                            <span className="font-body text-xs text-i3 truncate">
                                              {item.projectLocation}
                                            </span>
                                          </>
                                        ) : (
                                          <span className="font-body text-xs text-i3">
                                            {completedStr}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      ));
                    })()
                  ) : isOwnProfile ? (
                    <div className="text-center py-12">
                      <p className="text-i2 mb-4 font-body">No portfolio items yet</p>
                      <button
                        type="button"
                        onClick={() => openNewPortfolioProject()}
                        className="text-d60 font-body font-semibold flex items-center gap-2 mx-auto"
                      >
                        <Plus className="w-4 h-4" />
                        Add your first project
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

              {activeTab === 'certifications' && isFreelancer && (
                <div className="space-y-3" id="profile-section-certifications">
                  {isOwnProfile ? (
                    <p className="text-sm text-i2 font-body leading-relaxed">
                      {t('cert.intro')}
                    </p>
                  ) : null}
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
                        {t('cert.addCta')}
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
                                      {t('cert.verified')}
                                    </span>
                                  ) : null}
                                  {expired ? (
                                    <span className="rounded-full bg-i0/10 px-2 py-0.5 text-xs font-bold text-i2">
                                      {t('cert.expired')}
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
                                  <p className="text-xs text-i3 font-body tracking-wide mt-0.5">
                                    {cert.credentialId}
                                  </p>
                                ) : null}
                                {cert.relatedSkills && cert.relatedSkills.length > 0 ? (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {cert.relatedSkills.map((s) => (
                                      <span
                                        key={s}
                                        className="rounded-full bg-d5 px-2 py-0.5 text-xs font-semibold text-d70 border border-d30/50"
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
                                    Edit
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-i2 mb-4 font-body">{t('cert.emptyTitle')}</p>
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
                          {t('cert.addCta')}
                        </button>
                      ) : null}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'interests' && (
                <div className="space-y-4">
                  <h3 className="text-xl font-brand font-extrabold text-i0 flex items-center gap-2">
                    <Heart className="w-5 h-5 text-d60 fill-d60/10 shrink-0" />
                    {isFreelancer ? 'Jobs Applied & Interests' : 'Skill Offerings Interested In'}
                  </h3>

                  {isFreelancer ? (
                    // Worker's Applied Jobs List
                    applications.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-line bg-bg/50 px-4 py-12 text-center">
                        <Heart className="mx-auto h-12 w-12 text-i3 opacity-50" aria-hidden />
                        <p className="mt-3 font-brand text-base font-bold text-i0">
                          No interests expressed yet
                        </p>
                        <p className="mt-1 font-body text-sm text-i2 max-w-xs mx-auto">
                          Browse job postings in the Feed and tap Apply to show your interest.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {applications.map((app) => {
                          const jobDetails = jobPostingsMap[app.jobId];
                          const title =
                            jobDetails?.title ||
                            app.jobTitle ||
                            (app as any).skillCategory ||
                            'Job Application';
                          const budget = jobDetails?.budget || app.budget;
                          const location = jobDetails?.location || app.location;
                          const description =
                            jobDetails?.description ||
                            (app as any).jobDescription ||
                            app.coverLetter;

                          const budgetText = budget
                            ? budget.min === budget.max
                              ? formatPHP(budget.min)
                              : `${formatPHP(budget.min)}–${formatPHP(budget.max)}`
                            : 'Nego';
                          const budgetSuffix =
                            budget?.type === 'hourly'
                              ? '/hr'
                              : budget?.type === 'daily'
                                ? '/day'
                                : '';

                          const appDate = app.appliedAt?.toDate
                            ? app.appliedAt.toDate()
                            : app.appliedAt?.seconds
                              ? new Date(app.appliedAt.seconds * 1000)
                              : new Date();

                          // Status badge styling
                          let statusBg = 'bg-i0/5 text-i2 border-line/30';
                          let statusText = 'Pending';
                          if (app.status === 'accepted') {
                            statusBg = 'bg-pos/10 text-pos border-pos/25';
                            statusText = 'Accepted';
                          } else if (app.status === 'rejected') {
                            statusBg = 'bg-neg/10 text-neg border-neg/25';
                            statusText = 'Declined';
                          } else if (app.status === 'shortlisted' || app.status === 'viewed') {
                            statusBg = 'bg-g50/15 text-g60 border-g30/20';
                            statusText = app.status === 'shortlisted' ? 'Shortlisted' : 'Viewed';
                          }

                          const mutualMatch = myMatches.find(
                            (m) =>
                              m.status === 'active' &&
                              ((m.user1Id === profile.id && m.user2Id === app.employerId) ||
                                (m.user2Id === profile.id && m.user1Id === app.employerId)),
                          );

                          return (
                            <div
                              key={app.id}
                              onClick={() => {
                                if (onViewJob && app.jobId) onViewJob(app.jobId);
                              }}
                              className="bg-wh rounded-2xl p-4 shadow-sm border border-line/80 hover:shadow-md hover:border-d60/40 transition-all cursor-pointer flex flex-col gap-3"
                            >
                              <div className="flex gap-3.5 items-start">
                                <div className="flex-shrink-0 mt-0.5">
                                  <Avatar
                                    src={app.employerPhoto}
                                    name={app.employerName}
                                    size={44}
                                    verified={app.employerVerified}
                                  />
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col gap-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="font-brand font-black text-[15px] text-i0 truncate leading-snug">
                                      {title}
                                    </h4>
                                    {mutualMatch ? (
                                      <span className="px-2.5 py-0.5 rounded-full border border-pos/25 bg-pos/10 text-pos text-[9px] font-brand font-black uppercase tracking-wider shrink-0 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3 text-pos fill-current" />
                                        Matched
                                      </span>
                                    ) : (
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-brand font-black ${statusBg}`}
                                      >
                                        {statusText}
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-body text-[12px] font-semibold text-i2 truncate leading-none">
                                    {app.employerName}
                                  </p>
                                  <div className="flex items-center gap-3.5 mt-1 text-[11px] text-i3 flex-wrap">
                                    <div className="flex items-center gap-1 font-brand font-extrabold text-d70">
                                      <DollarSign className="w-3.5 h-3.5 text-d60" />
                                      <span>
                                        {budgetText}
                                        {budgetSuffix}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 font-body font-semibold text-i2">
                                      <MapPin className="w-3.5 h-3.5 text-i3" />
                                      <span>{location?.city || 'Near you'}</span>
                                    </div>
                                    <span className="text-[10px] text-i3 font-body font-normal ml-auto shrink-0">
                                      {appDate.toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {description && (
                                <p className="font-body text-xs text-i2 line-clamp-2 leading-relaxed bg-bg/50 p-2.5 rounded-xl border border-line/20">
                                  {description}
                                </p>
                              )}
                              {mutualMatch && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onOpenChatWithUser && app.employerId) {
                                      onOpenChatWithUser(app.employerId);
                                    }
                                  }}
                                  className="w-full flex items-center justify-center gap-1.5 px-4 py-3 bg-d70 hover:bg-d80 text-wh rounded-xl text-sm font-brand font-black transition-all active:scale-[0.98] shadow-button min-h-[44px]"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                  Start Chat
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : // Client's Interested Offerings List
                  interestedOfferingsLoading ? (
                    <div className="flex items-center justify-center p-8">
                      <Loader2 className="w-8 h-8 text-d60 animate-spin" />
                    </div>
                  ) : interestedOfferings.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line bg-bg/50 px-4 py-12 text-center">
                      <Heart className="mx-auto h-12 w-12 text-i3 opacity-50" aria-hidden />
                      <p className="mt-3 font-brand text-base font-bold text-i0">
                        No interest sent yet
                      </p>
                      <p className="mt-1 font-body text-sm text-i2 max-w-xs mx-auto">
                        Browse worker offerings in the Feed and tap Interested to track them here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {interestedOfferings.map(({ offering, worker }) => {
                        const rateText =
                          offering.rateType === 'negotiable'
                            ? 'Nego'
                            : offering.rateMin
                              ? formatPHP(offering.rateMin)
                              : 'Nego';
                        const rateSuffix =
                          offering.rateType === 'hourly'
                            ? '/hr'
                            : offering.rateType === 'daily'
                              ? '/day'
                              : '';

                        const workerName = worker?.name || 'Skilled Worker';
                        const ratingText = worker?.rating ? worker.rating.toFixed(1) : 'New';

                        const mutualMatch = myMatches.find(
                          (m) =>
                            m.status === 'active' &&
                            ((m.user1Id === profile.id && m.user2Id === offering.workerId) ||
                              (m.user2Id === profile.id && m.user1Id === offering.workerId)),
                        );

                        return (
                          <div
                            key={offering.id}
                            onClick={() => {
                              // If viewing own profile as client, clicking an offering can open the worker profile detail
                              if (onProfileClick && offering.workerId) {
                                onProfileClick(offering.workerId);
                              }
                            }}
                            className="bg-wh rounded-2xl p-4 shadow-sm border border-line/80 hover:shadow-md hover:border-d60/40 transition-all cursor-pointer flex flex-col gap-3"
                          >
                            <div className="flex gap-3.5 items-start">
                              <div className="flex-shrink-0 mt-0.5">
                                <Avatar
                                  src={worker?.photoURL}
                                  name={workerName}
                                  size={44}
                                  verified={(worker?.verificationTier ?? 0) >= 2}
                                />
                              </div>
                              <div className="flex-1 min-w-0 flex flex-col gap-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="font-brand font-black text-[15px] text-i0 truncate leading-snug">
                                    {offering.title}
                                  </h4>
                                  <div className="flex flex-col items-end gap-1 shrink-0">
                                    <span className="px-2.5 py-0.5 rounded-full border border-g30/20 bg-g10 text-g60 text-[10px] font-brand font-black">
                                      {rateText}
                                      {rateSuffix}
                                    </span>
                                    {mutualMatch ? (
                                      <span className="px-2 py-0.5 rounded-full border border-pos/25 bg-pos/10 text-pos text-[9px] font-brand font-black uppercase tracking-wider flex items-center gap-0.5">
                                        <Sparkles className="w-2.5 h-2.5 text-pos fill-current" />
                                        Matched
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full border border-line/60 bg-bg text-i3 text-[9px] font-brand font-black uppercase tracking-wider">
                                        Interest Sent
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className="font-body text-[12px] font-semibold text-i2 truncate leading-none">
                                  {workerName}
                                </p>
                                <div className="flex items-center gap-3.5 mt-1 text-[11px] text-i3 flex-wrap">
                                  <div className="flex items-center gap-0.5 font-body font-bold text-g60">
                                    <Star className="w-3.5 h-3.5 fill-g50 text-g50" />
                                    <span>{ratingText}</span>
                                  </div>
                                  <div className="flex items-center gap-1 font-body font-semibold text-i2">
                                    <MapPin className="w-3.5 h-3.5 text-i3" />
                                    <span>{worker?.location?.city || 'Near you'}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {offering.description && (
                              <p className="font-body text-xs text-i2 line-clamp-2 leading-relaxed bg-bg/50 p-2.5 rounded-xl border border-line/20">
                                {offering.description}
                              </p>
                            )}
                            {mutualMatch && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onOpenChatWithUser && offering.workerId) {
                                    onOpenChatWithUser(offering.workerId);
                                  }
                                }}
                                className="w-full flex items-center justify-center gap-1.5 px-4 py-3 bg-d70 hover:bg-d80 text-wh rounded-xl text-sm font-brand font-black transition-all active:scale-[0.98] shadow-button min-h-[44px]"
                              >
                                <MessageSquare className="w-4 h-4" />
                                Start Chat
                              </button>
                            )}
                          </div>
                        );
                      })}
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
                            Request a review after your job
                          </h4>
                          <p className="text-sm text-i2 mt-1 font-body leading-relaxed">
                            Select a past HireHero Chat conversation and send the draft there — or
                            copy and paste it manually.
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowReviewRequestModal(true)}
                            className="mt-3 px-4 py-2.5 rounded-xl bg-d60 text-wh text-sm font-body font-semibold hover:bg-d70"
                          >
                            Select a client and send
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
                                  className={`w-3 h-3 ${
                                    i < testimonial.rating ? 'fill-g50 text-g50' : 'text-i3'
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

              {/* ── Settings Tab (own-profile worker): Edit, Availability, Verify, Share ── */}
              {activeTab === 'settings' && isOwnProfile && (
                <div className="space-y-3">
                  {/* Edit Profile */}
                  <button
                    type="button"
                    onClick={() => openEditProfile()}
                    className="w-full flex items-center gap-4 rounded-2xl bg-wh border border-line px-4 py-4 hover:bg-d5 hover:border-d30 transition-all text-left group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-d10 flex items-center justify-center flex-shrink-0 group-hover:bg-d20 transition-colors">
                      <Edit2 className="w-5 h-5 text-d60" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-bold text-base text-i0">Edit Profile</p>
                      <p className="font-body text-sm text-i2">Name, bio, rate, skills</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3 flex-shrink-0" />
                  </button>

                  {/* Manage Availability */}
                  <button
                    type="button"
                    onClick={onManageAvailability}
                    className="w-full flex items-center gap-4 rounded-2xl bg-wh border border-line px-4 py-4 hover:bg-d5 hover:border-d30 transition-all text-left group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-d10 flex items-center justify-center flex-shrink-0 group-hover:bg-d20 transition-colors">
                      <Calendar className="w-5 h-5 text-d60" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-bold text-base text-i0">
                        {t('profile.manageAvailability')}
                      </p>
                      <p className="font-body text-sm text-i2">
                        {t('profile.manageAvailabilityToday')}:{' '}
                        <span className={openForWorkToday ? 'text-pos font-bold' : 'text-i3'}>
                          {openForWorkToday ? t('profile.available') : t('profile.notAvailable')}
                        </span>
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3 flex-shrink-0" />
                  </button>

                  {/* Verify ID */}
                  <button
                    type="button"
                    onClick={onManageVerification}
                    className="w-full flex items-center gap-4 rounded-2xl bg-wh border border-line px-4 py-4 hover:bg-d5 hover:border-d30 transition-all text-left group"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${identityVerifiedByTier ? 'bg-pos/10 group-hover:bg-pos/20' : 'bg-d10 group-hover:bg-d20'}`}
                    >
                      <Shield
                        className={`w-5 h-5 ${identityVerifiedByTier ? 'text-pos' : 'text-d60'}`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-bold text-base text-i0">
                        {identityVerifiedByTier ? 'ID Verified ✓' : 'Verify your ID'}
                      </p>
                      <p className="font-body text-sm text-i2">
                        {identityVerifiedByTier
                          ? 'Your identity is verified'
                          : identityPendingReview
                            ? 'Awaiting admin review…'
                            : '+60% visibility · Upload a valid ID'}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3 flex-shrink-0" />
                  </button>

                  {/* Add Certification */}
                  <button
                    type="button"
                    onClick={() => {
                      setCertificationEditing(null);
                      setShowCertificationModal(true);
                      onAddCertification?.();
                    }}
                    className="w-full flex items-center gap-4 rounded-2xl bg-wh border border-line px-4 py-4 hover:bg-d5 hover:border-d30 transition-all text-left group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-g10 flex items-center justify-center flex-shrink-0 group-hover:bg-g20 transition-colors">
                      <Award className="w-5 h-5 text-g50" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-bold text-base text-i0">{t('cert.tabLabel')}</p>
                      <p className="font-body text-sm text-i2">
                        {profile.certifications?.length
                          ? t('cert.hubFilled').replace(
                              '{count}',
                              String(profile.certifications.length),
                            )
                          : t('cert.hubEmpty')}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3 flex-shrink-0" />
                  </button>

                  {/* Share Profile */}
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/worker/${profile.id}`;
                      if (navigator.share) {
                        void navigator.share({ title: `${profile.name} — HireHero`, url });
                      } else {
                        void navigator.clipboard.writeText(url);
                        successToast('Link copied!', 'Share your profile link with clients.');
                      }
                    }}
                    className="w-full flex items-center gap-4 rounded-2xl bg-wh border border-line px-4 py-4 hover:bg-d5 hover:border-d30 transition-all text-left group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-a50/10 flex items-center justify-center flex-shrink-0 group-hover:bg-a50/20 transition-colors">
                      <Users className="w-5 h-5 text-a50" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-bold text-base text-i0">Share Profile</p>
                      <p className="font-body text-sm text-i2">
                        Copy your profile link to share with clients
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-i3 flex-shrink-0" />
                  </button>
                </div>
              )}

              {activeTab === 'jobs' && !isFreelancer && (
                <div className="space-y-6">
                  {/* Active Jobs - Compact Preview (Top 3) */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-brand font-extrabold text-i0 flex items-center gap-2">
                        My Job Posts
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
                                  className={`bg-wh rounded-xl p-4 shadow-sm border border-line transition-all ${
                                    isOwnProfile && onViewJob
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
                                        Active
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
                            className="w-full mt-3 py-4 bg-d5 border border-d20 text-d60 rounded-xl font-bold text-base hover:bg-d60 hover:text-wh transition-all shadow-sm hover:shadow-button flex items-center justify-center gap-2"
                          >
                            <Briefcase className="w-5 h-5" />
                            View All Jobs ({myJobs.filter((j) => j.status === 'active').length})
                            <ChevronRight className="w-5 h-5" />
                          </motion.button>
                        )}
                      </>
                    ) : (
                      <div className="bg-wh rounded-card p-8 text-center border border-dashed border-line">
                        <Briefcase className="w-12 h-12 text-i3 mx-auto mb-3" />
                        <p className="text-base text-i2 font-semibold mb-2">No job posts yet</p>
                        {isOwnProfile && onPostJob && (
                          <button
                            onClick={onPostJob}
                            className="mt-3 min-h-[44px] px-6 py-3 bg-a50 text-wh rounded-2xl font-bold shadow-apoy active:scale-[0.98]"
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
                                  {new Date(hire.endDate).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 fill-g50 text-g50" />
                                <span className="font-brand font-bold text-i0">
                                  {hire.ratingFromHirer ?? 5.0}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {pastHires.length > 3 && onViewPastJobs && (
                        <button
                          onClick={onViewPastJobs}
                          className="w-full mt-3 py-3 text-d60 font-body font-semibold flex items-center justify-center gap-2 hover:bg-d5 rounded-lg transition-colors min-h-[44px]"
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
                          <Avatar src={hire.freelancerPhoto} name={hire.freelancerName} size={40} />
                          <div className="flex-1">
                            <h4 className="font-semibold text-i0">{hire.freelancerName}</h4>
                            <p className="text-sm text-i2">{hire.jobTitle}</p>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-g50 text-g50" />
                              <span className="font-semibold text-i0">
                                {hire.ratingFromHirer ?? '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                        {hire.reviewFromHirer && (
                          <p className="text-sm text-i1 mt-2">{hire.reviewFromHirer}</p>
                        )}
                        <p className="text-xs text-i3 mt-2">
                          Completed {new Date(hire.endDate).toLocaleDateString()}
                        </p>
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
                    className="bg-g10 border border-g50 rounded-lg p-4 mt-6"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <TrendingUp className="w-5 h-5 text-g50" />
                      <h3 className="font-brand font-bold text-lg text-i0">You're ahead!</h3>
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
                        Data is based on all {resolvePrimaryWorkerSkill(profile) || 'workers'} in{' '}
                        {profile.location?.city || 'your area'}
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

        {isOwnProfile ? (
          <CertificationFormModal
            isOpen={showCertificationModal}
            onClose={() => {
              setShowCertificationModal(false);
              setCertificationEditing(null);
            }}
            userId={profile.id}
            profileSkills={resolveWorkerSkills(profile)}
            initialCert={certificationEditing}
            onSaved={() => refreshProfile()}
          />
        ) : null}

        <PortfolioProjectModal
          isOpen={showPortfolioEditor}
          userId={profile.id}
          skills={resolveWorkerSkills(profile)}
          initial={portfolioEditTarget}
          onClose={() => {
            setShowPortfolioEditor(false);
            setPortfolioEditTarget(null);
          }}
          // Return the promise so the modal's saving spinner stays up until the
          // Firestore write actually completes (not just the image upload).
          onSave={(item) => handlePortfolioPersist(item)}
        />

        <ConfirmDialog
          isOpen={pendingDeletePortfolio !== null}
          title="Delete this project?"
          description="This removes the portfolio project from your profile. This can't be undone."
          confirmLabel="Delete"
          cancelLabel="Keep"
          tone="danger"
          icon={<Trash2 className="h-5 w-5" />}
          onConfirm={() => {
            if (pendingDeletePortfolio) void handleDeletePortfolioItem(pendingDeletePortfolio);
          }}
          onClose={() => setPendingDeletePortfolio(null)}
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
                        Edit project
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeletePortfolio(selectedPortfolioItem)}
                        className="flex-1 min-w-[120px] py-3 rounded-xl border-2 border-neg/40 bg-neg-bg font-body font-semibold text-neg hover:opacity-90 flex items-center justify-center gap-2"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" aria-hidden />
                        Delete
                      </button>
                    </div>
                  )}

                  {selectedPortfolioItem.completedDate && (
                    <p className="text-sm font-body text-i3">
                      Completed:{' '}
                      {new Date(selectedPortfolioItem.completedDate).toLocaleDateString()}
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
                        <span className="px-3 py-2.5 bg-d10 text-d60 rounded-full text-sm font-body font-semibold min-h-[36px]">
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
                            className="px-3 py-2.5 bg-bg text-i0 rounded-full text-sm font-body min-h-[36px]"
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

      {/* ── Sticky bottom CTA — visitor viewing a freelancer (Foodpanda pattern) ── */}
      {!isOwnProfile && isFreelancer && (
        <div
          className="fixed bottom-0 inset-x-0 z-40 bg-wh border-t border-line"
          style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
        >
          <div className="px-4 pt-2 pb-2 max-w-lg mx-auto space-y-2">
            {privacyLimited ? (
              <div className="space-y-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={onSwipeToMatch || onBack}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-a50 text-wh font-body font-bold text-base shadow-lg hover:bg-a60 transition-colors"
                  style={{ boxShadow: '0 8px 24px -4px rgba(255,95,31,0.45)' }}
                >
                  <Sparkles className="w-5 h-5 flex-shrink-0 animate-pulse text-wh" />
                  <span>Swipe to Match</span>
                </motion.button>
                {visitorCanMessage && onMessage && (
                  <button
                    type="button"
                    onClick={() => void onMessage?.()}
                    className="w-full text-center font-body text-sm font-bold text-d60 hover:text-d70 active:underline py-1"
                  >
                    Already matched? Message
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-3">
                  {onReviewPendingApplication && pendingApplicationJobTitle ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => void onReviewPendingApplication?.()}
                      className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-a50 text-wh font-body font-bold text-base shadow-lg hover:bg-a60 active:bg-a60 transition-colors"
                      style={{ boxShadow: '0 8px 24px -4px rgba(255,95,31,0.45)' }}
                    >
                      <Briefcase className="w-5 h-5 flex-shrink-0" />
                      <span className="truncate px-1">
                        Review · {pendingApplicationJobTitle}
                      </span>
                    </motion.button>
                  ) : onInviteToJob ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => void onInviteToJob?.()}
                      className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-a50 text-wh font-body font-bold text-base shadow-lg hover:bg-a60 active:bg-a60 transition-colors"
                      style={{ boxShadow: '0 8px 24px -4px rgba(255,95,31,0.45)' }}
                    >
                      <Send className="w-5 h-5 flex-shrink-0" />
                      Invite to Job
                    </motion.button>
                  ) : null}
                  {viewerCanBook ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={onBook}
                      className={cn(
                        'flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-d60 text-d60 font-body font-bold text-base hover:bg-d5 transition-colors',
                        onInviteToJob || onReviewPendingApplication ? 'flex-1' : 'w-full',
                      )}
                    >
                      <Briefcase className="w-5 h-5 flex-shrink-0" />
                      Book Now
                    </motion.button>
                  ) : null}
                </div>
                {onReviewPendingApplication && onInviteToJob ? (
                  <button
                    type="button"
                    onClick={() => void onInviteToJob?.()}
                    className="w-full text-center font-body text-sm font-bold text-d60 hover:text-d70 active:underline py-1"
                  >
                    Invite to another job
                  </button>
                ) : null}
                {onMessage && (
                  <button
                    type="button"
                    onClick={() => void onMessage?.()}
                    className="w-full text-center font-body text-sm font-bold text-d60 hover:text-d70 active:underline py-1"
                  >
                    Message first instead
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default UnifiedProfile;
