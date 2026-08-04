/**
 * Zustand Store for UI State Management
 *
 * Lightweight state management for v2 UI components
 * Context API remains for auth/core functionality
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../locales/translations';

export type { Language };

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
