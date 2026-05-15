/**
 * Guest Mode Management
 * Tracks guest browsing limits and triggers conversion prompts
 */

export interface GuestState {
  isGuest: boolean;
  profilesViewed: number; // Max 10 swipes
  firstVisit: string; // ISO date
  conversionPromptShown: number; // Count of prompts shown
  lastPromptAt?: string; // ISO date of last prompt
}

const GUEST_STORAGE_KEY = 'bayani_guest_state';
const MAX_GUEST_SWIPES = 10;

/**
 * Initialize or retrieve guest state from localStorage
 */
export function getGuestState(): GuestState {
  try {
    const stored = localStorage.getItem(GUEST_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to parse guest state:', error);
  }

  // Default guest state
  const defaultState: GuestState = {
    isGuest: true,
    profilesViewed: 0,
    firstVisit: new Date().toISOString(),
    conversionPromptShown: 0,
  };

  saveGuestState(defaultState);
  return defaultState;
}

/**
 * Save guest state to localStorage
 */
export function saveGuestState(state: GuestState): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save guest state:', error);
  }
}

/**
 * Increment profile views count
 * Returns true if limit reached
 */
export function incrementProfileView(): boolean {
  const state = getGuestState();
  state.profilesViewed += 1;
  saveGuestState(state);
  
  return state.profilesViewed >= MAX_GUEST_SWIPES;
}

/**
 * Check if guest has reached swipe limit
 */
export function hasReachedSwipeLimit(): boolean {
  const state = getGuestState();
  return state.profilesViewed >= MAX_GUEST_SWIPES;
}

/**
 * Get remaining swipes for guest
 */
export function getRemainingSwipes(): number {
  const state = getGuestState();
  return Math.max(0, MAX_GUEST_SWIPES - state.profilesViewed);
}

/**
 * Record that conversion prompt was shown
 */
export function recordPromptShown(): void {
  const state = getGuestState();
  state.conversionPromptShown += 1;
  state.lastPromptAt = new Date().toISOString();
  saveGuestState(state);
}

/**
 * Clear guest state (call after successful signup)
 */
export function clearGuestState(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear guest state:', error);
  }
}

/**
 * Check if user is in guest mode
 */
export function isGuestMode(): boolean {
  const state = getGuestState();
  return state.isGuest;
}

/**
 * Set guest mode (for testing or explicit guest browsing)
 */
export function setGuestMode(isGuest: boolean): void {
  const state = getGuestState();
  state.isGuest = isGuest;
  saveGuestState(state);
}
