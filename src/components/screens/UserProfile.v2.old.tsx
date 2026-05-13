import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Edit2,
  MapPin,
  Star,
  CheckCircle,
  Award,
  Settings,
  Image,
  Briefcase,
  Users,
  Calendar,
  Plus,
  MessageSquare,
  Clock,
  Grid3x3,
  Building2,
  TrendingUp,
  Mail,
  DollarSign,
} from 'lucide-react';
import { Button, Badge } from '../ui';
import { AccountType, Testimonial, PortfolioItem } from '../../types/matching';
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
    portfolioItems?: PortfolioItem[]; // Categorized portfolio
    testimonials?: Testimonial[]; // Reviews
    // Optional account-type specific fields
    availableNow?: boolean;
    hourlyRate?: number;
    activeJobsCount?: number;
    companyName?: string;
    totalEarnings?: number; // For freelancers
    pendingInvitations?: number; // For freelancers
  };
  isOwnProfile?: boolean;
  currentAccountType?: AccountType;
  onEdit?: () => void;
  onSettings?: () => void;
  onVerify?: () => void;
  onSwitchAccountType?: (type: AccountType) => void;
  // Freelancer actions
  onManageAvailability?: () => void;
  onViewEarnings?: () => void;
  onViewPastJobs?: () => void;
  onViewInvitations?: () => void;
  // Hiring Manager actions
  onPostJob?: () => void;
  onViewJobs?: () => void;
}

