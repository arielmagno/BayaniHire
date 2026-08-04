/**
 * Subtle, dismissible reminder to enable biometric app lock.
 *
 * Shows only on a native device where biometrics are available, the lock isn't
 * already on, and the user hasn't dismissed it. Enabling confirms with a
 * biometric prompt (same flow as Settings). One-tap dismiss persists.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { Fingerprint, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { isBiometricAvailable, promptBiometricUnlock } from '../../lib/biometricLock';
import { useSettingsStore } from '../../store';
import { UI_TRANSITION } from '../../lib/motion';
import { useErrorToast, useSuccessToast } from './Toast';

export const BiometricNudge: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const biometricLockEnabled = useSettingsStore((s) => s.biometricLockEnabled);
  const setBiometricLockEnabled = useSettingsStore((s) => s.setBiometricLockEnabled);
  const dismissed = useSettingsStore((s) => s.biometricNudgeDismissed);
  const setDismissed = useSettingsStore((s) => s.setBiometricNudgeDismissed);

  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void isBiometricAvailable().then((ok) => {
      if (!cancelled) setAvailable(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const show = available && !biometricLockEnabled && !dismissed;

  const handleEnable = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await promptBiometricUnlock(t('settings.biometricConfirmReason'));
      if (!ok) {
        errorToast(t('settings.biometricFailed'), t('settings.biometricFailedDesc'));
        return;
      }
      setBiometricLockEnabled(true);
      successToast(t('settings.biometricOn'), t('settings.biometricOnDesc'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          initial={{ opacity: 0, y: -8, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -8, height: 0 }}
          transition={UI_TRANSITION}
          className={className}
        >
          <div className="flex items-start gap-3 rounded-2xl border border-d10 bg-d5/60 p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d10 text-d60">
              <Fingerprint className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-brand text-sm font-bold text-i0">
                {t('settings.biometricNudgeTitle')}
              </p>
              <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
                {t('settings.biometricNudgeDesc')}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleEnable()}
                  className="min-h-9 rounded-xl bg-d60 px-4 font-body text-sm font-bold text-wh active:scale-[0.98] transition-transform disabled:opacity-50"
                >
                  {t('settings.biometricNudgeEnable')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDismissed(true)}
                  className="min-h-9 rounded-xl px-3 font-body text-sm font-semibold text-i2 active:opacity-70 disabled:opacity-50"
                >
                  {t('settings.biometricNudgeDismiss')}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label={t('settings.biometricNudgeDismiss')}
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-i3 active:bg-d10"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default BiometricNudge;
