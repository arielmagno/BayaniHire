import { motion } from 'framer-motion';
import {
  Bell,
  ChevronRight,
  FileText,
  HelpCircle,
  LogOut,
  Shield,
  User,
  X,
  ArrowLeft,
  Calendar,
  RefreshCcw,
  Volume2,
  Bug,
  Eye,
  Languages,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { LANGUAGE_OPTIONS } from '../../locales/translations';
import { useSettingsStore } from '../../store';
import { useSuccessToast, useInfoToast, useErrorToast } from '../ui';
import { LogoBadge } from '../ui/Logo';
import { ReferralProgramSection } from './ReferralProgramSection';

type SettingsView =
  | 'home'
  | 'profile'
  | 'privacy'
  | 'notifications'
  | 'help'
  | 'legal';

interface SettingsScreenProps {
  onClose: () => void;
  onOpenProfile?: () => void;
  onOpenAccessibility?: () => void;
  onOpenManageAvailability?: () => void;
  onOpenVerification?: () => void;
  onOpenNotifications?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onClose,
  onOpenProfile,
  onOpenAccessibility,
  onOpenManageAvailability,
  onOpenVerification,
  onOpenNotifications,
}) => {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const showSuccessToast = useSuccessToast();
  const showInfoToast = useInfoToast();
  const showErrorToast = useErrorToast();
  const { language, setLanguage, t } = useTranslation();

  const [activeView, setActiveView] = useState<SettingsView>('home');
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);

  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);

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
      showSuccessToast('Updated', 'Na-refresh na ang account data mo.');
    } catch (error) {
      console.error('Failed to refresh profile:', error);
      showErrorToast('Refresh failed', 'Hindi ma-refresh ngayon. Subukan ulit mamaya.');
    } finally {
      setIsRefreshingProfile(false);
    }
  };

  const handleCopySupportDetails = async () => {
    const summary = [
      `HireHero v1.0.0`,
      `User ID: ${user?.uid ?? 'guest'}`,
      `Account: ${profile?.accountType ?? 'unknown'}`,
      `Time: ${new Date().toISOString()}`,
      `Browser: ${navigator.userAgent}`,
    ].join('\n');

    if (!navigator.clipboard) {
      showErrorToast('Clipboard not available', 'Hindi supported ang copy sa browser na ito.');
      return;
    }

    try {
      await navigator.clipboard.writeText(summary);
      showSuccessToast('Copied', 'Na-copy ang support details. I-send ito sa support chat/email.');
    } catch (error) {
      console.error('Failed to copy support details:', error);
      showErrorToast('Copy failed', 'Hindi na-copy ang support details.');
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
      showInfoToast('Hindi pa wired', 'Kailangan pa nating i-connect ito sa app flow.');
      return;
    }
    action();
    onClose();
  };

  const settingsGroups = [
    {
      title: t('settings.account'),
      items: [
        { icon: User, label: t('settings.profileSettings'), action: () => setActiveView('profile') },
        { icon: Shield, label: t('settings.privacySafety'), action: () => setActiveView('privacy') },
        { icon: Bell, label: t('settings.notifications'), action: () => setActiveView('notifications') },
      ],
    },
    {
      title: t('settings.support'),
      items: [
        { icon: HelpCircle, label: t('settings.helpCenter'), action: () => setActiveView('help') },
        { icon: FileText, label: t('settings.termsPrivacy'), action: () => setActiveView('legal') },
      ],
    },
  ];

  const renderLanguageSetting = () => (
    <div className="bg-wh rounded-2xl border border-line p-4">
      <div className="flex items-center gap-3 mb-3">
        <Languages className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.language')}</p>
          <p className="font-body text-xs text-i2">{t('settings.languageDesc')}</p>
        </div>
      </div>
      <div
        role="radiogroup"
        aria-label={t('settings.language')}
        className="grid grid-cols-2 gap-2"
      >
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
              className={`px-4 py-3 rounded-xl border-2 font-body font-semibold text-sm transition-colors ${
                selected
                  ? 'border-d60 bg-d5 text-d60'
                  : 'border-line bg-wh text-i1 hover:bg-d5/50'
              }`}
            >
              {option.nativeLabel}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderProfileSettings = () => (
    <div className="space-y-3">
      {renderLanguageSetting()}

      <button
        type="button"
        onClick={() => runOrExplain(onOpenProfile)}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <User className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.openProfile')}</p>
          <p className="font-body text-xs text-i2">{t('settings.openProfileDesc')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>

      <button
        type="button"
        onClick={() => runOrExplain(onOpenManageAvailability)}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <Calendar className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.manageAvailability')}</p>
          <p className="font-body text-xs text-i2">{t('settings.manageAvailabilityDesc')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>

      <button
        type="button"
        onClick={() => runOrExplain(onOpenAccessibility)}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <Eye className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.accessibility')}</p>
          <p className="font-body text-xs text-i2">{t('settings.accessibilityDesc')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>

      <button
        type="button"
        onClick={() => runOrExplain(onOpenVerification)}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <Shield className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.verification')}</p>
          <p className="font-body text-xs text-i2">{t('settings.verificationDesc')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>
    </div>
  );

  const renderPrivacySafety = () => (
    <div className="space-y-4">
      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-1">Contact privacy</h3>
        <p className="font-body text-sm text-i2 leading-relaxed">
          Personal contact details are only shown to users with a mutual match. This protection is already active.
        </p>
      </div>

      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">Safety reminders</h3>
        <ul className="space-y-2 text-sm text-i1 font-body">
          <li>- Confirm schedule and scope in chat before meeting.</li>
          <li>- Keep payments and proof of work documented.</li>
          <li>- Report suspicious behavior as soon as possible.</li>
        </ul>
      </div>

      <button
        type="button"
        onClick={() => setActiveView('legal')}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <FileText className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">Read Terms & Privacy</p>
          <p className="font-body text-xs text-i2">See data handling and platform rules</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-4">
      <div className="bg-wh rounded-2xl border border-line p-4 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-body font-semibold text-i0">{t('settings.enableNotifications')}</p>
            <p className="font-body text-xs text-i2">{t('settings.enableNotificationsDesc')}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            className={`relative w-14 h-8 rounded-full transition-colors ${
              notificationsEnabled ? 'bg-d60' : 'bg-i3'
            }`}
            aria-label={t('settings.enableNotifications')}
          >
            <span
              className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-wh transition-transform ${
                notificationsEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-2">
            <Volume2 className="w-4 h-4 text-i2 mt-0.5" />
            <div>
              <p className="font-body font-semibold text-i0">{t('settings.notificationSound')}</p>
              <p className="font-body text-xs text-i2">{t('settings.notificationSoundDesc')}</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`relative w-14 h-8 rounded-full transition-colors ${
              soundEnabled ? 'bg-d60' : 'bg-i3'
            }`}
            aria-label={t('settings.notificationSound')}
          >
            <span
              className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-wh transition-transform ${
                soundEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={openNotificationsDrawer}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <Bell className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">{t('settings.openInbox')}</p>
          <p className="font-body text-xs text-i2">{t('settings.openInboxDesc')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-i3" />
      </button>
    </div>
  );

  const renderHelpCenter = () => (
    <div className="space-y-4">
      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">Quick help</h3>
        <div className="space-y-2 text-sm font-body text-i1">
          <p>1. If matching looks empty, add more skills in your profile.</p>
          <p>2. If chats look stale, open Notifications and check unread updates.</p>
          <p>3. For booking issues, verify your schedule in Manage Availability.</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleRefreshProfile()}
        disabled={isRefreshingProfile}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left disabled:opacity-60"
      >
        <RefreshCcw className={`w-5 h-5 text-d60 ${isRefreshingProfile ? 'animate-spin' : ''}`} />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">Refresh my account data</p>
          <p className="font-body text-xs text-i2">Re-sync profile, reviews, and invitations</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => void handleCopySupportDetails()}
        className="w-full px-4 py-4 rounded-2xl border border-line bg-wh hover:bg-d5 transition-colors flex items-center gap-3 text-left"
      >
        <Bug className="w-5 h-5 text-d60" />
        <div className="flex-1">
          <p className="font-body font-semibold text-i0">Copy support details</p>
          <p className="font-body text-xs text-i2">Device and account summary for bug reports</p>
        </div>
      </button>
    </div>
  );

  const renderLegal = () => (
    <div className="space-y-4">
      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">Platform role and scope</h3>
        <p className="text-sm text-i1 font-body leading-relaxed">
          HireHero is a job-matching platform only. We connect independent clients and independent
          workers but are not a contractor, employer, agency, insurer, guarantor, or payment custodian
          for services arranged between users.
        </p>
      </div>

      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">No commission on user-agreed payments</h3>
        <p className="text-sm text-i1 font-body leading-relaxed">
          HireHero does not collect commissions from service fees agreed directly between users,
          unless a separate written HireHero feature, product, or billing flow explicitly states
          otherwise.
        </p>
      </div>

      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">Liability disclaimer</h3>
        <p className="text-sm text-i1 font-body leading-relaxed">
          To the fullest extent permitted by applicable law, HireHero is not liable for any loss,
          injury, damage, claim, dispute, delay, defect, misconduct, accident, or payment failure
          arising out of or related to services arranged between users, including legal or civil
          claims between a client and a worker.
        </p>
      </div>

      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">User responsibility and disputes</h3>
        <ul className="space-y-2 text-sm text-i1 font-body">
          <li>- Users are solely responsible for vetting, contracting, supervising, and paying each other.</li>
          <li>- Users are solely responsible for site safety, permits, insurance, taxes, and legal compliance.</li>
          <li>- Any disagreement on scope, quality, schedule, incidents, or payment is between users.</li>
        </ul>
      </div>

      <div className="bg-wh rounded-2xl border border-line p-4">
        <h3 className="font-brand font-bold text-base text-i0 mb-2">Transparency and records</h3>
        <p className="text-sm text-i1 font-body leading-relaxed mb-2">
          We strongly encourage in-app communication for transparency, accountability, and tracking
          work data inside HireHero.
        </p>
        <ul className="space-y-2 text-sm text-i1 font-body">
          <li>- In-app messages and booking records help document agreements and timelines.</li>
          <li>- HireHero may keep platform records as permitted by law and policy.</li>
          <li>- Contact details are protected until mutual match.</li>
        </ul>
      </div>

      <div className="text-center">
        <p className="font-body text-xs text-i3">Last reviewed: May 2026</p>
      </div>
    </div>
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
        return (
          <>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-d60 rounded-2xl p-6 text-wh shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-wh/40 bg-wh/10">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User className="w-8 h-8 text-wh/80" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-brand font-bold text-lg truncate">
                    {user?.displayName || profile?.name || 'Hero'}
                  </h2>
                  <p className="text-wh/85 text-sm font-body truncate">{user?.email}</p>
                </div>
              </div>
            </motion.div>

            {profile ? (
              <ReferralProgramSection
                profileName={profile.name}
                referralCodeStored={profile.referralCode}
                totalReferrals={profile.totalReferrals}
                referralCreditsEarned={profile.referralCreditsEarned}
              />
            ) : null}

            {settingsGroups.map((group, groupIndex) => (
              <motion.div
                key={group.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * groupIndex }}
                className="bg-wh rounded-2xl overflow-hidden border border-line shadow-sm"
              >
                <div className="px-4 py-3 border-b border-line bg-bg/50">
                  <h3 className="text-xs font-brand font-bold text-i2 uppercase tracking-wide">
                    {group.title}
                  </h3>
                </div>
                <div>
                  {group.items.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="w-full px-4 py-4 flex items-center gap-3 hover:bg-d5 transition-colors border-b border-line last:border-b-0 text-left"
                    >
                      <item.icon className="w-5 h-5 text-d60" />
                      <span className="flex-1 font-body font-semibold text-i0">{item.label}</span>
                      <ChevronRight className="w-5 h-5 text-i3" />
                    </button>
                  ))}
                </div>
              </motion.div>
            ))}

            {user && (
              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full bg-wh rounded-2xl px-4 py-4 flex items-center gap-3 hover:bg-neg/5 transition-colors border border-line shadow-sm group"
              >
                <LogOut className="w-5 h-5 text-neg group-hover:text-neg" />
                <span className="flex-1 text-left font-body font-semibold text-neg">
                  {t('settings.signOut')}
                </span>
              </motion.button>
            )}
          </>
        );
    }
  };

  return (
    <div data-presence="operational" className="min-h-screen bg-bg overflow-y-auto pb-24 font-body text-i0">
      <div className="sticky top-0 z-10 bg-wh border-b border-line">
        <div className="px-4 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {activeView !== 'home' && (
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className="min-h-11 min-w-11 flex items-center justify-center hover:bg-d5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                aria-label={t('settings.back')}
              >
                <ArrowLeft className="w-5 h-5 text-i1" />
              </button>
            )}
            <LogoBadge size={28} />
            <h1 className="text-xl font-brand font-bold text-i0 truncate">{viewTitle}</h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center hover:bg-d5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
            aria-label={t('settings.close')}
          >
            <X className="w-6 h-6 text-i1" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {renderActiveView()}

        <div className="text-center pt-4 pb-10">
          <p className="text-xs text-i3 font-body">HireHero v1.0.0</p>
        </div>
      </div>
    </div>
  );
};
