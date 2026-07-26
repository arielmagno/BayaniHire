import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const forCapacitor =
  process.env.CAPACITOR === '1' || process.env.CAPACITOR === 'true';

export default defineConfig(({mode}) => {
  const plugins = [react(), tailwindcss()];

  // PWA service workers break Capacitor: WebView keeps serving cached old UI.
  if (!forCapacitor) {
    plugins.push(
      VitePWA({
        registerType: 'autoUpdate',
        // Register from main.tsx only on web. Auto-injecting registerSW.js
        // into Capacitor APKs causes WebView to keep serving a cached old UI.
        injectRegister: false,
        includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
        manifest: {
          name: 'HireHero - Find Local Workers',
          short_name: 'HireHero',
          description: 'Swipe to find trusted skilled workers near you',
          theme_color: '#16A696',
          background_color: '#FFFFFF',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png'
            },
            {
              // Play Store / Android adaptive icons crop to a mask; this
              // variant has a full-bleed background with the mark in the
              // safe zone so nothing gets clipped.
              src: 'pwa-512x512-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        workbox: {
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/firebasestorage\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'firebase-images',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 7
                }
              }
            }
          ]
        }
      }),
    );
  }

  return {
    plugins,
    // Strip debug logging from production bundles (keeps warn/error for diagnostics)
    esbuild:
      mode === 'production'
        ? {
            pure: ['console.log', 'console.debug', 'console.info', 'console.trace'],
            drop: ['debugger'],
          }
        : undefined,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // Split heavyweight vendors into cacheable chunks. Without this the
      // main bundle was ~950 kB; vendor code changes far less often than app
      // code, so long-lived chunk caching cuts repeat-visit payloads sharply.
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-firebase': [
              'firebase/app',
              'firebase/auth',
              'firebase/firestore',
              'firebase/storage',
            ],
            'vendor-motion': ['framer-motion'],
            'vendor-maps': ['leaflet', 'react-leaflet', 'pigeon-maps'],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
