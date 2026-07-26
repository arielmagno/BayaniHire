import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';

import 'leaflet/dist/leaflet.css';
import './index.css';

import { ErrorBoundary } from './components/ErrorBoundary';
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
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#08574D' });
    await StatusBar.setStyle({ style: Style.Dark });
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
    style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: 24,
      textAlign: 'center',
      fontFamily: 'system-ui, sans-serif',
    }}
  >
    <h1 style={{ fontSize: 20, fontWeight: 700 }}>May nangyaring problema</h1>
    <p style={{ color: '#666' }}>Something went wrong. Please reload the app.</p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      style={{
        padding: '12px 24px',
        borderRadius: 12,
        border: 'none',
        background: '#12A898',
        color: '#fff',
        fontWeight: 700,
        cursor: 'pointer',
      }}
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
          <App />
        </ToastProvider>
      </TranslationProvider>
    </ErrorBoundary>,
  );
});
