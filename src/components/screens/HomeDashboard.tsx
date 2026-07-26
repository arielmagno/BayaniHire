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
  Bell,
  Briefcase,
  ChevronRight,
  Flame,
  MapPin,
  MessageCircle,
  PanelRight,
  Plus,
  Search,
  Sparkles,
  Star,
  Users,
  Wrench,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  ACTIVE_BOOKING_STATUSES,
  subscribeUserActiveBookings,
  type BookingRecord,
  type BookingStatus,
} from '../../lib/bookingAPI';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { EASE_OUT, fadeUp, SPRING_SNAPPY } from '../../lib/motion';
import { getProfileCompletion } from '../../lib/profileCompletion';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { recordDailyOpen, type StreakState } from '../../lib/streak';
import type { TranslationKey } from '../../locales/translations';
import type { UserProfile } from '../../types/matching';
import {
  HomeEmptyFillers,
  HomeQuickLinks,
  HomeShortcutsSidebar,
  ProfileCompletionCard,
  type HomeShortcutId,
} from '../home';
import { CountUp } from '../ui/CountUp';
import { Logo } from '../ui/Logo';
import { ScreenSkeleton } from '../ui/ScreenSkeleton';

type ProfileCompletionAction = NonNullable<
  ReturnType<typeof getProfileCompletion>['items'][number]['action']
>;

