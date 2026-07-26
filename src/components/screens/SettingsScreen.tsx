import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Bug,
  Building2,
  Calendar,
  ChevronRight,
  Eye,
  FileText,
  HelpCircle,
  Languages,
  LogOut,
  RefreshCcw,
  Shield,
  User,
  Users,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { updateUserRoleSelection } from '../../lib/userAPI';
import { LANGUAGE_OPTIONS } from '../../locales/translations';
import { useSettingsStore } from '../../store';
import { useErrorToast, useInfoToast, useSuccessToast } from '../ui';
import { LogoBadge } from '../ui/Logo';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { ModeToggle, type UserMode } from './ModeToggle';
import { PasswordSecuritySection } from './PasswordSecuritySection';
import { ReferralProgramSection } from './ReferralProgramSection';

type SettingsView = 'home' | 'profile' | 'privacy' | 'notifications' | 'help' | 'legal';

interface SettingsScreenProps {
  onClose: () => void;
  onOpenProfile?: () => void;
  onOpenAccessibility?: () => void;
  onOpenManageAvailability?: () => void;
  onOpenVerification?: () => void;
  onOpenNotifications?: () => void;
  /** Active session mode for dual-role accounts */
  activeMode?: 'freelancer' | 'hiring-manager';
  onSwitchMode?: (mode: 'freelancer' | 'hiring-manager') => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onClose,
  onOpenProfile,
  onOpenAccessibility,
  onOpenManageAvailability,
  onOpenVerification,
  onOpenNotifications,
  activeMode = 'freelancer',
  onSwitchMode,
}) => {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const showSuccessToast = useSuccessToast();
  const showInfoToast = useInfoToast();
  const showErrorToast = useErrorToast();
  const { language, setLanguage, t } = useTranslation();

  const [activeView, setActiveView] = useState<SettingsView>('home');
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const [isEnablingBoth, setIsEnablingBoth] = useState(false);

  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);

  const isDualRole = profile?.type === 'both';
  const canEnableBoth =
    FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED && !!profile && !isDualRole && !!user;

  const modeValue: UserMode = activeMode === 'hiring-manager' ? 'client' : 'worker';

  const viewTitle = useMemo(() => {
    switch (activeView) {
      case 'profile':
        return t('settings.profileSettings');
      case 'privacy':
        return t('settings.privacySafety');
      case 'notifications':
        return t('settings.notifications');
      case 'help':
        return t('settings.helpCenter');
      case 'legal':
        return t('settings.termsPrivacy');
      case 'home':
      default:
        return t('settings.title');
    }
  }, [activeView, t]);

  const handleSignOut = async () => {
    try {
      await signOut();
      showSuccessToast(t('settings.signedOutTitle'), t('settings.signedOutDesc'));
    } catch (error) {
      console.error('Error signing out:', error);
      showErrorToast(t('settings.signOutFailTitle'), t('toast.tryAgain'));
    }
  };

  const handleRefreshProfile = async () => {
    setIsRefreshingProfile(true);
    try {
      await refreshProfile();
      showSuccessToast(t('settings.refreshOkTitle'), t('settings.refreshOkDesc'));
    } catch (error) {
      console.error('Failed to refresh profile:', error);
      showErrorToast(t('settings.refreshFailTitle'), t('settings.refreshFailDesc'));
    } finally {
      setIsRefreshingProfile(false);
    }
  };

  const handleCopySupportDetails = async () => {
    const summary = [
      `HireHero v1.0.0`,
      `User ID: ${user?.uid ?? 'guest'}`,
      `Account: ${profile?.accountType ?? 'unknown'}`,
      `Type: ${profile?.type ?? 'unknown'}`,
      `Active mode: ${activeMode}`,
      `Time: ${new Date().toISOString()}`,
      `Browser: ${navigator.userAgent}`,
    ].join('\n');

    if (!navigator.clipboard) {
      showErrorToast(t('settings.clipboardFailTitle'), t('settings.clipboardFailDesc'));
      return;
    }

    try {
      await navigator.clipboard.writeText(summary);
      showSuccessToast(t('settings.copiedTitle'), t('settings.copiedDesc'));
    } catch (error) {
      console.error('Failed to copy support details:', error);
      showErrorToast(t('settings.copyFailTitle'), t('settings.copyFailDesc'));
    }
  };

  const openNotificationsDrawer = () => {
    if (onOpenNotifications) {
      onOpenNotifications();
      onClose();
      return;
    }
    window.dispatchEvent(new Event('open-notifications'));
    onClose();
  };

  const runOrExplain = (action?: () => void) => {
    if (!action) {
      showInfoToast(t('settings.notWiredTitle'), t('settings.notWiredDesc'));
      return;
    }
    action();
    onClose();
  };

  const handleModeChange = (mode: UserMode) => {
    if (!onSwitchMode) {
      showInfoToast(t('settings.notWiredTitle'), t('settings.notWiredDesc'));
      return;
    }
    // Parent switches mode, shows toast, closes Settings, and opens Home.
    onSwitchMode(mode === 'client' ? 'hiring-manager' : 'freelancer');
  };

  const handleEnableBothRoles = async () => {
    if (!user || !canEnableBoth) return;
    setIsEnablingBoth(true);
    try {
      await updateUserRoleSelection(user.uid, 'both');
      await refreshProfile();
      showSuccessToast(t('settings.bothEnabledTitle'), t('settings.bothEnabledDesc'));
      // Land on Home in current mode so role UI is visible immediately.
      onSwitchMode?.(activeMode);
    } catch (error) {
      console.error('Failed to enable both roles:', error);
      const message =
        error instanceof Error ? error.message : t('settings.bothEnableFailDesc');
      showErrorToast(t('settings.bothEnableFailTitle'), message);
    } finally {
      setIsEnablingBoth(false);
    }
  };

  const settingsGroups = [
    {
      title: t('settings.account'),
      items: [
        {
          icon: User,
          label: t('settings.profileSettings'),
          action: () => setActiveView('profile'),
        },
        {
          icon: Shield,
          label: t('settings.privacySafety'),
          action: () => setActiveView('privacy'),
        },
        {
          icon: Bell,
          label: t('settings.notifications'),
          action: () => setActiveView('notifications'),
        },
      ],
    },
    {
      title: t('settings.support'),
      items: [
        {
          icon: HelpCircle,
          label: t('settings.helpCenter'),
          action: () => setActiveView('help'),
        },
        {
          icon: FileText,
          label: t('settings.termsPrivacy'),
          action: () => setActiveView('legal'),
        },
      ],
    },
  ];

  const rowClass =
    'w-full min-h-11 px-4 py-4 rounded-[20px] border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2';

  const renderLanguageSetting = () => (
    <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-d5 text-d60">
          <Languages className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.language')}</p>
          <p className="font-body text-xs text-i2">{t('settings.languageDesc')}</p>
        </div>
      </div>
      <div role="radiogroup" aria-label={t('settings.language')} className="grid grid-cols-2 gap-2">
        {LANGUAGE_OPTIONS.map((option) => {
          const selected = language === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                if (selected) return;
                setLanguage(option.value);
                showSuccessToast(t('settings.languageChanged'), t('settings.languageChangedDesc'));
              }}
              className={`min-h-11 rounded-xl border-2 px-4 py-3 font-body text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
                selected
                  ? 'border-d60 bg-d5 text-d60'
                  : 'border-line bg-wh text-i1 hover:bg-d5'
              }`}
            >
              {option.nativeLabel}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderRoleCard = () => {
    if (!FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED || !profile) return null;

    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[28px] border border-line bg-wh p-4 shadow-sm"
      >
        <div className="mb-3 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-bold text-i0">{t('settings.roleHeading')}</p>
            <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
              {isDualRole ? t('settings.roleDualDesc') : t('settings.roleSingleDesc')}
            </p>
          </div>
        </div>

        {isDualRole ? (
          <div className="space-y-3">
            <ModeToggle currentMode={modeValue} onChange={handleModeChange} />
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`rounded-xl border-2 p-3 ${
                  modeValue === 'worker' ? 'border-d60 bg-d5' : 'border-line bg-bg'
                }`}
              >
                <p className="flex items-center gap-1.5 font-body text-[11px] font-bold uppercase tracking-wide text-d60">
                  <Wrench className="h-3.5 w-3.5" aria-hidden />
                  {t('settings.roleWorker')}
                </p>
                <p className="mt-1 font-body text-xs text-i2">{t('settings.roleWorkerHint')}</p>
              </div>
              <div
                className={`rounded-xl border-2 p-3 ${
                  modeValue === 'client' ? 'border-d60 bg-d5' : 'border-line bg-bg'
                }`}
              >
                <p className="flex items-center gap-1.5 font-body text-[11px] font-bold uppercase tracking-wide text-d60">
                  <Building2 className="h-3.5 w-3.5" aria-hidden />
                  {t('settings.roleClient')}
                </p>
                <p className="mt-1 font-body text-xs text-i2">{t('settings.roleClientHint')}</p>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={isEnablingBoth}
            onClick={() => void handleEnableBothRoles()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-d60 bg-d5 px-4 py-3 font-body text-sm font-bold text-d60 transition-colors hover:bg-d10 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            <Briefcase className="h-4 w-4" aria-hidden />
            {isEnablingBoth ? t('common.loading') : t('settings.enableBothRoles')}
          </button>
        )}
      </motion.section>
    );
  };

  const renderProfileSettings = () => (
    <div className="space-y-3">
      {renderLanguageSetting()}
      <button type="button" onClick={() => runOrExplain(onOpenProfile)} className={rowClass}>
        <User className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.openProfile')}</p>
          <p className="font-body text-xs text-i2">{t('settings.openProfileDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => runOrExplain(onOpenManageAvailability)}
        className={rowClass}
      >
        <Calendar className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.manageAvailability')}</p>
          <p className="font-body text-xs text-i2">{t('settings.manageAvailabilityDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => runOrExplain(onOpenAccessibility)}
        className={rowClass}
      >
        <Eye className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.accessibility')}</p>
          <p className="font-body text-xs text-i2">{t('settings.accessibilityDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => runOrExplain(onOpenVerification)}
        className={rowClass}
      >
        <Shield className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.verification')}</p>
          <p className="font-body text-xs text-i2">{t('settings.verificationDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
    </div>
  );

  const renderPrivacySafety = () => (
    <div className="space-y-3">
      <PasswordSecuritySection />
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="mb-1 font-brand text-base font-bold text-i0">
          {t('settings.privacyContactTitle')}
        </h3>
        <p className="font-body text-sm leading-relaxed text-i2">
          {t('settings.privacyContactBody')}
        </p>
      </div>
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="mb-2 font-brand text-base font-bold text-i0">
          {t('settings.privacySafetyTitle')}
        </h3>
        <ul className="space-y-2 font-body text-sm text-i1">
          <li>{t('settings.privacySafety1')}</li>
          <li>{t('settings.privacySafety2')}</li>
          <li>{t('settings.privacySafety3')}</li>
        </ul>
      </div>
      <button type="button" onClick={() => setActiveView('legal')} className={rowClass}>
        <FileText className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.readLegal')}</p>
          <p className="font-body text-xs text-i2">{t('settings.readLegalDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-3">
      <div className="space-y-4 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-body font-semibold text-i0">{t('settings.enableNotifications')}</p>
            <p className="font-body text-xs text-i2">{t('settings.enableNotificationsDesc')}</p>
          </div>
          <ToggleSwitch
            checked={notificationsEnabled}
            onChange={setNotificationsEnabled}
            label={t('settings.enableNotifications')}
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-i2" aria-hidden />
            <div>
              <p className="font-body font-semibold text-i0">{t('settings.notificationSound')}</p>
              <p className="font-body text-xs text-i2">{t('settings.notificationSoundDesc')}</p>
            </div>
          </div>
          <ToggleSwitch
            checked={soundEnabled}
            onChange={setSoundEnabled}
            label={t('settings.notificationSound')}
          />
        </div>
      </div>
      <button type="button" onClick={openNotificationsDrawer} className={rowClass}>
        <Bell className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.openInbox')}</p>
          <p className="font-body text-xs text-i2">{t('settings.openInboxDesc')}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
      </button>
    </div>
  );

  const renderHelpCenter = () => (
    <div className="space-y-3">
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="mb-2 font-brand text-base font-bold text-i0">{t('settings.helpQuickTitle')}</h3>
        <div className="space-y-2 font-body text-sm text-i1">
          <p>{t('settings.helpQuick1')}</p>
          <p>{t('settings.helpQuick2')}</p>
          <p>{t('settings.helpQuick3')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void handleRefreshProfile()}
        disabled={isRefreshingProfile}
        className={`${rowClass} disabled:opacity-60`}
      >
        <RefreshCcw
          className={`h-5 w-5 text-d60 ${isRefreshingProfile ? 'animate-spin' : ''}`}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.refreshAccount')}</p>
          <p className="font-body text-xs text-i2">{t('settings.refreshAccountDesc')}</p>
        </div>
      </button>
      <button type="button" onClick={() => void handleCopySupportDetails()} className={rowClass}>
        <Bug className="h-5 w-5 text-d60" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.copySupport')}</p>
          <p className="font-body text-xs text-i2">{t('settings.copySupportDesc')}</p>
        </div>
      </button>
    </div>
  );

  const renderLegal = () => (
    <div className="space-y-3">
      {(
        [
          ['settings.legalRoleTitle', 'settings.legalRoleBody'],
          ['settings.legalCommissionTitle', 'settings.legalCommissionBody'],
          ['settings.legalLiabilityTitle', 'settings.legalLiabilityBody'],
        ] as const
      ).map(([titleKey, bodyKey]) => (
        <div key={titleKey} className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
          <h3 className="mb-2 font-brand text-base font-bold text-i0">{t(titleKey)}</h3>
          <p className="font-body text-sm leading-relaxed text-i1">{t(bodyKey)}</p>
        </div>
      ))}
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="mb-2 font-brand text-base font-bold text-i0">
          {t('settings.legalDisputesTitle')}
        </h3>
        <ul className="space-y-2 font-body text-sm text-i1">
          <li>{t('settings.legalDisputes1')}</li>
          <li>{t('settings.legalDisputes2')}</li>
          <li>{t('settings.legalDisputes3')}</li>
        </ul>
      </div>
      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="mb-2 font-brand text-base font-bold text-i0">
          {t('settings.legalRecordsTitle')}
        </h3>
        <p className="mb-2 font-body text-sm leading-relaxed text-i1">
          {t('settings.legalRecordsBody')}
        </p>
        <ul className="space-y-2 font-body text-sm text-i1">
          <li>{t('settings.legalRecords1')}</li>
          <li>{t('settings.legalRecords2')}</li>
          <li>{t('settings.legalRecords3')}</li>
        </ul>
      </div>
      <p className="text-center font-body text-xs text-i3">{t('settings.legalReviewed')}</p>
    </div>
  );

  const renderHome = () => (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[28px] bg-d60 p-5 text-wh shadow-sm"
      >
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-wh/40 bg-wh/10">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <User className="h-7 w-7 text-wh/80" aria-hidden />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-brand text-lg font-bold">
              {user?.displayName || profile?.name || 'Hero'}
            </h2>
            <p className="truncate font-body text-sm text-wh/85">{user?.email}</p>
            <p className="mt-1 font-body text-[11px] font-bold uppercase tracking-wide text-d10">
              {isDualRole
                ? t('settings.badgeBoth')
                : activeMode === 'hiring-manager'
                  ? t('settings.badgeClient')
                  : t('settings.badgeWorker')}
            </p>
          </div>
        </div>
      </motion.div>

      {renderRoleCard()}

      {settingsGroups.map((group, groupIndex) => (
        <motion.div
          key={group.title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 * (groupIndex + 1) }}
          className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm"
        >
          <div className="border-b border-line bg-bg px-4 py-3">
            <h3 className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
              {group.title}
            </h3>
          </div>
          <div>
            {group.items.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="flex min-h-11 w-full items-center gap-3 border-b border-line px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-d60"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-d5 text-d60">
                  <item.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="flex-1 font-body font-semibold text-i0">{item.label}</span>
                <ChevronRight className="h-5 w-5 text-i3" aria-hidden />
              </button>
            ))}
          </div>
        </motion.div>
      ))}

      {profile ? (
        <ReferralProgramSection
          profileName={profile.name}
          referralCodeStored={profile.referralCode}
          totalReferrals={profile.totalReferrals}
          referralCreditsEarned={profile.referralCreditsEarned}
        />
      ) : null}

      {user && (
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          type="button"
          onClick={() => void handleSignOut()}
          className="group flex min-h-11 w-full items-center gap-3 rounded-[28px] border border-line bg-wh px-4 py-4 shadow-sm transition-colors hover:bg-neg-bg focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
        >
          <LogOut className="h-5 w-5 text-neg" aria-hidden />
          <span className="flex-1 text-left font-body font-semibold text-neg">
            {t('settings.signOut')}
          </span>
        </motion.button>
      )}
    </>
  );

  const renderActiveView = () => {
    switch (activeView) {
      case 'profile':
        return renderProfileSettings();
      case 'privacy':
        return renderPrivacySafety();
      case 'notifications':
        return renderNotificationSettings();
      case 'help':
        return renderHelpCenter();
      case 'legal':
        return renderLegal();
      case 'home':
      default:
        return renderHome();
    }
  };

  return (
    <div
      data-presence="operational"
      className="flex h-[100dvh] flex-col overflow-hidden bg-bg font-body text-i0"
    >
      <div className="shrink-0 border-b border-line bg-wh pt-safe">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {activeView !== 'home' && (
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('settings.back')}
              >
                <ArrowLeft className="h-5 w-5 text-i1" />
              </button>
            )}
            <LogoBadge size={28} />
            <h1 className="truncate font-brand text-xl font-bold text-i0">{viewTitle}</h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            aria-label={t('settings.close')}
          >
            <X className="h-6 w-6 text-i1" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-lg space-y-4 p-4 pb-10">
          {renderActiveView()}
          <p className="pt-2 text-center font-body text-xs text-i3">HireHero v1.0.0</p>
        </div>
      </div>
    </div>
  );
};
