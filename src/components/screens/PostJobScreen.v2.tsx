/**
 * PostJobScreen V2 — Conversational Single-Page Job Posting
 *
 * Replaces the 6-step wizard with a streamlined single-page form.
 * Features:
 * - Quick Mode (4 required fields) vs Full Mode (+ optional details)
 * - GPS auto-fill for location
 * - Budget suggestions based on skills
 * - Radix UI Tabs, Accordion, ToggleGroup
 * - Conversational prompts ("Tell us what you need...")
 * - Always-visible Post button
 */

import * as Accordion from '@radix-ui/react-accordion';
import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Locate,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_SKILLS,
  getSkillSuggestions,
  SKILLS_DATABASE,
  type SkillCategory,
} from '../../constants/skillsCatalog';
import {
  formatBudgetHint,
  getBudgetSuggestion,
  getCurrentLocation,
  reverseGeocode,
} from '../../lib/jobPostingHelpers';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { cn } from '../../lib/utils';
import {
  Button,
  LocationMapPreview,
  MicDictationButton,
  useErrorToast,
  useSuccessToast,
} from '../ui';
import { Confetti } from '../ui/Confetti';
import { JobPostSuccessModal } from '../ui/JobPostSuccessModal';

const DESCRIPTION_MAX_LEN = 8000;

interface PostJobScreenProps {
  onBack: () => void;
  onSubmit: (jobData: JobFormData) => void | Promise<void>;
  skipSuccessCelebration?: boolean;
  initialData?: Partial<JobFormData>;
  isEditMode?: boolean;
}

export interface JobFormData {
  title: string;
  description: string;
  skillsRequired: string[];
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  budgetMin: number;
  budgetMax: number;
  budgetType: 'hourly' | 'fixed' | 'daily';
  startDate?: string;
  duration?: string;
}

