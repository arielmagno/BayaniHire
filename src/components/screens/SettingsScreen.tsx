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
} from 'lucide-react';
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSuccessToast, useInfoToast, useErrorToast } from '../ui';
import { ReferralProgramSection } from './ReferralProgramSection';

interface SettingsScreenProps {
  onClose: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose }) => {
  const { user, profile, signOut } = useAuth();
  const showSuccessToast = useSuccessToast();
  const showInfoToast = useInfoToast();
  const showErrorToast = useErrorToast();

  const handleSignOut = async () => {
    try {
      await signOut();
      showSuccessToast(
        'Signed out',
        'Ikaw ay ligtas na naka-log out. Balik ka pag handa ka na ulit, Bayani!',
      );
    } catch (error) {
      console.error('Error signing out:', error);
      showErrorToast('Failed to sign out', 'Subukan muli ang pag-sign out.');
    }
  };

  const settingsGroups = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Profile Settings', action: () => showInfoToast('Malapit na!', 'Ang Profile Settings ay paparating na sa susunod na update.') },
        { icon: Shield, label: 'Privacy & Safety', action: () => showInfoToast('Malapit na!', 'Ang Privacy & Safety settings ay paparating na sa susunod na update.') },
        { icon: Bell, label: 'Notifications', action: () => showInfoToast('Malapit na!', 'Ang Notifications control ay paparating na sa susunod na update.') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center', action: () => showInfoToast('Malapit na!', 'Ang Help Center ay paparating na sa susunod na update.') },
        { icon: FileText, label: 'Terms & Privacy', action: () => showInfoToast('Malapit na!', 'Ang Terms & Privacy ay paparating na sa susunod na update.') },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24">
      <div className="sticky top-0 z-10 bg-wh border-b border-line">
        <div className="px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-brand font-bold text-i0">Settings</h1>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-d5 rounded-full transition-colors"
            aria-label="Isara"
          >
            <X className="w-6 h-6 text-i1" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-d60 to-d50 rounded-2xl p-6 text-wh shadow-md"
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
                {user?.displayName || profile?.name || 'Bayani'}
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

        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          type="button"
          onClick={() => void handleSignOut()}
          className="w-full bg-wh rounded-2xl px-4 py-4 flex items-center gap-3 hover:bg-neg/5 transition-colors border border-line shadow-sm group"
        >
          <LogOut className="w-5 h-5 text-neg group-hover:text-neg" />
          <span className="flex-1 text-left font-body font-semibold text-neg">Sign Out</span>
        </motion.button>

        <div className="text-center pt-4 pb-10">
          <p className="text-xs text-i3 font-body">BayaniHire v1.0.0</p>
        </div>
      </div>
    </div>
  );
};
