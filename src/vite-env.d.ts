/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_USE_FIREBASE_EMULATOR: string;
  readonly VITE_MATCH_SIMULATION: string;
  readonly VITE_TEST_MODE_ENABLED: string;
  readonly VITE_TEST_USER_IDS: string;
  readonly VITE_TEST_PROFILE_IDS: string;
  readonly VITE_DEMO_MODE: string;
  readonly VITE_CAPACITOR: string;
  readonly VITE_PAYMONGO_PUBLIC_KEY: string;
  readonly DEV: boolean;
  // Add other env variables as needed
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