export const PostJobScreen: React.FC<PostJobScreenProps> = ({
  onBack,
  onSubmit,
  skipSuccessCelebration = false,
  initialData,
  isEditMode = false,
}) => {
  // Form state
  const [formData, setFormData] = useState<JobFormData>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    skillsRequired: initialData?.skillsRequired || [],
    location: initialData?.location || {
      lat: 10.3157,
      lng: 123.8854,
      address: '',
      city: 'Cebu City',
    },
    budgetMin: initialData?.budgetMin || 0,
    budgetMax: initialData?.budgetMax || 0,
    budgetType: initialData?.budgetType || 'fixed',
    startDate: initialData?.startDate,
    duration: initialData?.duration,
  });

  // UI state
  const [mode, setMode] = useState<'quick' | 'full'>('quick');
  // The fixed footer's height varies (summary card + wrapped validation
  // hints appear/disappear as the form fills in) — track it so the scroll
  // area's bottom padding always clears it instead of a static guess.
  const footerRef = useRef<HTMLElement>(null);
  const [footerHeight, setFooterHeight] = useState(180);

  useLayoutEffect(() => {
    const node = footerRef.current;
    if (!node) return;
    const update = () => setFooterHeight(node.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [skillSearchFocused, setSkillSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [locSuggestions, setLocSuggestions] = useState<NominatimHit[]>([]);
  const [locationValidated, setLocationValidated] = useState(
    !!initialData?.location?.address && initialData.location.address.length > 0
  );
  const [accordionValue, setAccordionValue] = useState<string[]>([]);

  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Skill search suggestions
  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(skillSearchQuery);
  }, [skillSearchQuery]);

  // Budget suggestion based on skills
  const budgetSuggestion = useMemo(() => {
    return getBudgetSuggestion(formData.skillsRequired);
  }, [formData.skillsRequired]);

  const budgetHint = useMemo(() => {
    return formatBudgetHint(formData.skillsRequired);
  }, [formData.skillsRequired]);

  // Categories for skill picker
  const categories = useMemo(() => Object.keys(SKILLS_DATABASE), []);
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory as SkillCategory] || [];
  }, [selectedCategory]);

  // Filter skills based on search
  const filteredSkills = useMemo(() => {
    if (!skillSearchQuery.trim()) {
      return selectedCategory ? categorySkills : [];
    }
    const query = skillSearchQuery.toLowerCase();
    if (selectedCategory) {
      return categorySkills.filter((skill) => skill.toLowerCase().includes(query));
    }
    return ALL_SKILLS.filter((skill) => skill.toLowerCase().includes(query));
  }, [skillSearchQuery, selectedCategory, categorySkills]);

  // Location autocomplete
  useEffect(() => {
    const q = formData.location.address.trim();
    if (q.length < 4) {
      setLocSuggestions([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchPhilippinesPlaces(q, 6).then(setLocSuggestions);
    }, 400);
    return () => window.clearTimeout(t);
  }, [formData.location.address]);

  // Validation
  const isValid = useMemo(() => {
    const hasTitle = formData.title.trim().length >= 5;
    const hasSkills = formData.skillsRequired.length >= 1;
    const hasLocation = formData.location.address.trim().length >= 5 && locationValidated;
    const hasBudget = formData.budgetMin > 0;
    return hasTitle && hasSkills && hasLocation && hasBudget;
  }, [formData, locationValidated]);

  // Handlers
  const handleGPSLocation = async () => {
    setGpsLoading(true);
    try {
      const coords = await getCurrentLocation();
      if (coords) {
        const geo = await reverseGeocode(coords.lat, coords.lng);
        if (geo) {
          setFormData((prev) => ({
            ...prev,
            location: {
              lat: coords.lat,
              lng: coords.lng,
              address: geo.address,
              city: geo.city,
            },
          }));
          setLocationValidated(true);
          successToast('Location found!', geo.city);
        } else {
          errorToast('Location error', 'Could not determine address');
        }
      } else {
        errorToast('GPS unavailable', 'Please enter address manually');
      }
    } catch {
      errorToast('GPS error', 'Please enable location access');
    } finally {
      setGpsLoading(false);
    }
  };

  const pickLocation = (hit: NominatimHit) => {
    const cityLabel = hit.city?.trim() || hit.displayName.split(',')[0]?.trim() || '';
    setFormData((prev) => ({
      ...prev,
      location: {
        lat: hit.lat,
        lng: hit.lng,
        address: hit.displayName,
        city: cityLabel || prev.location.city,
      },
    }));
    setLocationValidated(true);
    setLocSuggestions([]);
  };

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (formData.skillsRequired.includes(trimmed)) return;
    
    setFormData((prev) => ({
      ...prev,
      skillsRequired: [...prev.skillsRequired, trimmed],
    }));
    setSkillSearchQuery('');

    // Auto-suggest budget if first skill
    if (formData.skillsRequired.length === 0 && formData.budgetMin === 0) {
      const suggestion = getBudgetSuggestion([trimmed]);
      setFormData((prev) => ({
        ...prev,
        budgetMin: suggestion.avg,
        budgetMax: suggestion.avg,
      }));
    }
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
      if (searchSuggestions.length > 0) {
        addSkill(searchSuggestions[0]);
      } else {
        addCustomSkill();
      }
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skillsRequired: prev.skillsRequired.filter((s) => s !== skill),
    }));
  };

  const handleSubmit = async () => {
    if (!isValid || submitting) return;

    const normalized =
      formData.budgetType === 'fixed' ? { ...formData, budgetMax: formData.budgetMin } : formData;

    setSubmitting(true);
    try {
      await Promise.resolve(onSubmit(normalized));
      if (skipSuccessCelebration) return;
      setShowConfetti(true);
      setShowSuccessModal(true);
      successToast('Job Posted! 🎉', 'Workers can see it now!');
    } catch {
      errorToast('Post failed', 'Please try again');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    setShowConfetti(false);
    setTimeout(() => onBack(), 300);
  };

  // Auto-close success modal
  useEffect(() => {
    if (showSuccessModal) {
      const timer = setTimeout(handleSuccessClose, 4000);
      return () => clearTimeout(timer);
    }
  }, [showSuccessModal]);

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Confetti */}
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      {/* Success Modal */}
      <JobPostSuccessModal
        isOpen={showSuccessModal}
        jobTitle={formData.title}
        onClose={handleSuccessClose}
        onSwipe={handleSuccessClose}
      />

      {/* Header */}
      <header className="bg-d60 px-4 py-4 sticky top-0 z-20 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-wh/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-wh" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-brand font-bold text-wh">
              {isEditMode ? 'Edit Job' : 'Post a Job'}
            </h1>
            <p className="text-base text-wh/70">Tell workers what you need</p>
          </div>
        </div>

        {/* Quick / Full Mode Toggle */}
        <Tabs.Root
          value={mode}
          onValueChange={(v) => setMode(v as 'quick' | 'full')}
          className="mt-3"
        >
          <Tabs.List className="flex bg-wh/10 rounded-xl p-1 gap-1">
            <Tabs.Trigger
              value="quick"
              className={cn(
                'flex-1 py-3 px-4 rounded-lg font-body font-semibold text-base transition-all min-h-[44px]',
                mode === 'quick' ? 'bg-wh text-d60 shadow-md' : 'text-wh/80 hover:bg-wh/10',
              )}
            >
              <Zap className="w-5 h-5 inline mr-1.5" />
              Quick Post
            </Tabs.Trigger>
            <Tabs.Trigger
              value="full"
              className={cn(
                'flex-1 py-3 px-4 rounded-lg font-body font-semibold text-base transition-all min-h-[44px]',
                mode === 'full' ? 'bg-wh text-d60 shadow-md' : 'text-wh/80 hover:bg-wh/10',
              )}
            >
              <Sparkles className="w-5 h-5 inline mr-1.5" />
              Full Details
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </header>

      {/* Main Content */}
      <main
        className="flex-1 overflow-y-auto px-5 py-6 space-y-6"
        style={{ paddingBottom: footerHeight + 24 }}
      >
        {/* Conversational Intro */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-2"
        >
          <p className="font-body text-i1 text-lg">
            <span className="text-d60 font-bold">Tell us your story</span> — what do you need done?
          </p>
        </motion.div>

        {/* Section 1: What do you need? (Title) */}
        <section className="bg-wh rounded-2xl shadow-sm border border-line">
          <div className="px-5 py-4 border-b border-line bg-d5 rounded-t-2xl">
            <label className="font-body text-base font-bold text-i0 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-d60" />
              What do you need done?
            </label>
          </div>
          <div className="p-5">
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder='e.g., "Fix my leaking kitchen sink"'
              maxLength={60}
              className="w-full text-xl font-brand font-semibold px-0 py-3 border-0 border-b-2 border-d60/20 focus:border-d60 focus:outline-none bg-transparent placeholder:text-i3 text-i0 min-h-[44px]"
            />
            <div className="flex items-center justify-between mt-3">
              <p className="text-sm text-i3">
                {formData.title.length < 5 ? 'Be specific (5+ chars)' : '✓ Great!'}
              </p>
              <p className="text-sm font-medium text-d60">{formData.title.length}/60</p>
            </div>
          </div>
        </section>

        {/* Section 2: Skills */}
        <section className="bg-wh rounded-2xl shadow-sm border border-line">
          <div className="px-5 py-4 border-b border-line bg-a10 rounded-t-2xl">
            <label className="font-body text-base font-bold text-i0 flex items-center gap-2">
              <Zap className="w-5 h-5 text-a50" />
              Which skills would help?
            </label>
          </div>
          <div className="p-5 space-y-4 relative">
            {/* Selected Skills */}
            {formData.skillsRequired.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.skillsRequired.map((skill) => (
                  <motion.button
                    key={skill}
                    layout
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => removeSkill(skill)}
                    className="px-4 py-2.5 bg-a50 text-wh text-base font-bold rounded-xl flex items-center gap-2 shadow-sm hover:bg-a60 transition-colors min-h-[44px]"
                  >
                    {skill}
                    <X className="w-4 h-4" />
                  </motion.button>
                ))}
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <div className="flex items-center gap-3 px-4 py-3 bg-bg rounded-xl border border-line focus-within:border-a50 transition-colors min-h-[48px]">
                <Search className="w-5 h-5 text-i3" />
                <input
                  type="text"
                  value={skillSearchQuery}
                  onChange={(e) => setSkillSearchQuery(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  onFocus={() => setSkillSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSkillSearchFocused(false), 200)}
                  placeholder="Search or type a skill..."
                  className="flex-1 bg-transparent border-0 focus:outline-none text-base text-i0 placeholder:text-i3"
                />
                {skillSearchQuery && searchSuggestions.length === 0 && (
                  <button
                    onClick={addCustomSkill}
                    className="px-3 py-2.5 bg-a50 text-wh text-sm font-bold rounded-lg hover:bg-a60 transition-colors flex items-center gap-1 min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                )}
                {skillSearchQuery && (
                  <button onClick={() => setSkillSearchQuery('')} className="p-2">
                    <X className="w-5 h-5 text-i3 hover:text-i1" />
                  </button>
                )}
              </div>

              {/* Autocomplete Dropdown */}
              {skillSearchFocused && searchSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-wh border border-line rounded-xl shadow-lg max-h-48 overflow-y-auto">
                  {searchSuggestions.map((s) => (
                    <button
                      key={s}
                      onMouseDown={() => addSkill(s)}
                      className="w-full text-left px-4 py-3 hover:bg-d5 text-base text-i0 flex items-center gap-3 border-b border-line/50 last:border-0 min-h-[44px]"
                    >
                      <Plus className="w-4 h-4 text-a50" />
                      {s}
                    </button>
                  ))}
                  <button
                    onMouseDown={addCustomSkill}
                    className="w-full px-4 py-3 text-left text-base font-body text-a50 hover:bg-d5 border-t-2 border-line transition-colors min-h-[44px] flex items-center gap-2 font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Add "{skillSearchQuery.slice(0, 30)}{skillSearchQuery.length > 30 ? '...' : ''}" as custom skill
                  </button>
                </div>
              )}
            </div>

            {/* Popular Categories (when not searching) */}
            {!skillSearchQuery && !selectedCategory && (
              <div className="flex flex-wrap gap-2 pt-2">
                {categories.slice(0, 6).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className="px-4 py-2.5 bg-bg text-i1 text-sm font-medium rounded-lg border border-line hover:border-a50 hover:text-a50 transition-colors min-h-[44px]"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Category Skills */}
            {selectedCategory && !skillSearchQuery && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-i2">{selectedCategory}</p>
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className="text-base text-a50 font-medium hover:underline px-2 min-h-[44px]"
                  >
                    ← Back
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                  {categorySkills.map((skill) => {
                    const isSelected = formData.skillsRequired.includes(skill);
                    return (
                      <button
                        key={skill}
                        onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                        className={cn(
                          'px-4 py-2.5 text-sm font-medium rounded-lg border transition-all min-h-[44px]',
                          isSelected
                            ? 'bg-a50 text-wh border-a50'
                            : 'bg-wh text-i1 border-line hover:border-a50',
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
        </section>

        {/* Section 3: Location */}
        <section className="bg-wh rounded-2xl shadow-sm border border-line">
          <div className="px-5 py-4 border-b border-line bg-g10 rounded-t-2xl">
            <label className="font-body text-base font-bold text-i0 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-g50" />
              Where's the work?
            </label>
          </div>
          <div className="p-5 space-y-4 relative">
            {/* GPS Button + Address Input */}
            <div className="flex gap-2">
              <button
                onClick={handleGPSLocation}
                disabled={gpsLoading}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-g50 text-wh text-base font-bold rounded-xl hover:bg-g60 transition-colors disabled:opacity-50 shrink-0 min-h-[48px]"
              >
                {gpsLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Locate className="w-5 h-5" />
                )}
                <span className="hidden sm:inline">Use GPS</span>
              </button>
              <div className="flex-1 relative">
                <input
                  type="search"
                  autoComplete="off"
                  value={formData.location.address}
                  onChange={(e) => {
                    setLocationValidated(false);
                    setFormData((prev) => ({
                      ...prev,
                      location: { ...prev.location, address: e.target.value },
                    }));
                  }}
                  placeholder="Search address..."
                  className="w-full px-4 py-3 bg-bg rounded-xl border border-line focus:border-g50 focus:outline-none text-base text-i0 placeholder:text-i3 min-h-[48px]"
                />
              </div>
            </div>

            {/* Location Suggestions */}
            {locSuggestions.length > 0 && (
              <div className="border border-line rounded-xl divide-y divide-line max-h-40 overflow-y-auto">
                {locSuggestions.map((hit) => (
                  <button
                    key={`${hit.lat}-${hit.lng}`}
                    onClick={() => pickLocation(hit)}
                    className="w-full text-left px-4 py-3 text-base text-i0 hover:bg-d5 transition-colors min-h-[44px]"
                  >
                    {hit.displayName}
                  </button>
                ))}
              </div>
            )}

            {/* Map Preview (when validated) */}
            {locationValidated && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="rounded-xl overflow-hidden border border-line"
              >
                <LocationMapPreview
                  height={150}
                  lat={formData.location.lat}
                  lng={formData.location.lng}
                  onPositionChange={(lat, lng) => {
                    setFormData((prev) => ({
                      ...prev,
                      location: { ...prev.location, lat, lng },
                    }));
                  }}
                />
              </motion.div>
            )}

            {/* Status */}
            <p className="text-sm text-i3">
              {locationValidated ? (
                <span className="text-pos font-medium">✓ {formData.location.city}</span>
              ) : (
                'Select from suggestions or use GPS'
              )}
            </p>
          </div>
        </section>

        {/* Section 4: Budget */}
        <section className="bg-wh rounded-2xl shadow-sm border border-line">
          <div className="px-5 py-4 border-b border-line bg-pos/10 rounded-t-2xl">
            <div className="flex items-center justify-between">
              <label className="font-body text-base font-bold text-i0 flex items-center gap-2">
                <span className="text-pos">₱</span>
                What's your budget?
              </label>
              {budgetHint && (
                <span className="text-sm text-pos font-medium">
                  {budgetHint.split('typically')[0]}
                </span>
              )}
            </div>
          </div>
          <div className="p-5 space-y-5">
            {/* Budget Type Toggle */}
            <ToggleGroup.Root
              type="single"
              value={formData.budgetType}
              onValueChange={(v) =>
                v &&
                setFormData((prev) => ({ ...prev, budgetType: v as 'fixed' | 'hourly' | 'daily' }))
              }
              className="flex bg-bg rounded-xl p-1 gap-1"
            >
              {(['fixed', 'hourly', 'daily'] as const).map((type) => (
                <ToggleGroup.Item
                  key={type}
                  value={type}
                  className={cn(
                    'flex-1 py-3 px-4 rounded-lg font-body font-semibold text-base transition-all min-h-[44px]',
                    formData.budgetType === type
                      ? 'bg-pos text-wh shadow-md'
                      : 'text-i2 hover:bg-pos/10',
                  )}
                >
                  {type === 'fixed' && 'Fixed'}
                  {type === 'hourly' && 'Per Hour'}
                  {type === 'daily' && 'Per Day'}
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>

            {/* Budget Input */}
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-i2">₱</span>
              <input
                type="number"
                min="0"
                max="50000"
                step="50"
                value={formData.budgetMin || ''}
                onChange={(e) => {
                  const val = Math.max(0, parseInt(e.target.value) || 0);
                  setFormData((prev) => ({
                    ...prev,
                    budgetMin: val,
                    budgetMax: formData.budgetType === 'fixed' ? val : prev.budgetMax,
                  }));
                }}
                placeholder="0"
                className="flex-1 text-3xl font-brand font-extrabold text-pos bg-transparent border-0 border-b-2 border-pos/30 focus:border-pos focus:outline-none text-center"
              />
              {formData.budgetType !== 'fixed' && (
                <>
                  <span className="text-i3 font-medium">to</span>
                  <input
                    type="number"
                    min="0"
                    max="50000"
                    step="50"
                    value={formData.budgetMax || ''}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setFormData((prev) => ({ ...prev, budgetMax: val }));
                    }}
                    placeholder="0"
                    className="flex-1 text-3xl font-brand font-extrabold text-pos bg-transparent border-0 border-b-2 border-pos/30 focus:border-pos focus:outline-none text-center"
                  />
                </>
              )}
            </div>

            {/* Budget Suggestion */}
            {formData.skillsRequired.length > 0 && formData.budgetMin === 0 && (
              <button
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    budgetMin: budgetSuggestion.avg,
                    budgetMax: budgetSuggestion.avg,
                  }));
                }}
                className="w-full py-3 px-4 bg-pos/10 text-pos text-base font-medium rounded-xl border border-pos/20 hover:bg-pos/20 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
              >
                <Sparkles className="w-5 h-5" />
                Use suggested: ₱{budgetSuggestion.avg.toLocaleString()}
              </button>
            )}
          </div>
        </section>

        {/* Optional Details (Full Mode or Accordion) */}
        {mode === 'full' && (
          <Accordion.Root
            type="multiple"
            value={accordionValue}
            onValueChange={setAccordionValue}
            className="space-y-3"
          >
            {/* Description */}
            <Accordion.Item
              value="description"
              className="bg-wh rounded-2xl shadow-sm border border-line overflow-hidden"
            >
              <Accordion.Header>
                <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between hover:bg-d5 transition-colors group min-h-[44px]">
                  <span className="font-body text-base font-bold text-i0 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-d60" />
                    Add more details
                    <span className="text-i3 font-normal">(optional)</span>
                  </span>
                  <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="border-t border-line">
                <div className="p-5 space-y-4">
                  <div className="flex gap-2">
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value.slice(0, DESCRIPTION_MAX_LEN),
                        }))
                      }
                      placeholder="Describe the scope, materials, access instructions..."
                      rows={4}
                      className="flex-1 px-4 py-3 bg-bg rounded-xl border border-line focus:border-d60 focus:outline-none text-base text-i0 placeholder:text-i3 resize-none"
                    />
                    <MicDictationButton
                      className="shrink-0"
                      onTranscript={(t) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: `${prev.description} ${t}`
                            .trim()
                            .slice(0, DESCRIPTION_MAX_LEN),
                        }))
                      }
                    />
                  </div>
                  <p className="text-sm text-i3 text-right">
                    {formData.description.length} / {DESCRIPTION_MAX_LEN}
                  </p>
                </div>
              </Accordion.Content>
            </Accordion.Item>

            {/* Timeline */}
            <Accordion.Item
              value="timeline"
              className="bg-wh rounded-2xl shadow-sm border border-line overflow-hidden"
            >
              <Accordion.Header>
                <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between hover:bg-d5 transition-colors group min-h-[44px]">
                  <span className="font-body text-base font-bold text-i0 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-a50" />
                    When do you need this?
                    <span className="text-i3 font-normal">(optional)</span>
                  </span>
                  <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="border-t border-line">
                <div className="p-5 space-y-4">
                  {/* Quick Presets */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'ASAP', days: 0 },
                      { label: '+1 wk', days: 7 },
                      { label: '+2 wk', days: 14 },
                      { label: 'Later', days: 30 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => {
                          const date = new Date();
                          date.setDate(date.getDate() + preset.days);
                          setFormData((prev) => ({
                            ...prev,
                            startDate: date.toISOString().split('T')[0],
                          }));
                        }}
                        className={cn(
                          'py-3 px-2 rounded-lg text-sm font-semibold border transition-all min-h-[44px]',
                          formData.startDate ===
                            new Date(Date.now() + preset.days * 86400000)
                              .toISOString()
                              .split('T')[0]
                            ? 'bg-a50 text-wh border-a50'
                            : 'bg-wh text-i1 border-line hover:border-a50',
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="date"
                    value={formData.startDate || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="w-full px-4 py-3 bg-bg rounded-xl border border-line focus:border-a50 focus:outline-none text-base text-i0 min-h-[44px]"
                  />

                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-i3" />
                    <input
                      type="text"
                      value={formData.duration || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, duration: e.target.value }))
                      }
                      placeholder="Expected duration (e.g., 4 hours, 2 days)"
                      className="flex-1 px-4 py-3 bg-bg rounded-xl border border-line focus:border-a50 focus:outline-none text-base text-i0 placeholder:text-i3 min-h-[44px]"
                    />
                  </div>
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        )}

        {/* Quick Mode: Simple link to expand */}
        {mode === 'quick' && (
          <button
            onClick={() => setMode('full')}
            className="w-full py-3 text-center text-base text-d60 font-medium hover:underline min-h-[44px]"
          >
            + Add description, timeline & more details
          </button>
        )}
      </main>

      {/* Footer: Always-visible Post Button */}
      <footer
        ref={footerRef}
        className="fixed bottom-0 left-0 right-0 bg-wh border-t-2 border-line px-5 pt-5 shadow-2xl z-20"
        style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
      >
        {/* Inline Summary */}
        {isValid && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-3 px-4 py-2.5 bg-d5 rounded-xl"
          >
            <p className="text-sm text-i1 text-center font-body">
              <span className="font-bold text-d60">{formData.skillsRequired[0]}</span> in{' '}
              <span className="font-bold">{formData.location.city}</span> for{' '}
              <span className="font-bold text-pos">₱{formData.budgetMin.toLocaleString()}</span>
            </p>
          </motion.div>
        )}

        <Button
          onClick={handleSubmit}
          disabled={!isValid || submitting}
          className="w-full h-14 text-base font-body font-bold bg-a50 hover:from-a60 hover:to-a50 text-wh rounded-xl shadow-lg disabled:opacity-50 disabled:grayscale transition-all active:scale-[0.98]"
        >
          {submitting ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              {isEditMode ? 'Updating...' : 'Posting...'}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              {isEditMode ? 'Update Job' : 'Post Job Now'}
            </span>
          )}
        </Button>

        {/* Validation Hints */}
        {!isValid && (
          <div className="mt-3 flex flex-wrap gap-2 justify-center">
            {formData.title.length < 5 && <span className="text-sm text-neg">Title needed</span>}
            {formData.skillsRequired.length === 0 && (
              <span className="text-sm text-neg">Add a skill</span>
            )}
            {!locationValidated && <span className="text-sm text-neg">Select location</span>}
            {formData.budgetMin === 0 && <span className="text-sm text-neg">Set budget</span>}
          </div>
        )}
      </footer>
    </div>
  );
};

export default PostJobScreen;
