import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle,
  ChevronRight,
  Edit,
  Image as ImageIcon,
  Mail,
  MapPin,
  Plus,
  Settings,
  Sparkles,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import { switchAccountType as switchAccountTypeAPI, updateAvailability } from '../../lib/userAPI';
import { formatPHP } from '../../lib/utils';
import { AccountType, PortfolioItem, Testimonial, UserProfile } from '../../types/matching';
import { Badge, Button, ToggleSwitch, useErrorToast, useInfoToast, useSuccessToast } from '../ui';
import { EditProfileModal } from './EditProfileModal';
import { PhotoUploadModal } from './PhotoUploadModal';
import { ReviewsTab } from './ReviewsTab';

interface UserProfileV2Props {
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
    portfolioItems?: PortfolioItem[];
    testimonials?: Testimonial[];
    availableNow?: boolean;
    hourlyRate?: number;
    activeJobsCount?: number;
    companyName?: string;
    totalEarnings?: number;
    pendingInvitations?: number;
  };
  isOwnProfile?: boolean;
  currentAccountType?: AccountType;
  onEdit?: () => void;
  onSettings?: () => void;
  onVerify?: () => void;
  onSwitchAccountType?: (type: AccountType) => void;
  onManageAvailability?: () => void;
  onViewEarnings?: () => void;
  onViewPastJobs?: () => void;
  onViewInvitations?: () => void;
  onToggleAvailability?: (available: boolean) => void;
  onPostJob?: () => void;
  onViewJobs?: () => void;
}

