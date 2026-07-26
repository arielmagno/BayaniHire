/**
 * Native app lock via device biometrics (Capacitor).
 * Web: plugin simulates; we only enforce lock when Capacitor native platform.
 */

import { Capacitor } from '@capacitor/core';
import { BiometricAuth, BiometryError } from '@aparajita/capacitor-biometric-auth';

export async function isBiometricAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const result = await BiometricAuth.checkBiometry();
    return Boolean(result.isAvailable);
  } catch {
    return false;
  }
}

export async function promptBiometricUnlock(reason: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    // Web: do not hard-lock the PWA (native-only product decision).
    return true;
  }
  try {
    await BiometricAuth.authenticate({
      reason,
      cancelTitle: 'Cancel',
      allowDeviceCredential: true,
      iosFallbackTitle: 'Use Passcode',
      androidTitle: 'Unlock HireHero',
      androidSubtitle: reason,
    });
    return true;
  } catch (err) {
    if (err instanceof BiometryError) {
      console.warn('biometric unlock failed', err.code, err.message);
    }
    return false;
  }
}
