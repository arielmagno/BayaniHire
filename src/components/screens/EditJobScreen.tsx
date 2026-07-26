import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Check,
  DollarSign,
  FileText,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { JobPosting } from '../../types/matching';
import { Badge, Button, useErrorToast, useSuccessToast } from '../ui';
import { LogoBadge } from '../ui/Logo';
import { ALL_SKILLS, getSkillSuggestions } from '../../constants/skillsCatalog';

interface EditJobScreenProps {
  job: JobPosting;
  onBack: () => void;
  onSubmit: (jobData: JobFormData) => void;
}

export interface JobFormData {
  title: string;
  description?: string;
  skillsRequired: string[];
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  budgetMin: number;
  budgetMax: number;
  budgetType: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  startDate?: string;
  duration?: string;
  yearsOfExperienceRequired?: number;
  certificationsRequired?: string[];
}

// Comprehensive skills database organized by category
const SKILLS_DATABASE = {
  'Construction & Trades': [
    'Carpentry',
    'Plumbing',
    'Electrical',
    'Masonry',
    'Welding',
    'Roofing',
    'Tiling',
    'Painting',
    'Concrete Work',
    'Drywall Installation',
    'HVAC',
    'Scaffolding',
    'Demolition',
  ],
  'Home Services': [
    'House Cleaning',
    'Deep Cleaning',
    'Airbnb Cleaning',
    'Aircon Cleaning',
    'Appliance Repair',
    'Furniture Assembly',
    'General Maintenance',
    'Locksmith',
    'Pest Control',
    'Window Cleaning',
    'Upholstery Cleaning',
    'Carpet Cleaning',
  ],
  'Landscaping & Outdoor': [
    'Gardening',
    'Landscaping',
    'Lawn Mowing',
    'Tree Trimming',
    'Pool Maintenance',
    'Plant Care',
    'Irrigation',
  ],
  'Transportation & Delivery': [
    'Driver',
    'Delivery Driver',
    'Moving Services',
    'Courier',
    'Logistics',
    'Motorcycle Driver',
    'Truck Driver',
  ],
  'Personal Care & Beauty': [
    'Hairstylist',
    'Barber',
    'Makeup Artist',
    'Nail Technician',
    'Massage Therapist',
    'Spa Services',
    'Esthetician',
    'Beautician',
  ],
  'Childcare & Eldercare': [
    'Nanny',
    'Babysitter',
    'Tutor',
    'Elderly Care',
    'Special Needs Care',
    'Child Minding',
  ],
  'Food & Hospitality': [
    'Cook',
    'Chef',
    'Catering',
    'Waiter/Waitress',
    'Bartender',
    'Event Server',
    'Dishwasher',
    'Kitchen Helper',
  ],
  'Technical & IT': [
    'Computer Repair',
    'Network Setup',
    'CCTV Installation',
    'Smart Home Setup',
    'WiFi Installation',
    'Data Recovery',
  ],
  'Event & Entertainment': [
    'Event Planning',
    'Photography',
    'Videography',
    'DJ',
    'Musician',
    'Party Organizer',
    'Decorator',
    'MC/Host',
  ],
  'Pet Care': [
    'Pet Grooming',
    'Dog Walking',
    'Pet Sitting',
    'Pet Training',
    'Veterinary Assistant',
  ],
  'Other Services': [
    'Security Guard',
    'Warehouse Worker',
    'Packing Helper',
    'Tailor/Seamstress',
    'Laundry Services',
    'Ironing',
    'Personal Assistant',
    'Errand Runner',
  ],
};

// Flatten all skills for auto-suggest (Not used locally anymore, using getSkillSuggestions)

// ✅ REVAMP 2026: Reduced to 12 most popular skills
const COMMON_SKILLS = [
  'Plumbing',
  'Electrical',
  'Carpentry',
  'House Cleaning',
  'Aircon Repair',
  'Painting',
  'Masonry',
  'Driver',
  'Cook/Catering',
  'Laundry',
  'Childcare',
  'Gardening',
];

const steps = [
  { id: 1, title: 'Job Title', icon: Briefcase },
  { id: 2, title: 'Skills', icon: Award },
  { id: 3, title: 'Location', icon: MapPin },
  { id: 4, title: 'Budget', icon: DollarSign },
  { id: 5, title: 'Details', icon: FileText },
  { id: 6, title: 'Review', icon: Check },
];