export const UserProfileV2: React.FC<UserProfileV2Props> = ({
  user,
  isOwnProfile = false,
  currentAccountType = 'freelancer',
  onEdit,
  onSettings,
  onVerify,
  onSwitchAccountType,
  onManageAvailability,
  onViewEarnings,
  onViewPastJobs,
  onViewInvitations,
  onPostJob,
  onViewJobs,
}) => {
  const isFreelancer = currentAccountType === 'freelancer';
  const isHiringManager = currentAccountType === 'hiring-manager';
  
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio' | 'reviews' | 'projects'>('about');
  
  // Determine tabs based on account type
  const tabs = isFreelancer
    ? ['about', 'portfolio', 'reviews'] as const
    : ['about', 'reviews', 'projects'] as const;
  
  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-32">{/* Added pb-32 for proper bottom padding */}
      {/* Header */}
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-[#16A696] to-[#0E7A6F]" />
        
        {isOwnProfile && onSettings && (
          <button
            onClick={onSettings}
            className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur rounded-full hover:bg-white/30 transition-colors"
          >
            <Settings className="w-6 h-6 text-white" />
          </button>
        )}
        
        {/* Avatar */}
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
                <Badge variant="success">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Verified
                </Badge>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="mt-20 px-6">
        {/* Name and Info */}
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <h1 className="text-3xl font-bold text-gray-900">
              {user.name}, {user.age}
            </h1>
            {isOwnProfile && onEdit && (
              <button
                onClick={onEdit}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <Edit2 className="w-5 h-5 text-gray-600" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 text-gray-600 mb-2">
            <MapPin className="w-4 h-4" />
            <span>{user.location}</span>
          </div>
          
          {/* Account Type Badge */}
          <div className="flex items-center justify-center gap-2 mb-3">
            {isFreelancer ? (
              <Badge variant="default" size="md">
                <Briefcase className="w-3 h-3 mr-1" />
                Freelancer
              </Badge>
            ) : (
              <Badge variant="secondary" size="md">
                <Users className="w-3 h-3 mr-1" />
                Hiring Manager
              </Badge>
            )}
          </div>
          
          {/* Account Switch (for own profile) */}
          {isOwnProfile && onSwitchAccountType && (
            <button
              onClick={() => onSwitchAccountType(isFreelancer ? 'hiring-manager' : 'freelancer')}
              className="text-sm text-[#16A696] hover:text-[#0E7A6F] font-medium"
            >
              Switch to {isFreelancer ? 'Hiring Manager' : 'Freelancer'}
            </button>
          )}
        </div>

        {/* Freelancer-specific: Availability Status */}
        {isFreelancer && user.availableNow !== undefined && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-4 p-4 rounded-2xl border-2 ${
              user.availableNow
                ? 'bg-green-50 border-green-200'
                : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    user.availableNow ? 'bg-green-500' : 'bg-gray-400'
                  }`}
                />
                <span
                  className={`font-semibold ${
                    user.availableNow ? 'text-green-700' : 'text-gray-600'
                  }`}
                >
                  {user.availableNow ? 'Available Now' : 'Currently Unavailable'}
                </span>
              </div>
              {isOwnProfile && onManageAvailability && (
                <button
                  onClick={onManageAvailability}
                  className="flex items-center gap-1 text-sm text-[#16A696] hover:text-[#0E7A6F] font-medium"
                >
                  <Calendar className="w-4 h-4" />
                  Manage
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* Hiring Manager-specific: Company Info */}
        {isHiringManager && user.companyName && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-white rounded-2xl shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#16A696]" />
              <span className="font-semibold text-gray-900">{user.companyName}</span>
            </div>
          </motion.div>
        )}

        {/* Verification CTA */}
        {isOwnProfile && !user.verified && onVerify && (
          <motion.div
            className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-2xl"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Get Verified</h3>
                <p className="text-sm text-gray-700 mb-3">
                  Verified profiles get 3x more matches
                </p>
                <Button size="sm" onClick={onVerify}>
                  Start Verification
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Action Buttons */}
        {isOwnProfile && (
          <div className="mb-6 space-y-3">
            {/* Freelancer Quick Actions */}
            {isFreelancer && (
              <>
                {onViewEarnings && (
                  <button
                    onClick={onViewEarnings}
                    className="w-full p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-d10 rounded-full flex items-center justify-center">
                        <TrendingUp className="w-5 h-5 text-d60" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-gray-900">Total Earnings</p>
                        <p className="text-sm text-gray-600">
                          {user.totalEarnings ? `₱${user.totalEarnings.toLocaleString()}` : 'View breakdown'}
                        </p>
                      </div>
                    </div>
                    <MessageSquare className="w-5 h-5 text-gray-400" />
                  </button>
                )}

                {onViewInvitations && (
                  <button
                    onClick={onViewInvitations}
                    className="w-full p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-a10 rounded-full flex items-center justify-center">
                        <Mail className="w-5 h-5 text-a50" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-gray-900">Job Invitations</p>
                        <p className="text-sm text-gray-600">
                          {user.pendingInvitations ? `${user.pendingInvitations} pending` : 'View all invitations'}
                        </p>
                      </div>
                    </div>
                    {user.pendingInvitations && user.pendingInvitations > 0 && (
                      <Badge variant="default">{user.pendingInvitations}</Badge>
                    )}
                  </button>
                )}

                {onViewPastJobs && (
                  <button
                    onClick={onViewPastJobs}
                    className="w-full p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-g10 rounded-full flex items-center justify-center">
                        <Briefcase className="w-5 h-5 text-g60" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-gray-900">Past Jobs</p>
                        <p className="text-sm text-gray-600">{user.completedJobs} completed</p>
                      </div>
                    </div>
                    <MessageSquare className="w-5 h-5 text-gray-400" />
                  </button>
                )}

                {onManageAvailability && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={onManageAvailability}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Manage Availability
                  </Button>
                )}
              </>
            )}

            {/* Hiring Manager Actions */}
            {isHiringManager && onPostJob && (
              <Button
                className="w-full bg-[#16A696] hover:bg-[#0E7A6F]"
                onClick={onPostJob}
              >
                <Plus className="w-4 h-4 mr-2" />
                Post a Job
              </Button>
            )}
          </div>
        )}
        
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-white rounded-2xl shadow-sm">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-yellow-500 mb-1">
              <Star className="w-5 h-5 fill-current" />
              <span className="text-2xl font-bold text-gray-900">{user.rating}</span>
            </div>
            <p className="text-xs text-gray-600">{user.reviewCount} reviews</p>
          </div>
          <div className="text-center border-x border-gray-200">
            <p className="text-2xl font-bold text-gray-900 mb-1">
              {isHiringManager && user.activeJobsCount !== undefined
                ? user.activeJobsCount
                : user.completedJobs}
            </p>
            <p className="text-xs text-gray-600">
              {isHiringManager ? 'Active Jobs' : 'Jobs done'}
            </p>
          </div>
          <div className="text-center">
            {isFreelancer && user.hourlyRate ? (
              <>
                <p className="text-2xl font-bold text-gray-900 mb-1">₱{user.hourlyRate}</p>
                <p className="text-xs text-gray-600">Per hour</p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold text-gray-900 mb-1">{user.responseTime}</p>
                <p className="text-xs text-gray-600">Response</p>
              </>
            )}
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-200 overflow-x-auto">
          {tabs.includes('about') && (
            <button
              onClick={() => setActiveTab('about')}
              className={`pb-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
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
          )}
          
          {tabs.includes('portfolio') && (
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`pb-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
                activeTab === 'portfolio' ? 'text-[#16A696]' : 'text-gray-600'
              }`}
            >
              Portfolio ({user.portfolioItems?.length || user.portfolio.length})
              {activeTab === 'portfolio' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                  layoutId="profile-tab-indicator"
                />
              )}
            </button>
          )}

          {tabs.includes('reviews') && (
            <button
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
                activeTab === 'reviews' ? 'text-[#16A696]' : 'text-gray-600'
              }`}
            >
              Reviews ({user.reviewCount})
              {activeTab === 'reviews' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                  layoutId="profile-tab-indicator"
                />
              )}
            </button>
          )}
          
          {tabs.includes('projects') && (
            <button
              onClick={() => setActiveTab('projects')}
              className={`pb-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
                activeTab === 'projects' ? 'text-[#16A696]' : 'text-gray-600'
              }`}
            >
              {isOwnProfile ? 'My Jobs' : 'Active Jobs'}
              {activeTab === 'projects' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                  layoutId="profile-tab-indicator"
                />
              )}
            </button>
          )}
        </div>
        
        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-6"
            >
              {/* Bio */}
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">About</h3>
                <p className="text-gray-700 leading-relaxed">{user.bio}</p>
              </div>
              
              {/* Skills */}
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  {isFreelancer ? 'Skills & Expertise' : 'Looking For'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.skills.map((skill, idx) => {
                    const variants: Array<'default' | 'secondary' | 'success'> = ['default', 'secondary', 'success'];
                    return (
                      <Badge key={skill} variant={variants[idx % 3]} size="md">
                        {skill}
                      </Badge>
                    );
                  })}
                </div>
              </div>
              
              {/* Member Since */}
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <Award className="w-6 h-6 text-[#16A696]" />
                  <div>
                    <p className="text-sm text-gray-600">Member since</p>
                    <p className="font-semibold text-gray-900">{user.memberSince}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          
          {activeTab === 'portfolio' && isFreelancer && (
            <motion.div
              key="portfolio"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
            >
              {user.portfolioItems && user.portfolioItems.length > 0 ? (
                <div className="space-y-6">
                  {/* Group portfolio items by skill category */}
                  {Object.entries(
                    user.portfolioItems.reduce((acc, item) => {
                      if (!acc[item.skillCategory]) {
                        acc[item.skillCategory] = [];
                      }
                      acc[item.skillCategory].push(item);
                      return acc;
                    }, {} as Record<string, PortfolioItem[]>)
                  ).map(([skill, items]) => (
                    <div key={skill} className="bg-white rounded-2xl p-4 shadow-sm">
                      <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-[#16A696]" />
                        {skill}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {items.map((item) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="aspect-square rounded-xl overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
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
                  
                  {isOwnProfile && (
                    <button className="w-full py-3 border-2 border-dashed border-gray-300 hover:border-[#16A696] rounded-2xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-[#16A696] transition-colors">
                      <Image className="w-8 h-8" />
                      <span className="text-sm font-medium">Add More Photos</span>
                    </button>
                  )}
                </div>
              ) : user.portfolio.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {user.portfolio.map((photo, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="aspect-square rounded-xl overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                    >
                      <img src={photo} alt={`Portfolio ${index + 1}`} className="w-full h-full object-cover" />
                    </motion.div>
                  ))}
                  
                  {isOwnProfile && (
                    <button className="aspect-square rounded-xl border-2 border-dashed border-gray-300 hover:border-[#16A696] flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-[#16A696] transition-colors">
                      <Image className="w-8 h-8" />
                      <span className="text-sm font-medium">Add Photo</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-300">
                  <Grid3x3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">
                    {isOwnProfile ? 'Showcase your work' : 'No portfolio yet'}
                  </p>
                  {isOwnProfile && (
                    <Button size="sm">
                      <Image className="w-4 h-4 mr-2" />
                      Add Photos
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'reviews' && (
            <motion.div
              key="reviews"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
            >
              {user.testimonials && user.testimonials.length > 0 ? (
                <ReviewsTab testimonials={user.testimonials} overallRating={user.rating} />
              ) : (
                <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-300">
                  <Star className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">
                    {isOwnProfile ? 'No reviews yet' : 'No reviews to show'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {isOwnProfile 
                      ? 'Complete jobs to receive reviews from clients'
                      : 'Reviews from past clients will appear here'}
                  </p>
                </div>
              )}
            </motion.div>
          )}
          
          {activeTab === 'projects' && isHiringManager && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              {/* Jobs List Placeholder */}
              {user.activeJobsCount && user.activeJobsCount > 0 ? (
                <div className="space-y-3">
                  {/* Mock job cards */}
                  {[...Array(Math.min(user.activeJobsCount, 3))].map((_, idx) => (
                    <div key={idx} className="bg-white rounded-2xl p-5 shadow-sm">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-1">
                            Job Title #{idx + 1}
                          </h4>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPin className="w-3 h-3" />
                            <span>Location</span>
                            <span>•</span>
                            <span>₱500-₱1000</span>
                          </div>
                        </div>
                        <Badge variant="success" size="sm">Active</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        Job description goes here...
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          5 applicants
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Posted 2 days ago
                        </span>
                      </div>
                    </div>
                  ))}
                  
                  {isOwnProfile && onViewJobs && (
                    <button
                      onClick={onViewJobs}
                      className="w-full py-3 text-[#16A696] hover:text-[#0E7A6F] font-medium text-sm"
                    >
                      View All Jobs →
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-300">
                  <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">
                    {isOwnProfile ? 'No active jobs posted' : 'No active jobs'}
                  </p>
                  {isOwnProfile && onPostJob && (
                    <Button onClick={onPostJob}>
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
    </div>
  );
};

export default UserProfileV2;

