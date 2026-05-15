/**
 * ProfileSetupWizard Component
 * Multi-step guided profile setup after role selection
 * Collects necessary fields for Worker/Employer profiles
 */

import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Camera,
  MapPin,
  Wrench,
  FileText,
  DollarSign,
  Building2,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Briefcase,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AccountType, UserProfile } from '../../types/matching';

interface ProfileSetupWizardProps {
  accountType: AccountType | 'both';
  userId: string;
  initialName?: string;
  initialEmail?: string;
  initialPhotoURL?: string;
  onComplete: (profileData: Partial<UserProfile>) => Promise<void>;
}

type Step = 'photo' | 'basic' | 'location' | 'skills' | 'rate' | 'company';

export const ProfileSetupWizard: React.FC<ProfileSetupWizardProps> = ({
  accountType,
  userId,
  initialName = '',
  initialEmail = '',
  initialPhotoURL,
  onComplete,
}) => {
  const [currentStep, setCurrentStep] = useState<Step>('photo');
  const [loading, setLoading] = useState(false);

  // Form data
  const [photoURL, setPhotoURL] = useState(initialPhotoURL || '');
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState({
    address: '',
    city: '',
    lat: 14.5995, // Default: Metro Manila
    lng: 120.9842,
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [hourlyRate, setHourlyRate] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');

  const isWorker = accountType === 'freelancer' || accountType === 'both';
  const isEmployer = accountType === 'hiring-manager' || accountType === 'both';

  // Define step flow based on account type
  const getStepFlow = (): Step[] => {
    const baseSteps: Step[] = ['photo', 'basic', 'location'];
    
    if (isWorker && isEmployer) {
      return [...baseSteps, 'skills', 'rate', 'company'];
    } else if (isWorker) {
      return [...baseSteps, 'skills', 'rate'];
    } else {
      return [...baseSteps, 'company'];
    }
  };

  const steps = getStepFlow();
  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const handleComplete = async () => {
    setLoading(true);

    try {
      const profileData: Partial<UserProfile> = {
        id: userId,
        name,
        photoURL,
        bio,
        location,
        accountType: accountType === 'both' ? 'freelancer' : accountType, // Set primary account type
        createdAt: new Date(),
      };

      // Worker-specific fields
      if (isWorker) {
        profileData.skills = skills;
        profileData.hourlyRate = hourlyRate ? parseFloat(hourlyRate) : undefined;
        profileData.yearsOfExperience = yearsOfExperience ? parseInt(yearsOfExperience) : undefined;
      }

      // Employer-specific fields
      if (isEmployer) {
        profileData.companyInfo = {
          companyName,
          industry: companyIndustry,
          description: companyDescription,
        };
      }

      await onComplete(profileData);
    } catch (error) {
      console.error('Profile setup failed:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = (): boolean => {
    switch (currentStep) {
      case 'photo':
        return true; // Photo is optional
      case 'basic':
        return name.trim().length > 0 && bio.trim().length >= 20;
      case 'location':
        return location.address.trim().length > 0 && location.city.trim().length > 0;
      case 'skills':
        return skills.length >= 1;
      case 'rate':
        return hourlyRate.trim().length > 0 && parseFloat(hourlyRate) > 0;
      case 'company':
        return companyName.trim().length > 0;
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header with progress */}
      <div className="bg-wh border-b border-line px-6 py-4">
        <div className="flex items-center justify-between mb-3">
          {currentStepIndex > 0 && (
            <button
              onClick={handleBack}
              className="w-9 h-9 rounded-full bg-bg hover:bg-d10 flex items-center justify-center transition-colors"
            >
              <ArrowLeft size={18} className="text-i0" />
            </button>
          )}
          <div className={currentStepIndex === 0 ? 'w-9' : ''} />
          
          <h1 className="font-brand font-bold text-lg text-i0">
            Setup Profile
          </h1>
          
          <div className="w-9" />
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-bg rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="h-full bg-d60 rounded-full"
          />
        </div>

        <p className="text-center font-body text-xs text-i3 mt-2">
          Step {currentStepIndex + 1} of {steps.length}
        </p>
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="p-6"
          >
            {currentStep === 'photo' && (
              <PhotoStep photoURL={photoURL} setPhotoURL={setPhotoURL} />
            )}
            {currentStep === 'basic' && (
              <BasicInfoStep name={name} setName={setName} bio={bio} setBio={setBio} />
            )}
            {currentStep === 'location' && (
              <LocationStep location={location} setLocation={setLocation} />
            )}
            {currentStep === 'skills' && (
              <SkillsStep skills={skills} setSkills={setSkills} />
            )}
            {currentStep === 'rate' && (
              <RateStep
                hourlyRate={hourlyRate}
                setHourlyRate={setHourlyRate}
                yearsOfExperience={yearsOfExperience}
                setYearsOfExperience={setYearsOfExperience}
              />
            )}
            {currentStep === 'company' && (
              <CompanyStep
                companyName={companyName}
                setCompanyName={setCompanyName}
                companyIndustry={companyIndustry}
                setCompanyIndustry={setCompanyIndustry}
                companyDescription={companyDescription}
                setCompanyDescription={setCompanyDescription}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom CTA */}
      <div className="p-6 bg-wh border-t border-line">
        <button
          onClick={handleNext}
          disabled={!canProceed() || loading}
          className="w-full bg-a50 hover:bg-a60 disabled:bg-i3 disabled:cursor-not-allowed text-wh font-body font-bold text-base rounded-2xl py-4 flex items-center justify-center gap-2 shadow-lg transition-colors"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-wh/30 border-t-wh rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : currentStepIndex === steps.length - 1 ? (
            <>
              <span>Complete Setup</span>
              <CheckCircle size={20} strokeWidth={2.5} />
            </>
          ) : (
            <>
              <span>Continue</span>
              <ArrowRight size={20} strokeWidth={2.5} />
            </>
          )}
        </button>

        {currentStep !== 'basic' && currentStep !== 'location' && (
          <button
            onClick={handleNext}
            className="w-full text-center font-body text-sm text-i3 hover:text-i1 font-semibold transition-colors mt-3"
          >
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
};

// ============= STEP COMPONENTS =============

const PhotoStep: React.FC<{
  photoURL: string;
  setPhotoURL: (url: string) => void;
}> = ({ photoURL, setPhotoURL }) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Add your photo</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      Profiles with photos get 5x more responses
    </p>

    <div className="flex flex-col items-center">
      <div className="relative mb-6">
        {photoURL ? (
          <img
            src={photoURL}
            alt="Profile"
            className="w-32 h-32 rounded-full object-cover border-4 border-d60"
          />
        ) : (
          <div className="w-32 h-32 rounded-full bg-d10 flex items-center justify-center border-4 border-dashed border-d60">
            <User size={48} strokeWidth={1.5} className="text-d60" />
          </div>
        )}
        <button className="absolute bottom-0 right-0 w-10 h-10 bg-a50 rounded-full flex items-center justify-center shadow-lg">
          <Camera size={18} strokeWidth={2.5} className="text-wh" />
        </button>
      </div>

      <input
        type="url"
        value={photoURL}
        onChange={(e) => setPhotoURL(e.target.value)}
        placeholder="Enter photo URL"
        className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
      />
    </div>
  </div>
);

const BasicInfoStep: React.FC<{
  name: string;
  setName: (value: string) => void;
  bio: string;
  setBio: (value: string) => void;
}> = ({ name, setName, bio, setBio }) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Tell us about yourself</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      Help others get to know you better
    </p>

    <div className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Full Name *
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Juan Dela Cruz"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Bio (min 20 characters) *
        </label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell us about your experience, specialties, and what makes you unique..."
          rows={5}
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none resize-none"
        />
        <p className="font-body text-xs text-i3 mt-1">
          {bio.length}/20 characters
        </p>
      </div>
    </div>
  </div>
);

const LocationStep: React.FC<{
  location: { address: string; city: string; lat: number; lng: number };
  setLocation: (location: any) => void;
}> = ({ location, setLocation }) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Where are you located?</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      This helps match you with nearby opportunities
    </p>

    <div className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          City *
        </label>
        <input
          type="text"
          value={location.city}
          onChange={(e) => setLocation({ ...location, city: e.target.value })}
          placeholder="Cebu City"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Full Address *
        </label>
        <textarea
          value={location.address}
          onChange={(e) => setLocation({ ...location, address: e.target.value })}
          placeholder="Street, Barangay, City"
          rows={3}
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none resize-none"
        />
      </div>
    </div>
  </div>
);

const SkillsStep: React.FC<{
  skills: string[];
  setSkills: (skills: string[]) => void;
}> = ({ skills, setSkills }) => {
  const [inputValue, setInputValue] = useState('');

  const commonSkills = [
    'Electrician', 'Plumber', 'Carpenter', 'Painter', 'Mason',
    'Welder', 'A/C Repair', 'Driver', 'Cleaner', 'Cook',
  ];

  const addSkill = (skill: string) => {
    if (skill && !skills.includes(skill)) {
      setSkills([...skills, skill]);
    }
    setInputValue('');
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  return (
    <div className="max-w-md mx-auto">
      <h2 className="font-brand font-bold text-2xl text-i0 mb-2">What are your skills?</h2>
      <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
        Add at least one skill to get started
      </p>

      {/* Selected skills */}
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {skills.map((skill) => (
            <div
              key={skill}
              className="bg-d60 text-wh px-3 py-1.5 rounded-full font-body text-sm font-semibold flex items-center gap-2"
            >
              <span>{skill}</span>
              <button onClick={() => removeSkill(skill)} className="hover:opacity-70">
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add custom skill */}
      <div className="mb-5">
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Add custom skill
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addSkill(inputValue)}
            placeholder="Type and press Enter"
            className="flex-1 px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
          />
          <button
            onClick={() => addSkill(inputValue)}
            className="px-5 bg-d60 hover:bg-d80 text-wh font-body font-semibold text-sm rounded-xl transition-colors"
          >
            Add
          </button>
        </div>
      </div>

      {/* Common skills */}
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-3">
          Or select from common skills
        </label>
        <div className="grid grid-cols-2 gap-2">
          {commonSkills.map((skill) => (
            <button
              key={skill}
              onClick={() => addSkill(skill)}
              disabled={skills.includes(skill)}
              className="px-4 py-2.5 bg-wh hover:bg-d10 disabled:bg-d10 disabled:opacity-50 border-2 border-line rounded-xl font-body text-sm text-i0 font-semibold transition-colors"
            >
              {skill}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const RateStep: React.FC<{
  hourlyRate: string;
  setHourlyRate: (value: string) => void;
  yearsOfExperience: string;
  setYearsOfExperience: (value: string) => void;
}> = ({ hourlyRate, setHourlyRate, yearsOfExperience, setYearsOfExperience }) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Set your rate</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      You can always adjust this later
    </p>

    <div className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Hourly Rate (PHP) *
        </label>
        <div className="relative">
          <DollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-i3" />
          <input
            type="number"
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
            placeholder="350"
            min="0"
            step="50"
            className="w-full pl-11 pr-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
          />
        </div>
        <p className="font-body text-xs text-i3 mt-1">
          Average rate in your area: ₱300-500/hour
        </p>
      </div>

      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Years of Experience
        </label>
        <input
          type="number"
          value={yearsOfExperience}
          onChange={(e) => setYearsOfExperience(e.target.value)}
          placeholder="5"
          min="0"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>
    </div>
  </div>
);

const CompanyStep: React.FC<{
  companyName: string;
  setCompanyName: (value: string) => void;
  companyIndustry: string;
  setCompanyIndustry: (value: string) => void;
  companyDescription: string;
  setCompanyDescription: (value: string) => void;
}> = ({
  companyName,
  setCompanyName,
  companyIndustry,
  setCompanyIndustry,
  companyDescription,
  setCompanyDescription,
}) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Company Information</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      Tell workers about your business
    </p>

    <div className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Company Name *
        </label>
        <input
          type="text"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="ABC Construction"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Industry
        </label>
        <input
          type="text"
          value={companyIndustry}
          onChange={(e) => setCompanyIndustry(e.target.value)}
          placeholder="Construction, Retail, Hospitality..."
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>

      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          About Your Company
        </label>
        <textarea
          value={companyDescription}
          onChange={(e) => setCompanyDescription(e.target.value)}
          placeholder="Tell workers about your company, projects, and what you're looking for..."
          rows={4}
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none resize-none"
        />
      </div>
    </div>
  </div>
);

export default ProfileSetupWizard;
