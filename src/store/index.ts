/**
 * Zustand Store for UI State Management
 *
 * Lightweight state management for v2 UI components
 * Context API remains for auth/core functionality
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../locales/translations';
import type { JobPosting, UserProfile } from '../types/matching';
import {
  saveJob,
  saveWorker,
  subscribeSavedItems,
  unsaveItem,
  type SavedItem,
} from '../lib/savedItemsAPI';

export type { Language };
export type { SavedItem };

// ============================================================
// Settings Store
// ============================================================

/** Legacy language prefs ('ceb', old 'appLanguage' localStorage key) map to Filipino. */
function normalizeLanguage(value: unknown): Language {
  return value === 'en' ? 'en' : 'tl';
}

function readLegacyLanguage(): Language | null {
  try {
    const legacy = localStorage.getItem('appLanguage');
    return legacy ? normalizeLanguage(legacy) : null;
  } catch {
    return null;
  }
}

interface SettingsState {
  // Language & Localization
  language: Language;
  setLanguage: (lang: Language) => void;

  // Accessibility
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;

  highContrast: boolean;
  setHighContrast: (value: boolean) => void;

  fontSize: 'normal' | 'large' | 'xlarge';
  setFontSize: (size: 'normal' | 'large' | 'xlarge') => void;

  // Preferences
  notificationsEnabled: boolean;
  setNotificationsEnabled: (value: boolean) => void;

  soundEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;

  /** Native biometric app lock (Capacitor only) */
  biometricLockEnabled: boolean;
  setBiometricLockEnabled: (value: boolean) => void;

  /** User dismissed the "enable biometric lock" reminder nudge. */
  biometricNudgeDismissed: boolean;
  setBiometricNudgeDismissed: (value: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Defaults (legacy 'appLanguage' preference wins on first load)
      language: readLegacyLanguage() ?? 'en',
      reduceMotion: false,
      highContrast: false,
      fontSize: 'normal',
      notificationsEnabled: true,
      soundEnabled: true,
      biometricLockEnabled: false,
      biometricNudgeDismissed: false,

      // Actions
      setLanguage: (language) => set({ language: normalizeLanguage(language) }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setHighContrast: (highContrast) => set({ highContrast }),
      setFontSize: (fontSize) => set({ fontSize }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setBiometricLockEnabled: (biometricLockEnabled) => set({ biometricLockEnabled }),
      setBiometricNudgeDismissed: (biometricNudgeDismissed) => set({ biometricNudgeDismissed }),
    }),
    {
      name: 'bayanihire-settings', // localStorage key
      version: 2,
      migrate: (persisted) => {
        const state = persisted as Partial<SettingsState>;
        return {
          ...state,
          language: normalizeLanguage(state.language),
          biometricLockEnabled: Boolean(state.biometricLockEnabled),
        } as SettingsState;
      },
    },
  ),
);

// ============================================================
// UI State Store (Non-Persisted)
// ============================================================

interface UIState {
  // Bottom Navigation
  activeTab: 'for-you' | 'komunidad' | 'matches' | 'profile';
  setActiveTab: (tab: 'for-you' | 'komunidad' | 'matches' | 'profile') => void;

  // Match Count Badge
  unreadMatchCount: number;
  setUnreadMatchCount: (count: number) => void;
  incrementUnreadMatchCount: () => void;
  decrementUnreadMatchCount: () => void;
  clearUnreadMatchCount: () => void;

  // Modals & Overlays
  showProfileModal: boolean;
  profileModalId: string | null;
  openProfileModal: (userId: string) => void;
  closeProfileModal: () => void;

  showMatchNotification: boolean;
  matchNotificationData: { id: string; name: string; photo: string } | null;
  triggerMatchNotification: (data: { id: string; name: string; photo: string }) => void;
  closeMatchNotification: () => void;

