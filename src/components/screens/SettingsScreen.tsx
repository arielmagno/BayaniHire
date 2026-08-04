import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Bug,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Eye,
  FileText,
  Home,
  Info,
  Languages,
  LogOut,
  MessageSquare,
  RefreshCcw,
  Scale,
  Shield,
  Sparkles,
  Ticket,
  User,
  Users,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { APP_VERSION, APP_VERSION_CODE } from '../../lib/appVersion';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { isDualRoleProfile } from '../../lib/roles';
import { updateUserRoleSelection } from '../../lib/userAPI';
import { cn } from '../../lib/utils';
import { VoucherError, redeemVoucher } from '../../lib/voucherAPI';
import { type PremiumTier, getTierOverride, setTierOverride } from '../../lib/tierAccess';
import { LANGUAGE_OPTIONS, type TranslationKey } from '../../locales/translations';
import { useSettingsStore } from '../../store';
import { useErrorToast, useInfoToast, useSuccessToast } from '../ui';
import { LegalTermsPanel } from '../ui/LegalTermsPanel';
import { LogoBadge } from '../ui/Logo';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { ModeToggle, type UserMode } from './ModeToggle';
import { PasswordSecuritySection } from './PasswordSecuritySection';

type SettingsView =
  | 'home'
  | 'privacy'
  | 'notifications'
  | 'help'
  | 'legal'
  | 'language';

type SettingsRow = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  desc: string;
  action: () => void;
};

