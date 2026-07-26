import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // NOTE: appId intentionally left unchanged during the HireHero rebrand.
  // It's the Android/iOS bundle identifier tied to your Firebase config,
  // signing certs, and store listings — changing it is a deliberate,
  // hard-to-reverse decision, not a cosmetic rename. See rebrand summary.
  appId: 'com.bayanihire.app',
  appName: 'HireHero',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      // WebView must NOT draw under the system status bar (time/battery).
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#042E29',
    },
  },
};

export default config;
