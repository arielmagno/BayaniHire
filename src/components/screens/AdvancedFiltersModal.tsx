/**
 * AdvancedFiltersModal Component
 *
 * Modal for advanced filter settings (Tier 2 filters)
 * Accessed via settings icon in SwipeFilterBar
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Award, Briefcase, RotateCcw, Sliders, Target, X } from 'lucide-react';
import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { cn } from '../../lib/utils';
import { SwipeFilters } from '../../types/matching';

// Common skills list for filtering
const COMMON_SKILLS = [
  'Carpentry',
  'Plumbing',
  'Electrical',
  'Masonry',
  'Welding',
  'Painting',
  'House Cleaning',
  'Aircon Cleaning',
  'Appliance Repair',
  'Gardening',
  'Landscaping',
  'Driver',
  'Delivery',
  'Hairstylist',
  'Makeup Artist',
  'Massage Therapist',
  'Cook',
  'Catering',
  'Laundry',
  'Childcare',
  'Elderly Care',
  'Pet Care',
  'Tutoring',
];

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdvancedFiltersModal: React.FC<AdvancedFiltersModalProps> = ({ isOpen, onClose }) => {
  const { filters, updateFilters, resetFilters } = useMatch();

  // Local state for form (apply on "Apply Filters" button)
  const [localFilters, setLocalFilters] = useState<SwipeFilters>(filters);

  // Reset local state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setLocalFilters(filters);
    }
  }, [isOpen, filters]);

  const handleApply = () => {
    updateFilters(localFilters);
    onClose();
  };

  const handleReset = () => {
    resetFilters();
    onClose();
  };

  const updateLocalFilter = (key: keyof SwipeFilters, value: any) => {
    setLocalFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-white rounded-2xl shadow-2xl z-50 max-h-[90vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-d60" />
                <h2 className="font-brand text-xl font-bold text-gray-900">Advanced Filters</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {/* Distance Slider */}
              <FilterSection
                icon={<Target className="w-5 h-5" />}
                title="Maximum Distance"
                description="How far are you willing to travel?"
              >
                <div className="space-y-2">
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={localFilters.maxDistance}
                    onChange={(e) => updateLocalFilter('maxDistance', parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-d60"
                  />
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>5 km</span>
                    <span className="font-semibold text-d60">{localFilters.maxDistance} km</span>
                    <span>100 km</span>
                  </div>
                </div>
              </FilterSection>

              {/* Minimum Rating */}
              <FilterSection
                icon={<Award className="w-5 h-5" />}
                title="Minimum Rating"
                description="Show only highly-rated workers"
              >
                <div className="flex gap-2">
                  {[undefined, 3.5, 4.0, 4.5].map((rating) => (
                    <button
                      key={rating ?? 'any'}
                      onClick={() => updateLocalFilter('minRating', rating)}
                      className={cn(
                        'flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all',
                        localFilters.minRating === rating
                          ? 'bg-d60 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      )}
                    >
                      {rating ? `${rating}★+` : 'Any'}
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Years of Experience */}
              <FilterSection
                icon={<Briefcase className="w-5 h-5" />}
                title="Years of Experience"
                description="Filter by work experience level"
              >
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Any', value: undefined },
                    { label: '0-1 years', value: { min: 0, max: 1 } },
                    { label: '1-3 years', value: { min: 1, max: 3 } },
                    { label: '3-5 years', value: { min: 3, max: 5 } },
                    { label: '5+ years', value: { min: 5, max: undefined } },
                    { label: '10+ years', value: { min: 10, max: undefined } },
                  ].map((option) => (
                    <button
                      key={option.label}
                      onClick={() => updateLocalFilter('yearsOfExperience', option.value)}
                      className={cn(
                        'py-2 px-3 rounded-lg font-medium text-sm transition-all text-center',
                        JSON.stringify(localFilters.yearsOfExperience) ===
                          JSON.stringify(option.value)
                          ? 'bg-d60 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Priority Skills */}
              <FilterSection
                icon={<Target className="w-5 h-5" />}
                title="Priority Skills"
                description="Show workers with these skills first (max 3)"
              >
                <div className="flex flex-wrap gap-2">
                  {COMMON_SKILLS.map((skill) => {
                    const isSelected = localFilters.prioritySkills?.includes(skill);
                    const canSelect = !isSelected && (localFilters.prioritySkills?.length ?? 0) < 3;

                    return (
                      <button
                        key={skill}
                        onClick={() => {
                          if (isSelected) {
                            // Remove skill
                            updateLocalFilter(
                              'prioritySkills',
                              localFilters.prioritySkills?.filter((s) => s !== skill),
                            );
                          } else if (canSelect) {
                            // Add skill
                            updateLocalFilter('prioritySkills', [
                              ...(localFilters.prioritySkills || []),
                              skill,
                            ]);
                          }
                        }}
                        disabled={!isSelected && !canSelect}
                        className={cn(
                          'py-1.5 px-3 rounded-full text-xs font-medium transition-all',
                          isSelected && 'bg-d60 text-white shadow-sm',
                          !isSelected && canSelect && 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                          !isSelected &&
                            !canSelect &&
                            'bg-gray-50 text-gray-400 cursor-not-allowed',
                        )}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
                {localFilters.prioritySkills && localFilters.prioritySkills.length > 0 && (
                  <p className="text-xs text-gray-500 mt-2">
                    {localFilters.prioritySkills.length} of 3 skills selected
                  </p>
                )}
              </FilterSection>

              {/* Hide Passed Profiles */}
              <FilterSection
                icon={<RotateCcw className="w-5 h-5" />}
                title="Hide Passed Profiles"
                description="Don't show profiles you've already swiped left on"
              >
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-medium text-gray-700">Hide profiles I passed</span>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={localFilters.hidePassedProfiles}
                      onChange={(e) => updateLocalFilter('hidePassedProfiles', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-d60/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-d60"></div>
                  </div>
                </label>
              </FilterSection>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleReset}
                className="flex-1 py-3 px-4 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors"
              >
                Reset All
              </button>
              <button
                onClick={handleApply}
                className="flex-1 py-3 px-4 bg-d60 text-white font-semibold rounded-lg hover:bg-d60/90 transition-colors shadow-md"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// Filter Section Component
interface FilterSectionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}

const FilterSection: React.FC<FilterSectionProps> = ({ icon, title, description, children }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-teal-50 rounded-lg text-d60">{icon}</div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
      <div className="pl-11">{children}</div>
    </div>
  );
};
