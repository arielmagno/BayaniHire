import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Check,
  ChevronRight,
  DollarSign,
  FileText,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Button, LocationMapPreview, MicDictationButton, useErrorToast, useSuccessToast } from '../ui';
import { Confetti } from '../ui/Confetti';
import { JobPostSuccessModal } from '../ui/JobPostSuccessModal';
import { ALL_SKILLS, SKILLS_DATABASE, type SkillCategory, getSkillSuggestions } from '../../constants/skillsCatalog';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces } from '../../lib/nominatimGeocode';

const DESCRIPTION_MAX_LEN = 8000;

interface PostJobScreenProps {
  onBack: () => void;
  /** Return a Promise when persisting (e.g. Firestore); errors will skip success UI. */
  onSubmit: (jobData: JobFormData) => void | Promise<void>;
  /** Parent handles toast + navigation (e.g. jump to Profile → My Jobs). */
  skipSuccessCelebration?: boolean;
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

const steps = [
  { id: 1, title: 'Job Title', icon: Briefcase, color: 'd60', emoji: '🎯' },
  { id: 2, title: 'Skills', icon: Award, color: 'a50', emoji: '⚡' },
  { id: 3, title: 'Location', icon: MapPin, color: 'g50', emoji: '📍' },
  { id: 4, title: 'Budget', icon: DollarSign, color: 'pos', emoji: '💰' },
  { id: 5, title: 'Scope ng proyekto', icon: FileText, color: 'a50', emoji: '📝' },
  { id: 6, title: 'Review', icon: Check, color: 'pos', emoji: '✨' },
];

export const PostJobScreen: React.FC<PostJobScreenProps> = ({
  onBack,
  onSubmit,
  skipSuccessCelebration = false,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [activeSearchFocus, setActiveSearchFocus] = useState(false);

  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(searchQuery);
  }, [searchQuery]);

  const [formData, setFormData] = useState<JobFormData>({
    title: '',
    description: '',
    skillsRequired: [],
    location: {
      lat: 10.3157,
      lng: 123.8854,
      address: '',
      city: 'Cebu City',
    },
    budgetMin: 0,
    budgetMax: 0,
    budgetType: 'fixed',
  });
  const [locSuggestions, setLocSuggestions] = useState<NominatimHit[]>([]);
  const [workLocationValidated, setWorkLocationValidated] = useState(false);

  // Get categories or skills based on selection
  const categories = useMemo(() => Object.keys(SKILLS_DATABASE), []);

