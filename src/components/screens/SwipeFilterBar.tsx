/**
 * SwipeFilterBar Component
 *
 * Filter bar for Para Sa Iyo (Swipe Mode) tab
 * Shows quick filters as pills/chips at the top of the screen
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, MapPin, Settings, Star, UserCheck } from 'lucide-react';
import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { cn } from '../../lib/utils';
import { SwipeFilters } from '../../types/matching';

interface SwipeFilterBarProps {
  onOpenAdvancedFilters?: () => void;
  profileCount?: number; // Number of profiles matching current filters
}

export const SwipeFilterBar: React.FC<SwipeFilterBarProps> = ({
  onOpenAdvancedFilters,
  profileCount,
}) => {
  const { filters, updateFilters } = useMatch();
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  // Role toggle options
  const roleOptions: Array<{ value: SwipeFilters['accountType']; label: string; icon: string }> = [
    { value: 'all', label: 'All', icon: '👥' },
    { value: 'freelancer', label: 'Workers', icon: '👷' },
    { value: 'hiring-manager', label: 'Managers', icon: '👔' },
  ];

  const currentRoleOption =
    roleOptions.find((opt) => opt.value === filters.accountType) || roleOptions[0];

  const handleRoleChange = (role: SwipeFilters['accountType']) => {
    updateFilters({ accountType: role });
    setIsRoleDropdownOpen(false);
  };

  const toggleFilter = (filterKey: keyof SwipeFilters) => {
    updateFilters({ [filterKey]: !filters[filterKey as keyof SwipeFilters] });
  };

  const handleDistanceChange = () => {
    // Cycle through: 10km → 25km → 50km → 100km
    const distances = [10, 25, 50, 100];
    const currentIndex = distances.indexOf(filters.maxDistance);
    const nextIndex = (currentIndex + 1) % distances.length;
    updateFilters({ maxDistance: distances[nextIndex] });
  };

  const activeFilterCount = [
    filters.verifiedOnly,
    filters.availableNow,
    filters.minRating !== undefined,
    filters.prioritySkills && filters.prioritySkills.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="bg-wh border-b border-line px-4 py-4 shadow-sm">
      {/* ✅ TINDER-STYLE: Large prominent role selector */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative flex-1 mr-3">
          <button
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-gradient-to-r from-d60 to-d50 text-wh rounded-2xl font-brand font-bold text-lg shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
          >
            <span className="text-2xl">{currentRoleOption.icon}</span>
            <span className="flex-1 text-left">Show: {currentRoleOption.label}</span>
            <svg
              className={cn('w-5 h-5 transition-transform', isRoleDropdownOpen && 'rotate-180')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Role Dropdown - Solid opaque background for visibility */}
          <AnimatePresence>
            {isRoleDropdownOpen && (
              <>
                {/* Backdrop to prevent background interference */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-40"
                  onClick={() => setIsRoleDropdownOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border-2 border-d60 py-2 z-50 overflow-hidden"
                >
                  {roleOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => handleRoleChange(option.value)}
                      className={cn(
                        'w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-d10 transition-colors bg-wh',
                        option.value === filters.accountType && 'bg-d10 border-l-4 border-d60',
                      )}
                    >
                      <span className="text-3xl">{option.icon}</span>
                      <span className="flex-1 font-brand font-bold text-base text-i0">
                        {option.label}
                      </span>
                      {option.value === filters.accountType && (
                        <Check className="w-6 h-6 text-d60" />
                      )}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Advanced Settings Button - Larger for mobile */}
        <button
          onClick={onOpenAdvancedFilters}
          className="relative p-3.5 hover:bg-d10 rounded-2xl transition-colors bg-d5 shadow-sm"
          aria-label="Advanced filters"
        >
          <Settings className="w-6 h-6 text-d60" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-a50 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Quick Filters (Scrollable Pills) - Larger for mobile */}
      <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-hide pb-1">
        {/* Verified Only Filter */}
        <FilterPill
          icon={<UserCheck className="w-4 h-4" />}
          label="Verified"
          active={filters.verifiedOnly}
          onClick={() => toggleFilter('verifiedOnly')}
        />

        {/* Available Now Filter */}
        <FilterPill
          icon={<Clock className="w-4 h-4" />}
          label="Available"
          active={filters.availableNow}
          onClick={() => toggleFilter('availableNow')}
        />

        {/* Rating Filter */}
        <FilterPill
          icon={<Star className="w-4 h-4" />}
          label={filters.minRating ? `${filters.minRating}★+` : 'Rating'}
          active={filters.minRating !== undefined}
          onClick={() => {
            // Cycle through: undefined → 4.0 → 4.5 → undefined
            if (!filters.minRating) {
              updateFilters({ minRating: 4.0 });
            } else if (filters.minRating === 4.0) {
              updateFilters({ minRating: 4.5 });
            } else {
              updateFilters({ minRating: undefined });
            }
          }}
        />

        {/* Distance Filter */}
        <FilterPill
          icon={<MapPin className="w-4 h-4" />}
          label={`${filters.maxDistance}km`}
          active={true}
          variant="info"
          onClick={handleDistanceChange}
        />
      </div>

      {/* Profile Count Indicator - Larger text */}
      {profileCount !== undefined && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-sm text-i1 text-center font-body font-medium"
        >
          {profileCount === 0 ? (
            <span className="text-neg font-semibold">No profiles match your filters</span>
          ) : profileCount === 1 ? (
            <span>{profileCount} profile matches</span>
          ) : (
            <span>{profileCount} profiles match your preferences</span>
          )}
        </motion.div>
      )}
    </div>
  );
};

// Filter Pill Component
interface FilterPillProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  variant?: 'default' | 'info';
  onClick: () => void;
}

const FilterPill: React.FC<FilterPillProps> = ({
  icon,
  label,
  active,
  variant = 'default',
  onClick,
}) => {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all font-body shadow-sm',
        variant === 'info' && 'bg-wh border-2 border-line text-i1 hover:bg-bg',
        variant === 'default' &&
          !active &&
          'bg-bg text-i1 hover:bg-d10 border-2 border-line bg-white',
        variant === 'default' && active && 'bg-d60 text-wh shadow-md border-2 border-d60',
      )}
    >
      {icon}
      <span>{label}</span>
    </motion.button>
  );
};