export const EditJobScreen: React.FC<EditJobScreenProps> = ({ job, onBack, onSubmit }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [activeSearchFocus, setActiveSearchFocus] = useState(false);

  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(searchQuery);
  }, [searchQuery]);

  // Pre-fill form with existing job data
  const [formData, setFormData] = useState<JobFormData>({
    title: job.title,
    description: job.description,
    skillsRequired: job.skillsRequired,
    location: {
      lat: job.location.lat,
      lng: job.location.lng,
      address: job.location.address ?? '',
      city: job.location.city ?? '',
    },
    budgetMin: job.budget.min,
    budgetMax: job.budget.max,
    budgetType: job.budget.type,
    startDate: job.startDate ? new Date(job.startDate).toISOString().split('T')[0] : undefined,
    duration: job.duration,
    yearsOfExperienceRequired: job.yearsOfExperienceRequired,
    certificationsRequired: job.certificationsRequired,
  });

  // Get categories or skills based on selection
  const categories = useMemo(() => Object.keys(SKILLS_DATABASE), []);

  // Get skills for selected category
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory as keyof typeof SKILLS_DATABASE] || [];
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

  // Top suggestions for when no search query
  const topSuggestions = useMemo(() => {
    if (selectedCategory) {
      return categorySkills;
    }
    return COMMON_SKILLS;
  }, [selectedCategory, categorySkills]);

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.title.trim().length >= 5;
      case 2:
        return formData.skillsRequired.length > 0;
      case 3:
        return formData.location.address.trim().length > 0;
      case 4:
        return (
          formData.budgetMin > 0 &&
          formData.budgetMax > 0 &&
          formData.budgetMax >= formData.budgetMin
        );
      case 5:
        return true; // Optional step
      case 6:
        return true; // Review step
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < 6 && canProceed()) {
      setCurrentStep(currentStep + 1);
    } else if (currentStep === 6) {
      try {
        onSubmit(formData);
        successToast('Job Updated Successfully!', 'Your changes have been saved.');
        // Go back after short delay
        setTimeout(() => onBack(), 1500);
      } catch (error) {
        errorToast('Failed to Update Job', 'Something went wrong. Please try again.');
      }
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

  const currentStepData = steps[currentStep - 1];

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skillsRequired: formData.skillsRequired.filter((s) => s !== skill),
    });
  };

  return (
    <div data-presence="focused" className="min-h-screen bg-wh flex flex-col font-body text-i0">
      <div className="bg-d90 shadow-sm px-5 py-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <button
            type="button"
            onClick={handleBack}
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-wh/15 transition-colors focus:outline-none focus:ring-2 focus:ring-d30 focus:ring-offset-2 focus:ring-offset-d90"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5 text-wh" />
          </button>
          <LogoBadge size={28} variant="white" />
          <div className="flex-1">
            <h1 className="text-xl font-brand font-bold text-wh flex items-center gap-2">
              {currentStepData.title}
            </h1>
            <p className="text-sm text-wh/80">
              Step {currentStep} of {steps.length} • Update mo lang!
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
                  ? 'bg-wh w-8'
                  : step.id === currentStep
                    ? 'bg-wh w-12'
                    : 'bg-wh/40 w-2'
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
              className="space-y-4 font-body"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-a50/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Briefcase className="w-8 h-8 text-a50" />
                </div>
                <h2 className="text-2xl font-brand font-bold text-i0 mb-2">Update job title</h2>
                <p className="text-i2">Give your job a clear, descriptive title</p>
              </div>

              <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Fix Leaking Bathroom Sink"
                  className="w-full min-h-11 text-base font-medium px-0 py-2 border-0 border-b border-line focus:border-d60 focus:outline-none bg-transparent placeholder:text-i3"
                  autoFocus
                />
                <p className="text-xs text-i3 mt-2">
                  {formData.title.length}/50 characters {formData.title.length < 5 && '(minimum 5)'}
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
              className="space-y-3"
            >
              {/* Selected Skills */}
              {formData.skillsRequired.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-d60 rounded-[20px] p-3 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-wh/80">
                      {formData.skillsRequired.length} selected
                    </p>
                    <button
                      onClick={() => setFormData({ ...formData, skillsRequired: [] })}
                      className="text-xs text-wh/90 hover:text-wh transition-colors font-medium"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.skillsRequired.map((skill) => (
                      <motion.div
                        key={skill}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        layout
                      >
                        <button
                          onClick={() => removeSkill(skill)}
                          className="min-h-11 px-3 py-2 bg-wh/15 hover:bg-wh/25 text-wh text-xs font-medium rounded-xl transition-all flex items-center gap-1"
                        >
                          {skill}
                          <X className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Search Bar */}
              <div className="relative z-20">
                <div className="bg-wh rounded-2xl shadow-lg overflow-hidden border border-line/50">
                  <div className="relative h-12 flex items-center px-4">
                    <Search className="w-5 h-5 text-i2 mr-2 shrink-0 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setActiveSearchFocus(true)}
                      onBlur={() => setTimeout(() => setActiveSearchFocus(false), 200)}
                      placeholder="Search or add skill..."
                      className="flex-1 h-full text-base font-medium border-0 focus:outline-none bg-transparent placeholder:text-i3 text-i0"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="text-i2 hover:text-i0 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Add Custom Skill Button */}
                  {searchQuery && filteredSkills.length === 0 && (
                    <motion.button
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      onClick={() => {
                        addSkill(searchQuery);
                        setSearchQuery('');
                      }}
                      className="w-full min-h-11 px-4 py-3 bg-d60 hover:bg-d70 text-wh font-medium text-sm flex items-center justify-center gap-2 transition-colors"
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

              {/* Popular Skills */}
              {!searchQuery && topSuggestions.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {topSuggestions.slice(0, 10).map((skill) => (
                    <motion.button
                      key={skill}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => addSkill(skill)}
                      className="min-h-11 p-3.5 rounded-xl bg-bg border border-line text-i0 text-sm font-medium shadow-sm hover:bg-d5 active:bg-d10 transition-colors text-left"
                    >
                      {skill}
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Search Results */}
              {searchQuery && filteredSkills.length > 0 && (
                <div className="grid grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
                  {filteredSkills.map((skill) => {
                    const isSelected = formData.skillsRequired.includes(skill);
                    return (
                      <motion.button
                        key={skill}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                        className={`p-3 rounded-xl text-sm font-medium transition-all text-left ${
                          isSelected
                            ? 'bg-d60 text-wh shadow-sm'
                            : 'bg-bg border border-line text-i0 shadow-sm hover:bg-d5'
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
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-g10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MapPin className="w-8 h-8 text-g60" />
                </div>
                <h2 className="text-2xl font-brand font-bold text-i0 mb-2">Update location</h2>
                <p className="text-i2">Enter the work location address</p>
              </div>

              <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                <div className="flex items-center gap-3 mb-3">
                  <MapPin className="w-5 h-5 text-a50 flex-shrink-0" />
                  <input
                    type="text"
                    value={formData.location.address}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        location: { ...formData.location, address: e.target.value },
                      })
                    }
                    placeholder="Enter street address"
                    className="flex-1 text-lg font-medium border-0 focus:outline-none bg-transparent placeholder:text-i3"
                    autoFocus
                  />
                </div>
                <p className="text-xs text-i3">Be as specific as possible for accurate matching</p>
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
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-pos/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="w-8 h-8 text-pos" />
                </div>
                <h2 className="text-2xl font-brand font-bold text-i0 mb-2">Update budget</h2>
                <p className="text-i2">Set your payment range</p>
              </div>

              <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line mb-4">
                <p className="text-sm font-semibold text-i2 mb-3">Payment Type</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['negotiable', 'fixed', 'hourly', 'daily'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          budgetType: type,
                          ...(type === 'negotiable' ? { budgetMin: 0, budgetMax: 0 } : {}),
                        })
                      }
                      className={`py-3 rounded-xl font-medium text-sm transition-all min-h-[44px] ${
                        formData.budgetType === type
                          ? 'bg-d60 text-wh shadow-sm'
                          : 'bg-wh text-i2 border border-line hover:bg-d5'
                      }`}
                    >
                      {type === 'negotiable' && 'Negotiable'}
                      {type === 'fixed' && 'Fixed'}
                      {type === 'hourly' && 'Hourly'}
                      {type === 'daily' && 'Daily'}
                    </button>
                  ))}
                </div>
              </div>

              {formData.budgetType === 'negotiable' ? (
                <p className="rounded-[28px] border border-line bg-d5 px-4 py-4 font-body text-sm text-d60">
                  Budget is open — agree on the amount with the worker in chat.
                </p>
              ) : (
              <div className="space-y-3">
                <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                  <label className="text-sm font-semibold text-i2 mb-2 block">Minimum</label>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-i0">₱</span>
                    <input
                      type="number"
                      value={formData.budgetMin || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, budgetMin: parseInt(e.target.value) || 0 })
                      }
                      placeholder="0"
                      className="flex-1 text-2xl font-bold border-0 focus:outline-none bg-transparent"
                    />
                  </div>
                </div>

                <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                  <label className="text-sm font-semibold text-i2 mb-2 block">Maximum</label>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-i0">₱</span>
                    <input
                      type="number"
                      value={formData.budgetMax || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, budgetMax: parseInt(e.target.value) || 0 })
                      }
                      placeholder="0"
                      className="flex-1 text-2xl font-bold border-0 focus:outline-none bg-transparent"
                    />
                  </div>
                </div>
              </div>
              )}
            </motion.div>
          )}

          {/* Step 5: Details (Optional) */}
          {currentStep === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-d10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-d60" />
                </div>
                <h2 className="text-2xl font-brand font-bold text-i0 mb-2">Additional Details</h2>
                <p className="text-i2">Optional information (can skip)</p>
              </div>

              <div className="space-y-3">
                <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                  <label className="text-sm font-semibold text-i2 mb-2 block">
                    Description <span className="text-i3">(Optional)</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe what needs to be done..."
                    rows={4}
                    className="w-full border-0 focus:outline-none bg-transparent resize-none text-i0 placeholder:text-i3"
                  />
                  <p className="text-xs text-i3 mt-1">
                    {formData.description?.length || 0} characters
                  </p>
                </div>

                <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                  <label className="text-sm font-semibold text-i2 mb-2 block">
                    Start Date (Optional)
                  </label>

                  {/* Quick presets */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[
                      { label: 'ASAP', days: 0 },
                      { label: 'After 1 week', days: 7 },
                      { label: 'In 2 weeks', days: 14 },
                      { label: 'Next month', days: 30 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const date = new Date();
                          date.setDate(date.getDate() + preset.days);
                          setFormData({ ...formData, startDate: date.toISOString().split('T')[0] });
                        }}
                        className="min-h-11 px-3 py-2 rounded-xl bg-d5 text-d60 text-xs font-semibold hover:bg-d10 active:bg-d60 active:text-wh transition-all"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full border-0 focus:outline-none bg-transparent text-i0"
                  />
                </div>

                <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line">
                  <label className="text-sm font-semibold text-i2 mb-2 block">
                    Duration (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="e.g., 2 days, 1 week"
                    className="w-full border-0 focus:outline-none bg-transparent text-i0 placeholder:text-i3"
                  />
                </div>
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
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-pos/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-pos" />
                </div>
                <h2 className="text-2xl font-brand font-bold text-i0 mb-2">Review Changes</h2>
                <p className="text-i2">Double-check everything looks good</p>
              </div>

              <div className="bg-bg rounded-[28px] p-5 shadow-sm border border-line space-y-4">
                <div>
                  <p className="text-xs text-i2 uppercase tracking-wide mb-1">Job Title</p>
                  <p className="text-lg font-semibold text-i0">{formData.title}</p>
                </div>

                <div className="border-t border-line pt-4">
                  <p className="text-xs text-i2 uppercase tracking-wide mb-2">Skills Required</p>
                  <div className="flex flex-wrap gap-2">
                    {formData.skillsRequired.map((skill) => (
                      <Badge key={skill} variant="secondary" size="sm">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-4">
                  <p className="text-xs text-i2 uppercase tracking-wide mb-1">Location</p>
                  <p className="text-i0">{formData.location.address}</p>
                </div>

                <div className="border-t border-line pt-4">
                  <p className="text-xs text-i2 uppercase tracking-wide mb-1">Budget</p>
                  <p className="text-lg font-bold text-a50">
                    ₱{formData.budgetMin.toLocaleString()} - ₱{formData.budgetMax.toLocaleString()}
                  </p>
                  <p className="text-sm text-i2">Payment: {formData.budgetType}</p>
                </div>

                {formData.description && (
                  <div className="border-t border-line pt-4">
                    <p className="text-xs text-i2 uppercase tracking-wide mb-1">Description</p>
                    <p className="text-i0 text-sm">{formData.description}</p>
                  </div>
                )}

                {(formData.startDate || formData.duration) && (
                  <div className="border-t border-line pt-4 space-y-2">
                    {formData.startDate && (
                      <div>
                        <p className="text-xs text-i2 uppercase tracking-wide mb-1">Start Date</p>
                        <p className="text-i0">
                          {new Date(formData.startDate).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    {formData.duration && (
                      <div>
                        <p className="text-xs text-i2 uppercase tracking-wide mb-1">Duration</p>
                        <p className="text-i0">{formData.duration}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation */}
      <div className="bg-wh border-t border-line px-5 py-4 sticky bottom-0 flex gap-3">
        {currentStep > 1 && (
          <Button onClick={handleBack} variant="secondary" className="flex-1" size="lg">
            Back
          </Button>
        )}
        <Button
          onClick={handleNext}
          disabled={!canProceed()}
          className="flex-1 bg-a50 hover:bg-a60 text-wh shadow-apoy disabled:opacity-50"
          size="lg"
        >
          {currentStep === 6 ? 'Save Changes' : 'Next'}
        </Button>
      </div>
    </div>
  );
};

export default EditJobScreen;