interface SettingsScreenProps {
  onClose: () => void;
  onOpenProfile?: () => void;
  onOpenAccessibility?: () => void;
  onOpenManageAvailability?: () => void;
  onOpenVerification?: () => void;
  onOpenNotifications?: () => void;
  onOpenPricing?: () => void;
  onOpenMatches?: () => void;
  onOpenHome?: () => void;
  onStartAppTour?: () => void;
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
  onOpenPricing,
  onOpenMatches,
  onOpenHome,
  onStartAppTour,
  activeMode = 'freelancer',
  onSwitchMode,
}) => {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { boostsRemaining, boostActive, activateBoost } = useMatch();
  const showSuccessToast = useSuccessToast();
  const showInfoToast = useInfoToast();
  const showErrorToast = useErrorToast();
  const { language, setLanguage, t } = useTranslation();

  const [activeView, setActiveView] = useState<SettingsView>('home');
  const [voucherCode, setVoucherCode] = useState('');
  const [isRedeemingVoucher, setIsRedeemingVoucher] = useState(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);

  const [isBoosting, setIsBoosting] = useState(false);
  const tierOverride = getTierOverride();
  const showTierSwitcher = import.meta.env.DEV || tierOverride !== null;

  const applyTierOverride = (tier: PremiumTier | null) => {
    setTierOverride(tier);
    // Reload so the whole app (capabilities, gates, UI) picks up the new tier.
    window.location.reload();
  };

  const tierLabel = (tier: string) => (tier === 'premier' ? 'Premier' : tier === 'pro' ? 'Pro' : tier);

  const handleBoost = async () => {
    if (isBoosting) return;
    if (boostActive) {
      showInfoToast(t('boost.activeTitle'), t('boost.activeDesc'));
      return;
    }
    if (boostsRemaining <= 0) {
      showInfoToast(t('boost.noneTitle'), t('boost.noneDesc'));
      return;
    }
    setIsBoosting(true);
    try {
      const ok = await activateBoost();
      await refreshProfile();
      if (ok) showSuccessToast(t('boost.successTitle'), t('boost.successDesc'));
      else showErrorToast(t('boost.noneTitle'), t('boost.noneDesc'));
    } finally {
      setIsBoosting(false);
    }
  };

  const handleRedeemVoucher = async () => {
    if (isRedeemingVoucher) return;
    const code = voucherCode.trim();
    if (!code) {
      showErrorToast(t('voucher.errorTitle'), t('voucher.empty'));
      return;
    }
    if (!user?.uid) return;
    setIsRedeemingVoucher(true);
    try {
      const result = await redeemVoucher(user.uid, code);
      await refreshProfile();
      setVoucherCode('');
      const date = new Date(result.premiumUntil).toLocaleDateString();
      showSuccessToast(
        t('voucher.successTitle', { tier: tierLabel(result.tier) }),
        t('voucher.successDesc', { tier: tierLabel(result.tier), date }),
      );
    } catch (error) {
      const code2 = error instanceof VoucherError ? error.code : 'invalid';
      const messageKey =
        code2 === 'alreadyUsed'
          ? 'voucher.alreadyUsed'
          : code2 === 'exhausted'
            ? 'voucher.exhausted'
            : code2 === 'expired'
              ? 'voucher.expired'
              : code2 === 'empty'
                ? 'voucher.empty'
                : 'voucher.invalid';
      showErrorToast(t('voucher.errorTitle'), t(messageKey));
    } finally {
      setIsRedeemingVoucher(false);
    }
  };
  const [isEnablingBoth, setIsEnablingBoth] = useState(false);
  const [openGuide, setOpenGuide] = useState<'worker' | 'client' | null>(null);

  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);

  const isDualRole = isDualRoleProfile(profile);
  const canEnableBoth =
    FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED && !!profile && !isDualRole && !!user;

  const modeValue: UserMode = activeMode === 'hiring-manager' ? 'client' : 'worker';

  const viewTitle = useMemo(() => {
    switch (activeView) {
      case 'privacy':
        return t('settings.groupSecurity');
      case 'notifications':
        return t('settings.notifications');
      case 'language':
        return t('settings.language');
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
      `HireHero v${APP_VERSION} (${APP_VERSION_CODE})`,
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
    } else {
      window.dispatchEvent(new Event('open-notifications'));
    }
    // Leave Settings so the inbox drawer sits on the previous screen.
    onClose();
  };

  /** Navigate to a live screen. Do not call onClose/goBack — that undoes navigateTo. */
  const runOrExplain = (action?: () => void) => {
    if (!action) {
      showInfoToast(t('settings.notWiredTitle'), t('settings.notWiredDesc'));
      return;
    }
    action();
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

  const isWorkerMode = activeMode === 'freelancer';

  const settingsGroups: Array<{ title: string; items: SettingsRow[] }> = [
    {
      title: t('settings.groupWorkflow'),
      items: [
        {
          icon: User,
          label: t('settings.openProfile'),
          desc: t('settings.openProfileDesc'),
          action: () => runOrExplain(onOpenProfile),
        },
        {
          icon: Calendar,
          label: t('settings.manageAvailability'),
          desc: isWorkerMode
            ? t('settings.manageAvailabilityDesc')
            : t('settings.manageAvailabilityClientDesc'),
          action: () => runOrExplain(onOpenManageAvailability),
        },
        {
          icon: Shield,
          label: t('settings.verification'),
          desc: t('settings.verificationDesc'),
          action: () => runOrExplain(onOpenVerification),
        },
        {
          icon: MessageSquare,
          label: t('settings.openMatches'),
          desc: t('settings.openMatchesDesc'),
          action: () => runOrExplain(onOpenMatches),
        },
        {
          icon: Home,
          label: t('settings.openHome'),
          desc: t('settings.openHomeDesc'),
          action: () => runOrExplain(onOpenHome),
        },
        {
          icon: CreditCard,
          label: t('settings.plansBilling'),
          desc: t('settings.plansBillingDesc'),
          action: () => runOrExplain(onOpenPricing),
        },
      ],
    },
    {
      title: t('settings.groupApp'),
      items: [
        {
          icon: Languages,
          label: t('settings.language'),
          desc: t('settings.languageDesc'),
          action: () => setActiveView('language'),
        },
        {
          icon: Bell,
          label: t('settings.notifications'),
          desc: t('settings.enableNotificationsDesc'),
          action: () => setActiveView('notifications'),
        },
        {
          icon: Eye,
          label: t('settings.accessibility'),
          desc: t('settings.accessibilityDesc'),
          action: () => runOrExplain(onOpenAccessibility),
        },
        {
          icon: Sparkles,
          label: t('settings.appTour'),
          desc: t('settings.appTourDesc'),
          action: () => runOrExplain(onStartAppTour),
        },
      ],
    },
    {
      title: t('settings.groupSecurity'),
      items: [
        {
          icon: Shield,
          label: t('settings.privacySafety'),
          desc: t('settings.privacySecurityDesc'),
          action: () => setActiveView('privacy'),
        },
      ],
    },
    {
      title: t('settings.support'),
      items: [
        {
          icon: Wrench,
          label: t('settings.helpCenter'),
          desc: t('settings.helpCenterDesc'),
          action: () => setActiveView('help'),
        },
      ],
    },
  ];

  const rowClass =
    'w-full min-h-11 px-4 py-4 rounded-[20px] border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2';

  const renderGroup = (title: string, items: SettingsRow[], delay = 0) => (
    <motion.div
      key={title}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm"
    >
      <div className="border-b border-line bg-wh px-4 py-3">
        <h3 className="font-body text-xs font-bold uppercase tracking-wide text-i2">{title}</h3>
      </div>
      <div>
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="flex min-h-12 w-full items-center gap-3 border-b border-line px-4 py-3.5 text-left transition-colors last:border-b-0 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-d60"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-d5 text-d60">
              <item.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-body text-base font-semibold text-i0">{item.label}</span>
              <span className="mt-0.5 block font-body text-sm text-i2">{item.desc}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-i3" aria-hidden />
          </button>
        ))}
      </div>
    </motion.div>
  );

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

  const workerGuideSteps = useMemo(
    () =>
      [
        'guide.worker.1',
        'guide.worker.2',
        'guide.worker.3',
        'guide.worker.4',
        'guide.worker.5',
        'guide.worker.6',
        'guide.worker.7',
        'guide.worker.8',
        'guide.worker.9',
        'guide.worker.10',
      ] as const,
    [],
  );

  const clientGuideSteps = useMemo(
    () =>
      [
        'guide.client.1',
        'guide.client.2',
        'guide.client.3',
        'guide.client.4',
        'guide.client.5',
        'guide.client.6',
        'guide.client.7',
        'guide.client.8',
        'guide.client.9',
      ] as const,
    [],
  );

  const renderGuideSteps = (steps: readonly TranslationKey[]) => (
    <ol className="mt-3 space-y-3">
      {steps.map((key, index) => (
        <li key={key} className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-d5 font-brand text-sm font-extrabold text-d70">
            {index + 1}
          </span>
          <p className="min-w-0 flex-1 pt-1 font-body text-sm leading-relaxed text-i1">{t(key)}</p>
        </li>
      ))}
    </ol>
  );

  const renderHelpCenter = () => (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm">
        <div className="bg-d70 px-4 py-4 text-wh">
          <div className="flex items-center gap-3">
            <LogoBadge size={36} />
            <div className="min-w-0">
              <p className="font-brand text-lg font-extrabold tracking-tight">HireHero</p>
              <p className="font-body text-sm text-wh/80">{t('settings.aboutTagline')}</p>
            </div>
          </div>
        </div>
        <div className="space-y-3 px-4 py-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
              <Info className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-body text-sm font-bold uppercase tracking-wide text-i3">
                {t('settings.aboutVersionLabel')}
              </p>
              <p className="mt-0.5 font-brand text-base font-bold text-i0">
                {t('settings.aboutVersion').replace('{version}', APP_VERSION)}
              </p>
              <p className="mt-0.5 font-body text-sm text-i2">
                {t('settings.aboutBuild').replace('{code}', String(APP_VERSION_CODE))}
              </p>
            </div>
          </div>
          <div className="h-px bg-line" />
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
              <Users className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-body text-sm font-bold uppercase tracking-wide text-i3">
                {t('settings.aboutDeveloperLabel')}
              </p>
              <p className="mt-0.5 font-brand text-base font-bold text-i0">
                {t('settings.aboutDeveloper')}
              </p>
              <p className="mt-0.5 font-body text-sm leading-relaxed text-i2">
                {t('settings.aboutDeveloperDesc')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
        <h3 className="font-brand text-base font-bold text-i0">{t('guide.sectionTitle')}</h3>
        <p className="mt-1 font-body text-sm leading-relaxed text-i2">{t('guide.sectionIntro')}</p>

        <div className="mt-3 space-y-2">
          <div className="overflow-hidden rounded-[20px] border border-line">
            <button
              type="button"
              aria-expanded={openGuide === 'worker'}
              onClick={() => setOpenGuide((g) => (g === 'worker' ? null : 'worker'))}
              className="flex min-h-12 w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-d5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-d60"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d5 text-d60">
                <Wrench className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-body text-base font-semibold text-i0">
                  {t('guide.workerTitle')}
                </span>
                <span className="mt-0.5 block font-body text-sm text-i2">
                  {t('guide.workerSubtitle')}
                </span>
              </span>
              <ChevronRight
                className={`h-5 w-5 shrink-0 text-i3 transition-transform ${openGuide === 'worker' ? 'rotate-90' : ''}`}
                aria-hidden
              />
            </button>
            {openGuide === 'worker' ? (
              <div className="border-t border-line bg-bg/60 px-3.5 pb-4 pt-1">
                {renderGuideSteps(workerGuideSteps)}
              </div>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-[20px] border border-line">
            <button
              type="button"
              aria-expanded={openGuide === 'client'}
              onClick={() => setOpenGuide((g) => (g === 'client' ? null : 'client'))}
              className="flex min-h-12 w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-d5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-d60"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-a10 text-a60">
                <Briefcase className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-body text-base font-semibold text-i0">
                  {t('guide.clientTitle')}
                </span>
                <span className="mt-0.5 block font-body text-sm text-i2">
                  {t('guide.clientSubtitle')}
                </span>
              </span>
              <ChevronRight
                className={`h-5 w-5 shrink-0 text-i3 transition-transform ${openGuide === 'client' ? 'rotate-90' : ''}`}
                aria-hidden
              />
            </button>
            {openGuide === 'client' ? (
              <div className="border-t border-line bg-bg/60 px-3.5 pb-4 pt-1">
                {renderGuideSteps(clientGuideSteps)}
              </div>
            ) : null}
          </div>
        </div>
      </div>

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

  const renderLegal = () => <LegalTermsPanel />;

  const renderHome = () => (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm"
      >
        <div className="bg-d70 px-5 py-5 text-wh">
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
              <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d30">
                {t('settings.title')}
              </p>
              <h2 className="truncate font-brand text-lg font-extrabold tracking-tight">
                {user?.displayName || profile?.name || 'Hero'}
              </h2>
              <p className="truncate font-body text-sm text-wh/80">{user?.email}</p>
            </div>
          </div>
          <p className="mt-3 font-body text-xs leading-relaxed text-wh/70">
            {t('settings.enterpriseSubtitle')}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <span className="rounded-full bg-d5 px-2.5 py-1 font-body text-[11px] font-bold text-d60">
            {isDualRole
              ? t('settings.badgeBoth')
              : activeMode === 'hiring-manager'
                ? t('settings.badgeClient')
                : t('settings.badgeWorker')}
          </span>
          <span className="font-body text-[11px] text-i3">
            {t('settings.versionLabel').replace('{version}', APP_VERSION)}
          </span>
        </div>
      </motion.div>

      {renderRoleCard()}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 rounded-[28px] border border-line bg-wh p-4 shadow-sm"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-a50 text-wh">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-brand text-[15px] font-bold text-i0">{t('boost.title')}</p>
          <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
            {boostActive
              ? t('boost.activeDesc')
              : t('boost.remaining', { count: String(boostsRemaining) })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleBoost()}
          disabled={isBoosting || boostActive}
          className="shrink-0 rounded-[16px] bg-a50 px-4 py-2.5 font-brand text-sm font-extrabold text-wh transition-colors hover:bg-a60 focus:outline-none focus:ring-2 focus:ring-a50 focus:ring-offset-2 disabled:opacity-50"
        >
          {boostActive ? t('boost.activeShort') : t('boost.cta')}
        </button>
      </motion.div>

      {showTierSwitcher && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[28px] border-2 border-dashed border-a30/60 bg-a10/40 p-4"
        >
          <p className="font-body text-[11px] font-bold uppercase tracking-wide text-a50">
            Dev · Test as tier
          </p>
          <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
            Preview gates per plan. Overrides your real tier until turned off.
          </p>
          <div className="mt-3 flex gap-2">
            {(['free', 'pro', 'premier'] as const).map((tier) => {
              const active = (tierOverride ?? 'off') === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => applyTierOverride(tier)}
                  className={cn(
                    'flex-1 rounded-[14px] border px-3 py-2.5 font-brand text-sm font-extrabold capitalize transition-colors',
                    active
                      ? 'border-d60 bg-d60 text-wh'
                      : 'border-line bg-wh text-i1 hover:bg-d5',
                  )}
                >
                  {tier}
                </button>
              );
            })}
          </div>
          {tierOverride && (
            <button
              type="button"
              onClick={() => applyTierOverride(null)}
              className="mt-2 w-full rounded-[14px] border border-line bg-wh px-3 py-2 font-body text-xs font-bold text-i2 hover:bg-d5"
            >
              Turn off override (use real tier)
            </button>
          )}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[28px] border border-line bg-wh p-4 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-g50 text-wh">
            <Ticket className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-bold text-i0">{t('voucher.title')}</p>
            <p className="mt-0.5 font-body text-xs leading-relaxed text-i2">
              {t('voucher.subtitle')}
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleRedeemVoucher();
            }}
            placeholder={t('voucher.placeholder')}
            aria-label={t('voucher.placeholder')}
            disabled={isRedeemingVoucher}
            className="min-w-0 flex-1 rounded-[16px] border border-line bg-wh px-3.5 py-3 font-body text-sm font-semibold uppercase tracking-wide text-i0 placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60/40"
          />
          <button
            type="button"
            onClick={() => void handleRedeemVoucher()}
            disabled={isRedeemingVoucher || !voucherCode.trim()}
            className="shrink-0 rounded-[16px] bg-d60 px-5 py-3 font-brand text-sm font-extrabold text-wh transition-colors hover:bg-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 disabled:opacity-50"
          >
            {isRedeemingVoucher ? t('voucher.redeeming') : t('voucher.redeem')}
          </button>
        </div>
      </motion.div>

      <motion.button
        type="button"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={() => setActiveView('legal')}
        className="flex w-full items-start gap-3 rounded-[28px] border-2 border-d30/40 bg-d5/40 px-4 py-4 text-left transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh">
          <Scale className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d60">
            {t('settings.legalCompliance')}
          </p>
          <p className="mt-0.5 font-brand text-[15px] font-bold text-i0">
            {t('settings.legalHubTitle')}
          </p>
          <p className="mt-1 font-body text-xs leading-relaxed text-i2">
            {t('settings.legalHubDesc')}
          </p>
        </div>
        <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-d60" aria-hidden />
      </motion.button>

      {settingsGroups.map((group, groupIndex) =>
        renderGroup(group.title, group.items, 0.04 * (groupIndex + 1)),
      )}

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
      case 'language':
        return renderLanguageSetting();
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
          {activeView === 'home' ? (
            <p className="pt-2 text-center font-body text-xs text-i3">
              {t('settings.versionLabel').replace('{version}', APP_VERSION)}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};
