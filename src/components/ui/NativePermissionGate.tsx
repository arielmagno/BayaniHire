/**
 * One-time Android/iOS permission rationale sheet.
 * Explains why HireHero needs location, camera, mic, and notifications,
 * then triggers the OS permission dialogs.
 */

import { Capacitor } from '@capacitor/core';
import { Bell, Camera, MapPin, Mic } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../../context/TranslationContext';
import type { TranslationKey } from '../../locales/translations';
import {
  hasPromptedNativePermissions,
  isNativeApp,
  requestCoreNativePermissions,
} from '../../lib/nativePermissions';
import { Button } from './Button';
import { Logo } from './Logo';

const REASONS: Array<{
  id: 'location' | 'camera' | 'microphone' | 'notifications';
  Icon: typeof MapPin;
  titleKey: TranslationKey;
  descKey: TranslationKey;
}> = [
  {
    id: 'location',
    Icon: MapPin,
    titleKey: 'permissions.locationTitle',
    descKey: 'permissions.locationDesc',
  },
  {
    id: 'camera',
    Icon: Camera,
    titleKey: 'permissions.cameraTitle',
    descKey: 'permissions.cameraDesc',
  },
  {
    id: 'microphone',
    Icon: Mic,
    titleKey: 'permissions.microphoneTitle',
    descKey: 'permissions.microphoneDesc',
  },
  {
    id: 'notifications',
    Icon: Bell,
    titleKey: 'permissions.notificationsTitle',
    descKey: 'permissions.notificationsDesc',
  },
];

export const NativePermissionGate: React.FC = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isNativeApp()) return;
    if (hasPromptedNativePermissions()) return;
    // Let the first screen paint before the sheet.
    const timer = window.setTimeout(() => setOpen(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open || typeof document === 'undefined') return null;

  const finish = async (request: boolean) => {
    setBusy(true);
    try {
      if (request) {
        await requestCoreNativePermissions();
      } else {
        const { markNativePermissionsPrompted } = await import('../../lib/nativePermissions');
        markNativePermissionsPrompted();
      }
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  return createPortal(
    <div
      data-presence="focused"
      className="fixed inset-0 z-[240] flex items-end justify-center bg-i0/55 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="native-perm-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-line bg-wh shadow-xl sm:rounded-[28px]">
        <div className="shrink-0 border-b border-line bg-d70 px-5 pb-5 pt-6 text-wh">
          <Logo size={18} showWordmark variant="white" />
          <h2
            id="native-perm-title"
            className="mt-4 font-brand text-xl font-extrabold tracking-tight"
          >
            {t('permissions.title')}
          </h2>
          <p className="mt-1.5 font-body text-sm leading-snug text-d10">
            {t('permissions.subtitle')}
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {REASONS.map(({ id, Icon, titleKey, descKey }) => (
            <div
              key={id}
              className="flex items-start gap-3 rounded-[20px] border border-line bg-bg px-3.5 py-3"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-d5 text-d70">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-brand text-sm font-extrabold text-i0">{t(titleKey)}</p>
                <p className="mt-0.5 font-body text-xs leading-snug text-i2">{t(descKey)}</p>
              </div>
            </div>
          ))}
          <p className="px-1 font-body text-[11px] leading-snug text-i3">
            {t('permissions.footer', {
              platform: Capacitor.getPlatform() === 'ios' ? 'iOS' : 'Android',
            })}
          </p>
        </div>

        <div className="shrink-0 space-y-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="primary"
            fullWidth
            loading={busy}
            onClick={() => void finish(true)}
          >
            {t('permissions.allow')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={busy}
            onClick={() => void finish(false)}
          >
            {t('permissions.later')}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
