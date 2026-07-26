/**
 * AdvancedFiltersModal Component (Radix UI Edition)
 *
 * Modal for advanced filter settings (Tier 2 filters)
 * Accessed via settings icon in SwipeFilterBar
 *
 * \u2728 RADIX UI INTEGRATION 2026:
 * - Radix Dialog for accessible modal with smooth transitions
 * - Radix Slider for distance range
 * - Radix Switch for toggle filters
 * - Radix Checkbox for multi-select skills
 * - Improved keyboard navigation & screen reader support
 */

import * as Checkbox from '@radix-ui/react-checkbox';
import * as Dialog from '@radix-ui/react-dialog';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';
import { motion } from 'framer-motion';
import { Award, Briefcase, Check, Clock, Target, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { cn } from '../../lib/utils';
import { SwipeFilters } from '../../types/matching';
import { LogoBadge } from '../ui/Logo';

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
  useEffect(() => {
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

  const updateLocalFilter = <K extends keyof SwipeFilters>(key: K, value: SwipeFilters[K]) => {
    setLocalFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-i0/65 z-40"
          />
        </Dialog.Overlay>

        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            data-presence="focused"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-wh rounded-[20px] shadow-toast z-50 max-h-[85vh] overflow-hidden flex flex-col font-body"
          >
            {/* \u2728 REVAMP 2026: Header with Dagat brand color */}
            <div className="flex items-center justify-between px-6 py-5 bg-d60">
              <div className="flex items-center gap-3">
                <LogoBadge size={36} variant="white" />
                <div>
                  <Dialog.Title className="font-brand text-xl font-bold text-wh">
                    Advanced Filters
                  </Dialog.Title>
                  <Dialog.Description className="font-body text-xs text-wh/80">
                    Customize your search
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  className="min-h-11 min-w-11 p-2 hover:bg-wh/20 rounded-full transition-colors flex items-center justify-center"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5 text-wh" />
                </button>
              </Dialog.Close>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 bg-bg">
              {/* ===== SECTION 1: LOCATION & DISTANCE ===== */}
              <div className="bg-wh rounded-[28px] p-5 border border-line shadow-sm">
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
                  {/* \u2728 RADIX SLIDER */}
                  <Slider.Root
                    className="relative flex items-center select-none touch-none w-full h-5"
                    value={[localFilters.maxDistance]}
                    onValueChange={(values) => updateLocalFilter('maxDistance', values[0])}
                    min={5}
                    max={100}
                    step={5}
                    aria-label="Maximum distance"
                  >
                    <Slider.Track className="bg-d10 relative grow rounded-full h-2">
                      <Slider.Range className="absolute bg-d60 rounded-full h-full" />
                    </Slider.Track>
                    <Slider.Thumb
                      className="block w-6 h-6 bg-wh border-2 border-d60 rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 transition-shadow cursor-grab active:cursor-grabbing"
                      aria-label="Distance slider thumb"
                    />
                  </Slider.Root>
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
              <div className="bg-wh rounded-[28px] p-5 border border-line shadow-sm">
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
                            ? 'bg-d60 text-wh shadow-sm'
                            : 'bg-d5 text-i1 hover:bg-d10 border border-line',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* \u2728 RADIX SWITCH: Verified Only Toggle */}
                <div className="flex items-center justify-between p-3 bg-d5 rounded-lg mb-3">
                  <label
                    htmlFor="verified-switch"
                    className="flex items-center gap-2 flex-1 cursor-pointer"
                  >
                    <div className="w-8 h-8 bg-d60 rounded-lg flex items-center justify-center">
                      <Award className="w-4 h-4 text-wh" />
                    </div>
                    <div>
                      <span className="font-body font-semibold text-sm text-i0 block">
                        Verified workers only
                      </span>
                      <span className="font-body text-xs text-i3">ID checks at verified badge</span>
                    </div>
                  </label>
                  <Switch.Root
                    id="verified-switch"
                    checked={localFilters.verifiedOnly}
                    onCheckedChange={(checked) => updateLocalFilter('verifiedOnly', checked)}
                    className={cn(
                      'relative w-11 min-h-11 rounded-full transition-colors flex-shrink-0 flex items-center',
                      'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                      localFilters.verifiedOnly ? 'bg-d60' : 'bg-line',
                    )}
                  >
                    <Switch.Thumb
                      className={cn(
                        'block w-5 h-5 rounded-full bg-wh shadow-sm transition-transform duration-200',
                        localFilters.verifiedOnly ? 'translate-x-5' : 'translate-x-0.5',
                      )}
                    />
                  </Switch.Root>
                </div>

                {/* \u2728 RADIX SWITCH: Available now */}
                <div className="flex items-center justify-between p-3 bg-d5 rounded-lg">
                  <label
                    htmlFor="available-switch"
                    className="flex items-center gap-2 flex-1 cursor-pointer"
                  >
                    <div className="w-8 h-8 bg-pos rounded-lg flex items-center justify-center">
                      <Clock className="w-4 h-4 text-wh" />
                    </div>
                    <div>
                      <span className="font-body font-semibold text-sm text-i0 block">
                        Available now
                      </span>
                      <span className="font-body text-xs text-i3">Puwedeng magsimula agad</span>
                    </div>
                  </label>
                  <Switch.Root
                    id="available-switch"
                    checked={localFilters.availableNow}
                    onCheckedChange={(checked) => updateLocalFilter('availableNow', checked)}
                    className={cn(
                      'relative w-11 min-h-11 rounded-full transition-colors flex-shrink-0 flex items-center',
                      'focus:outline-none focus:ring-2 focus:ring-pos focus:ring-offset-2',
                      localFilters.availableNow ? 'bg-pos' : 'bg-line',
                    )}
                  >
                    <Switch.Thumb
                      className={cn(
                        'block w-5 h-5 rounded-full bg-wh shadow-sm transition-transform duration-200',
                        localFilters.availableNow ? 'translate-x-5' : 'translate-x-0.5',
                      )}
                    />
                  </Switch.Root>
                </div>
              </div>

              {/* ===== SECTION 3: EXPERIENCE LEVEL ===== */}
              <div className="bg-wh rounded-[28px] p-5 border border-line shadow-sm">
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
                          ? 'bg-d60 text-wh shadow-sm'
                          : 'bg-d5 text-i1 hover:bg-d10 border border-line',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ===== SECTION 4: PRIORITY SKILLS (\u2728 RADIX CHECKBOX) ===== */}
              <div className="bg-wh rounded-[28px] p-5 border border-line shadow-sm">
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
                      <Checkbox.Root
                        key={skill}
                        id={`skill-${skill}`}
                        checked={isSelected}
                        onCheckedChange={(checked) => {
                          if (checked && canSelect) {
                            updateLocalFilter('prioritySkills', [
                              ...(localFilters.prioritySkills || []),
                              skill,
                            ]);
                          } else if (!checked && isSelected) {
                            updateLocalFilter(
                              'prioritySkills',
                              localFilters.prioritySkills?.filter((s) => s !== skill),
                            );
                          }
                        }}
                        disabled={!isSelected && !canSelect}
                        className={cn(
                          'group relative py-2 px-4 rounded-full font-body text-sm font-semibold transition-all',
                          'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                          isSelected && 'bg-d60 text-wh shadow-sm',
                          !isSelected &&
                            canSelect &&
                            'bg-d5 text-i1 hover:bg-d10 border border-line cursor-pointer',
                          !isSelected && !canSelect && 'bg-bg text-i3 cursor-not-allowed',
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Checkbox.Indicator className="flex items-center justify-center">
                            <Check className="w-4 h-4" strokeWidth={3} />
                          </Checkbox.Indicator>
                          <label htmlFor={`skill-${skill}`} className="cursor-pointer select-none">
                            {skill}
                          </label>
                        </div>
                      </Checkbox.Root>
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
            <div className="flex gap-3 px-6 py-4 bg-wh border-t border-line">
              <button
                onClick={handleReset}
                className="flex-1 min-h-11 py-3 px-4 bg-wh border border-line text-d60 font-body font-bold rounded-2xl hover:bg-d5 transition-colors"
              >
                Reset All
              </button>
              <button
                onClick={handleApply}
                className="flex-1 min-h-11 py-3 px-4 bg-a50 text-wh font-body font-bold rounded-2xl hover:bg-a60 transition-colors shadow-apoy active:scale-[0.98]"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
