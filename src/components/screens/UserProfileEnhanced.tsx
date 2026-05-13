import { motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Camera,
  CheckCircle,
  ChevronRight,
  Edit2,
  Grid3x3,
  Image,
  MapPin,
  Settings,
  Star,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { AccountType } from '../../types/matching';
import { SkillsSection } from './SkillsSection';

interface UserProfileEnhancedProps {
  user: {
    id: string;
    name: string;
    age: number;
    photo: string;
    location: string;
    bio: string;
    skills: string[];
    verified: boolean;
    rating: number;
    reviewCount: number;
    completedJobs: number;
    responseTime: string;
    memberSince: string;
    portfolio: string[];
  };
  isOwnProfile?: boolean;
  onEdit?: () => void;
  onSettings?: () => void;
  onVerify?: () => void;
  onSwitchAccountType?: (type: AccountType) => void;
  currentAccountType?: AccountType;
}

export const UserProfileEnhanced: React.FC<UserProfileEnhancedProps> = ({
  user,
  isOwnProfile = false,
  onEdit,
  onSettings,
  onVerify,
  onSwitchAccountType,
  currentAccountType = 'freelancer',
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio'>('about');
  const [skills, setSkills] = useState(user.skills);

  const handleAddSkill = (skill: string) => {
    setSkills((prev) => [...prev, skill]);
    // TODO: Save to backend
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
    // TODO: Save to backend
  };

  const accountTypeLabel = {
    freelancer: { label: 'Freelancer', sublabel: 'Nag-aalok ng Serbisyo', icon: Briefcase },
    'hiring-manager': {
      label: 'Hiring Manager',
      sublabel: 'Naghahanap ng Manggagawa',
      icon: Users,
    },
  };

  const currentType = accountTypeLabel[currentAccountType];
  const CurrentIcon = currentType.icon;

  return (
    <div className="min-h-screen bg-[#F8F9FA] overflow-y-auto pb-20">
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-[#16A696] to-[#0E7A6F]" />

        <div className="absolute top-4 right-4 flex gap-2">
          {isOwnProfile && onSettings && (
            <button
              onClick={onSettings}
              className="p-3 bg-black/20 hover:bg-black/30 backdrop-blur-sm rounded-full transition-colors"
            >
              <Settings className="w-5 h-5 text-white" />
            </button>
          )}
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 -bottom-16">
          <div className="relative">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-xl bg-gray-200">
              <img src={user.photo} alt={user.name} className="w-full h-full object-cover" />
            </div>

            {isOwnProfile && (
              <button className="absolute bottom-0 right-0 w-10 h-10 bg-[#16A696] hover:bg-[#0E7A6F] rounded-full flex items-center justify-center shadow-lg transition-colors">
                <Camera className="w-5 h-5 text-white" />
              </button>
            )}

            {user.verified && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                <div className="flex items-center gap-1 px-3 py-1 bg-[#51CF66] text-white rounded-full text-xs font-semibold shadow-md">
                  <CheckCircle className="w-3 h-3" />
                  Verified
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-20 px-6">
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-900">
              {user.name}, {user.age}
            </h1>
          </div>
          <div className="flex items-center justify-center gap-2 text-gray-600 mb-2">
            <MapPin className="w-4 h-4" />
            <span>{user.location}</span>
          </div>
        </div>

        {/* Prominent Edit Profile Button */}
        {isOwnProfile && onEdit && (
          <motion.button
            onClick={onEdit}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full mb-6 py-4 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-2xl font-semibold text-lg flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <Edit2 className="w-5 h-5" />
            Edit Profile
          </motion.button>
        )}

        {/* Profile Type Switcher */}
        {isOwnProfile && onSwitchAccountType && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-white rounded-2xl p-4 shadow-sm border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#16A696]/10 rounded-xl flex items-center justify-center">
                  <CurrentIcon className="w-6 h-6 text-[#16A696]" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{currentType.label}</p>
                  <p className="text-sm text-gray-600">{currentType.sublabel}</p>
                </div>
              </div>
              <button
                onClick={() =>
                  onSwitchAccountType(
                    currentAccountType === 'freelancer' ? 'hiring-manager' : 'freelancer',
                  )
                }
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-sm flex items-center gap-1 transition-colors"
              >
                Switch
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {isOwnProfile && !user.verified && onVerify && (
          <motion.div
            className="mb-6 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl shadow-sm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Get Verified & Stand Out!</h3>
                <p className="text-sm text-gray-700 mb-3">
                  Verified profiles get 3x more matches and appear at the top of searches
                </p>
                <button
                  onClick={onVerify}
                  className="px-5 py-2 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-medium transition-colors"
                >
                  Start Verification
                </button>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-3 gap-4 mb-6 p-5 bg-white rounded-2xl shadow-sm">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-yellow-500 mb-1">
              <Star className="w-5 h-5 fill-current" />
              <span className="text-2xl font-bold text-gray-900">{user.rating}</span>
            </div>
            <p className="text-xs text-gray-600 font-medium">{user.reviewCount} reviews</p>
          </div>
          <div className="text-center border-x border-gray-200">
            <p className="text-2xl font-bold text-gray-900 mb-1">{user.completedJobs}</p>
            <p className="text-xs text-gray-600 font-medium">Jobs done</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900 mb-1">{user.responseTime}</p>
            <p className="text-xs text-gray-600 font-medium">Response</p>
          </div>
        </div>

        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('about')}
            className={`pb-3 font-semibold text-base transition-colors relative ${
              activeTab === 'about' ? 'text-[#16A696]' : 'text-gray-600'
            }`}
          >
            About
            {activeTab === 'about' && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                layoutId="profile-tab-indicator"
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`pb-3 font-semibold text-base transition-colors relative ${
              activeTab === 'portfolio' ? 'text-[#16A696]' : 'text-gray-600'
            }`}
          >
            Portfolio ({user.portfolio.length})
            {activeTab === 'portfolio' && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                layoutId="profile-tab-indicator"
              />
            )}
          </button>
        </div>

        {activeTab === 'about' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900">About Me</h3>
                {isOwnProfile && onEdit && (
                  <button
                    onClick={onEdit}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Edit2 className="w-4 h-4 text-gray-600" />
                  </button>
                )}
              </div>
              <p className="text-gray-700 leading-relaxed">{user.bio}</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Skills & Expertise</h3>
                {isOwnProfile && (
                  <span className="text-xs text-gray-500">{skills.length} skills</span>
                )}
              </div>
              <SkillsSection
                skills={skills}
                isEditable={isOwnProfile}
                onAddSkill={handleAddSkill}
                onRemoveSkill={handleRemoveSkill}
              />
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#16A696]/10 rounded-xl flex items-center justify-center">
                  <Award className="w-6 h-6 text-[#16A696]" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 font-medium">Member since</p>
                  <p className="font-semibold text-gray-900 text-lg">{user.memberSince}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {user.portfolio.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {user.portfolio.map((photo, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className="aspect-square rounded-xl overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <img
                      src={photo}
                      alt={`Portfolio ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                ))}

                {isOwnProfile && (
                  <button className="aspect-square rounded-xl border-2 border-dashed border-gray-300 hover:border-[#16A696] hover:bg-[#16A696]/5 flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-[#16A696] transition-colors">
                    <Image className="w-8 h-8" />
                    <span className="text-sm font-medium">Add Photo</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-300">
                <Grid3x3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 mb-4 font-medium">
                  {isOwnProfile ? 'Showcase your work' : 'No portfolio yet'}
                </p>
                {isOwnProfile && (
                  <button className="px-6 py-3 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-semibold inline-flex items-center gap-2 transition-colors">
                    <Image className="w-5 h-5" />
                    Add Photos
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
