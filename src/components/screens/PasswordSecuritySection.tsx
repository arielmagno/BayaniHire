import { Fingerprint, KeyRound, Loader2 } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import {
  addPasswordToAccount,
  changeAccountPassword,
  mapPasswordError,
  userHasGoogleProvider,
  userHasPasswordProvider,
} from '../../lib/authPassword';
import { isBiometricAvailable, promptBiometricUnlock } from '../../lib/biometricLock';
import { useSettingsStore } from '../../store';
import { useErrorToast, useSuccessToast } from '../ui';
import { Button } from '../ui/Button';
import { ToggleSwitch } from '../ui/ToggleSwitch';

/**
 * Settings block: change/add password + native biometric lock toggle.
 */
export const PasswordSecuritySection: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const biometricLockEnabled = useSettingsStore((s) => s.biometricLockEnabled);
  const setBiometricLockEnabled = useSettingsStore((s) => s.setBiometricLockEnabled);

  const hasPassword = useMemo(() => userHasPasswordProvider(user), [user]);
  const hasGoogle = useMemo(() => userHasGoogleProvider(user), [user]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void isBiometricAvailable().then((ok) => {
      if (!cancelled) setBiometricReady(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSavePassword = async () => {
    if (!user) return;
    if (newPassword !== confirmPassword) {
      errorToast(t('settings.passwordMismatch'), t('settings.passwordMismatchDesc'));
      return;
    }
    if (newPassword.length < 8) {
      errorToast(t('settings.passwordWeak'), t('settings.passwordWeakDesc'));
      return;
    }

    setSaving(true);
    try {
      if (hasPassword) {
        await changeAccountPassword({
          user,
          currentPassword,
          newPassword,
        });
        successToast(t('settings.passwordChanged'), t('settings.passwordChangedDesc'));
      } else {
        await addPasswordToAccount({ user, newPassword });
        successToast(t('settings.passwordAdded'), t('settings.passwordAddedDesc'));
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      errorToast(t('settings.passwordFailed'), mapPasswordError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBiometric = async (next: boolean) => {
    if (!next) {
      setBiometricLockEnabled(false);
      successToast(t('settings.biometricOff'), t('settings.biometricOffDesc'));
      return;
    }
    if (!biometricReady) {
      errorToast(t('settings.biometricUnavailable'), t('settings.biometricUnavailableDesc'));
      return;
    }
    const ok = await promptBiometricUnlock(t('settings.biometricConfirmReason'));
    if (!ok) {
      errorToast(t('settings.biometricFailed'), t('settings.biometricFailedDesc'));
      return;
    }
    setBiometricLockEnabled(true);
    successToast(t('settings.biometricOn'), t('settings.biometricOnDesc'));
  };

  if (!user || user.isAnonymous) return null;

  return (
    <div className="space-y-3">
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <div className="mb-3 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
            <KeyRound className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-bold text-i0">
              {hasPassword ? t('settings.changePassword') : t('settings.addPassword')}
            </p>
            <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
              {hasPassword
                ? t('settings.changePasswordDesc')
                : hasGoogle
                  ? t('settings.addPasswordGoogleDesc')
                  : t('settings.addPasswordDesc')}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {hasPassword && (
            <label className="block">
              <span className="mb-1 block font-body text-xs font-semibold text-i2">
                {t('settings.currentPassword')}
              </span>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 font-body text-base text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block font-body text-xs font-semibold text-i2">
              {t('settings.newPassword')}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 font-body text-base text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-body text-xs font-semibold text-i2">
              {t('settings.confirmPassword')}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 font-body text-base text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </label>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth
            disabled={saving || !newPassword || !confirmPassword || (hasPassword && !currentPassword)}
            onClick={() => void handleSavePassword()}
          >
            {saving ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {t('common.loading')}
              </span>
            ) : hasPassword ? (
              t('settings.savePassword')
            ) : (
              t('settings.addPasswordCta')
            )}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
            <Fingerprint className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-body font-semibold text-i0">{t('settings.biometricLock')}</p>
            <p className="font-body text-xs text-i2">
              {biometricReady
                ? t('settings.biometricLockDesc')
                : t('settings.biometricLockWebDesc')}
            </p>
          </div>
        </div>
        <ToggleSwitch
          checked={biometricLockEnabled}
          onChange={(v) => void handleToggleBiometric(v)}
          label={t('settings.biometricLock')}
          disabled={!biometricReady && !biometricLockEnabled}
        />
      </div>
    </div>
  );
};

export default PasswordSecuritySection;
