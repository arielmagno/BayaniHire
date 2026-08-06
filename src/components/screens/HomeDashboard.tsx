/**
 * HomeDashboard — the app's landing surface (Home tab).
 *
 * Replaces the old "open onto a full-screen map" experience with a personal
 * feed that orients the user the moment they arrive: greeting + live local
 * status, two honest primary actions (hire vs work), any active bookings,
 * a "picked for you" rail of nearby workers, and a community pulse.
 *
 * All discovery (grid/map/feed, swipe) is reachable from here — this is the
 * lobby, not another browse surface.
 */

import { MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  Baby,
  Bell,
  Briefcase,
  Car,
  ChevronRight,
  Flame,
  GraduationCap,
  Hammer,
  LayoutGrid,
  Leaf,
  MessageCircle,
  Paintbrush,
  PanelRight,
  Plus,
  Scissors,
  Search,
  Snowflake,
  Sparkles,
  Truck,
  UserPlus,
  Users,
  Utensils,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  ACTIVE_BOOKING_STATUSES,
  formatBookingWorkSummary,
  subscribeUserActiveBookings,
  type BookingRecord,
  type BookingStatus,
} from '../../lib/bookingAPI';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { EASE_OUT, fadeUp, SPRING_SNAPPY } from '../../lib/motion';
import { getProfileCompletion } from '../../lib/profileCompletion';
import { isDualRoleProfile } from '../../lib/roles';
import { recordDailyOpen, type StreakState } from '../../lib/streak';
import type { TranslationKey } from '../../locales/translations';
import type { UserProfile } from '../../types/matching';
import {
  HomeEmptyFillers,
  HomeNearbyMatchCard,
  HomeNearbyPreviewSheet,
  HomeQuickLinks,
  HomeRecommendedJobs,
  HomeSavedPreview,
  HomeShortcutsSidebar,
  ProfileCompletionCard,
  type HomeShortcutId,
} from '../home';
import { ModeToggle, type UserMode } from './ModeToggle';
import { BiometricNudge } from '../ui/BiometricNudge';
import { BookingCountdown } from '../ui/BookingCountdown';
import { Avatar } from '../ui/Avatar';
import { LocationChip } from '../ui/LocationChip';
import { Button } from '../ui/Button';
import { CountUp } from '../ui/CountUp';
import { Logo } from '../ui/Logo';
import { ScreenSkeleton } from '../ui/ScreenSkeleton';
import { bookingStartDate } from '../../lib/bookingCountdown';
import { cn } from '../../lib/utils';

type ProfileCompletionAction = NonNullable<
  ReturnType<typeof getProfileCompletion>['items'][number]['action']
>;

interface HomeDashboardProps {
  currentUser: UserProfile | null;
  profiles: UserProfile[];
  accountType: 'freelancer' | 'hiring-manager';
  unreadMessages?: number;
  pendingApplicationsToReview?: number;
  isGuest?: boolean;
  onPrimaryPost: () => void; // Post a Job (hirer) / Offer a Service (worker)
  onFindWork: () => void; // Browse discovery (workers grid)
  onFindJobs?: () => void; // Worker "Find jobs" → jobs feed (/discover/jobs)
  onOpenSearch: () => void;
  onStartSwiping: () => void;
  onViewProfile: (profileId: string) => void;
  onOpenProfile?: () => void; // Open own profile (header avatar tap)
  onViewJob?: (jobId: string) => void;
  onOpenBooking: (booking: BookingRecord) => void;
  onOpenMessages: () => void;
  onReviewApplications?: () => void;
  onOpenNotifications: () => void;
  onShortcut: (id: HomeShortcutId) => void;
  /** Tap a service-category tile → open Hanap pre-filtered by that trade. */
  onCategorySelect?: (category: string) => void;
  /** Open own profile / edit / offering / post from completion checklist */
  onCompletionAction?: (action: ProfileCompletionAction) => void;
  /** Dual-role: switch Client ↔ Worker without leaving Home */
  onSwitchRole?: (mode: 'freelancer' | 'hiring-manager') => void;
}

const STATUS_TONE: Record<string, string> = {
  in_progress: 'bg-pos-bg text-pos',
  check_in_pending: 'bg-a10 text-a60',
  confirmed: 'bg-d5 text-d60',
  pending_worker: 'bg-d5 text-d60',
  pending: 'bg-d5 text-d60',
  changes_requested: 'bg-neg-bg text-neg',
};