export const UserProfileV2: React.FC<UserProfileV2Props> = ({
  user,
  isOwnProfile = false,
  currentAccountType = 'freelancer',
  onEdit,
  onSettings,
  onSwitchAccountType,
  onManageAvailability,
  onViewEarnings,
  onViewPastJobs,
  onViewInvitations,
  onToggleAvailability,
  onPostJob,
  onViewJobs,
}) => {
  const isFreelancer = currentAccountType === 'freelancer';
  const isHiringManager = currentAccountType === 'hiring-manager';
  const successToast = useSuccessToast();
  const infoToast = useInfoToast();
  const errorToast = useErrorToast();

  const [activeTab, setActiveTab] = useState<'about' | 'portfolio' | 'reviews' | 'projects'>(
    'about',
  );
  const [availableNow, setAvailableNow] = useState(user.availableNow || false);
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [localUser, setLocalUser] = useState(user);

  const tabs = isFreelancer
    ? (['about', 'portfolio', 'reviews'] as const)
    : (['about', 'reviews', 'projects'] as const);

  const handleToggleAvailability = async (checked: boolean) => {
    if (isUpdatingAvailability) return;

    setIsUpdatingAvailability(true);
    const previousState = availableNow;

    // Optimistic update
    setAvailableNow(checked);

    try {
      // Call backend API
      await updateAvailability(user.id, checked);

      // Call parent callback if provided
      onToggleAvailability?.(checked);

      // Show success toast
      if (checked) {
        successToast(
          "You're now available!",
          "Clients can now book you for jobs. You'll receive notifications for new opportunities.",
        );
      } else {
        infoToast(
          "You're now unavailable",
          "You won't receive new job bookings until you turn this back on.",
        );
      }
    } catch (error) {
      // Revert on error
      setAvailableNow(previousState);
      console.error('Error updating availability:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isProfileNotFound =
        errorMessage.includes('not found') || errorMessage.includes('Profile');

      errorToast(
        'Failed to update availability',
        isProfileNotFound
          ? 'Please complete your profile setup first before changing availability.'
          : 'Please check your connection and try again.',
      );
    } finally {
      setIsUpdatingAvailability(false);
    }
  };

  const handleSwitchAccount = async (type: AccountType) => {
    if (isSwitchingAccount || currentAccountType === type) return;

    setIsSwitchingAccount(true);

    try {
      // Call backend API
      await switchAccountTypeAPI(user.id, type);

      // Call parent callback if provided
      onSwitchAccountType?.(type);

      infoToast(
        `Switched to ${type === 'freelancer' ? 'Freelancer' : 'Hiring Manager'}`,
        `You're now viewing your ${type === 'freelancer' ? 'freelancer' : 'hiring manager'} profile.`,
      );
    } catch (error) {
      console.error('Error switching account type:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isProfileNotFound =
        errorMessage.includes('not found') || errorMessage.includes('Profile');

      errorToast(
        'Failed to switch account',
        isProfileNotFound
          ? 'Your profile needs to be set up first. Please complete your profile information.'
          : 'Please check your connection and try again.',
      );
    } finally {
      setIsSwitchingAccount(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F8F9FA] to-[#EFF1F3] overflow-y-auto pb-32">
      {/* Header with enhanced gradient - More vibrant */}
      <div className="relative bg-gradient-to-br from-d60 via-d60 to-[#0D9488] pt-4 pb-6 overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-wh rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-wh rounded-full blur-3xl" />
        </div>

        {/* Settings Button - Top Right with pulse animation */}
        {isOwnProfile && onSettings && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onSettings}
            className="absolute top-4 right-5 w-10 h-10 bg-wh/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-wh/30 transition-all z-10 border border-wh/30"
          >
            <Settings className="w-5 h-5 text-wh" />
          </motion.button>
        )}

        {/* Profile Photo with enhanced animation */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="flex justify-center pt-2 relative z-10"
        >
          <div className="relative group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="w-24 h-24 rounded-full overflow-hidden border-4 border-wh shadow-2xl bg-i4 ring-4 ring-wh/20"
            >
              <img src={user.photo} alt={user.name} className="w-full h-full object-cover" />
            </motion.div>

            {isOwnProfile && (
              <motion.button
                whileHover={{ scale: 1.1, rotate: 15 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowPhotoModal(true)}
                className="absolute bottom-0 right-0 w-8 h-8 bg-gradient-to-br from-d60 to-d70 rounded-full flex items-center justify-center shadow-xl hover:shadow-2xl transition-all border-2 border-wh"
              >
                <Camera className="w-4 h-4 text-wh" />
              </motion.button>
            )}
          </div>
        </motion.div>

        {/* Name and Location with animation */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-center mt-3 px-5 relative z-10"
        >
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-brand font-bold text-wh drop-shadow-lg">
              {user.name}, {user.age}
            </h1>
            {user.verified && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 500 }}
              >
                <CheckCircle className="w-5 h-5 text-wh fill-wh drop-shadow-lg" />
              </motion.div>
            )}
          </div>
          <div className="flex items-center justify-center gap-1.5 text-wh/90 mt-1">
            <MapPin className="w-4 h-4" />
            <span className="text-sm drop-shadow">{user.location}</span>
          </div>
        </motion.div>

        {/* Account Type Switcher - Enhanced with better visual feedback */}
        {isOwnProfile && onSwitchAccountType && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mt-4 px-5 relative z-10"
          >
            <div className="inline-flex items-center gap-1 bg-wh/95 backdrop-blur-sm rounded-full p-1 shadow-2xl ring-1 ring-wh/50">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSwitchAccount('freelancer')}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all relative overflow-hidden ${
                  isFreelancer ? 'text-wh shadow-lg' : 'text-i1 hover:bg-i5'
                }`}
              >
                {isFreelancer && (
                  <motion.div
                    layoutId="account-switcher"
                    className="absolute inset-0 bg-gradient-to-r from-d60 to-d70 rounded-full"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Freelancer
                </span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSwitchAccount('hiring-manager')}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all relative overflow-hidden ${
                  isHiringManager ? 'text-wh shadow-lg' : 'text-i1 hover:bg-i5'
                }`}
              >
                {isHiringManager && (
                  <motion.div
                    layoutId="account-switcher"
                    className="absolute inset-0 bg-gradient-to-r from-d60 to-d70 rounded-full"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  Hiring Manager
                </span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Main Content - Better spacing and consistent design */}
      <div className="px-5 mt-6 space-y-4">
        {/* Availability Toggle Card - Enhanced with gradient accent */}
        {isFreelancer && isOwnProfile && onToggleAvailability && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className={`bg-gradient-to-br rounded-2xl p-5 shadow-xl hover:shadow-2xl transition-all ${
              availableNow ? 'from-pos/5 to-[#51CF66]/5' : 'from-i5 to-i4'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{
                    scale: availableNow ? [1, 1.2, 1] : 1,
                    opacity: availableNow ? [1, 0.7, 1] : 1,
                  }}
                  transition={{
                    repeat: availableNow ? Infinity : 0,
                    duration: 2,
                  }}
                  className={`w-4 h-4 rounded-full ${
                    availableNow ? 'bg-pos shadow-lg shadow-pos/50' : 'bg-i3'
                  }`}
                />
                <div>
                  <p className="font-bold text-i0 flex items-center gap-2">
                    {availableNow ? 'Available for Work' : 'Currently Unavailable'}
                    {availableNow && <Sparkles className="w-4 h-4 text-pos" />}
                  </p>
                  <p className="text-xs text-i2 mt-1">
                    {availableNow ? 'Clients can book you now' : 'Turn on to receive bookings'}
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={availableNow}
                onChange={handleToggleAvailability}
                size="md"
                disabled={isUpdatingAvailability}
              />
            </div>
          </motion.div>
        )}

        {/* Stats Card - Vibrant with colored accents */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
          whileHover={{ scale: 1.02, y: -2 }}
          className="bg-gradient-to-br from-wh to-i5/20 rounded-2xl p-6 shadow-xl hover:shadow-2xl"
        >
          <div className="grid grid-cols-3 gap-6">
            <motion.div whileHover={{ scale: 1.05 }} className="text-center group cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <motion.div whileHover={{ rotate: 360 }} transition={{ duration: 0.5 }}>
                  <Star className="w-5 h-5 fill-g50 text-g50 drop-shadow" />
                </motion.div>
                <span className="text-3xl font-bold bg-gradient-to-br from-g50 to-[#F59E0B] bg-clip-text text-transparent">
                  {user.rating}
                </span>
              </div>
              <p className="text-xs text-i2 font-medium">{user.reviewCount} reviews</p>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="text-center border-x border-i4 group cursor-pointer"
            >
              <p className="text-3xl font-bold bg-gradient-to-br from-d60 to-d70 bg-clip-text text-transparent mb-2">
                {isHiringManager && user.activeJobsCount !== undefined
                  ? user.activeJobsCount
                  : user.completedJobs}
              </p>
              <p className="text-xs text-i2 font-medium">
                {isHiringManager ? 'Active Jobs' : 'Jobs Done'}
              </p>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} className="text-center group cursor-pointer">
              {isFreelancer && user.hourlyRate ? (
                <>
                  <p className="text-3xl font-bold bg-gradient-to-br from-pos to-[#51CF66] bg-clip-text text-transparent mb-2">
                    ₱{user.hourlyRate}
                  </p>
                  <p className="text-xs text-i2 font-medium">Per hour</p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-i0 mb-2">{user.responseTime}</p>
                  <p className="text-xs text-i2 font-medium">Response</p>
                </>
              )}
            </motion.div>
          </div>
        </motion.div>

        {/* Quick Actions - Freelancer with vibrant colors and animations */}
        {isOwnProfile && isFreelancer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, staggerChildren: 0.08 }}
            className="space-y-3"
          >
            {onViewEarnings && (
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={onViewEarnings}
                className="w-full bg-gradient-to-br from-wh to-d10/30 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ rotate: 360, scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="w-12 h-12 bg-gradient-to-br from-d60 to-d70 rounded-xl flex items-center justify-center shadow-md shadow-d60/30"
                  >
                    <TrendingUp className="w-6 h-6 text-wh" />
                  </motion.div>
                  <div className="text-left">
                    <p className="font-bold text-i0 text-base">Total Earnings</p>
                    <p className="text-sm text-i2 font-medium">
                      {user.totalEarnings ? formatPHP(user.totalEarnings) : 'View breakdown'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-i3 group-hover:text-d60 group-hover:translate-x-1 transition-all" />
              </motion.button>
            )}

            {onViewInvitations && (
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={onViewInvitations}
                className="w-full bg-gradient-to-br from-wh to-a10/30 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <motion.div
                      whileHover={{ rotate: 360, scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                      className="w-12 h-12 bg-gradient-to-br from-a50 to-[#FF8C42] rounded-xl flex items-center justify-center shadow-md shadow-a50/30"
                    >
                      <Mail className="w-6 h-6 text-wh" />
                    </motion.div>
                    {user.pendingInvitations && user.pendingInvitations > 0 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 500 }}
                        className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-br from-neg to-[#FF6B6B] rounded-full flex items-center justify-center shadow-lg shadow-neg/50"
                      >
                        <span className="text-xs font-bold text-wh">{user.pendingInvitations}</span>
                      </motion.div>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-i0 text-base">Job Invitations</p>
                    <p className="text-sm text-i2 font-medium">
                      {user.pendingInvitations ? `${user.pendingInvitations} pending` : 'View all'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-i3 group-hover:text-a50 group-hover:translate-x-1 transition-all" />
              </motion.button>
            )}

            {onViewPastJobs && (
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={onViewPastJobs}
                className="w-full bg-gradient-to-br from-wh to-g10/30 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ rotate: 360, scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="w-12 h-12 bg-gradient-to-br from-g50 to-[#F59E0B] rounded-xl flex items-center justify-center shadow-md shadow-g50/30"
                  >
                    <Briefcase className="w-6 h-6 text-wh" />
                  </motion.div>
                  <div className="text-left">
                    <p className="font-bold text-i0 text-base">Past Jobs</p>
                    <p className="text-sm text-i2 font-medium">{user.completedJobs} completed</p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-i3 group-hover:text-g50 group-hover:translate-x-1 transition-all" />
              </motion.button>
            )}

            {onManageAvailability && (
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={onManageAvailability}
                className="w-full bg-gradient-to-br from-wh to-i5/50 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ rotate: 360, scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="w-12 h-12 bg-gradient-to-br from-i2 to-i3 rounded-xl flex items-center justify-center shadow-md"
                  >
                    <Calendar className="w-6 h-6 text-wh" />
                  </motion.div>
                  <p className="font-bold text-i0 text-base">Manage Availability</p>
                </div>
                <ChevronRight className="w-6 h-6 text-i3 group-hover:text-i1 group-hover:translate-x-1 transition-all" />
              </motion.button>
            )}
          </motion.div>
        )}

        {/* Quick Actions - Hiring Manager with vibrant button */}
        {isOwnProfile && isHiringManager && onPostJob && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
          >
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={onPostJob}
              className="w-full bg-gradient-to-r from-d60 to-d70 hover:from-d70 hover:to-d60 text-wh h-16 text-base font-bold shadow-2xl hover:shadow-xl rounded-2xl transition-all relative overflow-hidden group"
            >
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-wh/0 via-wh/20 to-wh/0"
                animate={{
                  x: ['-100%', '100%'],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 3,
                  ease: 'linear',
                }}
              />
              <span className="relative z-10 flex items-center justify-center gap-2">
                <Plus className="w-6 h-6" />
                Post a Job
                <Sparkles className="w-4 h-4" />
              </span>
            </motion.button>
          </motion.div>
        )}

        {/* Tabs with enhanced styling */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex gap-1 overflow-x-auto bg-gradient-to-br from-wh to-i5/30 rounded-2xl p-1.5 shadow-xl"
        >
          {tabs.map((tab, index) => (
            <motion.button
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3.5 px-5 rounded-xl text-sm font-bold transition-all whitespace-nowrap relative overflow-hidden ${
                activeTab === tab ? 'text-wh shadow-lg' : 'text-i2 hover:bg-wh/50 hover:text-i0'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute inset-0 bg-gradient-to-r from-d60 to-d70 rounded-xl"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative z-10">
                {tab === 'about' && 'About'}
                {tab === 'portfolio' &&
                  `Portfolio (${user.portfolioItems?.length || user.portfolio.length})`}
                {tab === 'reviews' && `Reviews (${user.reviewCount})`}
                {tab === 'projects' && (isOwnProfile ? 'My Jobs' : 'Active Jobs')}
              </span>
            </motion.button>
          ))}
        </motion.div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {/* Bio */}
              <div className="bg-wh rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-i2 uppercase tracking-wide">About</h3>
                  {isOwnProfile && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowEditModal(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-d10 text-d70 rounded-lg text-xs font-semibold hover:bg-d30 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Edit Profile
                    </motion.button>
                  )}
                </div>
                <p className="text-i0 leading-relaxed">{localUser.bio || user.bio}</p>
              </div>

              {/* Skills */}
              <div className="bg-wh rounded-2xl p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-i2 mb-3 uppercase tracking-wide">
                  {isFreelancer ? 'Skills & Expertise' : 'Looking For'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.skills.map((skill) => (
                    <Badge key={skill} variant="secondary" size="md" className="px-3 py-1.5">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Member Since */}
              <div className="bg-wh rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-d10 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-d60" />
                  </div>
                  <div>
                    <p className="text-sm text-i2">Member since</p>
                    <p className="font-semibold text-i0">{user.memberSince}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'portfolio' && isFreelancer && (
            <motion.div
              key="portfolio"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              {user.portfolioItems && user.portfolioItems.length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(
                    user.portfolioItems.reduce(
                      (acc, item) => {
                        if (!acc[item.skillCategory]) {
                          acc[item.skillCategory] = [];
                        }
                        acc[item.skillCategory].push(item);
                        return acc;
                      },
                      {} as Record<string, PortfolioItem[]>,
                    ),
                  ).map(([skill, items]) => (
                    <div key={skill} className="bg-wh rounded-2xl p-4 shadow-sm">
                      <h3 className="font-semibold text-i0 mb-3 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-d60" />
                        {skill}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {items.map((item) => (
                          <motion.div
                            key={item.id}
                            whileHover={{ scale: 1.02 }}
                            className="aspect-square rounded-xl overflow-hidden bg-i5 shadow-sm cursor-pointer"
                          >
                            {item.images[0] && (
                              <img
                                src={item.images[0]}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-wh rounded-2xl p-8 shadow-sm text-center">
                  <ImageIcon className="w-16 h-16 text-i3 mx-auto mb-3" />
                  <p className="text-i2 font-medium mb-2">
                    {isOwnProfile ? 'Showcase your work' : 'No portfolio yet'}
                  </p>
                  <p className="text-sm text-i3">
                    {isOwnProfile && 'Upload photos to attract more clients'}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'reviews' && (
            <motion.div
              key="reviews"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              {user.testimonials && user.testimonials.length > 0 ? (
                <div className="bg-wh rounded-2xl shadow-sm overflow-hidden">
                  <ReviewsTab testimonials={user.testimonials} overallRating={user.rating} />
                </div>
              ) : (
                <div className="bg-wh rounded-2xl p-8 shadow-sm text-center">
                  <Star className="w-16 h-16 text-i3 mx-auto mb-3" />
                  <p className="text-i2 font-medium mb-2">No reviews yet</p>
                  <p className="text-sm text-i3">
                    {isOwnProfile ? 'Complete jobs to receive reviews' : 'Reviews will appear here'}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'projects' && isHiringManager && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              {user.activeJobsCount && user.activeJobsCount > 0 ? (
                <div className="space-y-3">
                  {onViewJobs && (
                    <button
                      onClick={onViewJobs}
                      className="w-full bg-wh rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between"
                    >
                      <div className="text-left">
                        <p className="font-semibold text-i0 mb-1">View All Jobs</p>
                        <p className="text-sm text-i2">{user.activeJobsCount} active postings</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-i3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-wh rounded-2xl p-8 shadow-sm text-center">
                  <Briefcase className="w-16 h-16 text-i3 mx-auto mb-3" />
                  <p className="text-i2 font-medium mb-2">No active jobs</p>
                  {isOwnProfile && onPostJob && (
                    <Button onClick={onPostJob} size="sm" className="mt-3">
                      <Plus className="w-4 h-4 mr-2" />
                      Post Your First Job
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Photo Upload Modal */}
      <PhotoUploadModal
        isOpen={showPhotoModal}
        onClose={() => setShowPhotoModal(false)}
        userId={user.id}
        onPhotoUploaded={(photoURL) => {
          setLocalUser({ ...localUser, photo: photoURL });
        }}
      />

      {/* Edit Profile Modal */}
      {localUser.id && (
        <EditProfileModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          user={localUser as any as UserProfile}
          onSave={(updatedUser) => {
            // Update only the fields that exist in our local user type
            setLocalUser({
              ...localUser,
              name: updatedUser.name ?? localUser.name,
              bio: updatedUser.bio ?? localUser.bio,
              skills: updatedUser.skills ?? localUser.skills,
            } as any);
          }}
        />
      )}
    </div>
  );
};

export default UserProfileV2;
