/** Single source for in-app version display (keep in sync with android/app/build.gradle). */
export const APP_VERSION = (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() || '1.0.9';
export const APP_VERSION_CODE = Number(import.meta.env.VITE_APP_VERSION_CODE) || 10;
