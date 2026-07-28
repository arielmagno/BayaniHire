/**
 * Interactive app tour.
 * react-joyride powers the spotlight overlay + highlight (the highlighted UI
 * stays clickable), while the guide card is rendered by us and pinned to the
 * viewport edge so it is always fully visible (never cropped) and its content is
 * driven purely by our own step index — so the route/label is always correct,
 * even mid-navigation. Role-specific workflows: worker (swipe → job complete)
 * and client (post → hire). Runs in controlled mode so we can navigate the app
 * between steps and wait for lazy screens/targets to mount before spotlighting.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  Home,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  type EventData,
  EVENTS,
  Joyride,
  type Step,
  type TooltipRenderProps,
} from 'react-joyride';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SOFT } from '../../lib/motion';
import { resolveActiveView } from '../../lib/roles';
import { cn } from '../../lib/utils';
import type { TranslationKey } from '../../locales/translations';
import type { UserProfile } from '../../types/matching';
import { Button } from '../ui/Button';
import { LogoBadge } from '../ui/Logo';

export const postSignInTourStorageKey = (userId: string) =>
  `hh-post-signin-tour-dismissed_${userId}`;

export function isPostSignInTourDismissed(userId: string): boolean {
  try {
    return localStorage.getItem(postSignInTourStorageKey(userId)) === '1';
  } catch {
    return false;
  }
}

export function dismissPostSignInTour(userId: string): void {
  try {
    localStorage.setItem(postSignInTourStorageKey(userId), '1');
  } catch {
    /* ignore */
  }
}

export function clearPostSignInTourDismissed(userId: string): void {
  try {
    localStorage.removeItem(postSignInTourStorageKey(userId));
  } catch {
    /* ignore */
  }
}

/** Screens the tour can open (must match App Screen ids). */
export type AppTourNavigateTarget =
  | 'home-dashboard'
  | 'card-stack'
  | 'matches-list'
  | 'user-profile'
  | 'post-job'
  | 'all-jobs'
  | 'manage-availability'
  | 'trabaho-tracker'
  | 'qr-checkin'
  | 'settings';

interface TourStepDef {
  id: string;
  icon: React.ReactNode;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  actionKey: TranslationKey;
  routeLabelKey: TranslationKey;
  screen: AppTourNavigateTarget;
  target: string | null;
}

const WORKER_STEPS: TourStepDef[] = [
  {
    id: 'home',
    icon: <Home className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.homeTitle',
    bodyKey: 'tour.homeBody',
    actionKey: 'tour.homeAction',
    routeLabelKey: 'tour.routeHome',
    screen: 'home-dashboard',
    target: 'home-primary-actions',
  },
  {
    id: 'discover',
    icon: <Briefcase className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.discoverTitle',
    bodyKey: 'tour.discoverBody',
    actionKey: 'tour.discoverAction',
    routeLabelKey: 'tour.routeDiscover',
    screen: 'card-stack',
    target: 'swipe-stage',
  },
  {
    id: 'swipe-actions',
    icon: <Sparkles className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.swipeActionsTitle',
    bodyKey: 'tour.swipeActionsBody',
    actionKey: 'tour.swipeActionsAction',
    routeLabelKey: 'tour.routeSwipe',
    screen: 'card-stack',
    target: 'swipe-actions',
  },
  {
    id: 'messages',
    icon: <MessageSquare className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.bookingsTitle',
    bodyKey: 'tour.bookingsBody',
    actionKey: 'tour.bookingsAction',
    routeLabelKey: 'tour.routeMessages',
    screen: 'matches-list',
    target: 'messages-list',
  },
  {
    id: 'availability',
    icon: <CalendarDays className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.availabilityTitle',
    bodyKey: 'tour.availabilityBody',
    actionKey: 'tour.availabilityAction',
    routeLabelKey: 'tour.routeAvailability',
    screen: 'manage-availability',
    target: 'availability-calendar',
  },
  {
    id: 'tracker',
    icon: <Timer className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.trackerTitle',
    bodyKey: 'tour.trackerBody',
    actionKey: 'tour.trackerAction',
    routeLabelKey: 'tour.routeTracker',
    screen: 'trabaho-tracker',
    target: 'trabaho-tracker',
  },
  {
    id: 'qr',
    icon: <QrCode className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.qrTitle',
    bodyKey: 'tour.qrBody',
    actionKey: 'tour.qrAction',
    routeLabelKey: 'tour.routeQr',
    screen: 'qr-checkin',
    target: 'qr-checkin',
  },
  {
    id: 'profile',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.trustTitle',
    bodyKey: 'tour.trustBody',
    actionKey: 'tour.trustAction',
    routeLabelKey: 'tour.routeProfile',
    screen: 'user-profile',
    target: 'profile-header',
  },
  {
    id: 'done',
    icon: <Sparkles className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.doneTitle',
    bodyKey: 'tour.doneBody',
    actionKey: 'tour.doneAction',
    routeLabelKey: 'tour.routeHome',
    screen: 'home-dashboard',
    target: 'home-hero',
  },
];

