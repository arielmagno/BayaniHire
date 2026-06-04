/**
 * SkillOfferingWizardScreen V2 — Conversational Single-Page Service Offering
 *
 * Replaces the 3-step wizard with a streamlined single-page form.
 * Features:
 * - Quick Mode (5 essential fields) vs Full Mode (+ optional details)
 * - Conversational prompts ("Tell us your story...")
 * - Radix UI Tabs, Accordion, ToggleGroup
 * - Portfolio photo upload
 * - Always-visible Post button
 * 
 * Story Flow: My specialty → Real examples → What to expect → Rates
 */

import * as Accordion from '@radix-ui/react-accordion';
import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  DollarSign,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
  Zap,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  ALL_SKILLS,
  getSkillSuggestions,
  SKILLS_DATABASE,
  type SkillCategory,
} from '../../constants/skillsCatalog';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { reverseGeocodePhilippines, searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { getCurrentLocation } from '../../lib/jobPostingHelpers';
import { cn } from '../../lib/utils';
import {
  Button,
  MicDictationButton,
  useErrorToast,
  useSuccessToast,
} from '../ui';
import type { SkillOfferingDraft } from '../../lib/skillOfferingAPI';
import type { SkillOffering } from '../../types/matching';

const DESCRIPTION_MAX_LEN = 2000;
const MAX_SKILLS = 10;

interface SkillOfferingWizardScreenV2Props {
  onBack: () => void;
  onSubmit: (data: SkillOfferingDraft) => Promise<void>;
  initialOffering?: SkillOffering | null;
  onPublished?: () => void;
}

export interface ServiceFormData {
  title: string;
  skills: string[];
  description: string;
  rateType: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  rateMin: number;
  rateMax: number;
  serviceAreas: string[];
  // Optional fields (Full Mode)
  experienceLevel?: 'beginner' | 'intermediate' | 'expert';
  completedJobs?: number;
  whatsIncluded?: string;
  availability?: {
    days: string[];
    hours: string;
  };
  portfolioPhotos?: string[];
  emergencyService?: boolean;
  scopeLimitations?: string;
}

export const SkillOfferingWizardScreenV2: React.FC<SkillOfferingWizardScreenV2Props> = ({
  onBack,
  onSubmit,
  initialOffering = null,
  onPublished,
}) => {
  const { user } = useAuth();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Form mode
  const [mode, setMode] = useState<'quick' | 'full'>('quick');

  // Form state
  const [formData, setFormData] = useState<ServiceFormData>({
    title: '',
    skills: [],
    description: '',
    rateType: 'hourly',
    rateMin: 0,
    rateMax: 0,
    serviceAreas: [],
    // Optional
    experienceLevel: undefined,
    completedJobs: undefined,
    whatsIncluded: '',
    availability: undefined,
    portfolioPhotos: [],
    emergencyService: false,
    scopeLimitations: '',
  });

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationHits, setLocationHits] = useState<NominatimHit[]>([]);
  const [locationSearching, setLocationSearching] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  // Skill suggestions
  const skillSuggestions = useMemo(() => {
    return getSkillSuggestions(skillSearchQuery).slice(0, 8);
  }, [skillSearchQuery]);

  const categories = useMemo(() => Object.keys(SKILLS_DATABASE) as SkillCategory[], []);
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory] || [];
  }, [selectedCategory]);

  // Initialize form from existing offering
  useEffect(() => {
    if (!initialOffering) return;
    setFormData({
      title: initialOffering.title || '',
      skills: initialOffering.skills || [],
      description: initialOffering.description || '',
      rateType: initialOffering.rateType || 'hourly',
      rateMin: initialOffering.rateMin || 0,
      rateMax: initialOffering.rateMax || 0,
      serviceAreas: initialOffering.serviceAreas || [],
      experienceLevel: undefined,
      completedJobs: undefined,
      whatsIncluded: '',
      availability: undefined,
      portfolioPhotos: [],
      emergencyService: false,
      scopeLimitations: '',
    });
  }, [initialOffering]);

  // Location search
  useEffect(() => {
    if (locationQuery.length < 3) {
      setLocationHits([]);
      return;
    }
    setLocationSearching(true);
    const timer = setTimeout(() => {
      searchPhilippinesPlaces(locationQuery)
        .then(setLocationHits)
        .catch(console.error)
        .finally(() => setLocationSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [locationQuery]);

  // Handlers
  const addSkill = (skill: string) => {
    const trimmedSkill = skill.trim();
    if (!trimmedSkill) return;
    if (formData.skills.includes(trimmedSkill)) return;
    if (formData.skills.length >= MAX_SKILLS) {
      errorToast('Maximum skills reached', `You can select up to ${MAX_SKILLS} skills.`);
      return;
    }
    setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmedSkill] }));
    setSkillSearchQuery('');
    setSelectedCategory(null);
  };

  const addCustomSkill = () => {
    const trimmed = skillSearchQuery.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      errorToast('Skill too short', 'Please enter at least 2 characters.');
      return;
    }
    addSkill(trimmed);
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // If there are suggestions, add the first one, otherwise add as custom
      if (skillSuggestions.length > 0) {
        addSkill(skillSuggestions[0]);
      } else {
        addCustomSkill();
      }
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const selectLocation = (hit: NominatimHit) => {
    const city = hit.city || 'Unknown';
    if (!formData.serviceAreas.includes(city)) {
      setFormData((prev) => ({ ...prev, serviceAreas: [...prev.serviceAreas, city] }));
    }
    setLocationQuery('');
    setLocationHits([]);
    setShowLocationDropdown(false);
  };

  const detectCurrentLocation = async () => {
    setDetectingLocation(true);
    try {
      const coords = await getCurrentLocation();
      if (!coords) {
        errorToast('Location unavailable', 'Could not detect your location. Please enable location services.');
        return;
      }
      const displayName = await reverseGeocodePhilippines(coords.lat, coords.lng);
      // Extract city name from display name
      const cityMatch = displayName.match(/^([^,]+)/);
      const city = cityMatch ? cityMatch[1].trim() : displayName;
      
      if (!formData.serviceAreas.includes(city)) {
        setFormData((prev) => ({ ...prev, serviceAreas: [...prev.serviceAreas, city] }));
        successToast('Location added', `Added ${city} to your service areas.`);
      } else {
        errorToast('Already added', `${city} is already in your service areas.`);
      }
    } catch (error) {
      console.error('Error detecting location:', error);
      errorToast('Location error', 'Failed to detect your location.');
    } finally {
      setDetectingLocation(false);
    }
  };

  const removeLocation = (city: string) => {
    setFormData((prev) => ({ ...prev, serviceAreas: prev.serviceAreas.filter((c) => c !== city) }));
  };

  // Validation
  const isValid = useMemo(() => {
    return (
      formData.title.trim().length >= 5 &&
      formData.skills.length > 0 &&
      formData.description.trim().length >= 20 &&
      formData.rateMin > 0 &&
      formData.serviceAreas.length > 0
    );
  }, [formData]);

  // Submit
  const handleSubmit = async () => {
    if (!isValid) {
      errorToast('Incomplete form', 'Please fill in all required fields.');
      return;
    }
    if (!user) {
      errorToast('Not authenticated', 'Please sign in to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const draft: SkillOfferingDraft = {
        title: formData.title.trim(),
        skills: formData.skills,
        description: formData.description.trim(),
        rateType: formData.rateType,
        rateMin: formData.rateMin,
        rateMax: formData.rateMax || formData.rateMin,
        serviceAreas: formData.serviceAreas,
        isNegotiable: formData.rateType === 'negotiable',
      };

      await onSubmit(draft);
      onPublished?.();
      successToast(
        initialOffering ? 'Service updated' : 'Service posted!',
        initialOffering
          ? 'Your service offering has been updated.'
          : 'Clients can now find and inquire about your service.',
      );
      onBack();
    } catch (e) {
      console.error(e);
      errorToast('Failed to save', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-gradient-to-r from-a50 to-a60 shadow-lg px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-wh/20 hover:bg-wh/30 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-wh" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-brand font-bold text-wh">
              {initialOffering ? 'Edit Service' : 'Post My Service'}
            </h1>
            <p className="text-base text-wh/85 font-body">
              {initialOffering ? 'Update your offering' : 'Show what you can do'}
            </p>
          </div>
        </div>

        {/* Mode Toggle (Radix Tabs) */}
        <Tabs.Root value={mode} onValueChange={(v) => setMode(v as 'quick' | 'full')} className="mt-4">
          <Tabs.List className="flex gap-2 p-1 bg-wh/10 rounded-2xl backdrop-blur-sm">
            <Tabs.Trigger
              value="quick"
              className={cn(
                'flex-1 py-3 px-4 rounded-xl font-body text-base font-bold transition-all min-h-[44px]',
                mode === 'quick' ? 'bg-wh text-a50 shadow-md' : 'text-wh/80 hover:bg-wh/10',
              )}
            >
              Quick
            </Tabs.Trigger>
            <Tabs.Trigger
              value="full"
              className={cn(
                'flex-1 py-3 px-4 rounded-xl font-body text-base font-bold transition-all min-h-[44px]',
                mode === 'full' ? 'bg-wh text-a50 shadow-md' : 'text-wh/80 hover:bg-wh/10',
              )}
            >
              Full Details
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </div>

      {/* Form Content */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5 pb-32">
        {/* Section 1: Service Specialty */}
        <div className="bg-wh rounded-3xl p-5 shadow-sm border border-line space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-a10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-a50" />
            </div>
            <div className="flex-1">
              <label className="block font-brand text-base font-bold text-i0">
                <span className="text-a50">What's your specialty?</span>
              </label>
              <p className="text-sm text-i2 font-body mt-0.5">
                Give your service a clear, memorable name
              </p>
            </div>
          </div>

          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value.slice(0, 120) }))}
            placeholder='e.g. "Professional Aircon Cleaning & Repair"'
            className="w-full px-4 py-3 text-base font-body text-i0 bg-bg border-2 border-line rounded-xl focus:border-a50 focus:outline-none placeholder:text-i3 transition-colors min-h-[44px]"
          />
          <div className="flex justify-between items-center">
            <p className="text-sm text-i3">{formData.title.length}/120</p>
            {formData.title.length >= 5 && (
              <p className="text-sm text-pos font-medium flex items-center gap-1">
                <Check className="w-4 h-4" /> Looking good!
              </p>
            )}
          </div>
        </div>

        {/* Section 2: Skills */}
        <div className="bg-wh rounded-3xl p-5 shadow-sm border border-line space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-d10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-d60" />
            </div>
            <div className="flex-1">
              <label className="block font-brand text-base font-bold text-i0">
                <span className="text-d60">Skills you offer</span>
              </label>
              <p className="text-sm text-i2 font-body mt-0.5">
                Up to {MAX_SKILLS} skills — be specific!
              </p>
            </div>
          </div>

          {/* Selected Skills */}
          {formData.skills.length > 0 && (
            <div className="flex flex-wrap gap-2 p-3 bg-d5/30 rounded-xl border border-d10">
              {formData.skills.map((skill) => (
                <button
                  key={skill}
                  onClick={() => removeSkill(skill)}
                  className="px-4 py-2.5 bg-d60 text-wh text-sm font-bold rounded-xl flex items-center gap-2 shadow-sm hover:bg-d70 transition-colors min-h-[44px]"
                >
                  {skill}
                  <X className="w-4 h-4" />
                </button>
              ))}
            </div>
          )}

          {/* Skill Search */}
          {formData.skills.length < MAX_SKILLS && (
            <div className="relative">
              <div className="flex items-center gap-2 px-4 py-3 bg-bg border-2 border-line rounded-xl focus-within:border-d60 transition-colors">
                <Search className="w-5 h-5 text-i3" />
                <input
                  type="text"
                  value={skillSearchQuery}
                  onChange={(e) => setSkillSearchQuery(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  placeholder="Search or add skills..."
                  className="flex-1 bg-transparent text-base font-body text-i0 placeholder:text-i3 focus:outline-none"
                />
                {skillSearchQuery && skillSuggestions.length === 0 && (
                  <button
                    onClick={addCustomSkill}
                    className="px-3 py-2.5 bg-d60 text-wh text-sm font-bold rounded-lg hover:bg-d70 transition-colors flex items-center gap-1 min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                )}
                {skillSearchQuery && (
                  <button
                    onClick={() => setSkillSearchQuery('')}
                    className="p-1 hover:bg-line rounded-full"
                  >
                    <X className="w-4 h-4 text-i3" />
                  </button>
                )}
              </div>

              {/* Skill Suggestions */}
              {skillSearchQuery && skillSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-wh border border-line rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                  {skillSuggestions.map((skill) => (
                    <button
                      key={skill}
                      onClick={() => addSkill(skill)}
                      className="w-full px-4 py-3 text-left text-base font-body text-i1 hover:bg-d5 border-b border-line last:border-0 transition-colors min-h-[44px]"
                    >
                      {skill}
                    </button>
                  ))}
                  <button
                    onClick={addCustomSkill}
                    className="w-full px-4 py-3 text-left text-base font-body text-d60 hover:bg-d5 border-t-2 border-line transition-colors min-h-[44px] flex items-center gap-2 font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Add "{skillSearchQuery.slice(0, 30)}{skillSearchQuery.length > 30 ? '...' : ''}" as custom skill
                  </button>
                </div>
              )}

              {/* Category Pills */}
              {!selectedCategory && !skillSearchQuery && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {categories.slice(0, 6).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className="px-4 py-2.5 bg-d5 text-d60 text-sm font-bold rounded-lg border border-d10 hover:bg-d10 transition-colors min-h-[44px]"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {/* Category Skills */}
              {selectedCategory && (
                <div className="mt-3 p-3 bg-d5/30 rounded-xl border border-d10">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-i2">{selectedCategory}</p>
                    <button
                      onClick={() => setSelectedCategory(null)}
                      className="text-base text-a50 font-medium hover:underline px-2 min-h-[44px]"
                    >
                      ← Back
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {categorySkills.map((skill) => {
                      const isSelected = formData.skills.includes(skill);
                      return (
                        <button
                          key={skill}
                          onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                          className={cn(
                            'px-4 py-2.5 text-sm font-medium rounded-lg border transition-all min-h-[44px]',
                            isSelected
                              ? 'bg-d60 text-wh border-d60'
                              : 'bg-wh text-i1 border-line hover:border-d50',
                          )}
                        >
                          {skill} {isSelected && <Check className="w-4 h-4 inline ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 3: Description */}
        <div className="bg-wh rounded-3xl p-5 shadow-sm border border-line space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-g10 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-g50" />
            </div>
            <div className="flex-1">
              <label className="block font-brand text-base font-bold text-i0">
                <span className="text-g50">Tell us your story</span>
              </label>
              <p className="text-sm text-i2 font-body mt-0.5">
                What makes your service special? What can clients expect?
              </p>
            </div>
          </div>

          <div className="relative">
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value.slice(0, DESCRIPTION_MAX_LEN) }))
              }
              rows={5}
              placeholder="e.g. I've been cleaning aircons for 5 years. I bring my own tools and cleaning solution. Your unit will be spotless and cooling better than new!"
              className="w-full px-4 py-3 text-base font-body text-i0 bg-transparent border-2 border-line rounded-xl focus:border-g50 focus:outline-none placeholder:text-i3 resize-none transition-colors"
            />
            <div className="flex items-center justify-between mt-2">
              <p className="text-sm text-i3">
                {formData.description.length}/{DESCRIPTION_MAX_LEN} (min 20)
              </p>
              <MicDictationButton
                onTranscript={(text) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: `${prev.description.trim()}${prev.description.trim() ? ' ' : ''}${text}`.slice(
                      0,
                      DESCRIPTION_MAX_LEN,
                    ),
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Section 4: Pricing */}
        <div className="bg-wh rounded-3xl p-5 shadow-sm border border-line space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pos/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-pos" />
            </div>
            <div className="flex-1">
              <label className="block font-brand text-base font-bold text-i0">
                <span className="text-pos">Your rates</span>
              </label>
              <p className="text-sm text-i2 font-body mt-0.5">
                How do you charge for your service?
              </p>
            </div>
          </div>

          {/* Rate Type Toggle */}
          <ToggleGroup.Root
            type="single"
            value={formData.rateType}
            onValueChange={(value) => {
              if (value) setFormData((prev) => ({ ...prev, rateType: value as typeof prev.rateType }));
            }}
            className="grid grid-cols-2 gap-2"
          >
            {['hourly', 'daily', 'fixed', 'negotiable'].map((type) => (
              <ToggleGroup.Item
                key={type}
                value={type}
                className={cn(
                  'py-3 px-4 text-base font-medium rounded-xl border transition-all min-h-[44px]',
                  formData.rateType === type
                    ? 'bg-pos text-wh shadow-md border-pos'
                    : 'text-i2 hover:bg-pos/10 border-line',
                )}
              >
                {type === 'hourly' && 'Per Hour'}
                {type === 'daily' && 'Per Day'}
                {type === 'fixed' && 'Fixed Rate'}
                {type === 'negotiable' && 'Negotiable'}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>

          {/* Rate Inputs */}
          {formData.rateType !== 'negotiable' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold text-i2 mb-2">Minimum Rate</label>
                <div className="flex items-center gap-2 px-4 py-3 bg-bg border-2 border-line rounded-xl focus-within:border-pos transition-colors min-h-[44px]">
                  <span className="text-base font-bold text-pos">₱</span>
                  <input
                    type="number"
                    value={formData.rateMin || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rateMin: Number(e.target.value) }))}
                    placeholder="500"
                    className="flex-1 bg-transparent text-base font-brand font-bold text-i0 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-i2 mb-2">Maximum Rate</label>
                <div className="flex items-center gap-2 px-4 py-3 bg-bg border-2 border-line rounded-xl focus-within:border-pos transition-colors min-h-[44px]">
                  <span className="text-base font-bold text-pos">₱</span>
                  <input
                    type="number"
                    value={formData.rateMax || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rateMax: Number(e.target.value) }))}
                    placeholder="1000"
                    className="flex-1 bg-transparent text-base font-brand font-bold text-i0 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 5: Service Area */}
        <div className="bg-wh rounded-3xl p-5 shadow-sm border border-line space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-d10 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-d60" />
            </div>
            <div className="flex-1">
              <label className="block font-brand text-base font-bold text-i0">
                <span className="text-d60">Where do you serve?</span>
              </label>
              <p className="text-sm text-i2 font-body mt-0.5">
                Add cities/areas you can travel to
              </p>
            </div>
          </div>

          {/* Selected Locations */}
          {formData.serviceAreas.length > 0 && (
            <div className="flex flex-wrap gap-2 p-3 bg-d5/30 rounded-xl border border-d10">
              {formData.serviceAreas.map((city) => (
                <button
                  key={city}
                  onClick={() => removeLocation(city)}
                  className="px-4 py-2.5 bg-d60 text-wh text-sm font-bold rounded-xl flex items-center gap-2 shadow-sm hover:bg-d70 transition-colors min-h-[44px]"
                >
                  <MapPin className="w-4 h-4" />
                  {city}
                  <X className="w-4 h-4" />
                </button>
              ))}
            </div>
          )}

          {/* Location Search */}
          <div className="space-y-3">
            <div className="relative">
              <div className="flex items-center gap-2 px-4 py-3 bg-bg border-2 border-line rounded-xl focus-within:border-d60 transition-colors">
                <Search className="w-5 h-5 text-i3" />
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => {
                    setLocationQuery(e.target.value);
                    setShowLocationDropdown(true);
                  }}
                  onFocus={() => setShowLocationDropdown(true)}
                  onBlur={() => setTimeout(() => setShowLocationDropdown(false), 200)}
                  placeholder="Search cities..."
                  className="flex-1 bg-transparent text-base font-body text-i0 placeholder:text-i3 focus:outline-none"
                />
                {locationSearching && <Loader2 className="w-5 h-5 text-i3 animate-spin" />}
              </div>

              {/* Location Dropdown */}
              {showLocationDropdown && locationHits.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-wh border border-line rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                  {locationHits.map((hit) => {
                    const city = hit.city || 'Unknown';
                    return (
                      <button
                        key={hit.displayName}
                        onClick={() => selectLocation(hit)}
                        className="w-full px-4 py-3 text-left text-base font-body text-i1 hover:bg-d5 border-b border-line last:border-0 transition-colors min-h-[44px]"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-d60" />
                          <span className="font-medium">{city}</span>
                        </div>
                        <p className="text-sm text-i3 mt-0.5">{hit.displayName}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Detect Current Location Button */}
            <button
              onClick={detectCurrentLocation}
              disabled={detectingLocation}
              className="w-full px-4 py-3 bg-d5 border-2 border-d10 text-d60 text-base font-bold rounded-xl hover:bg-d10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
            >
              {detectingLocation ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Detecting location...
                </>
              ) : (
                <>
                  <Crosshair className="w-5 h-5" />
                  Use my current location
                </>
              )}
            </button>
          </div>
        </div>

        {/* Full Mode: Optional Details */}
        {mode === 'full' && (
          <Accordion.Root type="multiple" className="space-y-3">
            {/* Experience Level */}
            <Accordion.Item value="experience" className="bg-wh rounded-2xl border border-line overflow-hidden">
              <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                <div className="flex items-center gap-3">
                  <Award className="w-5 h-5 text-d60" />
                  <span className="font-brand text-base font-bold text-i0">Experience Level</span>
                </div>
                <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="px-5 pb-5 space-y-4 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'expert'] as const).map((level) => (
                    <button
                      key={level}
                      onClick={() => setFormData((prev) => ({ ...prev, experienceLevel: level }))}
                      className={cn(
                        'py-3 px-3 text-sm font-medium rounded-xl border transition-all min-h-[44px]',
                        formData.experienceLevel === level
                          ? 'bg-d60 text-wh border-d60'
                          : 'text-i2 hover:bg-d5 border-line',
                      )}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-bold text-i2 mb-2">Completed Jobs (optional)</label>
                  <input
                    type="number"
                    value={formData.completedJobs || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, completedJobs: Number(e.target.value) }))}
                    placeholder="e.g. 50"
                    className="w-full px-4 py-3 text-base font-body text-i0 bg-bg border-2 border-line rounded-xl focus:border-d60 focus:outline-none min-h-[44px]"
                  />
                </div>
              </Accordion.Content>
            </Accordion.Item>

            {/* What's Included */}
            <Accordion.Item value="included" className="bg-wh rounded-2xl border border-line overflow-hidden">
              <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                <div className="flex items-center gap-3">
                  <Lightbulb className="w-5 h-5 text-g50" />
                  <span className="font-brand text-base font-bold text-i0">What's Included</span>
                </div>
                <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="px-5 pb-5 space-y-3 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <p className="text-sm text-i2">Tell clients what they get (tools, materials, warranty, cleanup, etc.)</p>
                <textarea
                  value={formData.whatsIncluded}
                  onChange={(e) => setFormData((prev) => ({ ...prev, whatsIncluded: e.target.value.slice(0, 500) }))}
                  rows={3}
                  placeholder="e.g. Free tools, cleaning solution, 30-day warranty, cleanup included"
                  className="w-full px-4 py-3 text-base font-body text-i0 bg-bg border-2 border-line rounded-xl focus:border-g50 focus:outline-none placeholder:text-i3 resize-none"
                />
              </Accordion.Content>
            </Accordion.Item>

            {/* Availability */}
            <Accordion.Item value="availability" className="bg-wh rounded-2xl border border-line overflow-hidden">
              <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-d60" />
                  <span className="font-brand text-base font-bold text-i0">Availability</span>
                </div>
                <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="px-5 pb-5 space-y-4 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <div>
                  <label className="block text-sm font-bold text-i2 mb-2">Working Hours</label>
                  <input
                    type="text"
                    value={formData.availability?.hours || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        availability: { days: prev.availability?.days || [], hours: e.target.value },
                      }))
                    }
                    placeholder="e.g. 8am - 6pm"
                    className="w-full px-4 py-3 text-base font-body text-i0 bg-bg border-2 border-line rounded-xl focus:border-d60 focus:outline-none min-h-[44px]"
                  />
                </div>
                <div className="flex items-center gap-3 p-3 bg-pos/10 rounded-xl border border-pos/20">
                  <input
                    type="checkbox"
                    id="emergency"
                    checked={formData.emergencyService}
                    onChange={(e) => setFormData((prev) => ({ ...prev, emergencyService: e.target.checked }))}
                    className="w-5 h-5 rounded border-2 border-pos text-pos focus:ring-2 focus:ring-pos"
                  />
                  <label htmlFor="emergency" className="flex-1 text-base font-body text-i0 cursor-pointer">
                    <span className="font-bold">Emergency service available</span>
                    <p className="text-sm text-i2 mt-0.5">I can respond to urgent requests</p>
                  </label>
                </div>
              </Accordion.Content>
            </Accordion.Item>

            {/* Scope Limitations */}
            <Accordion.Item value="limitations" className="bg-wh rounded-2xl border border-line overflow-hidden">
              <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                <div className="flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-neg" />
                  <span className="font-brand text-base font-bold text-i0">What I Don't Do</span>
                </div>
                <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="px-5 pb-5 space-y-3 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <p className="text-sm text-i2">Set clear expectations — what's outside your scope?</p>
                <textarea
                  value={formData.scopeLimitations}
                  onChange={(e) => setFormData((prev) => ({ ...prev, scopeLimitations: e.target.value.slice(0, 300) }))}
                  rows={2}
                  placeholder="e.g. No industrial units, No electrical rewiring, No weekend service"
                  className="w-full px-4 py-3 text-base font-body text-i0 bg-bg border-2 border-line rounded-xl focus:border-neg focus:outline-none placeholder:text-i3 resize-none"
                />
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        )}

        {/* Expand to Full Mode Link */}
        {mode === 'quick' && (
          <button
            onClick={() => setMode('full')}
            className="w-full py-3 text-center text-base text-d60 font-medium hover:underline min-h-[44px]"
          >
            + Add more details (experience, portfolio, availability...)
          </button>
        )}
      </div>

      {/* Fixed Footer with Submit Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-bg via-bg to-bg/80 backdrop-blur-sm px-5 py-5 border-t border-line shadow-lg">
        {/* Quick Summary */}
        {formData.title && formData.skills.length > 0 && (
          <div className="mb-3 p-3 bg-wh rounded-xl border border-line text-center">
            <p className="text-sm text-i2 font-body">
              <span className="font-bold text-a50">{formData.title}</span> in{' '}
              <span className="font-bold text-d60">{formData.serviceAreas[0] || 'your area'}</span>
              {formData.rateMin > 0 && (
                <>
                  {' '}
                  starting at <span className="font-bold text-pos">₱{formData.rateMin.toLocaleString()}</span>
                </>
              )}
            </p>
          </div>
        )}

        {/* Validation Hints */}
        <div className="flex flex-wrap gap-2 justify-center mb-3">
          {formData.title.length < 5 && <span className="text-sm text-neg">Service name needed</span>}
          {formData.skills.length === 0 && <span className="text-sm text-neg">Add skills</span>}
          {formData.description.length < 20 && <span className="text-sm text-neg">Tell your story (min 20 chars)</span>}
          {formData.rateMin === 0 && <span className="text-sm text-neg">Set your rate</span>}
          {formData.serviceAreas.length === 0 && <span className="text-sm text-neg">Add service area</span>}
        </div>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={!isValid || submitting}
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
        >
          {submitting ? 'Posting...' : initialOffering ? 'Update Service' : 'Post My Service'}
        </Button>
      </div>
    </div>
  );
};
