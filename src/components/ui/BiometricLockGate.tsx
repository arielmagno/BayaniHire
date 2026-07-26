import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Fingerprint } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { promptBiometricUnlock } from '../../lib/biometricLock';
import { useSettingsStore } from '../../store';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';

/**
 * Full-screen lock when biometric app lock is enabled (native resume).
 */
export const BiometricLockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const biometricLockEnabled = useSettingsStore((s) => s.biometricLockEnabled);
  const [locked, setLocked] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    if (!biometricLockEnabled || !Capacitor.isNativePlatform()) {
      setLocked(false);
      return;
    }

    // Lock on cold start when enabled
    setLocked(true);

    let remove: (() => void) | undefined;
    void CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive && biometricLockEnabled) {
        setLocked(true);
      }
    }).then((handle) => {
      remove = () => {
        void handle.remove();
      };
    });

    return () => {
      remove?.();
    };
  }, [biometricLockEnabled]);

  const unlock = async () => {
    setUnlocking(true);
    try {
      const ok = await promptBiometricUnlock(t('settings.biometricUnlockReason'));
      if (ok) setLocked(false);
    } finally {
      setUnlocking(false);
    }
  };

  useEffect(() => {
    if (locked && biometricLockEnabled && Capacitor.isNativePlatform()) {
      void unlock();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-prompt once when locked
  }, [locked, biometricLockEnabled]);

  if (!locked) return <>{children}</>;

  return (
    <div
      data-presence="trust"
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-d70 px-6 text-wh"
    >
      <Logo size={28} showWordmark variant="white" />
      <span className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-wh/15">
        <Fingerprint className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="mt-4 font-brand text-xl font-bold">{t('settings.biometricLockedTitle')}</h1>
      <p className="mt-2 max-w-xs text-center font-body text-sm text-d10">
        {t('settings.biometricLockedDesc')}
      </p>
      <Button
        type="button"
        variant="primary"
        className="mt-6 min-w-[200px]"
        disabled={unlocking}
        onClick={() => void unlock()}
      >
        {unlocking ? t('common.loading') : t('settings.biometricUnlockCta')}
      </Button>
    </div>
  );
};

export default BiometricLockGate;
