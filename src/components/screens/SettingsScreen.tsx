import React from 'react';
import { LogOut, User, Shield, Bell, HelpCircle, FileText, ChevronRight, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';

interface SettingsScreenProps {
  onClose: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose }) => {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      // User will automatically be redirected to LoginScreen by AuthContext
    } catch (error) {
      console.error('Error signing out:', error);
      alert('Failed to sign out. Please try again.');
    }
  };

  const settingsGroups = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Profile Settings', action: () => alert('Coming soon') },
        { icon: Shield, label: 'Privacy & Safety', action: () => alert('Coming soon') },
        { icon: Bell, label: 'Notifications', action: () => alert('Coming soon') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center', action: () => alert('Coming soon') },
        { icon: FileText, label: 'Terms & Privacy', action: () => alert('Coming soon') },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] overflow-y-auto pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Settings</h1>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* User Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-[#16A696] to-[#0E7A6F] rounded-2xl p-6 text-white"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/50">
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-white/20 flex items-center justify-center">
                  <User className="w-8 h-8" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-lg">{user?.displayName || 'Anonymous User'}</h2>
              <p className="text-white/80 text-sm">{user?.email}</p>
            </div>
          </div>
        </motion.div>

        {/* Settings Groups */}
        {settingsGroups.map((group, groupIndex) => (
          <motion.div
            key={group.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: groupIndex * 0.1 }}
            className="bg-white rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                {group.title}
              </h3>
            </div>
            <div>
              {group.items.map((item, itemIndex) => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="w-full px-4 py-4 flex items-center gap-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                >
                  <item.icon className="w-5 h-5 text-gray-600" />
                  <span className="flex-1 text-left font-medium text-gray-900">{item.label}</span>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Sign Out Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onClick={handleSignOut}
          className="w-full bg-white rounded-2xl px-4 py-4 flex items-center gap-3 hover:bg-red-50 transition-colors shadow-sm group"
        >
          <LogOut className="w-5 h-5 text-red-500 group-hover:text-red-600" />
          <span className="flex-1 text-left font-semibold text-red-500 group-hover:text-red-600">
            Sign Out
          </span>
        </motion.button>

        {/* Version Info */}
        <div className="text-center pt-4 pb-8">
          <p className="text-xs text-gray-400">
            BayaniHire v1.0.0
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Made with ❤️ in the Philippines
          </p>
        </div>
      </div>
    </div>
  );
};
