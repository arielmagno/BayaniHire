import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';

import 'leaflet/dist/leaflet.css';
import './index.css';

import { ErrorBoundary } from './components/ErrorBoundary';
import { BiometricLockGate } from './components/ui/BiometricLockGate';
import { NativePermissionGate } from './components/ui/NativePermissionGate';
import { ToastProvider } from './components/ui';
import { TranslationProvider } from './context/TranslationContext';
import { firebaseBootstrap } from './lib/firebase';

/**
 * PWA service workers are web-only. In Capacitor they often keep serving a
 * cached old bundle after APK updates — so unregister on native, register on web.
 */
async function setupServiceWorker(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    if (!('serviceWorker' in navigator)) return;
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      // Non-fatal: app can still boot from packaged assets.
    }
    return;
  }

  if (import.meta.env.PROD && import.meta.env.VITE_CAPACITOR !== 'true') {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  }
}

/**
 * Keep the WebView below the system status bar so UI never covers time/battery.
 * Also sets a CSS fallback inset for platforms that still report 0 safe-area.
 */
async function setupNativeChrome(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add('capacitor-native');
  document.documentElement.style.setProperty('--app-safe-top', '28px');
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: true });
    const statusBarColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-d90')
      .trim();
    if (statusBarColor) {
      await StatusBar.setBackgroundColor({ color: statusBarColor });
    }
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.show();
  } catch {
    // Plugin may be unavailable in some web previews — CSS fallback still applies.
  }
}

/**
 * Android WebView restores the last URL across `adb install -r` when app data
 * survives. That commonly leaves `/discover` (old map Home) as the boot path,
 * so the new HomeDashboard never appears. Reset to `/` unless this looks like
 * an intentional deep link.
 */
function resetNativeBootPath(): void {
  if (!Capacitor.isNativePlatform() || typeof window === 'undefined') return;
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const keepDeepLink =
    /^\/(messages|jobs|profiles|book|work|settings|invitations|pricing|swipe)(\/|$)/.test(path);
  if (keepDeepLink) return;
  if (path !== '/') {
    window.history.replaceState(null, '', '/');
  }
}

const crashFallback = (
  <div
    data-presence="trust"
    className="min-h-dvh flex flex-col items-center justify-center gap-3 p-6 text-center font-body bg-d5"
  >
    <img
      src="/brand/hirehero-mark.svg"
      width="48"
      height="48"
      alt="HireHero"
      className="mb-2"
    />
    <h1 className="font-brand text-xl font-bold text-i0">May nangyaring problema</h1>
    <p className="text-i2">Something went wrong. Please reload the app.</p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="min-h-12 rounded-xl border-2 border-a50 bg-a50 px-6 font-semibold text-wh shadow-sm transition-colors hover:border-a60 hover:bg-a60 active:scale-[0.98]"
    >
      Reload / I-reload
    </button>
  </div>
);

void firebaseBootstrap.then(async () => {
  await setupServiceWorker();
  await setupNativeChrome();
  resetNativeBootPath();
  const { default: App } = await import('./App.tsx');
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary fallback={crashFallback}>
      <TranslationProvider>
        <ToastProvider>
          <BiometricLockGate>
            <NativePermissionGate />
            <App />
          </BiometricLockGate>
        </ToastProvider>
      </TranslationProvider>
    </ErrorBoundary>,
  );
});
