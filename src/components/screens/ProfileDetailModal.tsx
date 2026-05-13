import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  Ban,
  Briefcase,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Flag,
  Handshake,
  Image,
  MapPin,
  MessageSquare,
  Shield,
  Star,
  TrendingUp,
  UserX,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { calculateDistance } from '../../lib/matchingAlgorithm';
import { blockUser, reportUser } from '../../lib/safetyFeatures';
import { UserProfile } from '../../types/matching';
import { Badge, Button } from '../ui';
import { CertificationsTab } from './CertificationsTab';
import { PortfolioTab } from './PortfolioTab';
import { ReviewsTab } from './ReviewsTab';

interface ProfileDetailModalProps {
  profile: UserProfile;
  currentUser: UserProfile;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
  isMatched?: boolean; // New prop to show Messages tab
  onUnmatch?: () => void; // Unmatch callback for matched profiles
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  profile,
  currentUser,
  onClose,
  onLike,
  onPass,
  isMatched = false,
  onUnmatch,
}) => {
  // Safely calculate distance with fallback
  const distance =
    currentUser?.location?.lat && profile?.location?.lat
      ? calculateDistance(
          currentUser.location.lat,
          currentUser.location.lng,
          profile.location.lat,
          profile.location.lng,
        )
      : 0; // Default to 0 if location data is missing

  // For MVP, use single photo if available
  const photos = profile.photoURL
    ? [profile.photoURL]
    : ['https://via.placeholder.com/400x600?text=No+Photo'];
  const [currentPhotoIndex, setCurrentPhotoIndex] = React.useState(0);
  // Auto-switch to messages tab if viewing a matched profile
  const [activeTab, setActiveTab] = useState<
    'overview' | 'portfolio' | 'certifications' | 'reviews' | 'messages'
  >(isMatched ? 'messages' : 'overview');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [reportReason, setReportReason] = useState<string>('');
  const [reportDescription, setReportDescription] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);

  const handleReport = async () => {
    if (!reportReason || !reportDescription.trim()) {
      alert('Please select a reason and provide a description');
      return;
    }

    setIsReporting(true);
    try {
      await reportUser(currentUser.id, profile.id, reportReason as any, reportDescription);
      alert('Report submitted successfully. Our team will review it shortly.');
      setShowReportModal(false);
      setReportReason('');
      setReportDescription('');
    } catch (error) {
      console.error('Error reporting user:', error);
      alert('Failed to submit report. Please try again.');
    } finally {
      setIsReporting(false);
    }
  };

  const handleBlock = async () => {
    setIsBlocking(true);
    try {
      await blockUser(currentUser.id, profile.id, 'Blocked via profile view');
      alert(
        `${profile.name} has been blocked. They will no longer appear in your recommendations.`,
      );
      setShowBlockConfirm(false);
      onClose(); // Close modal after blocking
    } catch (error) {
      console.error('Error blocking user:', error);
      alert('Failed to block user. Please try again.');
    } finally {
      setIsBlocking(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/50"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="absolute inset-0 bg-white rounded-t-3xl overflow-hidden flex flex-col"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        style={{ top: '10%' }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-lg"
        >
          <X className="w-6 h-6 text-gray-700" />
        </button>

        {/* Report Button */}
        <button
          onClick={() => setShowReportModal(true)}
          className="absolute top-4 left-4 z-10 w-10 h-10 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-lg hover:bg-red-50 transition-colors"
          title="Report user"
        >
          <Flag className="w-5 h-5 text-gray-700" />
        </button>

        {/* Photo Gallery */}
        <div className="relative h-80 bg-gray-200">
          <img
            src={photos[currentPhotoIndex]}
            alt={profile.name}
            className="w-full h-full object-cover"
          />

          {/* Photo Indicators */}
          {photos.length > 1 && (
            <div className="absolute top-4 left-4 right-16 flex gap-1">
              {photos.map((_, index) => (
                <div
                  key={index}
                  className={`flex-1 h-1 rounded-full ${
                    index === currentPhotoIndex ? 'bg-white' : 'bg-white/30'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Photo Navigation */}
          {photos.length > 1 && (
            <div className="absolute inset-0 flex">
              <button
                className="flex-1"
                onClick={() => setCurrentPhotoIndex(Math.max(0, currentPhotoIndex - 1))}
              />
              <button
                className="flex-1"
                onClick={() =>
                  setCurrentPhotoIndex(Math.min(photos.length - 1, currentPhotoIndex + 1))
                }
              />
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 bg-white">
          <div className="flex overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-[#16A696] text-[#16A696]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'portfolio'
                  ? 'border-[#16A696] text-[#16A696]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Image className="w-4 h-4" />
              Portfolio
              {profile.portfolioItems && profile.portfolioItems.length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {profile.portfolioItems.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('certifications')}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'certifications'
                  ? 'border-[#16A696] text-[#16A696]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Award className="w-4 h-4" />
              Certifications
              {profile.certifications && profile.certifications.length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {profile.certifications.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === 'reviews'
                  ? 'border-[#16A696] text-[#16A696]'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Reviews
              {profile.testimonials && profile.testimonials.length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {profile.testimonials.length}
                </span>
              )}
            </button>
            {isMatched && (
              <button
                onClick={() => setActiveTab('messages')}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors relative ${
                  activeTab === 'messages'
                    ? 'border-[#16A696] text-[#16A696]'
                    : 'border-transparent text-[#16A696] hover:text-[#138876]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Messages
                {activeTab !== 'messages' && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-[#16A696] rounded-full animate-pulse"></span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Safe Meetup Guidelines Banner */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-amber-900 text-sm mb-1">Safety First</h4>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Always meet in public places, verify credentials, and share your location
                        with trusted contacts.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Header */}
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h2 className="text-3xl font-bold text-gray-900">{profile.name}</h2>
                      <div className="flex items-center gap-2 mt-1 text-gray-600">
                        <MapPin className="w-4 h-4" />
                        <span>{distance.toFixed(1)} km away</span>
                      </div>
                      {profile.location.address && (
                        <p className="text-sm text-gray-500 mt-1">{profile.location.address}</p>
                      )}
                    </div>
                    {profile.verificationTier && profile.verificationTier >= 2 && (
                      <Badge variant="success">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Tier {profile.verificationTier}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Bio & Tagline */}
                {(profile.tagline || profile.bio) && (
                  <div>
                    {profile.tagline && (
                      <div className="flex items-center gap-2 mb-2">
                        <Briefcase className="w-4 h-4 text-gray-500" />
                        <p className="text-sm font-medium text-gray-700">{profile.tagline}</p>
                      </div>
                    )}
                    {profile.bio && <p className="text-gray-700 leading-relaxed">{profile.bio}</p>}
                  </div>
                )}

                {/* Years of Experience */}
                {profile.yearsOfExperience && (
                  <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 rounded-xl">
                    <Award className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold text-blue-900">
                      {profile.yearsOfExperience}{' '}
                      {profile.yearsOfExperience === 1 ? 'Year' : 'Years'} of Experience
                    </span>
                  </div>
                )}

                {/* Skills */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, idx) => {
                      // Alternate between brand colors for better visual hierarchy
                      const variants: Array<'default' | 'secondary' | 'success'> = [
                        'default',
                        'secondary',
                        'success',
                      ];
                      return (
                        <Badge key={skill} variant={variants[idx % 3]} size="md">
                          {skill}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                {/* Availability */}
                {profile.availability && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      Availability
                    </h3>
                    {profile.availability.availableNow && (
                      <div className="px-3 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium inline-block">
                        Available Now
                      </div>
                    )}
                  </div>
                )}

                {/* Stats/Reputation */}
                {(profile.rating || profile.completionRate || profile.responseTime) && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Reputation
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {profile.rating && (
                        <div className="p-4 bg-gray-50 rounded-xl text-center">
                          <div className="flex items-center justify-center gap-1 text-yellow-500 mb-1">
                            <Star className="w-5 h-5 fill-current" />
                            <span className="text-2xl font-bold text-gray-900">
                              {profile.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">Average Rating</p>
                        </div>
                      )}
                      {profile.completionRate !== undefined && (
                        <div className="p-4 bg-gray-50 rounded-xl text-center">
                          <p className="text-2xl font-bold text-gray-900 mb-1">
                            {profile.completionRate}%
                          </p>
                          <p className="text-xs text-gray-600">Completion Rate</p>
                        </div>
                      )}
                      {profile.responseTime !== undefined && (
                        <div className="p-4 bg-gray-50 rounded-xl text-center">
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span className="text-2xl font-bold text-gray-900">
                              {profile.responseTime}h
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">Response Time</p>
                        </div>
                      )}
                      {/* Would hire again placeholder - will be calculated from reviews */}
                      {profile.completionRate && profile.completionRate > 90 && (
                        <div className="p-4 bg-green-50 rounded-xl text-center border border-green-200">
                          <p className="text-2xl font-bold text-green-700 mb-1">95%</p>
                          <p className="text-xs text-green-700 font-medium">Would Hire Again</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Languages & Service Areas */}
                {(profile.languages || profile.serviceAreas) && (
                  <div className="grid grid-cols-1 gap-4">
                    {profile.languages && profile.languages.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Languages</h4>
                        <div className="flex flex-wrap gap-2">
                          {profile.languages.map((lang) => (
                            <Badge
                              key={lang}
                              variant="default"
                              className="bg-gray-100 text-gray-700"
                            >
                              {lang}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {profile.serviceAreas && profile.serviceAreas.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Service Areas</h4>
                        <div className="flex flex-wrap gap-2">
                          {profile.serviceAreas.map((area) => (
                            <Badge
                              key={area}
                              variant="default"
                              className="bg-gray-100 text-gray-700"
                            >
                              <MapPin className="w-3 h-3 mr-1" />
                              {area}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Work History */}
                {profile.workHistory && profile.workHistory.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Briefcase className="w-5 h-5" />
                      Work History
                    </h3>
                    <div className="space-y-3">
                      {profile.workHistory.map((work) => (
                        <div key={work.id} className="p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-semibold text-gray-900">{work.role}</h4>
                              {work.company && (
                                <p className="text-sm text-gray-600">{work.company}</p>
                              )}
                            </div>
                            {work.isCurrentJob && (
                              <Badge variant="success" size="sm">
                                Current
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {work.startDate.toLocaleDateString()} -{' '}
                            {work.endDate ? work.endDate.toLocaleDateString() : 'Present'}
                          </p>
                          {work.description && (
                            <p className="text-sm text-gray-700">{work.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Member Since */}
                <div className="text-center text-sm text-gray-500">
                  Member since {profile.createdAt.toLocaleDateString()}
                </div>
              </div>
            )}

            {/* Portfolio Tab */}
            {activeTab === 'portfolio' && (
              <PortfolioTab items={profile.portfolioItems || []} skills={profile.skills} />
            )}

            {/* Certifications Tab */}
            {activeTab === 'certifications' && (
              <CertificationsTab certifications={profile.certifications || []} />
            )}

            {/* Reviews Tab */}
            {activeTab === 'reviews' && (
              <ReviewsTab
                testimonials={profile.testimonials || []}
                overallRating={profile.rating || 0}
              />
            )}

            {/* Messages Tab - Only for matched users */}
            {activeTab === 'messages' && isMatched && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-blue-900 text-sm mb-1">
                        Start a Conversation
                      </h4>
                      <p className="text-xs text-blue-800 leading-relaxed">
                        You matched with {profile.name}! Send them a message to get started.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Simple Message Interface */}
                <div className="space-y-3">
                  <div className="bg-gray-100 rounded-xl p-4 text-center text-gray-600 text-sm">
                    No messages yet. Say hello! 👋
                  </div>

                  {/* Message Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type a message..."
                      className="flex-1 h-12 px-4 bg-gray-100 rounded-xl text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#16A696]"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                          console.log('Send message:', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <button
                      className="px-6 h-12 bg-[#16A696] text-white rounded-xl font-medium hover:bg-[#138876] transition-colors"
                      onClick={() => {
                        const input = document.querySelector(
                          'input[placeholder="Type a message..."]',
                        ) as HTMLInputElement;
                        if (input && input.value.trim()) {
                          console.log('Send message:', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Send
                    </button>
                  </div>

                  <p className="text-xs text-gray-500 text-center">
                    💡 Tip: Start by introducing yourself and your project needs
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-6 bg-white border-t border-gray-200 space-y-3">
          {isMatched ? (
            // Matched Profile Actions
            <>
              <Button
                size="lg"
                fullWidth
                onClick={() => setActiveTab('messages')}
                icon={<MessageSquare className="w-5 h-5" />}
                className="bg-[#16A696] text-white hover:bg-[#138876] shadow-lg"
              >
                Send Message
              </Button>

              {/* Unmatch Button */}
              {onUnmatch && (
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to unmatch with ${profile.name}? This cannot be undone.`,
                      )
                    ) {
                      onUnmatch();
                    }
                  }}
                  className="w-full py-3 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 font-medium flex items-center justify-center gap-2 rounded-lg transition-colors"
                >
                  <UserX className="w-4 h-4" />
                  Unmatch
                </button>
              )}
            </>
          ) : (
            // Non-matched Profile Actions
            <>
              <div className="flex gap-3">
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1"
                  onClick={onPass}
                  icon={<Ban className="w-5 h-5" />}
                >
                  Pass
                </Button>
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={onLike}
                  icon={<Handshake className="w-5 h-5" />}
                >
                  Like
                </Button>
              </div>

              {/* Block Button */}
              <button
                onClick={() => setShowBlockConfirm(true)}
                className="w-full py-2 text-sm text-red-600 hover:text-red-700 font-medium flex items-center justify-center gap-2"
              >
                <UserX className="w-4 h-4" />
                Block {profile.name}
              </button>
            </>
          )}
        </div>

        {/* Floating Quick Message Button - Only for matched profiles on non-message tabs */}
        {isMatched && activeTab !== 'messages' && (
          <motion.button
            onClick={() => setActiveTab('messages')}
            className="fixed bottom-24 right-6 w-14 h-14 bg-[#16A696] text-white rounded-full shadow-2xl flex items-center justify-center z-30 hover:bg-[#138876] transition-all"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            <MessageSquare className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
          </motion.button>
        )}

        {/* Report Modal */}
        <AnimatePresence>
          {showReportModal && (
            <motion.div
              className="absolute inset-0 bg-black/50 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReportModal(false)}
            >
              <motion.div
                className="bg-white rounded-2xl p-6 max-w-md w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900">Report User</h3>
                  <button onClick={() => setShowReportModal(false)}>
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for reporting
                    </label>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16A696] focus:border-transparent"
                    >
                      <option value="">Select a reason</option>
                      <option value="harassment">Harassment or threatening behavior</option>
                      <option value="fake-profile">Fake or impersonated profile</option>
                      <option value="inappropriate-content">Inappropriate content</option>
                      <option value="spam">Spam or commercial solicitation</option>
                      <option value="safety-concern">Safety concern</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={reportDescription}
                      onChange={(e) => setReportDescription(e.target.value)}
                      placeholder="Please provide details about this report..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16A696] focus:border-transparent resize-none"
                    />
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="flex gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">
                        False reports may result in account suspension. Please only report genuine
                        concerns.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowReportModal(false)}
                      disabled={isReporting}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 bg-red-600 hover:bg-red-700"
                      onClick={handleReport}
                      disabled={isReporting || !reportReason || !reportDescription.trim()}
                    >
                      {isReporting ? 'Submitting...' : 'Submit Report'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Block Confirmation Modal */}
        <AnimatePresence>
          {showBlockConfirm && (
            <motion.div
              className="absolute inset-0 bg-black/50 flex items-center justify-center p-6 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBlockConfirm(false)}
            >
              <motion.div
                className="bg-white rounded-2xl p-6 max-w-sm w-full"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserX className="w-6 h-6 text-red-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Block {profile.name}?</h3>
                  <p className="text-sm text-gray-600 mb-6">
                    They won't be able to see your profile or contact you. You can unblock them
                    later in settings.
                  </p>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowBlockConfirm(false)}
                      disabled={isBlocking}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 bg-red-600 hover:bg-red-700"
                      onClick={handleBlock}
                      disabled={isBlocking}
                    >
                      {isBlocking ? 'Blocking...' : 'Block'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