function statusToneClass(status: BookingStatus): string {
  return STATUS_TONE[status] ?? 'bg-bg text-i2';
}

const heroEnter = {
  hidden: { opacity: 0, y: -12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};

const bodyStagger = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.12 },
  },
};

/**
 * Skill → display meta (correct Taglish profession + icon) for the Home grid.
 * Matched by keyword substring so it's robust to real-world skill strings
 * ("Makeup Artist", "House Cleaning", "A/C Technician", …). First match wins.
 */
const SKILL_KEYWORDS: { match: string[]; label: string; Icon: LucideIcon }[] = [
  { match: ['electr', 'wir', 'kuryente'], label: 'Elektrisyan', Icon: Zap },
  { match: ['plumb', 'pipe', 'tubero', 'leak'], label: 'Tubero', Icon: Wrench },
  { match: ['aircon', 'a/c', 'air con', 'aircondition'], label: 'Aircon Tech', Icon: Snowflake },
  { match: ['carp', 'furnitur', 'cabinet', 'kahoy'], label: 'Karpintero', Icon: Hammer },
  { match: ['mason', 'til', 'concrete', 'semento'], label: 'Mason', Icon: Hammer },
  { match: ['paint', 'pintor', 'pintura'], label: 'Pintor', Icon: Paintbrush },
  { match: ['weld', 'hinang'], label: 'Welder', Icon: Flame },
  { match: ['clean', 'linis', 'laundr', 'labada'], label: 'Tagalinis', Icon: Sparkles },
  { match: ['makeup', 'make-up'], label: 'Makeup Artist', Icon: Scissors },
  { match: ['hair', 'beauty', 'nail', 'salon'], label: 'Beauty', Icon: Scissors },
  { match: ['tutor', 'math', 'science', 'teach', 'guro', 'lesson'], label: 'Tutor', Icon: GraduationCap },
  { match: ['nanny', 'yaya', 'elder', 'caregiv', 'alaga'], label: 'Caregiver', Icon: Baby },
  { match: ['cook', 'kusin', 'chef', 'bak', 'luto'], label: 'Kusinero', Icon: Utensils },
  { match: ['garden', 'landscap', 'hardin', 'plant'], label: 'Hardinero', Icon: Leaf },
  { match: ['driv', 'rider', 'padala'], label: 'Drayber', Icon: Car },
  { match: ['mov', 'haul', 'cargo', 'kargador', 'porter', 'deliver'], label: 'Kargador', Icon: Truck },
];

function resolveSkillMeta(skill: string): { label: string; Icon: LucideIcon } {
  const s = skill.toLowerCase();
  for (const k of SKILL_KEYWORDS) {
    if (k.match.some((m) => s.includes(m))) return { label: k.label, Icon: k.Icon };
  }
  return { label: titleCase(skill), Icon: Briefcase };
}

const CATEGORY_CHIP_ROTATION = [
  'bg-a10 text-a50',
  'bg-d5 text-d60',
  'bg-g10 text-g50',
  'bg-pos-bg text-pos',
];

interface CategoryTile {
  category: string; // real skill string → guarantees Hanap results
  label: string;
  Icon: LucideIcon;
  chip: string;
}

const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Build the "top skills" grid from the LIVE marketplace pool so every tile is
 * guaranteed to return results. Falls back to a sensible default set only when
 * the pool hasn't loaded yet. Same logic serves client and worker.
 */
