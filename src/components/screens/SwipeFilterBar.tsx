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
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      {/* Role Selector (Primary Filter) */}
      <div className="flex items-center justify-between mb-3">
        <div className="relative">
          <button
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-d60 text-white rounded-full font-semibold text-sm hover:bg-d60/90 transition-colors"
          >
            <span>{currentRoleOption.icon}</span>
            <span>{currentRoleOption.label}</span>
            <svg
              className={cn('w-4 h-4 transition-transform', isRoleDropdownOpen && 'rotate-180')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Role Dropdown */}
          <AnimatePresence>
            {isRoleDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2 min-w-[160px] z-50"
              >
                {roleOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleRoleChange(option.value)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors',
                      option.value === filters.accountType && 'bg-teal-50',
                    )}
                  >
                    <span className="text-xl">{option.icon}</span>
                    <span className="flex-1 font-medium text-gray-900">{option.label}</span>
                    {option.value === filters.accountType && <Check className="w-4 h-4 text-d60" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Advanced Settings Button */}
        <button
          onClick={onOpenAdvancedFilters}
          className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Advanced filters"
        >
          <Settings className="w-5 h-5 text-gray-600" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-a50 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Quick Filters (Scrollable Pills) */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
        {/* Verified Only Filter */}
        <FilterPill
          icon={<UserCheck className="w-3.5 h-3.5" />}
          label="Verified"
          active={filters.verifiedOnly}
          onClick={() => toggleFilter('verifiedOnly')}
        />

        {/* Available Now Filter */}
        <FilterPill
          icon={<Clock className="w-3.5 h-3.5" />}
          label="Available"
          active={filters.availableNow}
          onClick={() => toggleFilter('availableNow')}
        />

        {/* Rating Filter */}
        <FilterPill
          icon={<Star className="w-3.5 h-3.5" />}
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
          icon={<MapPin className="w-3.5 h-3.5" />}
          label={`${filters.maxDistance}km`}
          active={true}
          variant="info"
          onClick={handleDistanceChange}
        />
      </div>

      {/* Profile Count Indicator */}
      {profileCount !== undefined && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 text-xs text-gray-500 text-center"
        >
          {profileCount === 0 ? (
            <span className="text-neg">No profiles match your filters</span>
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
        'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all',
        variant === 'info' && 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
        variant === 'default' && !active && 'bg-gray-100 text-gray-700 hover:bg-gray-200',
        variant === 'default' && active && 'bg-d60 text-white shadow-sm',
      )}
    >
      {icon}
      <span>{label}</span>
    </motion.button>
  );
};