const CLIENT_STEPS: TourStepDef[] = [
  {
    id: 'home',
    icon: <Home className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.homeTitle',
    bodyKey: 'tour.homeBodyClient',
    actionKey: 'tour.homeActionClient',
    routeLabelKey: 'tour.routeHome',
    screen: 'home-dashboard',
    target: 'home-primary-actions',
  },
  {
    id: 'post-job',
    icon: <ClipboardList className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.postJobTitle',
    bodyKey: 'tour.postJobBody',
    actionKey: 'tour.postJobAction',
    routeLabelKey: 'tour.routePostJob',
    screen: 'post-job',
    target: 'post-job-form',
  },
  {
    id: 'discover',
    icon: <Briefcase className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.discoverTitle',
    bodyKey: 'tour.discoverBodyClient',
    actionKey: 'tour.discoverActionClient',
    routeLabelKey: 'tour.routeDiscover',
    screen: 'card-stack',
    target: 'swipe-stage',
  },
  {
    id: 'swipe-actions',
    icon: <Sparkles className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.swipeActionsTitle',
    bodyKey: 'tour.swipeActionsBodyClient',
    actionKey: 'tour.swipeActionsActionClient',
    routeLabelKey: 'tour.routeSwipe',
    screen: 'card-stack',
    target: 'swipe-actions',
  },
  {
    id: 'all-jobs',
    icon: <Briefcase className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.allJobsTitle',
    bodyKey: 'tour.allJobsBody',
    actionKey: 'tour.allJobsAction',
    routeLabelKey: 'tour.routeAllJobs',
    screen: 'all-jobs',
    target: 'all-jobs-list',
  },
  {
    id: 'messages',
    icon: <MessageSquare className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.bookingsTitle',
    bodyKey: 'tour.bookingsBodyClient',
    actionKey: 'tour.bookingsActionClient',
    routeLabelKey: 'tour.routeMessages',
    screen: 'matches-list',
    target: 'messages-list',
  },
  {
    id: 'qr',
    icon: <QrCode className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.qrTitle',
    bodyKey: 'tour.qrBodyClient',
    actionKey: 'tour.qrActionClient',
    routeLabelKey: 'tour.routeQr',
    screen: 'qr-checkin',
    target: 'qr-checkin',
  },
  {
    id: 'profile',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.trustTitle',
    bodyKey: 'tour.trustBodyClient',
    actionKey: 'tour.trustActionClient',
    routeLabelKey: 'tour.routeProfile',
    screen: 'user-profile',
    target: 'profile-header',
  },
  {
    id: 'done',
    icon: <Sparkles className="h-5 w-5" aria-hidden />,
    titleKey: 'tour.doneTitle',
    bodyKey: 'tour.doneBodyClient',
    actionKey: 'tour.doneAction',
    routeLabelKey: 'tour.routeHome',
    screen: 'home-dashboard',
    target: 'home-hero',
  },
];

