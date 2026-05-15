import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Edit2, MapPin, Star, CheckCircle, Award, Settings, Grid3x3, Image } from 'lucide-react';
import { Button, Badge } from '../ui';

interface UserProfileProps {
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
}

export const UserProfile: React.FC<UserProfileProps> = ({
  user,
  isOwnProfile = false,
  onEdit,
  onSettings,
  onVerify,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio'>('about');
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] overflow-y-auto pb-20">
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-[#16A696] to-[#0E7A6F]" />
        
        {isOwnProfile && onSettings && (
          <button
            onClick={onSettings}
            className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur rounded-full hover:bg-white/30"
          >
            <Settings className="w-6 h-6 text-white" />
          </button>
        )}
        
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-16">
          <div className="relative">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-xl bg-gray-200">
              <img src={user.photo} alt={user.name} className="w-full h-full object-cover" />
            </div>
            
            {isOwnProfile && (
              <button className="absolute bottom-0 right-0 w-10 h-10 bg-[#16A696] hover:bg-[#0E7A6F] rounded-full flex items-center justify-center shadow-lg">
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
      
      <div className="mt-20 px-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <h1 className="text-3xl font-bold text-gray-900">
              {user.name}, {user.age}
            </h1>
            {isOwnProfile && onEdit && (
              <button
                onClick={onEdit}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <Edit2 className="w-5 h-5 text-gray-600" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 text-gray-600">
            <MapPin className="w-4 h-4" />
            <span>{user.location}</span>
          </div>
        </div>
        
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
        
        <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-white rounded-2xl shadow-sm">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-yellow-500 mb-1">
              <Star className="w-5 h-5 fill-current" />
              <span className="text-2xl font-bold text-gray-900">{user.rating}</span>
            </div>
            <p className="text-xs text-gray-600">{user.reviewCount} reviews</p>
          </div>
          <div className="text-center border-x border-gray-200">
            <p className="text-2xl font-bold text-gray-900 mb-1">{user.completedJobs}</p>
            <p className="text-xs text-gray-600">Jobs done</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900 mb-1">{user.responseTime}</p>
            <p className="text-xs text-gray-600">Response</p>
          </div>
        </div>
        
        <div className="flex gap-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('about')}
            className={`pb-3 font-medium text-sm transition-colors relative ${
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
            className={`pb-3 font-medium text-sm transition-colors relative ${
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
              <h3 className="text-lg font-semibold text-gray-900 mb-3">About Me</h3>
              <p className="text-gray-700 leading-relaxed">{user.bio}</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {user.skills.map((skill, idx) => {
                  // Alternate between brand colors for better visual hierarchy
                  const variants: Array<'default' | 'secondary' | 'success'> = ['default', 'secondary', 'success'];
                  return (
                    <Badge key={skill} variant={variants[idx % 3]} size="md">{skill}</Badge>
                  );
                })}
              </div>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Award className="w-6 h-6 text-[#16A696]" />
                <div>
                  <p className="text-sm text-gray-600">Member since</p>
                  <p className="font-semibold text-gray-900">{user.memberSince}</p>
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
                    className="aspect-square rounded-xl overflow-hidden bg-gray-200 shadow-sm"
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
              <div className="text-center py-12">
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
          </div>
        )}
      </div>
    </div>
  );
};