function buildCategoryTiles(profiles: { skills?: string[] }[], count = 7): CategoryTile[] {
  const freq = new Map<string, number>();
  for (const p of profiles) {
    for (const raw of p.skills ?? []) {
      const skill = raw?.trim();
      if (!skill) continue;
      freq.set(skill, (freq.get(skill) ?? 0) + 1);
    }
  }

  const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const fallback = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Masonry', 'Painting', 'Tutoring'];
  const source = ranked.length > 0 ? ranked : fallback;

  // Dedupe by display label so e.g. "Hairstylist" + "Nails" don't both show "Beauty".
  const tiles: CategoryTile[] = [];
  const seen = new Set<string>();
  for (const skill of source) {
    if (tiles.length >= count) break;
    const meta = resolveSkillMeta(skill);
    if (seen.has(meta.label)) continue;
    seen.add(meta.label);
    tiles.push({
      category: skill,
      label: meta.label,
      Icon: meta.Icon,
      chip: CATEGORY_CHIP_ROTATION[tiles.length % CATEGORY_CHIP_ROTATION.length],
    });
  }

  tiles.push({ category: 'All', label: 'Iba pa', Icon: LayoutGrid, chip: 'bg-bg text-i2' });
  return tiles;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  currentUser,
  profiles,
  accountType,
  unreadMessages = 0,
  pendingApplicationsToReview = 0,
  isGuest = false,
  onPrimaryPost,
  onFindWork,
  onFindJobs,
  onOpenSearch,
  onStartSwiping,
  onViewProfile: _onViewProfile,
  onOpenProfile,
  onViewJob,
  onOpenBooking,
  onOpenMessages,
  onReviewApplications,
  onOpenNotifications,
  onShortcut,
  onCategorySelect,
  onCompletionAction,
  onSwitchRole,
}) => {
  const { t } = useTranslation();
  const [activeBookings, setActiveBookings] = useState<BookingRecord[]>([]);
  const [streak, setStreak] = useState<StreakState | null>(null);
  const [ready, setReady] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // Segmented "Near you" section: clients open on Workers, workers open on Jobs.
  const [nearbyTab, setNearbyTab] = useState<'workers' | 'jobs'>(
    accountType === 'hiring-manager' ? 'workers' : 'jobs',
  );
  const [nearbyPreview, setNearbyPreview] = useState<{
    profile: UserProfile;
    distanceKm?: number;
  } | null>(null);

  const isHirer = accountType === 'hiring-manager';
  // Data-driven top-skill tiles — every tile maps to a real skill in the pool,
  // so tapping one always lands on results. Same grid for client and worker.
  const categoryTiles = useMemo(() => buildCategoryTiles(profiles), [profiles]);
  const isDualRole = Boolean(currentUser && !isGuest && isDualRoleProfile(currentUser));
  const roleMode: UserMode = isHirer ? 'client' : 'worker';
  const firstName = (currentUser?.name || 'Hero').trim().split(/\s+/)[0];

  const profileCompletion = useMemo(() => {
    if (!currentUser || currentUser.id === 'guest' || isGuest) return null;
    return getProfileCompletion(currentUser, accountType, {
      hasJobPost:
        (currentUser.totalJobsPosted ?? 0) > 0 || (currentUser.activeJobsCount ?? 0) > 0,
      hasServiceOffering: (currentUser.skillsWithRates?.length ?? 0) > 0,
    });
  }, [currentUser, accountType, isGuest]);

  // Time-of-day greeting keeps the landing feeling personal and alive.
  const greetingKey: TranslationKey = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'home.goodMorning';
    if (h < 18) return 'home.goodAfternoon';
    return 'home.goodEvening';
  }, []);

  useEffect(() => {
    let cancelled = false;
    let settled = false;

    const markReady = () => {
      if (cancelled || settled) return;
      settled = true;
      setReady(true);
    };

    if (!currentUser?.id || currentUser.id === 'guest') {
      setActiveBookings([]);
      setStreak(null);
      // Brief skeleton so the home entrance always feels intentional.
      const timer = window.setTimeout(markReady, 280);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    setReady(false);
    setStreak(recordDailyOpen(currentUser.id));
    const unsub = subscribeUserActiveBookings(currentUser.id, (bookings) => {
      if (cancelled) return;
      setActiveBookings(bookings);
      markReady();
    });
    // Don't leave the skeleton up forever if the subscription is slow.
    const fallback = window.setTimeout(markReady, 700);

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      unsub();
    };
  }, [currentUser?.id]);

  // Nearby workers, sorted by distance, for the "picked for you" rail.
  const nearbyWorkers = useMemo(() => {
    const lat = currentUser?.location?.lat ?? 14.5995;
    const lng = currentUser?.location?.lng ?? 120.9842;
    return profiles
      .filter((p) => p.id !== currentUser?.id)
      .map((p) => ({
        profile: p,
        distance:
          p.location?.lat != null
            ? calculateDistance(lat, lng, p.location.lat, p.location.lng)
            : undefined,
      }))
      .sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999))
      .slice(0, 10);
  }, [profiles, currentUser?.id, currentUser?.location?.lat, currentUser?.location?.lng]);

  /** Soonest first — countdown and next work matter more than last-updated. */
  const sortedBookings = useMemo(() => {
    return [...activeBookings].sort((a, b) => {
      const ta = bookingStartDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const tb = bookingStartDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0);
    });
  }, [activeBookings]);

  const bookingsNeedingReply = useMemo(
    () =>
      sortedBookings.filter((b) =>
        ['pending_worker', 'pending', 'changes_requested'].includes(b.status),
      ),
    [sortedBookings],
  );

  const showProfileStrength =
    !!profileCompletion &&
    !!onCompletionAction &&
    profileCompletion.percent < 100;

  const communityCount = profiles.length;
  const availableCount = Math.min(
    profiles.filter((p) => p.availability?.availableNow ?? p.isAvailable).length,
    communityCount,
  );

  const showStreak = !!streak && streak.current >= 1 && !!currentUser && currentUser.id !== 'guest';
  const isFirstSession = isGuest || !streak || streak.longest <= 1;
  const showFillers =
    isGuest || isFirstSession || profiles.length < 5 || nearbyWorkers.length === 0;

  const serviceCategorySection = onCategorySelect ? (
    <motion.section
      variants={fadeUp}
      aria-label={isHirer ? t('home.categoriesTitle') : t('home.categoriesTitleWorker')}
      className="space-y-3"
    >
      <h2 className="font-brand text-[17px] font-extrabold tracking-tight text-i0">
        {isHirer ? t('home.categoriesTitle') : t('home.categoriesTitleWorker')}
      </h2>
      <div className="grid grid-cols-4 gap-2.5">
        {categoryTiles.map(({ category, label, Icon, chip }) => (
          <button
            key={category}
            type="button"
            onClick={() => onCategorySelect(category)}
            className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-wh px-1.5 py-3 text-center transition-transform active:scale-95 hover:shadow-premium"
          >
            <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', chip)}>
              <Icon className="h-5 w-5" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="font-body text-[11px] font-bold leading-tight text-i1">{label}</span>
          </button>
        ))}
      </div>
    </motion.section>
  ) : null;

  const primaryActions = (
    <motion.div
      variants={fadeUp}
      data-tour="home-primary-actions"
      className="grid grid-cols-2 gap-3"
    >
      <motion.button
        type="button"
        onClick={onPrimaryPost}
        whileTap={{ scale: 0.97 }}
        className={cn(
          'flex min-h-11 flex-col gap-2 rounded-[28px] p-4 text-left transition-transform active:scale-[0.98]',
          isHirer
            ? 'border border-a30/40 bg-a50 text-wh shadow-sm'
            : 'bg-d60 text-wh shadow-sm',
        )}
      >
        <span
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-xl',
            isHirer ? 'bg-wh/20' : 'bg-d70',
          )}
        >
          {isHirer ? <Plus className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
        </span>
        <span className="font-brand text-[15px] font-bold leading-tight">
          {isHirer ? t('home.lookingFor') : t('home.offerService')}
        </span>
      </motion.button>
      <motion.button
        type="button"
        onClick={isHirer ? onFindWork : (onFindJobs ?? onFindWork)}
        whileTap={{ scale: 0.97 }}
        className="flex min-h-11 flex-col gap-2 rounded-[28px] border border-line bg-wh p-4 text-left shadow-sm transition-transform active:scale-[0.98]"
      >
        <span
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-xl',
            isHirer ? 'bg-a10 text-a50' : 'bg-d5 text-d60',
          )}
        >
          {isHirer ? <Users className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
        </span>
        <span className="font-brand text-[15px] font-bold leading-tight text-i0">
          {isHirer ? t('home.findAWorker') : t('home.findWork')}
        </span>
      </motion.button>
    </motion.div>
  );

  const attentionUnread =
    unreadMessages > 0 ? (
      <motion.button
        variants={fadeUp}
        type="button"
        onClick={onOpenMessages}
        whileTap={{ scale: 0.98 }}
        className="flex w-full min-h-11 items-center gap-3 rounded-[28px] border border-a20 bg-a10/70 px-4 py-3 text-left shadow-sm transition-colors hover:bg-a10 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-a20 text-a60">
          <MessageCircle className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body text-sm font-bold text-i0">{t('home.messages')}</p>
          <p className="font-body text-xs text-i2">
            {t('home.unreadMessages', { count: unreadMessages })}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-a60" />
      </motion.button>
    ) : null;

  const attentionApplications =
    isHirer && pendingApplicationsToReview > 0 && onReviewApplications ? (
      <motion.button
        variants={fadeUp}
        type="button"
        onClick={onReviewApplications}
        whileTap={{ scale: 0.98 }}
        className="flex w-full min-h-11 items-center gap-3 rounded-[28px] border border-a20 bg-a10/70 px-4 py-3 text-left shadow-sm transition-colors hover:bg-a10 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-a20 text-a60">
          <Briefcase className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body text-sm font-bold text-i0">
            {t('home.applicationsReviewTitle')}
          </p>
          <p className="font-body text-xs text-i2">
            {t('home.applicationsReviewDesc', { count: pendingApplicationsToReview })}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-a60" />
      </motion.button>
    ) : null;

  const attentionBookingReply =
    !isHirer && bookingsNeedingReply.length > 0 ? (
      <motion.button
        variants={fadeUp}
        type="button"
        onClick={() => onOpenBooking(bookingsNeedingReply[0])}
        whileTap={{ scale: 0.98 }}
        className="flex w-full min-h-11 items-center gap-3 rounded-[28px] border border-d30/40 bg-d5 px-4 py-3 text-left shadow-sm transition-colors hover:bg-d10/60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-d60 text-wh">
          <Briefcase className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body text-sm font-bold text-i0">
            {bookingsNeedingReply.length === 1
              ? t('home.bookingNeedsReply')
              : t('home.bookingsNeedReply', { count: bookingsNeedingReply.length })}
          </p>
          <p className="truncate font-body text-xs text-i2">
            {formatBookingWorkSummary(bookingsNeedingReply[0], {
              fallback: t('home.bookingSummaryFallback'),
            })}
            {bookingsNeedingReply[0].location
              ? ` · ${bookingsNeedingReply[0].location}`
              : ''}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-d60" />
      </motion.button>
    ) : null;

  const activeWorkSection = (
    <motion.section variants={fadeUp}>
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="font-brand text-base font-bold text-i0">
          {isHirer ? t('home.activeJobs') : t('home.activeJob')}
        </h2>
      </div>
      {sortedBookings.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-line bg-wh px-4 py-4 text-center">
          <div
            className={cn(
              'mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full',
              isHirer ? 'bg-a10 text-a60' : 'bg-d5 text-d60',
            )}
          >
            {isHirer ? <Plus className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
          </div>
          <p className="font-body text-sm font-semibold text-i1">
            {isHirer ? t('home.noActiveJobsClient') : t('home.noActiveJobs')}
          </p>
          <p className="mt-1 font-body text-xs leading-snug text-i2">
            {isHirer ? t('home.noActiveJobsClientDesc') : t('home.noActiveJobsDesc')}
          </p>
          <Button
            type="button"
            variant={isHirer ? 'primary' : 'secondary'}
            size="sm"
            fullWidth
            className="mt-3"
            icon={isHirer ? <Plus className="h-4 w-4" /> : <Wrench className="h-4 w-4" />}
            onClick={onPrimaryPost}
          >
            {isHirer ? t('home.quickPostJob') : t('home.quickAddService')}
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedBookings.slice(0, 3).map((booking) => {
            const scheduled = bookingStartDate(booking);
            const showCountdown = ['confirmed', 'check_in_pending', 'in_progress'].includes(
              booking.status,
            );
            const statusLabel = ACTIVE_BOOKING_STATUSES.includes(booking.status)
              ? t(`status.${booking.status}` as TranslationKey)
              : booking.status;
            const whenLabel = scheduled
              ? scheduled.toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })
              : '';
            return (
              <button
                key={booking.id}
                type="button"
                onClick={() => onOpenBooking(booking)}
                className="flex min-h-11 w-full items-start gap-3 rounded-[28px] border border-line bg-wh px-3.5 py-3 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
              >
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                  <Wrench className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-brand text-[15px] font-bold leading-snug text-i0">
                    {formatBookingWorkSummary(booking, {
                      fallback: t('home.bookingSummaryFallback'),
                    })}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {showCountdown ? <BookingCountdown target={scheduled} active /> : null}
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 font-body text-[11px] font-bold ${statusToneClass(
                        booking.status,
                      )}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  {(whenLabel || booking.location) && (
                    <p className="mt-1.5 truncate font-body text-xs leading-snug text-i2">
                      {whenLabel}
                      {whenLabel && booking.location ? ' · ' : ''}
                      {booking.location ?? ''}
                    </p>
                  )}
                </div>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-i3" aria-hidden />
              </button>
            );
          })}
        </div>
      )}
    </motion.section>
  );

  // Workers rail body — the scrollable cards + the "start swiping" tile. Shared
  // by the segmented "Near you" section below.
  const workersRailBody = (
    <div className="-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {nearbyWorkers.map(({ profile, distance }, index) => (
        <HomeNearbyMatchCard
          key={profile.id}
          profile={profile}
          distanceKm={distance}
          index={index}
          tone={isHirer ? 'client' : 'worker'}
          onOpen={() => setNearbyPreview({ profile, distanceKm: distance })}
        />
      ))}
      <motion.button
        type="button"
        onClick={onStartSwiping}
        whileTap={{ scale: 0.97 }}
        className={cn(
          'flex w-[min(44vw,168px)] min-w-[148px] max-w-[176px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[24px] border border-dashed p-3 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
          isHirer ? 'border-a30 bg-a10 hover:bg-a20/60' : 'border-d30 bg-d5 hover:bg-d10/70',
        )}
      >
        <span
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full text-wh',
            isHirer ? 'bg-a50' : 'bg-d60',
          )}
        >
          <ArrowRight className="h-4 w-4" />
        </span>
        <span
          className={cn(
            'font-body text-[11px] font-bold leading-snug',
            isHirer ? 'text-a60' : 'text-d60',
          )}
        >
          {t('home.startSwiping')}
        </span>
      </motion.button>
    </div>
  );

  // One "Near you" section with a Workers / Jobs toggle — replaces the two
  // consecutive card rails so Home stops repeating the same pattern. Jobs only
  // gets a toggle when the host wired an onViewJob handler.
  const showJobsTab = Boolean(onViewJob);
  const nearbyTabs: { id: 'workers' | 'jobs'; label: string }[] = [
    { id: 'workers', label: t('home.nearbyTabWorkers') },
    { id: 'jobs', label: t('home.nearbyTabJobs') },
  ];
  const activeNearbyTab: 'workers' | 'jobs' = showJobsTab ? nearbyTab : 'workers';

  const nearbySection =
    nearbyWorkers.length > 0 || showJobsTab ? (
      <motion.section variants={fadeUp}>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="flex min-w-0 items-center gap-1.5 font-brand text-base font-bold text-i0">
            <Sparkles
              className={cn('h-4 w-4 shrink-0', isHirer ? 'text-a50' : 'text-d60')}
              aria-hidden
            />
            <span className="truncate">{t('home.nearYou')}</span>
          </h2>
          <button
            type="button"
            onClick={
              activeNearbyTab === 'workers'
                ? onFindWork
                : () => onShortcut(isHirer ? 'all-jobs' : 'browse')
            }
            className={cn(
              'flex shrink-0 items-center gap-0.5 font-body text-xs font-bold focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              isHirer ? 'text-a60' : 'text-d60',
            )}
          >
            {t('home.viewAll')}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {showJobsTab ? (
          <div role="tablist" className="mb-3 flex gap-1 rounded-2xl bg-d5 p-1">
            {nearbyTabs.map((tab) => {
              const active = activeNearbyTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setNearbyTab(tab.id)}
                  className={cn(
                    'min-h-9 flex-1 rounded-xl px-3 py-1.5 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60',
                    active ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:text-i0',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {activeNearbyTab === 'workers' ? (
          workersRailBody
        ) : (
          <HomeRecommendedJobs
            currentUser={currentUser}
            isHirer={isHirer}
            isGuest={isGuest}
            onViewJob={onViewJob!}
            onViewAll={() => onShortcut(isHirer ? 'all-jobs' : 'browse')}
            embedded
          />
        )}
      </motion.section>
    ) : null;

  const savedPreview = (
    <HomeSavedPreview isHirer={isHirer} onOpenSaved={() => onShortcut('saved')} />
  );

  const recommendCard = (
    <motion.button
      type="button"
      variants={fadeUp}
      whileTap={{ scale: 0.98 }}
      onClick={() => onShortcut('recommend')}
      className="flex w-full min-h-12 items-center gap-3 rounded-[28px] border border-g30/50 bg-g10 px-4 py-3.5 text-left transition-colors hover:bg-g10/80 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wh text-g60 shadow-sm">
        <UserPlus className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-brand text-[15px] font-bold text-i0">
          {t('home.shortcuts.recommend')}
        </span>
        <span className="mt-0.5 block font-body text-xs text-i2">
          {t('home.shortcuts.recommendDesc')}
        </span>
      </span>
    </motion.button>
  );

  const communityPulse = (
    <motion.button
      variants={fadeUp}
      type="button"
      onClick={onFindWork}
      whileTap={{ scale: 0.98 }}
      className="flex min-h-11 w-full items-center gap-3 rounded-[28px] border border-line bg-wh px-4 py-3.5 text-left shadow-sm transition-colors hover:bg-d5"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-d5 text-d60">
        <Users className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
          {t('home.community')}
        </p>
        <p className="font-body text-sm font-semibold text-i0">
          <CountUp value={communityCount} className="font-bold text-i0" />{' '}
          {isHirer ? t('home.communityWorkers') : t('home.communityMembers')}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 text-i3" />
    </motion.button>
  );

  useEffect(() => {
    if (!nearbyPreview) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  }, [nearbyPreview]);

  if (!ready) {
    return <ScreenSkeleton variant="home" />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-screen">
        <div
          data-presence="operational"
          {...(nearbyPreview ? ({ inert: true } as React.HTMLAttributes<HTMLDivElement>) : {})}
          className={cn(
            'h-screen overflow-y-auto bg-bg pb-28 font-body',
            nearbyPreview ? 'pointer-events-none select-none' : undefined,
          )}
        >
        {/* ── Hero: Client = warm Apoy light · Worker = cool Dagat light ── */}
        <motion.div
          variants={heroEnter}
          initial="hidden"
          animate="show"
          data-tour="home-hero"
          className={cn(
            'relative overflow-hidden px-5 pb-5 pt-safe text-d90',
            isHirer ? 'bg-a10' : 'bg-d5',
          )}
        >
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 bg-gradient-to-b via-transparent',
              isHirer ? 'from-wh/40 to-a10' : 'from-d10/80 to-d5',
            )}
          />

          <div className="relative mb-3 flex items-center justify-between gap-3">
            <Logo size={18} showWordmark variant={isHirer ? 'on-apoy' : 'color'} />
            <div className="flex shrink-0 items-center gap-2">
              {showStreak && (
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...SPRING_SNAPPY, delay: 0.2 }}
                  className={cn(
                    'flex items-center gap-1 rounded-full px-2.5 py-1.5 font-body text-xs font-extrabold shadow-sm',
                    isHirer ? 'bg-a50 text-wh' : 'bg-d60 text-wh',
                  )}
                  aria-label={
                    streak!.current > 1
                      ? t('home.streakDay', { count: streak!.current })
                      : t('home.streakStart')
                  }
                >
                  <motion.span
                    animate={{ scale: [1, 1.18, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Flame
                      className={cn(
                        'h-3.5 w-3.5',
                        isHirer ? 'fill-a20 text-a20' : 'fill-d10 text-d10',
                      )}
                    />
                  </motion.span>
                  {streak!.current > 1 ? streak!.current : ''}
                </motion.span>
              )}
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SPRING_SNAPPY, delay: 0.12 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setShortcutsOpen(true)}
                aria-label={t('home.shortcuts.sidebarTitle')}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-wh text-d70 shadow-sm transition-colors hover:bg-wh/90 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                  isHirer ? 'focus:ring-offset-a10' : 'focus:ring-offset-d5',
                )}
              >
                <PanelRight className="h-5 w-5" />
              </motion.button>
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SPRING_SNAPPY, delay: 0.16 }}
                whileTap={{ scale: 0.94 }}
                onClick={onOpenNotifications}
                aria-label={t('home.messages')}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-wh text-d70 shadow-sm transition-colors hover:bg-wh/90 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                  isHirer ? 'focus:ring-offset-a10' : 'focus:ring-offset-d5',
                )}
              >
                <Bell className="h-5 w-5" />
              </motion.button>
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SPRING_SNAPPY, delay: 0.06 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenProfile?.()}
                aria-label={t('nav.profile')}
                className="shrink-0 rounded-full ring-2 ring-wh shadow-sm focus:outline-none focus:ring-2 focus:ring-d60"
              >
                <Avatar src={currentUser?.photoURL} name={currentUser?.name} size={52} />
              </motion.button>
              <div className="min-w-0 flex-1">
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.05, ease: EASE_OUT }}
                  className="font-body text-sm text-d70/85"
                >
                  {t(greetingKey)},
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
                  className="font-brand text-2xl font-extrabold leading-tight text-d90"
                >
                  {firstName}!
                </motion.h1>
              </div>
            </div>
            <div className="mt-2">
              <LocationChip variant="light" />
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.18, ease: EASE_OUT }}
              className="mt-0.5 font-body text-[13px] leading-snug text-d90/70"
            >
              {isHirer
                ? availableCount > 0
                  ? t('home.availableToday', { count: availableCount })
                  : t('home.availableTodayEmpty')
                : availableCount > 0
                  ? t('home.availableTodayWorker', { count: availableCount })
                  : t('home.availableTodayEmptyWorker')}
            </motion.p>
          </div>

          {/* Compact role switch — dual-role only. Single-role users know their
              role, so the old verbose "signed in as…" card is dropped to lift
              the search bar + category grid above the fold. */}
          {isDualRole && onSwitchRole ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2, ease: EASE_OUT }}
              className="mt-3"
            >
              <ModeToggle
                currentMode={roleMode}
                onChange={(mode) => {
                  onSwitchRole(mode === 'client' ? 'hiring-manager' : 'freelancer');
                }}
              />
            </motion.div>
          ) : null}

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.22, ease: EASE_OUT }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenSearch}
            className={cn(
              'relative mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl border bg-wh px-4 py-3 text-left shadow-sm transition-colors hover:bg-wh/90 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              isHirer
                ? 'border-a20 focus:ring-offset-a10'
                : 'border-d30/35 focus:ring-offset-d5',
            )}
          >
            <Search className="h-5 w-5 text-d60" />
            <span className="font-body text-sm text-i2">{t('home.searchPlaceholder')}</span>
          </motion.button>
        </motion.div>

        {/*
          Fixed top: primary actions + quick links.
          Below: role-aware value stack (attention → active work → discovery → rest).
        */}
        <motion.div
          variants={bodyStagger}
          initial="hidden"
          animate="show"
          className="space-y-5 px-5 pt-5"
        >
          <BiometricNudge />
          {isHirer ? (
            <>
              {primaryActions}
              {attentionApplications}
              {attentionUnread}
              {sortedBookings.length > 0 ? activeWorkSection : null}
              {serviceCategorySection}
              <HomeQuickLinks
                isHirer={isHirer}
                onOpenAll={() => setShortcutsOpen(true)}
                onSelect={onShortcut}
              />
              {nearbySection}
              {savedPreview}
              {sortedBookings.length === 0 ? activeWorkSection : null}
              {showProfileStrength ? (
                <ProfileCompletionCard
                  completion={profileCompletion!}
                  compact
                  isHirer={isHirer}
                  onContinue={() => onCompletionAction!('edit-profile')}
                  onItemAction={onCompletionAction!}
                />
              ) : null}
              {recommendCard}
              {showFillers ? (
                <HomeEmptyFillers isHirer={isHirer} isGuest={isGuest} onAction={onShortcut} />
              ) : null}
              {communityPulse}
            </>
          ) : (
            <>
              {primaryActions}
              {attentionBookingReply}
              {attentionUnread}
              {sortedBookings.length > 0 ? activeWorkSection : null}
              {serviceCategorySection}
              <HomeQuickLinks
                isHirer={isHirer}
                onOpenAll={() => setShortcutsOpen(true)}
                onSelect={onShortcut}
              />
              {nearbySection}
              {savedPreview}
              {showProfileStrength ? (
                <ProfileCompletionCard
                  completion={profileCompletion!}
                  compact
                  isHirer={isHirer}
                  onContinue={() => onCompletionAction!('edit-profile')}
                  onItemAction={onCompletionAction!}
                />
              ) : null}
              {sortedBookings.length === 0 ? activeWorkSection : null}
              {recommendCard}
              {showFillers ? (
                <HomeEmptyFillers isHirer={isHirer} isGuest={isGuest} onAction={onShortcut} />
              ) : null}
              {communityPulse}
            </>
          )}
        </motion.div>

        <HomeShortcutsSidebar
          open={shortcutsOpen}
          isHirer={isHirer}
          onClose={() => setShortcutsOpen(false)}
          onSelect={onShortcut}
        />
        </div>

        <HomeNearbyPreviewSheet
          profile={nearbyPreview?.profile ?? null}
          distanceKm={nearbyPreview?.distanceKm}
          tone={isHirer ? 'client' : 'worker'}
          onClose={() => setNearbyPreview(null)}
          onSwipeToMatch={() => {
            setNearbyPreview(null);
            onStartSwiping();
          }}
        />
      </div>
    </MotionConfig>
  );
};

export default HomeDashboard;