interface HomeDashboardProps {
  currentUser: UserProfile | null;
  profiles: UserProfile[];
  accountType: 'freelancer' | 'hiring-manager';
  unreadMessages?: number;
  isGuest?: boolean;
  onPrimaryPost: () => void; // Post a Job (hirer) / Offer a Service (worker)
  onFindWork: () => void; // Browse discovery
  onOpenSearch: () => void;
  onStartSwiping: () => void;
  onViewProfile: (profileId: string) => void;
  onOpenBooking: (booking: BookingRecord) => void;
  onOpenMessages: () => void;
  onOpenNotifications: () => void;
  onShortcut: (id: HomeShortcutId) => void;
  /** Open own profile / edit / offering / post from completion checklist */
  onCompletionAction?: (action: ProfileCompletionAction) => void;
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

function rateLabel(profile: UserProfile, t: (k: TranslationKey) => string): string | null {
  if (profile.dailyRate && profile.dailyRate > 0) {
    return `₱${profile.dailyRate.toLocaleString()}${t('common.perDay')}`;
  }
  if (profile.hourlyRate && profile.hourlyRate > 0) {
    return `₱${profile.hourlyRate.toLocaleString()}${t('common.perHr')}`;
  }
  return null;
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

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  currentUser,
  profiles,
  accountType,
  unreadMessages = 0,
  isGuest = false,
  onPrimaryPost,
  onFindWork,
  onOpenSearch,
  onStartSwiping,
  onViewProfile,
  onOpenBooking,
  onOpenMessages,
  onOpenNotifications,
  onShortcut,
  onCompletionAction,
}) => {
  const { t } = useTranslation();
  const [activeBookings, setActiveBookings] = useState<BookingRecord[]>([]);
  const [streak, setStreak] = useState<StreakState | null>(null);
  const [ready, setReady] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const isHirer = accountType === 'hiring-manager';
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

  const communityCount = profiles.length;
  const availableCount = Math.min(
    profiles.filter((p) => p.availability?.availableNow ?? p.isAvailable).length,
    communityCount,
  );

  const showStreak = !!streak && streak.current >= 1 && !!currentUser && currentUser.id !== 'guest';
  const isFirstSession = isGuest || !streak || streak.longest <= 1;
  const showFillers =
    isGuest || isFirstSession || profiles.length < 5 || nearbyWorkers.length === 0;

  if (!ready) {
    return <ScreenSkeleton variant="home" />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-presence="operational" className="h-screen overflow-y-auto bg-bg pb-28 font-body">
        {/* ── Hero: greeting + live status + search ── */}
        <motion.div
          variants={heroEnter}
          initial="hidden"
          animate="show"
          className="bg-d70 px-5 pb-6 pt-safe text-wh"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <Logo size={18} showWordmark variant="white" />
            <div className="flex shrink-0 items-center gap-2">
              {showStreak && (
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...SPRING_SNAPPY, delay: 0.2 }}
                  className="flex items-center gap-1 rounded-full bg-a50 px-2.5 py-1.5 font-body text-xs font-extrabold text-wh shadow-sm"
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
                    <Flame className="h-3.5 w-3.5 fill-g30 text-g30" />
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-wh text-d70 shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-d70"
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-wh text-d70 shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-d70"
              >
                <Bell className="h-5 w-5" />
              </motion.button>
            </div>
          </div>

          <div className="min-w-0">
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05, ease: EASE_OUT }}
              className="font-body text-sm text-d10"
            >
              {t(greetingKey)},
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
              className="font-brand text-2xl font-extrabold leading-tight text-wh"
            >
              {firstName}!
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.18, ease: EASE_OUT }}
              className="mt-1 font-body text-[13px] leading-snug text-d10"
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

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.22, ease: EASE_OUT }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenSearch}
            className="mt-4 flex w-full min-h-11 items-center gap-3 rounded-xl bg-wh px-4 py-3 text-left shadow-sm transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            <Search className="h-5 w-5 text-d60" />
            <span className="font-body text-sm text-i2">{t('home.searchPlaceholder')}</span>
          </motion.button>
        </motion.div>

        <motion.div
          variants={bodyStagger}
          initial="hidden"
          animate="show"
          className="space-y-6 px-5 pt-5"
        >
          {/* ── Two honest primary actions ── */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              onClick={onPrimaryPost}
              whileTap={{ scale: 0.97 }}
              className="flex min-h-11 flex-col gap-2 rounded-[28px] bg-a50 p-4 text-left text-wh shadow-apoy transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-a60">
                {isHirer ? <Plus className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
              </span>
              <span className="font-brand text-[15px] font-bold leading-tight">
                {isHirer ? t('home.lookingFor') : t('home.offerService')}
              </span>
            </motion.button>
            <motion.button
              type="button"
              onClick={onFindWork}
              whileTap={{ scale: 0.97 }}
              className="flex min-h-11 flex-col gap-2 rounded-[28px] border border-line bg-wh p-4 text-left shadow-sm transition-transform active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-d5 text-d60">
                {isHirer ? <Users className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
              </span>
              <span className="font-brand text-[15px] font-bold leading-tight text-i0">
                {isHirer ? t('home.findAWorker') : t('home.findWork')}
              </span>
            </motion.button>
          </motion.div>

          <HomeQuickLinks
            isHirer={isHirer}
            onOpenAll={() => setShortcutsOpen(true)}
            onSelect={onShortcut}
          />

          {profileCompletion && onCompletionAction && (
            <ProfileCompletionCard
              completion={profileCompletion}
              compact
              onContinue={() => onCompletionAction('edit-profile')}
              onItemAction={onCompletionAction}
            />
          )}

          {showFillers && (
            <HomeEmptyFillers isHirer={isHirer} isGuest={isGuest} onAction={onShortcut} />
          )}

          {/* ── Messages shortcut when there are unread ── */}
          {unreadMessages > 0 && (
            <motion.button
              variants={fadeUp}
              type="button"
              onClick={onOpenMessages}
              whileTap={{ scale: 0.98 }}
              className="flex w-full min-h-11 items-center gap-3 rounded-[28px] border border-line bg-wh px-4 py-3 text-left shadow-sm transition-colors hover:bg-d5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-d60 text-wh">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-body text-sm font-bold text-i0">{t('home.messages')}</p>
                <p className="font-body text-xs text-i2">
                  {t('home.unreadMessages', { count: unreadMessages })}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-i3" />
            </motion.button>
          )}

          {/* ── Active work / jobs ── */}
          <motion.section variants={fadeUp}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-brand text-base font-bold text-i0">
                {isHirer ? t('home.activeJobs') : t('home.activeJob')}
              </h2>
            </div>
            {activeBookings.length === 0 ? (
              <div className="rounded-[28px] border border-dashed border-line bg-wh px-4 py-6 text-center">
                <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-d5 text-d60">
                  <Briefcase className="h-5 w-5" />
                </div>
                <p className="font-body text-sm font-semibold text-i1">
                  {isHirer ? t('home.noActiveJobsClient') : t('home.noActiveJobs')}
                </p>
                <p className="mt-0.5 font-body text-xs text-i2">
                  {isHirer ? t('home.noActiveJobsClientDesc') : t('home.noActiveJobsDesc')}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeBookings.slice(0, 3).map((booking) => {
                  const scheduled = booking.scheduledAt?.toDate?.();
                  return (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => onOpenBooking(booking)}
                      className="flex min-h-11 w-full items-center gap-3 rounded-[28px] border border-line bg-wh px-4 py-3.5 text-left shadow-sm transition-colors hover:bg-d5"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                        <Wrench className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-brand text-[15px] font-bold text-i0">
                          {booking.jobTitle?.trim() || t('home.activeJob')}
                        </p>
                        <p className="truncate font-body text-xs text-i2">
                          {scheduled
                            ? scheduled.toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })
                            : ''}
                          {booking.location ? ` · ${booking.location}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 font-body text-[11px] font-bold ${statusToneClass(
                          booking.status,
                        )}`}
                      >
                        {ACTIVE_BOOKING_STATUSES.includes(booking.status)
                          ? t(`status.${booking.status}` as TranslationKey)
                          : booking.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.section>

          {/* ── Picked for you: nearby worker rail ── */}
          {nearbyWorkers.length > 0 && (
            <motion.section variants={fadeUp}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-brand text-base font-bold text-i0">
                  <Sparkles className="h-4 w-4 text-d60" />
                  {isHirer ? t('home.pickedForYouClient') : t('home.pickedForYouWorker')}
                </h2>
                <button
                  type="button"
                  onClick={onFindWork}
                  className="flex items-center gap-0.5 font-body text-xs font-bold text-d60"
                >
                  {t('home.viewAll')}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {nearbyWorkers.map(({ profile, distance }, index) => {
                  const rate = rateLabel(profile, t);
                  const verified = (profile.verificationTier ?? 0) >= 2;
                  return (
                    <motion.button
                      key={profile.id}
                      type="button"
                      onClick={() => onViewProfile(profile.id)}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.2 + index * 0.05, ease: EASE_OUT }}
                      whileTap={{ scale: 0.97 }}
                      className="min-h-11 w-[136px] shrink-0 snap-start overflow-hidden rounded-[28px] border border-line bg-wh text-left shadow-sm"
                    >
                      <div className="relative aspect-square w-full bg-d70">
                        {profile.photoURL ? (
                          <img
                            src={profile.photoURL}
                            alt={formatPublicDisplayName(profile.name)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-brand text-2xl font-extrabold text-wh">
                            {formatPublicDisplayName(profile.name).charAt(0)}
                          </div>
                        )}
                        {verified && (
                          <span className="absolute right-1.5 top-1.5 rounded-full bg-wh px-1.5 py-0.5 font-body text-[9px] font-bold text-d60 shadow-sm">
                            ✓ {t('common.verified')}
                          </span>
                        )}
                      </div>
                      <div className="p-2.5">
                        <p className="truncate font-brand text-[13px] font-bold text-i0">
                          {formatPublicDisplayName(profile.name)}
                        </p>
                        <p className="truncate font-body text-[11px] text-i2">
                          {profile.skills?.[0] || 'Skilled Worker'}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 font-body text-[11px]">
                          {profile.rating ? (
                            <span className="flex items-center gap-0.5 font-bold text-i0">
                              <Star className="h-3 w-3 fill-g50 text-g50" />
                              {profile.rating.toFixed(1)}
                            </span>
                          ) : null}
                          {distance != null && (
                            <span className="flex items-center gap-0.5 text-i2">
                              <MapPin className="h-3 w-3" />
                              {distance.toFixed(1)}km
                            </span>
                          )}
                        </div>
                        {rate && (
                          <p className="mt-1 font-brand text-[13px] font-extrabold text-g50">{rate}</p>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
                <motion.button
                  type="button"
                  onClick={onStartSwiping}
                  whileTap={{ scale: 0.97 }}
                  className="flex w-[136px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-d30 bg-d5 p-4 text-center transition-colors hover:bg-d10"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-d60 text-wh">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                  <span className="font-body text-xs font-bold text-d60">
                    {t('home.startSwiping')}
                  </span>
                </motion.button>
              </div>
            </motion.section>
          )}

          {/* ── Community pulse ── */}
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
        </motion.div>

        <HomeShortcutsSidebar
          open={shortcutsOpen}
          isHirer={isHirer}
          onClose={() => setShortcutsOpen(false)}
          onSelect={onShortcut}
        />
      </div>
    </MotionConfig>
  );
};

export default HomeDashboard;