/** Resolve once a `[data-tour]` target is mounted and visible. */
function waitForTourTarget(target: string, timeoutMs = 4500): Promise<HTMLElement | null> {
  const sel = `[data-tour="${target}"]`;
  const start = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (el && el.getClientRects().length > 0) {
        window.setTimeout(() => resolve(el), 80);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        resolve(null);
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

/**
 * We supply our own pinned guide card, so react-joyride's built-in tooltip is
 * rendered invisible — we only want its overlay + spotlight.
 */
const HiddenTooltip: React.FC<TooltipRenderProps> = ({ tooltipProps }) => (
  <span {...tooltipProps} aria-hidden style={{ display: 'none' }} />
);

/**
 * react-joyride parses its colors with internal hex math, so it can't consume
 * CSS `var()` / `color-mix()` strings — feed it concrete values resolved from
 * our design tokens at runtime instead of hardcoding hex.
 */
function readTokenHex(name: string): string {
  if (typeof document === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function tokenToRgba(name: string, alpha: number): string {
  const h = readTokenHex(name).replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface PostSignInTourProps {
  isOpen: boolean;
  userId: string;
  profile: UserProfile;
  /** Live screen id from App — tour waits until this matches the step route */
  currentScreen: string;
  onClose: () => void;
  onNavigate: (screen: AppTourNavigateTarget) => void;
}

export const PostSignInTour: React.FC<PostSignInTourProps> = ({
  isOpen,
  userId,
  profile,
  currentScreen,
  onClose,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const isClient = resolveActiveView(profile) === 'hire';

  const steps = useMemo(() => (isClient ? CLIENT_STEPS : WORKER_STEPS), [isClient]);

  const [stepIndex, setStepIndex] = useState(0);
  const [run, setRun] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const navGenRef = useRef(0);

  const step = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const onCurrentScreen = currentScreen === step.screen;
  const spotlightReady = run && onCurrentScreen && !confirmSkip;

  const navigateSafely = useCallback(
    (screen: AppTourNavigateTarget) => {
      if (typeof onNavigate === 'function') onNavigate(screen);
    },
    [onNavigate],
  );

  const hideForever = useCallback(() => {
    dismissPostSignInTour(userId);
    navigateSafely('home-dashboard');
    onClose();
  }, [userId, navigateSafely, onClose]);

  const dismissForNow = useCallback(() => {
    navigateSafely('home-dashboard');
    onClose();
  }, [navigateSafely, onClose]);

  const goToStep = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, nextIndex));
      const next = steps[clamped];
      setConfirmSkip(false);
      setStepIndex(clamped);
      if (next && next.screen !== currentScreen) {
        setRun(false);
        setTargetRect(null);
        navigateSafely(next.screen);
      }
    },
    [steps, currentScreen, navigateSafely],
  );

  // Reset + kick off navigation to the first step whenever the tour opens.
  useEffect(() => {
    if (!isOpen) {
      setRun(false);
      return;
    }
    setStepIndex(0);
    setConfirmSkip(false);
    setRun(false);
    setTargetRect(null);
    const first = steps[0];
    if (first && first.screen !== currentScreen) {
      navigateSafely(first.screen);
    }
    // Intentionally only re-run when the tour is (re)opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Once we're on the current step's screen, wait for its target to mount, then
  // measure it and enable the spotlight. Re-runs on every step/route change, so
  // same-screen steps re-measure and cross-screen steps resume after nav lands.
  useEffect(() => {
    if (!isOpen || confirmSkip) return;
    const cur = steps[stepIndex];
    if (!cur) return;

    if (currentScreen !== cur.screen) {
      // Still navigating — hide the spotlight; the guide card stays visible.
      setRun(false);
      setTargetRect(null);
      return;
    }

    const gen = ++navGenRef.current;
    let cancelled = false;
    void (async () => {
      await new Promise((r) => window.setTimeout(r, 200)); // let lazy screen mount
      if (cancelled || gen !== navGenRef.current) return;
      const el = cur.target ? await waitForTourTarget(cur.target) : null;
      if (cancelled || gen !== navGenRef.current) return;
      setTargetRect(el ? el.getBoundingClientRect() : null);
      setRun(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, confirmSkip, currentScreen, stepIndex, steps]);

  // Keep the spotlight/card aligned as the target moves (scroll/resize).
  useEffect(() => {
    if (!isOpen || confirmSkip || !onCurrentScreen || !step.target) return;
    const sel = `[data-tour="${step.target}"]`;
    const sync = () => {
      const el = document.querySelector(sel) as HTMLElement | null;
      setTargetRect(el ? el.getBoundingClientRect() : null);
    };
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [isOpen, confirmSkip, onCurrentScreen, step.target]);

  // Escape opens the skip confirmation rather than closing outright.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmSkip(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleEvent = useCallback((data: EventData) => {
    // If a target isn't mounted yet (lazy screen), pause and let the measuring
    // effect wait for it instead of Joyride silently skipping the step.
    if (data.type === EVENTS.TARGET_NOT_FOUND) {
      setRun(false);
    }
  }, []);

  const joyrideSteps = useMemo<Step[]>(
    () =>
      steps.map((def) => ({
        target: def.target ? `[data-tour="${def.target}"]` : 'body',
        content: '', // rendered by our own pinned card
        placement: def.target ? 'auto' : 'center',
        data: def,
      })),
    [steps],
  );

  if (typeof document === 'undefined' || !isOpen) return null;

  // Pin the card to whichever edge keeps the highlight visible: if the target
  // sits in the lower half of the screen, place the card at the top, else bottom.
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const pinToTop = !!targetRect && targetRect.top > viewportH * 0.5;

  // Resolve tokens to concrete colors Joyride can parse (see helpers above).
  // A lighter scrim keeps the real screen clearly visible behind the spotlight.
  const overlayColor = tokenToRgba('--color-i0', 0.45);
  const primaryColor = readTokenHex('--color-d60');

  return (
    <>
      <Joyride
        steps={joyrideSteps}
        run={spotlightReady}
        stepIndex={stepIndex}
        continuous
        scrollToFirstStep
        onEvent={handleEvent}
        tooltipComponent={HiddenTooltip}
        floatingOptions={{ hideArrow: true }}
        options={{
          zIndex: 220,
          overlayColor,
          ...(primaryColor ? { primaryColor } : {}),
          spotlightRadius: 20,
          // Keep the highlighted UI interactive; dismissal is handled by our
          // own controls, not stray overlay clicks or the Esc key.
          blockTargetInteraction: false,
          overlayClickAction: false,
          dismissKeyAction: false,
          skipBeacon: true,
          targetWaitTimeout: 4500,
        }}
      />

      {createPortal(
        <div
          className="pointer-events-none fixed inset-x-3 z-[230] font-body"
          style={
            pinToTop
              ? { top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }
              : { bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }
          }
        >
          <motion.div
            initial={{ y: pinToTop ? -24 : 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={SPRING_SOFT}
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-tour-title"
            className="pointer-events-auto mx-auto flex max-h-[calc(100dvh-96px)] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-line bg-wh shadow-toast"
          >
            <div className="flex items-center justify-between gap-2 px-3.5 pb-1 pt-3">
              <div className="flex min-w-0 items-center gap-2">
                <LogoBadge size={28} />
                <div className="min-w-0">
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d60">
                    {t('tour.badge')}
                  </p>
                  <p className="truncate font-body text-xs text-i2">
                    {t('tour.progress', {
                      current: String(stepIndex + 1),
                      total: String(steps.length),
                    })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmSkip(true)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('tour.skip')}
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-3 pt-1">
              <AnimatePresence mode="wait">
                {confirmSkip ? (
                  <motion.div
                    key="skip"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <h2 className="font-brand text-lg font-extrabold text-i0">{t('tour.skipTitle')}</h2>
                    <p className="mt-1 font-body text-sm leading-relaxed text-i2">{t('tour.skipBody')}</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-d30/40 bg-d5 px-2.5 py-1">
                      <span className="text-d60">{step.icon}</span>
                      <span className="font-body text-[11px] font-bold text-d70">
                        {spotlightReady
                          ? t('tour.nowOn', { screen: t(step.routeLabelKey) })
                          : t('tour.openingScreen')}
                      </span>
                    </div>

                    <h2
                      id="app-tour-title"
                      className="font-brand text-[18px] font-extrabold leading-tight text-i0"
                    >
                      {t(step.titleKey)}
                    </h2>
                    <p className="mt-1 font-body text-sm leading-relaxed text-i1">{t(step.bodyKey)}</p>

                    <div className="mt-2.5 rounded-[16px] border border-a30/35 bg-a10/50 px-3 py-2.5">
                      <p className="font-body text-[11px] font-bold uppercase tracking-wide text-a50">
                        {t('tour.doThis')}
                      </p>
                      <p className="mt-0.5 font-body text-sm font-semibold leading-snug text-i0">
                        {t(step.actionKey)}
                      </p>
                    </div>

                    <div className="mt-2.5 flex gap-1.5" role="tablist" aria-label={t('tour.badge')}>
                      {steps.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={index === stepIndex}
                          aria-label={t(item.titleKey)}
                          onClick={() => goToStep(index)}
                          className={cn(
                            'h-1.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                            index === stepIndex ? 'w-5 bg-d60' : 'w-1.5 bg-d10',
                          )}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-col gap-2 border-t border-line px-3.5 py-2.5">
              {confirmSkip ? (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    fullWidth
                    onClick={() => setConfirmSkip(false)}
                  >
                    {t('tour.skipKeep')}
                  </Button>
                  <Button type="button" variant="primary" size="md" fullWidth onClick={hideForever}>
                    {t('tour.skipConfirm')}
                  </Button>
                </div>
              ) : isLast ? (
                <>
                  <Button type="button" variant="primary" size="md" fullWidth onClick={hideForever}>
                    {t('tour.finish')}
                  </Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" fullWidth onClick={dismissForNow}>
                      {t('tour.remindLater')}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" fullWidth onClick={hideForever}>
                      {t('tour.hideForever')}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex gap-2">
                  {isFirst ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      onClick={() => setConfirmSkip(true)}
                    >
                      {t('tour.skip')}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      onClick={() => goToStep(stepIndex - 1)}
                    >
                      {t('tour.back')}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={() => goToStep(stepIndex + 1)}
                  >
                    {t('tour.nextScreen')}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default PostSignInTour;