  // Loading States
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useUIStore = create<UIState>()((set) => ({
  // Defaults
  activeTab: 'for-you',
  unreadMatchCount: 0,
  showProfileModal: false,
  profileModalId: null,
  showMatchNotification: false,
  matchNotificationData: null,
  isLoading: false,

  // Actions
  setActiveTab: (activeTab) => set({ activeTab }),

  setUnreadMatchCount: (unreadMatchCount) => set({ unreadMatchCount }),
  incrementUnreadMatchCount: () =>
    set((state) => ({
      unreadMatchCount: state.unreadMatchCount + 1,
    })),
  decrementUnreadMatchCount: () =>
    set((state) => ({
      unreadMatchCount: Math.max(0, state.unreadMatchCount - 1),
    })),
  clearUnreadMatchCount: () => set({ unreadMatchCount: 0 }),

  openProfileModal: (profileModalId) =>
    set({
      showProfileModal: true,
      profileModalId,
    }),
  closeProfileModal: () =>
    set({
      showProfileModal: false,
      profileModalId: null,
    }),

  triggerMatchNotification: (matchNotificationData) =>
    set({
      showMatchNotification: true,
      matchNotificationData,
    }),
  closeMatchNotification: () =>
    set({
      showMatchNotification: false,
      matchNotificationData: null,
    }),

  setIsLoading: (isLoading) => set({ isLoading }),
}));

// ============================================================
// Card Stack Store
// ============================================================

interface CardStackState {
  // Card Management
  cards: string[]; // Array of profile IDs
  currentIndex: number;
  setCards: (cards: string[]) => void;
  removeTopCard: () => void;
  resetStack: () => void;

  // Daily Limit
  likesUsedToday: number;
  setLikesUsedToday: (count: number) => void;
  incrementLikesUsed: () => void;
  resetDailyLikes: () => void;

  // Last refresh date
  lastRefreshDate: string;
  setLastRefreshDate: (date: string) => void;
}

export const useCardStackStore = create<CardStackState>()(
  persist(
    (set) => ({
      // Defaults
      cards: [],
      currentIndex: 0,
      likesUsedToday: 0,
      lastRefreshDate: new Date().toDateString(),

      // Actions
      setCards: (cards) => set({ cards, currentIndex: 0 }),
      removeTopCard: () =>
        set((state) => ({
          currentIndex: state.currentIndex + 1,
        })),
      resetStack: () => set({ cards: [], currentIndex: 0 }),

      setLikesUsedToday: (likesUsedToday) => set({ likesUsedToday }),
      incrementLikesUsed: () =>
        set((state) => ({
          likesUsedToday: state.likesUsedToday + 1,
        })),
      resetDailyLikes: () => set({ likesUsedToday: 0 }),

      setLastRefreshDate: (lastRefreshDate) => set({ lastRefreshDate }),
    }),
    {
      name: 'bayanihire-cardstack',
    },
  ),
);

// ============================================================
// Helper Hooks
// ============================================================

/**
 * Check if daily like limit is reached
 */
export function useDailyLimitReached(dailyLimit: number): boolean {
  const likesUsed = useCardStackStore((state) => state.likesUsedToday);
  return dailyLimit !== Infinity && likesUsed >= dailyLimit;
}

/**
 * Get remaining likes for today
 */
export function useRemainingLikes(dailyLimit: number): number {
  const likesUsed = useCardStackStore((state) => state.likesUsedToday);
  if (dailyLimit === Infinity) return Infinity;
  return Math.max(0, dailyLimit - likesUsed);
}

// ============================================================
// Saved Items Store ("Interests") — Firestore-synced (Non-Persisted)
// ============================================================

interface SavedItemsState {
  /** All saved items, newest first (mirrors Firestore). */
  items: SavedItem[];
  /** Fast membership sets for heart/bookmark toggles. */
  jobIds: Set<string>;
  workerIds: Set<string>;
  /** True once the initial snapshot has arrived. */
  loaded: boolean;

  /** Owner uid the current subscription belongs to. */
  _uid: string | null;
  _unsub: (() => void) | null;

  /** Begin (or switch) the Firestore subscription for a signed-in user. */
  start: (uid: string | null) => void;
  /** Tear down the subscription and reset (on sign-out). */
  stop: () => void;