  // Get skills for selected category
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory as SkillCategory] || [];
  }, [selectedCategory]);

  // Filter skills based on search query
  const filteredSkills = useMemo(() => {
    if (!searchQuery.trim()) {
      return selectedCategory ? categorySkills : [];
    }
    const query = searchQuery.toLowerCase();
    if (selectedCategory) {
      return categorySkills.filter((skill) => skill.toLowerCase().includes(query));
    }
    return ALL_SKILLS.filter((skill) => skill.toLowerCase().includes(query));
  }, [searchQuery, selectedCategory, categorySkills]);

  useEffect(() => {
    const q = formData.location.address.trim();
    if (q.length < 4) {
      setLocSuggestions([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchPhilippinesPlaces(q, 8).then(setLocSuggestions);
    }, 450);
    return () => window.clearTimeout(t);
  }, [formData.location.address]);

  const pickWorkLocation = (hit: NominatimHit) => {
    const cityLabel =
      hit.city?.trim() ||
      hit.displayName.split(',')[0]?.trim() ||
      '';
    setFormData((prev) => ({
      ...prev,
      location: {
        lat: hit.lat,
        lng: hit.lng,
        address: hit.displayName,
        city: cityLabel || prev.location.city,
      },
    }));
    setWorkLocationValidated(true);
    setLocSuggestions([]);
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.title.trim().length >= 5;
      case 2:
        return formData.skillsRequired.length > 0;
      case 3:
        return (
          formData.location.address.trim().length >= 8 &&
          workLocationValidated &&
          Number.isFinite(formData.location.lat) &&
          Number.isFinite(formData.location.lng)
        );
      case 4:
        if (formData.budgetType === 'fixed') {
          return formData.budgetMin > 0;
        }
        return (
          formData.budgetMin > 0 &&
          formData.budgetMax > 0 &&
          formData.budgetMax >= formData.budgetMin
        );
      case 5:
        return formData.description.trim().length >= 30;
      case 6:
        return true; // Review step
      default:
        return false;
    }
  };

  const [submitting, setSubmitting] = useState(false);

  const handleNext = async () => {
    if (currentStep < 6 && canProceed()) {
      if (currentStep === 4 && formData.budgetType === 'fixed') {
        setFormData((prev) => ({ ...prev, budgetMax: prev.budgetMin }));
      }
      setCurrentStep(currentStep + 1);
      return;
    }
    if (currentStep !== 6) return;
    const normalized =
      formData.budgetType === 'fixed'
        ? { ...formData, budgetMax: formData.budgetMin }
        : formData;
    setSubmitting(true);
    try {
      await Promise.resolve(onSubmit(normalized));
      if (skipSuccessCelebration) return;
      setShowConfetti(true);
      setShowSuccessModal(true);
      successToast('Ayos! Job Posted! 🎉', 'Your job is live and workers can see it now!');
    } catch {
      errorToast('Hindi na-post', 'Subukan ulit o tingnan ang koneksyon.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  const addSkill = (skill: string) => {
    const trimmedSkill = skill.trim();
    if (trimmedSkill && !formData.skillsRequired.includes(trimmedSkill)) {
      setFormData({ ...formData, skillsRequired: [...formData.skillsRequired, trimmedSkill] });
      setSearchQuery(''); // Clear search after adding
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skillsRequired: formData.skillsRequired.filter((s) => s !== skill),
    });
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    setShowConfetti(false);
    // Wait a bit longer before redirect to let animations finish
    setTimeout(() => onBack(), 500);
  };

  const handleSwipeRedirect = () => {
    setShowSuccessModal(false);
    setShowConfetti(false);
    // TODO: Navigate to swipe tab - for now just go back after delay
    setTimeout(() => onBack(), 500);
  };

  // Auto-close modal after 5 seconds (3s confetti + 2s extra)
  React.useEffect(() => {
    if (showSuccessModal) {
      const timer = setTimeout(() => {
        handleSuccessModalClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showSuccessModal]);

  const currentStepData = steps[currentStep - 1];

  return (
    <div className="min-h-screen bg-bg flex flex-col [&_input]:text-[1.0625rem] [&_textarea]:text-[1.0625rem] [&_button]:text-[1.0625rem] [&_label]:text-base">
      {/* Confetti */}
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      {/* Success Modal */}
      <JobPostSuccessModal
        isOpen={showSuccessModal}
        jobTitle={formData.title}
        onClose={handleSuccessModalClose}
        onSwipe={handleSwipeRedirect}
      />

      {/* Header with dynamic color theme */}
      <div
        className={`bg-gradient-to-r shadow-lg px-5 py-4 sticky top-0 z-10 ${
          currentStepData.color === 'd60'
            ? 'from-d60 to-d50'
            : currentStepData.color === 'a50'
              ? 'from-a50 to-a60'
              : currentStepData.color === 'g50'
                ? 'from-g50 to-g60'
                : currentStepData.color === 'pos'
                  ? 'from-pos to-pos/90'
                  : 'from-i1 to-i0'
        }`}
      >
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={handleBack}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-wh/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-wh" />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-brand font-bold text-wh flex items-center gap-2">
              {currentStepData.emoji} {currentStepData.title}
            </h1>
            <p className="text-sm text-wh/80">
              Step {currentStep} of {steps.length} • Almost there!
            </p>
          </div>
        </div>

        {/* Animated Progress Dots */}
        <div className="flex gap-2 justify-center">
          {steps.map((step) => (
            <motion.div
              key={step.id}
              initial={false}
              animate={{
                scale: step.id === currentStep ? 1.2 : 1,
                opacity: step.id <= currentStep ? 1 : 0.3,
              }}
              className={`h-2 rounded-full transition-all ${
                step.id < currentStep
                  ? 'bg-white w-8'
                  : step.id === currentStep
                    ? 'bg-white w-12'
                    : 'bg-white/40 w-2'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-6">
        <AnimatePresence mode="wait">
          {/* Step 1: Job Title */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-d60 to-d50 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <Briefcase className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Ano ang trabaho? 💼
                </h2>
                <p className="text-i2 font-body">
                  Give it a catchy title so workers know what's up!
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md border-2 border-d60/20">
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder='e.g., "Fix leaking kitchen sink ASAP!"'
                  className="w-full text-xl font-brand font-bold px-0 py-3 border-0 border-b-2 border-d60/30 focus:border-d60 focus:outline-none bg-transparent placeholder:text-i3 text-i0"
                  autoFocus
                  maxLength={50}
                />
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-i3">
                    {formData.title.length < 5 ? 'Type at least 5 characters' : '✓ Looking good!'}
                  </p>
                  <p className="text-xs font-semibold text-d60">{formData.title.length}/50</p>
                </div>
              </div>

              <div className="bg-d5 rounded-2xl p-4 border border-d60/20">
                <p className="text-sm text-i1 leading-relaxed">
                  <span className="font-bold text-d60">💡 Pro tip:</span> Be specific! "Fix bathroom
                  leak" gets 3x more responses than just "Plumber needed"
                </p>
              </div>
            </motion.div>
          )}

          {/* Step 2: Skills */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-4">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-a50 to-a60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <Zap className="w-10 h-10 text-white fill-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Anong skills kelangan? ⚡
                </h2>
                <p className="text-i2 font-body">Pick skills you need (select multiple!)</p>
              </div>

              {/* Selected Skills */}
              {formData.skillsRequired.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-a50 to-a60 rounded-2xl p-4 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-body text-sm font-bold text-white flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      {formData.skillsRequired.length} skill
                      {formData.skillsRequired.length > 1 && 's'} selected
                    </p>
                    <button
                      onClick={() => setFormData({ ...formData, skillsRequired: [] })}
                      className="text-xs text-white/90 hover:text-white transition-colors font-semibold"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.skillsRequired.map((skill) => (
                      <motion.button
                        key={skill}
                        layout
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => removeSkill(skill)}
                        className="px-3 py-1.5 bg-white text-a50 text-sm font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm hover:shadow-md"
                      >
                        {skill}
                        <X className="w-3.5 h-3.5" />
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Search Bar */}
              <div className="relative z-20">
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-a50/20">
                  <div className="relative h-12 flex items-center px-4">
                    <Search className="w-5 h-5 text-a50 mr-2 shrink-0 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setActiveSearchFocus(true)}
                      onBlur={() => setTimeout(() => setActiveSearchFocus(false), 200)}
                      placeholder="Search skills..."
                      className="flex-1 h-full text-base font-medium border-0 focus:outline-none bg-transparent placeholder:text-i3 text-i0"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory(null);
                        }}
                        className="text-i2 hover:text-i0 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Add Custom Skill - Only show when typing and no results */}
                  {searchQuery && filteredSkills.length === 0 && (
                    <motion.button
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      onClick={() => addSkill(searchQuery)}
                      className="w-full px-4 py-3 bg-gradient-to-r from-a50 to-a60 text-white font-bold text-sm flex items-center justify-center gap-2 hover:from-a60 hover:to-a50 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      Add "{searchQuery}" as custom skill
                    </motion.button>
                  )}
                </div>

                {/* Autocomplete Suggestions dropdown */}
                {activeSearchFocus && searchSuggestions.length > 0 && (
                  <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[130] bg-wh border border-line/60 rounded-2xl shadow-xl overflow-hidden pointer-events-auto">
                    {searchSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onMouseDown={() => addSkill(suggestion)}
                        className="w-full text-left px-4 py-3 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-sm text-i1 flex items-center gap-2.5 transition-colors"
                      >
                        <Search className="w-4 h-4 text-i3" />
                        <span>{suggestion}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Categories or Skills */}
              {!searchQuery && !selectedCategory && (
                <div className="space-y-3">
                  <p className="font-body text-sm font-semibold text-i1 px-1">Choose a category:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((category) => (
                      <motion.button
                        key={category}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedCategory(category)}
                        className="p-4 rounded-2xl bg-white text-i0 font-body font-semibold text-sm shadow-md hover:shadow-xl hover:bg-a10 active:bg-a50 active:text-white transition-all text-left border-2 border-transparent hover:border-a50/20"
                      >
                        {category}
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category Skills */}
              {!searchQuery && selectedCategory && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <p className="font-body text-sm font-semibold text-i1">{selectedCategory}:</p>
                    <button
                      onClick={() => setSelectedCategory(null)}
                      className="text-xs text-a50 font-bold hover:text-a60"
                    >
                      ← Back to categories
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
                    {categorySkills.map((skill) => {
                      const isSelected = formData.skillsRequired.includes(skill);
                      return (
                        <motion.button
                          key={skill}
                          layout
                          whileTap={{ scale: 0.95 }}
                          onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                          className={`p-3.5 rounded-xl font-body font-semibold text-sm transition-all text-left ${
                            isSelected
                              ? 'bg-gradient-to-r from-a50 to-a60 text-white shadow-lg border-2 border-a50'
                              : 'bg-white text-i0 shadow-sm hover:shadow-md hover:bg-a10 border-2 border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{skill}</span>
                            {isSelected && <Check className="w-4 h-4" />}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Search Results */}
              {searchQuery && filteredSkills.length > 0 && (
                <div className="grid grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
                  {filteredSkills.map((skill) => {
                    const isSelected = formData.skillsRequired.includes(skill);
                    return (
                      <motion.button
                        key={skill}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                        className={`p-3.5 rounded-xl font-body font-semibold text-sm transition-all text-left ${
                          isSelected
                            ? 'bg-gradient-to-r from-a50 to-a60 text-white shadow-lg'
                            : 'bg-white text-i0 shadow-sm hover:shadow-md hover:bg-a10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{skill}</span>
                          {isSelected && <Check className="w-4 h-4" />}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* Step 3: Location */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-g50 to-g60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <MapPin className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Saan ang trabaho? 📍
                </h2>
                <p className="text-i2 font-body">Help workers find you easily!</p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md border-2 border-g50/20">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 bg-g10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-g50" />
                  </div>
                  <div className="flex-1">
                    <label className="font-body text-sm font-bold text-i1 mb-2 block">
                      Work Address
                    </label>
                    <input
                      type="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      value={formData.location.address}
                      onChange={(e) => {
                        setWorkLocationValidated(false);
                        setFormData({
                          ...formData,
                          location: { ...formData.location, address: e.target.value },
                        });
                      }}
                      placeholder="e.g., 123 Mabolo St, Cebu City"
                      className="w-full text-base font-medium border-0 border-b-2 border-g50/30 focus:border-g50 focus:outline-none bg-transparent placeholder:text-i3 py-2"
                      autoFocus
                    />
                  </div>
                </div>
                {locSuggestions.length > 0 ? (
                  <div className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-line divide-y divide-line">
                    {locSuggestions.map((hit) => (
                      <button
                        key={`${hit.lat}-${hit.lng}-${hit.displayName.slice(0, 24)}`}
                        type="button"
                        onClick={() => pickWorkLocation(hit)}
                        className="w-full text-left px-3 py-2.5 font-body text-sm text-i0 hover:bg-d5"
                      >
                        {hit.displayName}
                      </button>
                    ))}
                  </div>
                ) : null}
                <p className="text-sm text-i3 leading-relaxed mt-3">
                  Pumili ng address mula sa listahan (Nominatim / Philippines) para ma-validate ang
                  pin — may map preview sa ibaba.
                </p>
                <div className="mt-4">
                  <LocationMapPreview
                    height={200}
                    lat={formData.location.lat}
                    lng={formData.location.lng}
                    onPositionChange={(la, ln) => {
                      setWorkLocationValidated(true);
                      setFormData((prev) => ({
                        ...prev,
                        location: { ...prev.location, lat: la, lng: ln },
                      }));
                    }}
                  />
                </div>
                <p className="text-xs text-i3 leading-relaxed mt-2">
                  💡 Puwede mo ding i-drag ang pin sa mapa pagkatapos pumili mula sa listahan.
                </p>
              </div>

              <div className="bg-g10 rounded-2xl p-4 border border-g50/20 hidden" aria-hidden>
                <p className="text-sm text-i1 leading-relaxed">
                  <span className="font-bold text-g50">🎯 Did you know?</span> Jobs with specific
                  addresses get 5x more applicants than vague locations!
                </p>
              </div>
            </motion.div>
          )}

          {/* Step 4: Budget */}
          {currentStep === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0, rotate: 180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-pos to-pos/80 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <DollarSign className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Magkano ang budget? 💰
                </h2>
                <p className="text-i2 font-body">
                  {formData.budgetType === 'fixed'
                    ? 'Isang halaga lang para sa fixed na presyo'
                    : 'Magtakda ng saklaw (min–max)'}
                </p>
              </div>

              {/* Payment Type */}
              <div className="card-grab bg-wh rounded-2xl p-5 shadow-sm border border-line">
                <p className="font-body text-sm font-bold text-i1 mb-3">Payment Type</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['fixed', 'hourly', 'daily'] as const).map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() =>
                        setFormData((prev) => {
                          if (type === 'fixed') {
                            return { ...prev, budgetType: type, budgetMax: prev.budgetMin };
                          }
                          return { ...prev, budgetType: type };
                        })
                      }
                      className={`py-3 rounded-xl font-body font-bold text-sm transition-all ${
                        formData.budgetType === type
                          ? 'bg-pos text-white shadow-md scale-105'
                          : 'bg-pos/10 text-pos hover:bg-pos/20'
                      }`}
                    >
                      {type === 'fixed' && '💵 Fixed'}
                      {type === 'hourly' && '⏱️ Hourly'}
                      {type === 'daily' && '📅 Daily'}
                    </button>
                  ))}
                </div>
              </div>

              {formData.budgetType === 'fixed' ? (
                <div className="card-grab bg-wh rounded-2xl p-6 shadow-sm border border-line">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-body text-sm font-bold text-i1">Fixed na budget</label>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-i2">₱</span>
                      <input
                        type="number"
                        min="0"
                        max="10000"
                        step="50"
                        value={formData.budgetMin}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(10000, parseInt(e.target.value) || 0));
                          setFormData((prev) => ({
                            ...prev,
                            budgetMin: val,
                            budgetMax: val,
                          }));
                        }}
                        className="w-28 px-2 py-1 border border-line rounded-lg text-right font-brand text-xl font-extrabold text-pos focus:outline-none focus:border-d60 shadow-sm"
                      />
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10000"
                    step="50"
                    value={formData.budgetMin}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        budgetMin: val,
                        budgetMax: val,
                      }));
                    }}
                    className="w-full h-3 bg-pos/10 rounded-lg appearance-none cursor-pointer accent-pos [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-pos [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-lg"
                  />
                  <div className="flex justify-between text-xs text-i3 mt-2">
                    <span>₱0</span>
                    <span>₱10,000</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="card-grab bg-wh rounded-2xl p-6 shadow-sm border border-line">
                    <div className="flex items-center justify-between mb-3">
                      <label className="font-body text-sm font-bold text-i1">Minimum Budget</label>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-i2">₱</span>
                        <input
                          type="number"
                          min="0"
                          max="10000"
                          step="50"
                          value={formData.budgetMin}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(10000, parseInt(e.target.value) || 0));
                            setFormData({ ...formData, budgetMin: val });
                          }}
                          className="w-24 px-2 py-1 border border-line rounded-lg text-right font-brand text-xl font-extrabold text-pos focus:outline-none focus:border-d60"
                        />
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="50"
                      value={formData.budgetMin}
                      onChange={(e) =>
                        setFormData({ ...formData, budgetMin: parseInt(e.target.value) })
                      }
                      className="w-full h-3 bg-pos/10 rounded-lg appearance-none cursor-pointer accent-pos [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-pos [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-lg"
                    />
                    <div className="flex justify-between text-xs text-i3 mt-2">
                      <span>₱0</span>
                      <span>₱10,000</span>
                    </div>
                  </div>

                  <div className="card-grab bg-wh rounded-2xl p-6 shadow-sm border border-line">
                    <div className="flex items-center justify-between mb-3">
                      <label className="font-body text-sm font-bold text-i1">Maximum Budget</label>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-i2">₱</span>
                        <input
                          type="number"
                          min="0"
                          max="10000"
                          step="50"
                          value={formData.budgetMax}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(10000, parseInt(e.target.value) || 0));
                            setFormData({ ...formData, budgetMax: val });
                          }}
                          className="w-24 px-2 py-1 border border-line rounded-lg text-right font-brand text-xl font-extrabold text-pos focus:outline-none focus:border-d60"
                        />
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="50"
                      value={formData.budgetMax}
                      onChange={(e) =>
                        setFormData({ ...formData, budgetMax: parseInt(e.target.value) })
                      }
                      className="w-full h-3 bg-pos/10 rounded-lg appearance-none cursor-pointer accent-pos [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-pos [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-lg"
                    />
                    <div className="flex justify-between text-xs text-i3 mt-2">
                      <span>₱0</span>
                      <span>₱10,000</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Budget Summary */}
              {(formData.budgetType === 'fixed'
                ? formData.budgetMin > 0
                : formData.budgetMin > 0 && formData.budgetMax > 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-pos/10 to-pos/5 rounded-2xl p-5 border border-pos/25 shadow-sm"
                >
                  <p className="font-body text-sm text-i2 mb-2 text-center">
                    {formData.budgetType === 'fixed'
                      ? '💸 Fixed na budget:'
                      : '💸 Saklaw ng budget:'}
                  </p>
                  <p className="font-brand text-3xl font-extrabold text-center text-pos">
                    {formData.budgetType === 'fixed'
                      ? `₱${formData.budgetMin.toLocaleString()}`
                      : `₱${formData.budgetMin.toLocaleString()} – ₱${formData.budgetMax.toLocaleString()}`}
                  </p>
                  <p className="font-body text-xs text-i2 text-center mt-2">
                    per{' '}
                    {formData.budgetType === 'fixed'
                      ? 'project'
                      : formData.budgetType === 'hourly'
                        ? 'hour'
                        : 'day'}
                  </p>
                </motion.div>
              )}

              <div className="bg-pos-bg rounded-2xl p-4 border border-pos/20">
                <p className="text-sm text-i1 leading-relaxed font-body">
                  <span className="font-bold text-pos">💡 Tip:</span> Flexible budgets attract 2x
                  more quality workers!
                </p>
              </div>
            </motion.div>
          )}

          {/* Step 5: Project scope (required) + optional timeline */}
          {currentStep === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-a50 to-a60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <FileText className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Ano ang buong scope? 📝
                </h2>
                <p className="text-i2 font-body max-w-md mx-auto">
                  Kinakailangan ang maikling paliwanag para alam ng mga worker kung sapat ang skills nila bago mag-apply.
                </p>
              </div>

              <div className="space-y-4">
                <div className="card-grab bg-wh rounded-2xl p-5 shadow-sm border border-line">
                  <label className="font-body text-sm font-bold text-i1 mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-g50" />
                    Deskripsyon ng proyekto
                    <span className="text-a50 font-bold">(required)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-start gap-2 mt-2">
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value.slice(0, DESCRIPTION_MAX_LEN),
                      })
                    }
                    placeholder="Hal. kung ano ang gagawin, materyales ng kliyente o ikaw ang magdadala, access sa site, oras, at anumang delikado o espesyal na kailangan."
                    rows={6}
                    maxLength={DESCRIPTION_MAX_LEN}
                    className="w-full min-w-0 flex-1 border border-line rounded-xl px-3 py-2 focus:outline-none focus:border-d60 bg-wh/80 resize-none text-i0 placeholder:text-i3 font-body shadow-inner"
                  />
                  <MicDictationButton
                    className="min-h-[56px] shrink-0 self-end sm:self-start"
                    onTranscript={(t) =>
                      setFormData((prev) => {
                        const next = `${prev.description}${prev.description ? ' ' : ''}${t}`;
                        return { ...prev, description: next.slice(0, DESCRIPTION_MAX_LEN) };
                      })
                    }
                  />
                </div>
                  <p className="text-xs text-i3 mt-2">
                    {formData.description?.length || 0} characters — minimum 30
                  </p>
                </div>

                <div className="card-grab bg-d5 rounded-2xl p-5 shadow-sm border border-line">
                  <p className="font-body text-sm font-bold text-i1 mb-3">Timeline (opsyonal)</p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[
                      { label: '⚡ ASAP', days: 0 },
                      { label: '+1 linggo', days: 7 },
                      { label: '+2 linggo', days: 14 },
                      { label: 'Susunod na buwan', days: 30 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const date = new Date();
                          date.setDate(date.getDate() + preset.days);
                          setFormData({ ...formData, startDate: date.toISOString().split('T')[0] });
                        }}
                        className="px-3 py-2.5 rounded-xl bg-wh text-d60 text-xs font-semibold border border-line hover:border-d60 transition-all"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="date"
                    value={formData.startDate || ''}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-line focus:border-d60 rounded-xl focus:outline-none bg-wh font-body text-sm text-i0 mb-3"
                  />
                  <input
                    type="text"
                    value={formData.duration || ''}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder='Inaasahang tagal (hal. "4 na oras", "2 araw")'
                    className="w-full px-3 py-2 border border-line focus:border-d60 rounded-xl focus:outline-none bg-wh text-i0 placeholder:text-i3 font-body text-sm"
                  />
                </div>
              </div>

              <div className="bg-d5 rounded-2xl p-4 border border-d60/20">
                <p className="text-sm text-i1 leading-relaxed text-center font-body">
                  Mas detailed = mas tamang applications. Walang humigit sa isang text box para hindi mabigat ang proseso.
                </p>
              </div>
            </motion.div>
          )}

          {/* Step 6: Review */}
          {currentStep === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="w-20 h-20 bg-gradient-to-br from-pos via-g50 to-d60 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg"
                >
                  <Sparkles className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-brand font-extrabold text-i0 mb-2">
                  Almost There! ✨
                </h2>
                <p className="text-i2 font-body">Review your amazing job post</p>
              </div>

              <div className="bg-gradient-to-br from-d60 to-d50 rounded-2xl p-6 shadow-lg text-white">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-white/70 mb-1">
                      Job Title
                    </p>
                    <p className="font-brand text-xl font-bold">{formData.title}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-md border-2 border-line space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="w-5 h-5 text-a50" />
                    <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide">
                      Skills Required
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.skillsRequired.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1.5 bg-a10 text-a50 rounded-lg text-sm font-bold border border-a50/20"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-5 h-5 text-g50" />
                    <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide">
                      Location
                    </p>
                  </div>
                  <p className="font-body text-base text-i0">{formData.location.address}</p>
                </div>

                <div className="border-t border-line pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-5 h-5 text-pos" />
                    <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide">
                      Budget
                    </p>
                  </div>
                  <p className="font-brand text-2xl font-extrabold text-pos">
                    {formData.budgetType === 'fixed' || formData.budgetMin === formData.budgetMax
                      ? `₱${formData.budgetMin.toLocaleString()}`
                      : `₱${formData.budgetMin.toLocaleString()} – ₱${formData.budgetMax.toLocaleString()}`}
                  </p>
                  <p className="font-body text-sm text-i2 mt-1">
                    Payment:{' '}
                    {formData.budgetType === 'fixed'
                      ? 'Fixed Project'
                      : formData.budgetType === 'hourly'
                        ? 'Per Hour'
                        : 'Per Day'}
                  </p>
                </div>

                {formData.description && (
                  <div className="border-t border-line pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-5 h-5 text-i1" />
                      <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide">
                        Description
                      </p>
                    </div>
                    <p className="font-body text-sm text-i1 leading-relaxed">
                      {formData.description}
                    </p>
                  </div>
                )}

                {(formData.startDate || formData.duration) && (
                  <div className="border-t border-line pt-4">
                    <p className="font-body text-xs font-bold text-i2 uppercase tracking-wide mb-2">
                      Timeline
                    </p>
                    {formData.startDate && (
                      <p className="font-body text-sm text-i0 mb-1 flex items-center gap-2">
                        <span className="text-d60">📅</span> Start: {formData.startDate}
                      </p>
                    )}
                    {formData.duration && (
                      <p className="font-body text-sm text-i0 flex items-center gap-2">
                        <span className="text-d60">⏱️</span> Duration: {formData.duration}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-gradient-to-r from-pos-bg to-g10 rounded-2xl p-5 border-2 border-pos/20">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-8 h-8 text-pos flex-shrink-0" />
                  <p className="text-sm text-i0 leading-relaxed">
                    <span className="font-bold">Ready to go live?</span> Your job will be visible to
                    thousands of skilled workers immediately! 🚀
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Actions */}
      <div className="bg-white shadow-2xl px-5 py-5 sticky bottom-0 border-t-2 border-line">
        <div className="flex gap-3">
          {currentStep > 1 && (
            <Button
              variant="outline"
              onClick={handleBack}
              className="flex-1 h-14 font-body font-bold border-2 border-i3 text-i1 hover:bg-bg"
            >
              ← Back
            </Button>
          )}
          <Button
            onClick={() => void handleNext()}
            disabled={!canProceed() || submitting}
            className={`${currentStep === 1 ? 'w-full' : 'flex-1'} h-14 text-base font-body font-bold shadow-lg transition-all ${
              currentStep === 6
                ? 'bg-gradient-to-r from-a50 to-a60 hover:from-a60 hover:to-a50'
                : currentStepData.color === 'a50'
                  ? 'bg-gradient-to-r from-a50 to-a60 hover:from-a60 hover:to-a50'
                  : currentStepData.color === 'g50'
                    ? 'bg-gradient-to-r from-g50 to-g60 hover:from-g60 hover:to-g50'
                    : currentStepData.color === 'pos'
                      ? 'bg-gradient-to-r from-pos to-pos/90 hover:from-pos/90 hover:to-pos'
                      : 'bg-gradient-to-r from-d60 to-d50 hover:from-d50 hover:to-d60'
            } text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:grayscale rounded-xl active:scale-[0.98]`}
          >
            {currentStep === 6 ? (
              <span className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                {submitting ? 'Pino-post...' : 'Post Job Now! 🚀'}
              </span>
            ) : currentStep === 5 ? (
              <span className="flex items-center gap-2">
                Continue
                <ChevronRight className="w-5 h-5" />
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Continue
                <ChevronRight className="w-5 h-5" />
              </span>
            )}
          </Button>
        </div>
        {!canProceed() && currentStep >= 1 && currentStep <= 5 && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-neg text-center mt-3 font-body font-semibold"
          >
            {currentStep === 1 && 'Please enter at least 5 characters'}
            {currentStep === 2 && 'Please select at least one skill'}
            {currentStep === 3 && 'Please enter the job location'}
            {currentStep === 4 && 'Magtakda ng wastong budget'}
            {currentStep === 5 && 'Maglagay ng deskripsyon ng proyekto (minimum 30 characters)'}
          </motion.p>
        )}
      </div>
    </div>
  );
};

export default PostJobScreen;
