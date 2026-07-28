/**
 * Native (Capacitor) runtime permissions for HireHero Android/iOS.
 * Web builds no-op and fall through to browser APIs.
 */

import { Capacitor } from '@capacitor/core';

export type NativePermissionKind = 'location' | 'camera' | 'microphone' | 'notifications';

export type PermissionResult = 'granted' | 'denied' | 'prompt' | 'unavailable';

const PROMPT_STORAGE_KEY = 'hirehero.nativePermissions.prompted.v1';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function hasPromptedNativePermissions(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(PROMPT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markNativePermissionsPrompted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROMPT_STORAGE_KEY, '1');
  } catch {
    // Non-fatal (private mode / storage blocked).
  }
}

function normalizeStatus(status: string | undefined): PermissionResult {
  if (status === 'granted' || status === 'limited') return 'granted';
  if (status === 'denied') return 'denied';
  if (status === 'prompt' || status === 'prompt-with-rationale') return 'prompt';
  return 'unavailable';
}

/** Request location (fine) so map, check-in, and nearby discovery work. */
export async function ensureLocationPermission(): Promise<PermissionResult> {
  if (!isNativeApp()) return 'granted';
  try {
    const { Geolocation } = await import('@capacitor/geolocation');
    const current = await Geolocation.checkPermissions();
    if (
      normalizeStatus(current.location) === 'granted' ||
      normalizeStatus(current.coarseLocation) === 'granted'
    ) {
      return 'granted';
    }
    const next = await Geolocation.requestPermissions({
      permissions: ['location', 'coarseLocation'],
    });
    if (
      normalizeStatus(next.location) === 'granted' ||
      normalizeStatus(next.coarseLocation) === 'granted'
    ) {
      return 'granted';
    }
    return normalizeStatus(next.location);
  } catch (err) {
    console.warn('Location permission request failed:', err);
    return 'unavailable';
  }
}

/** Request camera for gov-ID capture and photo flows. */
export async function ensureCameraPermission(): Promise<PermissionResult> {
  if (!isNativeApp()) return 'granted';
  try {
    const { Camera } = await import('@capacitor/camera');
    const current = await Camera.checkPermissions();
    const camera = normalizeStatus(current.camera);
    if (camera === 'granted') return 'granted';
    const next = await Camera.requestPermissions({ permissions: ['camera', 'photos'] });
    return normalizeStatus(next.camera);
  } catch (err) {
    console.warn('Camera permission request failed:', err);
    return 'unavailable';
  }
}

/**
 * Microphone — Web Speech / dictation. Capacitor has no dedicated mic plugin;
 * request via Permissions API when the WebView supports it.
 */
export async function ensureMicrophonePermission(): Promise<PermissionResult> {
  if (!isNativeApp()) return 'granted';
  try {
    const perms = navigator.permissions;
    if (perms && typeof perms.query === 'function') {
      const status = await perms.query({ name: 'microphone' as PermissionName });
      if (status.state === 'granted') return 'granted';
      if (status.state === 'denied') return 'denied';
    }
    // Trigger a short getUserMedia probe so Android shows the system dialog.
    if (!navigator.mediaDevices?.getUserMedia) return 'unavailable';
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch (err) {
    console.warn('Microphone permission request failed:', err);
    return 'denied';
  }
}

/** Android 13+ notification permission for push / local alerts. */
export async function ensureNotificationsPermission(): Promise<PermissionResult> {
  if (!isNativeApp()) return 'granted';
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    const current = await PushNotifications.checkPermissions();
    const receive = normalizeStatus(current.receive);
    if (receive === 'granted') return 'granted';
    const next = await PushNotifications.requestPermissions();
    return normalizeStatus(next.receive);
  } catch (err) {
    console.warn('Notifications permission request failed:', err);
    return 'unavailable';
  }
}

/**
 * Request the core permissions HireHero needs on device.
 * Safe to call multiple times — already-granted checks short-circuit.
 */
export async function requestCoreNativePermissions(): Promise<
  Record<NativePermissionKind, PermissionResult>
> {
  if (!isNativeApp()) {
    return {
      location: 'granted',
      camera: 'granted',
      microphone: 'granted',
      notifications: 'granted',
    };
  }

  const [location, camera, microphone, notifications] = await Promise.all([
    ensureLocationPermission(),
    ensureCameraPermission(),
    ensureMicrophonePermission(),
    ensureNotificationsPermission(),
  ]);

  markNativePermissionsPrompted();
  return { location, camera, microphone, notifications };
}

/**
 * High-accuracy device position after ensuring location permission.
 * Falls back to browser geolocation on web.
 */
export async function getDevicePosition(options?: {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}): Promise<{ lat: number; lng: number } | null> {
  const enableHighAccuracy = options?.enableHighAccuracy ?? false;
  const timeout = options?.timeout ?? 12_000;
  const maximumAge = options?.maximumAge ?? 300_000;

  if (isNativeApp()) {
    const status = await ensureLocationPermission();
    if (status !== 'granted') return null;
    try {
      const { Geolocation } = await import('@capacitor/geolocation');
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy,
        timeout,
        maximumAge,
      });
      return { lat: pos.coords.latitude, lng: pos.coords.longitude };
    } catch (err) {
      console.warn('Native geolocation failed:', err);
      return null;
    }
  }

  if (!navigator.geolocation) return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => resolve(null),
      { enableHighAccuracy, timeout, maximumAge },
    );
  });
}
