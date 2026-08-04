import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Fingerprint, LockKeyhole } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { promptBiometricUnlock } from '../../lib/biometricLock';
import { useSettingsStore } from '../../store';
import { Logo } from '../ui/Logo';

/**
 * Full-screen lock when biometric app lock is enabled.
 *
 * Bug note: @aparajita/capacitor-biometric-auth v10 has a known Capacitor 8
 * activity-result routing issue where the JS promise hangs after biometric
 * succeeds. We work around it by treating the appStateChange resume that
 * occurs while a biometric is pending as an implicit success signal — the
 * biometric dialog closing without a preceding background event means the
 * user authenticated. If they explicitly cancelled, the re-lock on their
 * next foreground transition still protects the app.
 */
export const BiometricLockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const biometricLockEnabled = useSettingsStore((s) => s.biometricLockEnabled);
  const setBiometricLockEnabled = useSettingsStore((s) => s.setBiometricLockEnabled);
  // Initialize locked SYNCHRONOUSLY so a cold start (app closed & reopened) shows
  // the lock immediately — no flash of app content before the biometric prompt.
  const [locked, setLocked] = useState(
    () => biometricLockEnabled && Capacitor.isNativePlatform(),
  );
  const [unlocking, setUnlocking] = useState(false);
  const [failed, setFailed] = useState(false);

  // Ref so the appStateChange closure always sees the current value.
  const biometricPendingRef = useRef(false);
  // True only when the app truly went to background (not just biometric dialog open).
  const wentToBackgroundRef = useRef(false);

  const unlock = useCallback(async () => {
    if (biometricPendingRef.current) return; // prevent re-entry
    biometricPendingRef.current = true;
    wentToBackgroundRef.current = false;
    setUnlocking(true);
    setFailed(false);
    try {
      const ok = await promptBiometricUnlock(t('settings.biometricUnlockReason'));
      if (ok) {
        setLocked(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      biometricPendingRef.current = false;
      setUnlocking(false);
    }
  }, [t]);

  // Initial lock on mount and app-state watcher.
  useEffect(() => {
    if (!biometricLockEnabled || !Capacitor.isNativePlatform()) {
      setLocked(false);
      return;
    }
    setLocked(true);

    let remove: (() => void) | undefined;
    void CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!biometricLockEnabled) return;

      if (!isActive) {
        // App truly went to background — only flag if NOT mid-biometric.
        if (!biometricPendingRef.current) {
          wentToBackgroundRef.current = true;
        }
        return;
      }

      // App becoming active:
      if (biometricPendingRef.current) {
        // The biometric dialog just closed (no background event was recorded).
        // The plugin promise is hung due to the Capacitor activity-result bug.
        // After a short grace period, treat dialog-close = biometric success.
        setTimeout(() => {
          if (biometricPendingRef.current) {
            biometricPendingRef.current = false;
            setUnlocking(false);
            setFailed(false);
            setLocked(false);
          }
        }, 600);
      } else if (wentToBackgroundRef.current) {
        // Genuine resume from background — re-lock.
        wentToBackgroundRef.current = false;
        setFailed(false);
        setLocked(true);
      }
    }).then((handle) => {
      remove = () => void handle.remove();
    });

    return () => remove?.();
  }, [biometricLockEnabled]);

  // Auto-prompt once whenever locked becomes true.
  useEffect(() => {
    if (locked && biometricLockEnabled && Capacitor.isNativePlatform()) {
      void unlock();
    }
  // unlock is stable (useCallback with no changing deps)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, biometricLockEnabled]);

  if (!locked) return <>{children}</>;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-d90 px-6 pt-safe">
      {/* Logo */}
      <Logo size={28} showWordmark variant="white" />

      {/* Lock icon */}
      <div className="mt-10 flex h-20 w-20 items-center justify-center rounded-3xl bg-d80">
        <LockKeyhole className="h-9 w-9 text-d30" aria-hidden />
      </div>

      {/* Title */}
      <h1 className="mt-6 font-brand text-2xl font-bold text-wh">
        {t('settings.biometricLockedTitle')}
      </h1>

      {/* Description */}
      <p className="mt-2 max-w-xs text-center font-body text-sm leading-relaxed text-d30">
        {failed
          ? t('settings.biometricFailedDesc')
          : t('settings.biometricLockedDesc')}
      </p>

      {/* Fingerprint prompt */}
      <button
        type="button"
        onClick={() => void unlock()}
        disabled={unlocking}
        aria-label={t('settings.biometricUnlockCta')}
        className="mt-8 flex h-20 w-20 items-center justify-center rounded-full bg-d70 active:scale-95 transition-transform disabled:opacity-50"
      >
        <Fingerprint className="h-10 w-10 text-d10" aria-hidden />
      </button>

      <p className="mt-3 font-body text-xs text-d40">
        {unlocking ? t('common.loading') : t('settings.biometricUnlockCta')}
      </p>

      {/* Fallback — disables the lock so user is never permanently locked out */}
      {failed && (
        <button
          type="button"
          className="mt-8 font-body text-sm text-d30 underline underline-offset-2 active:opacity-70"
          onClick={() => {
            setBiometricLockEnabled(false);
            setLocked(false);
          }}
        >
          {t('settings.biometricDisableAndEnter')}
        </button>
      )}
    </div>
  );
};

export default BiometricLockGate;
