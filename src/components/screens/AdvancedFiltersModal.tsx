/**
 * AdvancedFiltersModal Component
 *
 * Modal for advanced filter settings (Tier 2 filters)
 * Accessed via settings icon in SwipeFilterBar
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Award, Briefcase, Clock, Sliders, Target, X } from 'lucide-react';
import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { cn } from '../../lib/utils';
import { SwipeFilters } from '../../types/matching';

// ✅ REVAMP 2026: Simplified to 12 most popular skills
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
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-white rounded-2xl shadow-2xl z-50 max-h-[85vh] overflow-hidden flex flex-col"
          >
            {/* ✅ REVAMP 2026: Header with Dagat brand color */}
            <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-r from-d60 to-d50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Sliders className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-brand text-xl font-bold text-white">Advanced Filters</h2>
                  <p className="font-body text-xs text-white/80">Customize your search</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 bg-bg">
              {/* ===== SECTION 1: LOCATION & DISTANCE ===== */}
              <div className="bg-white rounded-xl p-5 border border-line shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-d10 rounded-xl flex items-center justify-center">
                    <Target className="w-5 h-5 text-d60" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-i0 text-base">Distance Range</h3>
                    <p className="font-body text-xs text-i3">How far are you willing to travel?</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={localFilters.maxDistance}
                    onChange={(e) => updateLocalFilter('maxDistance', parseInt(e.target.value))}
                    className="w-full h-2 bg-d10 rounded-lg appearance-none cursor-pointer accent-d60"
                  />
                  <div className="flex justify-between items-center">
                    <span className="font-body text-sm text-i2">5 km</span>
                    <div className="flex items-center gap-2 bg-d10 px-4 py-2 rounded-full">
                      <span className="font-brand font-bold text-d60 text-lg">
                        {localFilters.maxDistance}
                      </span>
                      <span className="font-body text-sm text-d60">km away</span>
                    </div>
                    <span className="font-body text-sm text-i2">100 km</span>
                  </div>
                </div>
              </div>

              {/* ===== SECTION 2: QUALITY FILTERS ===== */}
              <div className="bg-white rounded-xl p-5 border border-line shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-g10 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-g50" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-i0 text-base">Quality Standards</h3>
                    <p className="font-body text-xs text-i3">Filter by rating and verification</p>
                  </div>
                </div>

                {/* Minimum Rating - Simplified to 3 options */}
                <div className="mb-4">
                  <label className="font-body font-semibold text-sm text-i1 mb-2 block">
                    Minimum Rating
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Any', value: undefined },
                      { label: '4★+', value: 4.0 },
                      { label: '4.5★+', value: 4.5 },
                    ].map((option) => (
                      <button
                        key={option.label}
                        onClick={() => updateLocalFilter('minRating', option.value)}
                        className={cn(
                          'py-2.5 px-3 rounded-lg font-body font-semibold text-sm transition-all',
                          localFilters.minRating === option.value
                            ? 'bg-d60 text-white shadow-md'
                            : 'bg-d5 text-i1 hover:bg-d10 border border-line',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Verified Only Toggle */}
                <div className="flex items-center justify-between p-3 bg-d5 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-d60 rounded-lg flex items-center justify-center">
                      <Award className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="font-body font-semibold text-sm text-i0 block">
                        Verified workers only
                      </span>
                      <span className="font-body text-xs text-i3">ID checks at verified badge</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={localFilters.verifiedOnly}
                    onClick={() => updateLocalFilter('verifiedOnly', !localFilters.verifiedOnly)}
                    className={cn(
                      'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
                      localFilters.verifiedOnly ? 'bg-d60' : 'bg-line',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
                        localFilters.verifiedOnly ? 'translate-x-5' : 'translate-x-0',
                      )}
                    />
                  </button>
                </div>

                {/* Available now */}
                <div className="flex items-center justify-between p-3 bg-d5 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-pos rounded-lg flex items-center justify-center">
                      <Clock className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="font-body font-semibold text-sm text-i0 block">
                        Available now
                      </span>
                      <span className="font-body text-xs text-i3">Puwedeng magsimula agad</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={localFilters.availableNow}
                    onClick={() => updateLocalFilter('availableNow', !localFilters.availableNow)}
                    className={cn(
                      'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
                      localFilters.availableNow ? 'bg-pos' : 'bg-line',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
                        localFilters.availableNow ? 'translate-x-5' : 'translate-x-0',
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* ===== SECTION 3: EXPERIENCE LEVEL ===== */}
              <div className="bg-white rounded-xl p-5 border border-line shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-d10 rounded-xl flex items-center justify-center">
                    <Briefcase className="w-5 h-5 text-d60" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-i0 text-base">Experience Level</h3>
                    <p className="font-body text-xs text-i3">Filter by years of experience</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Any', value: undefined },
                    { label: '1-3 years', value: { min: 1, max: 3 } },
                    { label: '3-5 years', value: { min: 3, max: 5 } },
                    { label: '5+ years', value: { min: 5, max: undefined } },
                  ].map((option) => (
                    <button
                      key={option.label}
                      onClick={() => updateLocalFilter('yearsOfExperience', option.value)}
                      className={cn(
                        'py-2.5 px-3 rounded-lg font-body font-semibold text-sm transition-all text-center',
                        JSON.stringify(localFilters.yearsOfExperience) ===
                          JSON.stringify(option.value)
                          ? 'bg-d60 text-white shadow-md'
                          : 'bg-d5 text-i1 hover:bg-d10 border border-line',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ===== SECTION 4: PRIORITY SKILLS ===== */}
              <div className="bg-white rounded-xl p-5 border border-line shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-a10 rounded-xl flex items-center justify-center">
                    <Target className="w-5 h-5 text-a50" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-i0 text-base">Priority Skills</h3>
                    <p className="font-body text-xs text-i3">Select up to 3 skills to prioritize</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {COMMON_SKILLS.map((skill) => {
                    const isSelected = localFilters.prioritySkills?.includes(skill);
                    const canSelect = !isSelected && (localFilters.prioritySkills?.length ?? 0) < 3;

                    return (
                      <button
                        key={skill}
                        onClick={() => {
                          if (isSelected) {
                            updateLocalFilter(
                              'prioritySkills',
                              localFilters.prioritySkills?.filter((s) => s !== skill),
                            );
                          } else if (canSelect) {
                            updateLocalFilter('prioritySkills', [
                              ...(localFilters.prioritySkills || []),
                              skill,
                            ]);
                          }
                        }}
                        disabled={!isSelected && !canSelect}
                        className={cn(
                          'py-2 px-4 rounded-full font-body text-sm font-semibold transition-all',
                          isSelected && 'bg-d60 text-white shadow-md',
                          !isSelected &&
                            canSelect &&
                            'bg-d5 text-i1 hover:bg-d10 border border-line',
                          !isSelected && !canSelect && 'bg-gray-50 text-i3 cursor-not-allowed',
                        )}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
                {localFilters.prioritySkills && localFilters.prioritySkills.length > 0 && (
                  <div className="mt-3 flex items-center justify-center gap-2 text-xs text-d60 font-semibold bg-d5 py-2 rounded-lg">
                    <span>{localFilters.prioritySkills.length} of 3 skills selected</span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 bg-white border-t border-line">
              <button
                onClick={handleReset}
                className="flex-1 py-3 px-4 bg-white border-2 border-d60 text-d60 font-body font-bold rounded-xl hover:bg-d5 transition-colors"
              >
                Reset All
              </button>
              <button
                onClick={handleApply}
                className="flex-1 py-3 px-4 bg-d60 text-white font-body font-bold rounded-xl hover:bg-d70 transition-colors shadow-md active:scale-[0.98]"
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
