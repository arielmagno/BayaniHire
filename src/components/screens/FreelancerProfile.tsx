import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle,
  ChevronRight,
  Clock,
  Edit2,
  Languages,
  MapPin,
  MessageSquare,
  Plus,
  Settings,
  Star,
  TrendingUp,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { Certification, PortfolioItem, Testimonial, UserProfile } from '../../types/matching';
import { Avatar } from '../ui';
import { GrabBtn, StatsCard } from '../ui/GrabUI';

interface FreelancerProfileProps {
  profile: UserProfile;
  isOwnProfile?: boolean;
  onEdit?: () => void;
  onSettings?: () => void;
  onManageAvailability?: () => void;
  onAddPortfolio?: () => void;
  onAddCertification?: () => void;
  onSwitchToHiringManager?: () => void;
  onMessage?: () => void;
  onBook?: () => void;
}

export const FreelancerProfile: React.FC<FreelancerProfileProps> = ({
  profile,
  isOwnProfile = false,
  onEdit,
  onSettings,
  onManageAvailability,
  onAddPortfolio,
  onAddCertification,
  onSwitchToHiringManager,
  onMessage,
  onBook,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'portfolio' | 'certifications' | 'reviews'>(
    'about',
  );

  const memberSinceText = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Recently joined';

  return (
    <div className="min-h-screen bg-bg overflow-y-auto pb-24">
      {/* Hero Section */}
      <div className="relative h-[200px] bg-gradient-to-br from-d60 to-d90 overflow-hidden">
        {/* Decorative Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 border-2 border-wh rounded-full" />
          <div className="absolute bottom-8 left-8 w-24 h-24 border-2 border-wh rounded-full" />
        </div>

        {/* Settings Button */}
        {isOwnProfile && onSettings && (
          <button
            onClick={onSettings}
            className="absolute top-4 right-4 z-10 w-10 h-10 bg-wh/20 backdrop-blur-sm hover:bg-wh/30 rounded-full flex items-center justify-center transition-colors"
          >
            <Settings className="w-5 h-5 text-wh" />
          </button>
        )}

        {/* Avatar */}
        <div className="absolute bottom-[-36px] left-1/2 -translate-x-1/2 z-10">
          <div className="relative">
            <Avatar
              src={profile.photoURL}
              name={profile.name}
              size={72}
              className="border-4 border-wh shadow-[0_4px_20px_rgba(0,0,0,0.15)]"
            />

            {isOwnProfile && (
              <button className="absolute bottom-0 right-0 w-10 h-10 bg-d60 hover:bg-d70 rounded-full flex items-center justify-center shadow-md transition-colors">
                <Camera className="w-5 h-5 text-wh" />
              </button>
            )}

            {profile.verificationTier && profile.verificationTier >= 2 && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 bg-pos text-wh rounded-full text-xs font-semibold shadow-md">
                <CheckCircle className="w-3 h-3" />
                Verified
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 mt-12">
        {/* Name and Info */}
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-brand font-bold text-i0">{profile.name}</h1>
            {profile.age && (
              <span className="text-2xl font-brand font-bold text-i1">, {profile.age}</span>
            )}
          </div>

          {profile.tagline && (
            <p className="text-sm text-d60 font-medium mb-2">{profile.tagline}</p>
          )}

          <div className="flex items-center justify-center gap-1.5 text-i2 mb-1">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">
              {profile.location.address || profile.location.city || 'Location not set'}
            </span>
          </div>

          {profile.memberSince && <p className="text-xs text-i3">Member since {memberSinceText}</p>}
        </div>

        {/* Account Type Badge */}
        <div className="flex justify-center mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-d5 rounded-full">
            <Briefcase className="w-4 h-4 text-d60" />
            <span className="text-sm font-semibold text-d60">Freelancer</span>
          </div>
        </div>

        {/* Action Buttons */}
        {isOwnProfile ? (
          <div className="space-y-3 mb-6">
            <GrabBtn icon={Edit2} color="dagat" onClick={onEdit} className="w-full">
              Edit Profile
            </GrabBtn>

            <button
              onClick={onManageAvailability}
              className="w-full py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
            >
              <Calendar className="w-5 h-5" />
              Manage Availability
            </button>

            {onSwitchToHiringManager && (
              <button
                onClick={onSwitchToHiringManager}
                className="w-full py-3 bg-bg hover:bg-d5 text-i1 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Switch to Hiring Manager
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex gap-3 mb-6">
            <button
              onClick={onMessage}
              className="flex-1 py-3.5 bg-wh border-2 border-d60 text-d60 rounded-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-d5 transition-colors"
            >
              <MessageSquare className="w-5 h-5" />
              Message
            </button>
            <GrabBtn icon={Briefcase} color="dagat" onClick={onBook} className="flex-1">
              Book Now
            </GrabBtn>
          </div>
        )}

        {/* Availability Status */}
        {profile.availabilityCalendar && (
          <div
            className={`mb-4 p-4 rounded-xl border-2 ${
              profile.availabilityCalendar.availableNow
                ? 'bg-pos/10 border-pos'
                : 'bg-i4/20 border-i4'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  profile.availabilityCalendar.availableNow ? 'bg-pos' : 'bg-i4'
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  profile.availabilityCalendar.availableNow ? 'text-pos' : 'text-i2'
                }`}
              >
                {profile.availabilityCalendar.availableNow
                  ? 'Available Now'
                  : 'Currently Unavailable'}
              </span>
            </div>
          </div>
        )}

        {/* Stats */}
        <StatsCard
          stats={[
            {
              label: 'Rating',
              value: (
                <div className="flex items-center gap-1 justify-center">
                  <Star className="w-5 h-5 fill-g50 text-g50" />
                  <span>{profile.rating?.toFixed(1) || 'N/A'}</span>
                </div>
              ),
              sublabel: `${profile.reviewCount || 0} reviews`,
            },
            {
              label: 'Completion',
              value: `${profile.completionRate || 0}%`,
              sublabel: 'success rate',
            },
            {
              label: 'Response',
              value: profile.responseTime ? `${profile.responseTime}h` : 'N/A',
              sublabel: 'avg time',
            },
          ]}
          className="mb-6"
        />

        {/* Hourly Rate */}
        {profile.hourlyRate && (
          <div className="card-grab p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-i2 mb-1">Hourly Rate</p>
                <p className="text-2xl font-brand font-bold text-d60">
                  {formatPHP(profile.hourlyRate)}
                  <span className="text-sm text-i2 font-normal">/hour</span>
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-d60/30" />
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-5 border-b border-line overflow-x-auto scrollbar-hide">
          {['about', 'portfolio', 'certifications', 'reviews'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`pb-3 font-semibold text-sm whitespace-nowrap transition-colors relative ${
                activeTab === tab ? 'text-d60' : 'text-i2'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {activeTab === tab && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-d60 rounded-full"
                  layoutId="freelancer-tab-indicator"
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'about' && (
            <AboutTab profile={profile} isOwnProfile={isOwnProfile} onEdit={onEdit} />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioTab
              items={profile.portfolioItems || []}
              isOwnProfile={isOwnProfile}
              onAdd={onAddPortfolio}
            />
          )}

          {activeTab === 'certifications' && (
            <CertificationsTab
              certifications={profile.certifications || []}
              isOwnProfile={isOwnProfile}
              onAdd={onAddCertification}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsTab
              testimonials={profile.testimonials || []}
              rating={profile.rating}
              reviewCount={profile.reviewCount}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// About Tab Component
interface AboutTabProps {
  profile: UserProfile;
  isOwnProfile: boolean;
  onEdit?: () => void;
}

const AboutTab: React.FC<AboutTabProps> = ({ profile, isOwnProfile, onEdit }) => {
  return (
    <motion.div
      key="about"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {/* Bio */}
      {profile.bio && (
        <div className="card-grab p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-brand font-semibold text-i0">About Me</h3>
            {isOwnProfile && onEdit && (
              <button onClick={onEdit} className="p-2 hover:bg-d5 rounded-full transition-colors">
                <Edit2 className="w-4 h-4 text-i2" />
              </button>
            )}
          </div>
          <p className="text-sm text-i1 leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {/* Skills */}
      <div className="card-grab p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-brand font-semibold text-i0">
            Skills & Expertise
            <span className="text-xs text-i2 ml-2 font-normal">({profile.skills.length})</span>
          </h3>
          {isOwnProfile && onEdit && (
            <button onClick={onEdit} className="p-2 hover:bg-d5 rounded-full transition-colors">
              <Plus className="w-4 h-4 text-d60" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {profile.skills.map((skill, index) => (
            <span
              key={index}
              className="px-3 py-1.5 bg-d5 text-d70 rounded-full text-sm font-medium"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Experience */}
      {profile.yearsOfExperience && (
        <div className="card-grab p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-d5 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-d60" />
            </div>
            <div>
              <p className="text-sm text-i2">Years of Experience</p>
              <p className="text-xl font-brand font-bold text-i0">
                {profile.yearsOfExperience}+ years
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Languages */}
      {profile.languages && profile.languages.length > 0 && (
        <div className="card-grab p-5">
          <div className="flex items-center gap-2 mb-3">
            <Languages className="w-5 h-5 text-d60" />
            <h3 className="font-brand font-semibold text-i0">Languages</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.languages.map((lang, index) => (
              <span key={index} className="px-3 py-1.5 bg-bg text-i1 rounded-full text-sm">
                {lang}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Service Areas */}
      {profile.serviceAreas && profile.serviceAreas.length > 0 && (
        <div className="card-grab p-5">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-d60" />
            <h3 className="font-brand font-semibold text-i0">Service Areas</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.serviceAreas.map((area, index) => (
              <span key={index} className="px-3 py-1.5 bg-bg text-i1 rounded-full text-sm">
                {area}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Portfolio Tab Component
interface PortfolioTabProps {
  items: PortfolioItem[];
  isOwnProfile: boolean;
  onAdd?: () => void;
}

const PortfolioTab: React.FC<PortfolioTabProps> = ({ items, isOwnProfile, onAdd }) => {
  return (
    <motion.div
      key="portfolio"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {isOwnProfile && onAdd && (
        <button
          onClick={onAdd}
          className="w-full py-4 border-2 border-dashed border-d60 rounded-xl flex items-center justify-center gap-2 text-d60 font-semibold hover:bg-d5 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Portfolio Item
        </button>
      )}

      {items.length > 0 ? (
        items.map((item) => (
          <div key={item.id} className="card-grab p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-brand font-semibold text-i0 mb-1">{item.title}</h3>
                <p className="text-xs text-i2">{item.skillCategory}</p>
              </div>
              {item.budgetRange && (
                <span className="text-sm font-semibold text-d60">{item.budgetRange}</span>
              )}
            </div>

            {item.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                {item.images.map((img, index) => (
                  <div key={index} className="aspect-square rounded-lg overflow-hidden bg-d5">
                    <img
                      src={img}
                      alt={`${item.title} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-i1 mb-3">{item.description}</p>

            <div className="flex items-center gap-4 text-xs text-i3">
              {item.clientName && <span>Client: {item.clientName}</span>}
              {item.projectDuration && <span>Duration: {item.projectDuration}</span>}
              <span>{new Date(item.completedDate).toLocaleDateString()}</span>
            </div>
          </div>
        ))
      ) : (
        <div className="card-grab p-8 text-center">
          <Briefcase className="w-16 h-16 text-i3 mx-auto mb-4" />
          <p className="text-i2 mb-2">No portfolio items yet</p>
          {isOwnProfile && (
            <p className="text-sm text-i3">Showcase your best work to attract more clients</p>
          )}
        </div>
      )}
    </motion.div>
  );
};

// Certifications Tab Component
interface CertificationsTabProps {
  certifications: Certification[];
  isOwnProfile: boolean;
  onAdd?: () => void;
}

const CertificationsTab: React.FC<CertificationsTabProps> = ({
  certifications,
  isOwnProfile,
  onAdd,
}) => {
  return (
    <motion.div
      key="certifications"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {isOwnProfile && onAdd && (
        <button
          onClick={onAdd}
          className="w-full py-4 border-2 border-dashed border-d60 rounded-xl flex items-center justify-center gap-2 text-d60 font-semibold hover:bg-d5 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Certification
        </button>
      )}

      {certifications.length > 0 ? (
        certifications.map((cert) => (
          <div key={cert.id} className="card-grab p-5">
            <div className="flex items-start gap-4">
              {cert.imageUrl ? (
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-d5 flex-shrink-0">
                  <img src={cert.imageUrl} alt={cert.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-lg bg-d5 flex items-center justify-center flex-shrink-0">
                  <Award className="w-8 h-8 text-d60" />
                </div>
              )}

              <div className="flex-1">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-brand font-semibold text-i0">{cert.name}</h3>
                  {cert.verified && <CheckCircle className="w-5 h-5 text-pos flex-shrink-0" />}
                </div>
                <p className="text-sm text-i2 mb-2">{cert.issuer}</p>

                <div className="flex items-center gap-3 text-xs text-i3">
                  <span>Issued: {new Date(cert.issueDate).toLocaleDateString()}</span>
                  {cert.expiryDate && (
                    <span>Expires: {new Date(cert.expiryDate).toLocaleDateString()}</span>
                  )}
                </div>

                {cert.credentialId && (
                  <p className="text-xs text-i3 mt-2">ID: {cert.credentialId}</p>
                )}
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="card-grab p-8 text-center">
          <Award className="w-16 h-16 text-i3 mx-auto mb-4" />
          <p className="text-i2 mb-2">No certifications yet</p>
          {isOwnProfile && (
            <p className="text-sm text-i3">Add your certifications to build trust</p>
          )}
        </div>
      )}
    </motion.div>
  );
};

// Reviews Tab Component
interface ReviewsTabProps {
  testimonials: Testimonial[];
  rating?: number;
  reviewCount?: number;
}

const ReviewsTab: React.FC<ReviewsTabProps> = ({ testimonials, rating, reviewCount }) => {
  return (
    <motion.div
      key="reviews"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="space-y-4"
    >
      {/* Rating Summary */}
      <div className="card-grab p-6">
        <div className="text-center mb-4">
          <div className="text-5xl font-brand font-bold text-i0 mb-2">
            {rating?.toFixed(1) || 'N/A'}
          </div>
          <div className="flex items-center justify-center gap-1 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-6 h-6 ${rating && star <= rating ? 'fill-g50 text-g50' : 'text-i4'}`}
              />
            ))}
          </div>
          <p className="text-sm text-i2">{reviewCount || 0} reviews</p>
        </div>
      </div>

      {/* Testimonials */}
      {testimonials.length > 0 ? (
        testimonials.map((testimonial) => (
          <div key={testimonial.id} className="card-grab p-5">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-d5 flex items-center justify-center flex-shrink-0">
                <span className="text-lg font-bold text-d60">
                  {testimonial.clientName.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-i0">{testimonial.clientName}</p>
                <p className="text-xs text-i2">{testimonial.workType}</p>
                <div className="flex items-center gap-1 mt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= testimonial.rating ? 'fill-g50 text-g50' : 'text-i4'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span className="text-xs text-i3">
                {new Date(testimonial.completedDate).toLocaleDateString()}
              </span>
            </div>

            <p className="text-sm text-i1 mb-3">{testimonial.comment}</p>

            {testimonial.wouldHireAgain && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-pos/10 text-pos rounded-full text-xs font-semibold">
                <CheckCircle className="w-3 h-3" />
                Would hire again
              </div>
            )}

            {testimonial.photos && testimonial.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {testimonial.photos.map((photo, index) => (
                  <div key={index} className="aspect-square rounded-lg overflow-hidden bg-d5">
                    <img
                      src={photo}
                      alt={`Review ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      ) : (
        <div className="card-grab p-8 text-center">
          <MessageSquare className="w-16 h-16 text-i3 mx-auto mb-4" />
          <p className="text-i2 mb-2">No reviews yet</p>
          <p className="text-sm text-i3">Complete jobs to start receiving reviews</p>
        </div>
      )}
    </motion.div>
  );
};
