/**
 * EditProfileModal Component
 * Modal for editing user profile information
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Loader, Save, X } from 'lucide-react';
import React, { useState } from 'react';
import { updateUserProfile } from '../../lib/userAPI';
import { UserProfile } from '../../types/matching';
import { useErrorToast, useSuccessToast } from '../ui';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onSave: (updatedUser: Partial<UserProfile>) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const [profileType, setProfileType] = useState<'worker' | 'employer'>('worker');
  const [formData, setFormData] = useState({
    name: user.name || '',
    bio: user.bio || '',
    tagline: user.tagline || '',
    yearsOfExperience: user.yearsOfExperience || 0,
    hourlyRate: user.hourlyRate || 0,
    skills: user.skills || [],
    languages: user.languages || [],
    serviceAreas: user.serviceAreas || [],
  });

  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateUserProfile(user.id, formData);
      successToast('Profile updated successfully', 'Your changes have been saved.');
      onSave(formData);
      onClose();
    } catch (error) {
      console.error('Error updating profile:', error);
      errorToast('Failed to update profile', 'Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-50"
          />

          {/* Modal - with bottom padding to avoid menu overlap */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl bg-white rounded-2xl shadow-2xl z-50 max-h-[85vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 className="font-brand text-xl font-bold text-i0">Edit Profile</h2>
              <button onClick={onClose} className="p-2 hover:bg-bg rounded-full transition-colors">
                <X className="w-5 h-5 text-i2" />
              </button>
            </div>

            {/* Profile Type Selector */}
            <div className="px-6 pt-4 pb-2">
              <label className="block text-base font-body font-semibold text-i0 mb-3">
                Select Profile to Edit
              </label>
              <div className="flex gap-2 p-1 bg-bg border border-line rounded-xl">
                <button
                  onClick={() => setProfileType('worker')}
                  className={`flex-1 py-3 rounded-lg font-body font-semibold text-base transition-all ${
                    profileType === 'worker' ? 'bg-wh text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
                  }`}
                >
                  👷 Worker Profile
                </button>
                <button
                  onClick={() => setProfileType('employer')}
                  className={`flex-1 py-3 rounded-lg font-body font-semibold text-base transition-all ${
                    profileType === 'employer' ? 'bg-wh text-d60 shadow-sm' : 'text-i2 hover:bg-d5'
                  }`}
                >
                  🏗️ Employer Profile
                </button>
              </div>
            </div>

            {/* Content - with bottom padding for menu */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
              {/* Name */}
              <div>
                <label className="block text-base font-semibold text-i0 mb-2">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="Your full name"
                />
              </div>

              {/* Tagline */}
              <div>
                <label className="block text-base font-semibold text-i0 mb-2">Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => handleChange('tagline', e.target.value)}
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="e.g., Expert Carpenter with 10+ years experience"
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-base font-semibold text-i0 mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => handleChange('bio', e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent resize-none"
                  placeholder="Tell us about yourself..."
                />
              </div>

              {/* Years of Experience */}
              <div>
                <label className="block text-sm font-semibold text-i0 mb-2">
                  Years of Experience
                </label>
                <input
                  type="number"
                  value={formData.yearsOfExperience}
                  onChange={(e) => handleChange('yearsOfExperience', parseInt(e.target.value))}
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="0"
                  min="0"
                />
              </div>

              {/* Hourly Rate */}
              <div>
                <label className="block text-sm font-semibold text-i0 mb-2">Hourly Rate (₱)</label>
                <input
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) => handleChange('hourlyRate', parseInt(e.target.value))}
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="0"
                  min="0"
                />
              </div>

              {/* Languages */}
              <div>
                <label className="block text-sm font-semibold text-i0 mb-2">
                  Languages (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.languages.join(', ')}
                  onChange={(e) =>
                    handleChange(
                      'languages',
                      e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    )
                  }
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="e.g., Cebuano, Tagalog, English"
                />
              </div>

              {/* Service Areas */}
              <div>
                <label className="block text-sm font-semibold text-i0 mb-2">
                  Service Areas (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.serviceAreas.join(', ')}
                  onChange={(e) =>
                    handleChange(
                      'serviceAreas',
                      e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    )
                  }
                  className="w-full px-4 py-3 border border-line rounded-lg focus:ring-2 focus:ring-d60 focus:border-transparent"
                  placeholder="e.g., Cebu City, Mandaue, Lapu-Lapu"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-line bg-bg">
              <button
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-wh border border-line text-i0 font-body font-semibold rounded-lg hover:bg-d5 transition-colors"
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3 px-4 bg-d60 text-wh font-body font-semibold rounded-lg hover:bg-d70 transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
