// Unified Onboarding Flow - Combines all 3 onboarding screens
import React, { useState } from 'react';
import { OnboardingPurpose } from './OnboardingPurpose';
import { OnboardingSkills } from './OnboardingSkills';
import { OnboardingLocation } from './OnboardingLocation';
import { FEATURE_FLAGS } from '../../lib/featureFlags';
import { UserProfile, UserPreferences } from '../../types/matching';

interface OnboardingFlowProps {
  onComplete: (data: {
    purpose: 'need-help' | 'offer-services' | 'both';
    skills: string[];
    location: { latitude: number; longitude: number; address: string };
  }) => void;
}

type OnboardingStep = 'purpose' | 'skills' | 'location';

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('purpose');
  const [onboardingData, setOnboardingData] = useState({
    purpose: '' as 'need-help' | 'offer-services' | 'both' | '',
    skills: [] as string[],
    location: null as { latitude: number; longitude: number; address: string } | null,
  });
  
  const handlePurposeSelect = (purpose: 'need-help' | 'offer-services' | 'both') => {
    setOnboardingData(prev => ({ ...prev, purpose }));
    setCurrentStep('skills');
  };
  
  const handleSkillsSelect = (skills: string[]) => {
    setOnboardingData(prev => ({ ...prev, skills }));
    setCurrentStep('location');
  };
  
  const handleLocationSelect = (location: { latitude: number; longitude: number; address: string }) => {
    const finalData = {
      ...onboardingData,
      location,
      purpose: onboardingData.purpose as 'need-help' | 'offer-services' | 'both',
    };
    
    onComplete(finalData);
  };
  
  const handleBack = () => {
    if (currentStep === 'skills') {
      setCurrentStep('purpose');
    } else if (currentStep === 'location') {
      setCurrentStep('skills');
    }
  };
  
  return (
    <>
      {currentStep === 'purpose' && (
        <OnboardingPurpose
          onSelect={handlePurposeSelect}
          onSkip={
            FEATURE_FLAGS.UNIFIED_DUAL_ROLE_PROFILE_ENABLED
              ? () => handlePurposeSelect('both')
              : undefined
          }
        />
      )}
      
      {currentStep === 'skills' && (
        <OnboardingSkills
          onContinue={handleSkillsSelect}
          onBack={handleBack}
        />
      )}
      
      {currentStep === 'location' && (
        <OnboardingLocation
          onFinish={handleLocationSelect}
        />
      )}
    </>
  );
};

// Helper to convert onboarding data to user preferences
export function onboardingDataToPreferences(
  data: {
    purpose: 'need-help' | 'offer-services' | 'both';
    skills: string[];
    location: { latitude: number; longitude: number; address: string };
  },
  userId: string
): UserPreferences {
  // Map skill IDs to actual skill names
  const skillMap: Record<string, string> = {
    plumbing: 'Plumbing',
    electrical: 'Electrical',
    carpentry: 'Carpentry',
    masonry: 'Masonry',
    painting: 'Painting',
    welding: 'Welding',
    roofing: 'Roofing',
    aircon: 'Aircon Repair',
    it: 'IT/Computer',
    cleaning: 'Cleaning',
    pest: 'Pest Control',
    moving: 'Moving',
    nanny: 'Nanny/Childcare',
    tutoring: 'Tutoring',
    beauty: 'Beauty/Hair',
  };
  
  const mappedSkills = data.skills.map(id => skillMap[id] || id);
  
  return {
    userId,
    seekingSkills: data.purpose === 'offer-services' ? [] : mappedSkills,
    maxDistance: 25, // Default 25km
    onlyVerified: false,
  };
}

// Helper to create/update user profile from onboarding
export function onboardingDataToUserProfile(
  data: {
    purpose: 'need-help' | 'offer-services' | 'both';
    skills: string[];
    location: { latitude: number; longitude: number; address: string };
  },
  userId: string,
  name: string,
  photoURL?: string
): Partial<UserProfile> {
  const skillMap: Record<string, string> = {
    plumbing: 'Plumbing',
    electrical: 'Electrical',
    carpentry: 'Carpentry',
    masonry: 'Masonry',
    painting: 'Painting',
    welding: 'Welding',
    roofing: 'Roofing',
    aircon: 'Aircon Repair',
    it: 'IT/Computer',
    cleaning: 'Cleaning',
    pest: 'Pest Control',
    moving: 'Moving',
    nanny: 'Nanny/Childcare',
    tutoring: 'Tutoring',
    beauty: 'Beauty/Hair',
  };
  
  const mappedSkills = data.skills.map(id => skillMap[id] || id);
  
  // Determine user type based on purpose
  let userType: 'worker' | 'client' | 'both';
  if (data.purpose === 'offer-services') {
    userType = 'worker';
  } else if (data.purpose === 'need-help') {
    userType = 'client';
  } else {
    userType = 'both';
  }
  
  return {
    id: userId,
    name,
    photoURL,
    skills: data.purpose === 'need-help' ? [] : mappedSkills,
    location: {
      lat: data.location.latitude,
      lng: data.location.longitude,
      address: data.location.address,
    },
    type: userType,
  };
}