  /** Toggle save state. Resolves to the NEW saved state (true = now saved). */
  toggleJob: (job: JobPosting) => Promise<boolean>;
  toggleWorker: (worker: UserProfile) => Promise<boolean>;
  /** Remove by reference — used from the Saved screen where only a snapshot exists. */
  remove: (type: SavedItem['type'], refId: string) => Promise<void>;
}

function deriveIdSets(items: SavedItem[]): {
  jobIds: Set<string>;
  workerIds: Set<string>;
} {
  const jobIds = new Set<string>();
  const workerIds = new Set<string>();
  for (const item of items) {
    if (item.type === 'job') jobIds.add(item.refId);
    else workerIds.add(item.refId);
  }
  return { jobIds, workerIds };
}

export const useSavedStore = create<SavedItemsState>()((set, get) => ({
  items: [],
  jobIds: new Set(),
  workerIds: new Set(),
  loaded: false,
  _uid: null,
  _unsub: null,

  start: (uid) => {
    const state = get();
    if (state._uid === uid && state._unsub) return; // already subscribed
    state._unsub?.();

    if (!uid || uid === 'guest') {
      set({ _uid: null, _unsub: null, items: [], jobIds: new Set(), workerIds: new Set(), loaded: true });
      return;
    }

    const unsub = subscribeSavedItems(uid, (items) => {
      set({ items, ...deriveIdSets(items), loaded: true });
    });
    set({ _uid: uid, _unsub: unsub, loaded: false });
  },

  stop: () => {
    get()._unsub?.();
    set({ _uid: null, _unsub: null, items: [], jobIds: new Set(), workerIds: new Set(), loaded: false });
  },

  toggleJob: async (job) => {
    const { _uid, jobIds, items } = get();
    if (!_uid) return false;
    const isSaved = jobIds.has(job.id);
    // Optimistic UI: flip local sets immediately, then reconcile via write + listener.
    if (isSaved) {
      const nextIds = new Set(jobIds);
      nextIds.delete(job.id);
      set({
        jobIds: nextIds,
        items: items.filter((it) => !(it.type === 'job' && it.refId === job.id)),
      });
      try {
        await unsaveItem(_uid, 'job', job.id);
      } catch (err) {
        set({ jobIds, items });
        throw err;
      }
      return false;
    }
    const nextIds = new Set(jobIds);
    nextIds.add(job.id);
    set({ jobIds: nextIds });
    try {
      await saveJob(_uid, job);
    } catch (err) {
      set({ jobIds, items });
      throw err;
    }
    return true;
  },

  toggleWorker: async (worker) => {
    const { _uid, workerIds, items } = get();
    if (!_uid) return false;
    const isSaved = workerIds.has(worker.id);
    if (isSaved) {
      const nextIds = new Set(workerIds);
      nextIds.delete(worker.id);
      set({
        workerIds: nextIds,
        items: items.filter((it) => !(it.type === 'worker' && it.refId === worker.id)),
      });
      try {
        await unsaveItem(_uid, 'worker', worker.id);
      } catch (err) {
        set({ workerIds, items });
        throw err;
      }
      return false;
    }
    const nextIds = new Set(workerIds);
    nextIds.add(worker.id);
    set({ workerIds: nextIds });
    try {
      await saveWorker(_uid, worker);
    } catch (err) {
      set({ workerIds, items });
      throw err;
    }
    return true;
  },

  remove: async (type, refId) => {
    const { _uid } = get();
    if (!_uid) return;
    await unsaveItem(_uid, type, refId);
  },
}));

/** Reactive helper: is this job currently saved? */
export function useIsJobSaved(jobId: string | undefined): boolean {
  return useSavedStore((s) => (jobId ? s.jobIds.has(jobId) : false));
}

/** Reactive helper: is this worker currently saved? */
export function useIsWorkerSaved(workerId: string | undefined): boolean {
  return useSavedStore((s) => (workerId ? s.workerIds.has(workerId) : false));
}
