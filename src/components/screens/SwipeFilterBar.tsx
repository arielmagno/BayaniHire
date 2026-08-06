/**
 * SwipeFilterBar Component (Radix UI Edition)
 *
 * Filter bar for Para Sa Iyo (Swipe Mode) tab
 * Shows quick filters as pills/chips at the top of the screen
 *
 * \u2728 RADIX UI INTEGRATION 2026:
 * - Radix Popover for filter info tooltips
 * - Improved accessibility and keyboard navigation
 */

import * as Popover from '@radix-ui/react-popover';
import { motion } from 'framer-motion';
import { Briefcase, Clock, Info, MapPin, Settings, Star, UserCheck, Users, Wrench } from 'lucide-react';
import React, { useState } from 'react';
import { useMatch } from '../../context/MatchContext';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';
import { SwipeFilters } from '../../types/matching';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';

interface SwipeFilterBarProps {
  onOpenAdvancedFilters?: () => void;
  profileCount?: number;
  /** When true, renders as a translucent overlay on top of the full-screen card stack */
  overlayMode?: boolean;
  /** Back button in the header — returns to the previous screen. */
  onBack?: () => void;
}

export const SwipeFilterBar: React.FC<SwipeFilterBarProps> = ({
  onOpenAdvancedFilters,
  profileCount,
  overlayMode = false,
  onBack,
}) => {
  const { filters, updateFilters } = useMatch();
  const { t } = useTranslation();

  // Role toggle options
  const roleOptions: Array<{ value: SwipeFilters['accountType']; label: string; icon: React.ReactNode }> = [
    { value: 'all', label: 'All', icon: <Users className="h-4 w-4" /> },
    { value: 'freelancer', label: 'Workers', icon: <Wrench className="h-4 w-4" /> },
    { value: 'hiring-manager', label: 'Clients', icon: <Briefcase className="h-4 w-4" /> },
  ];

  const currentRoleOption =
    roleOptions.find((opt) => opt.value === filters.accountType) || roleOptions[0];

  const handleRoleChange = (role: SwipeFilters['accountType']) => {
    updateFilters({ accountType: role });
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

  if (overlayMode) {
    /* ── Immersive chrome above the deck (in-flow; not overlapping the card) ── */
    return (
      <div className="w-full bg-d90 font-body pt-safe">
        <BrandScreenHeader
          dark
          onBack={onBack}
          className="!bg-transparent !pt-0 border-0"
          subtitle={
            profileCount !== undefined
              ? profileCount === 0
                ? t('swipe.noMatch')
                : profileCount === 1
                  ? t('swipe.oneProfile')
                  : t('swipe.profilesCount', { count: profileCount })
              : t('swipe.findWorkers')
          }
        />
        <div className="px-4 pb-3 pt-1">
          {/* Row: segmented control + filter btn */}
          <div className="flex items-center gap-2 mb-2.5">
            <div className="flex-1 bg-wh/15 backdrop-blur-md p-1 rounded-2xl flex items-center border border-wh/20">
              {roleOptions.map((option) => {
                const isActive = filters.accountType === option.value;
                return (
                  <button
                    key={option.value}
                    onClick={() => handleRoleChange(option.value)}
                    className={cn(
                      'flex-1 min-h-11 flex items-center justify-center gap-1 py-1.5 px-1 rounded-xl text-xs font-brand font-bold transition-all',
                      isActive
                        ? 'bg-wh text-i0 shadow-sm'
                        : 'text-wh/70 hover:text-wh hover:bg-wh/10',
                    )}
                  >
                    <span className="hidden sm:inline">{option.icon}</span>
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={onOpenAdvancedFilters}
              className="relative min-h-11 min-w-11 p-2.5 rounded-2xl bg-wh/15 border border-wh/20 shadow-sm"
              aria-label="Advanced filters"
            >
              <Settings className="w-5 h-5 text-wh" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-a50 text-wh text-[10px] font-bold rounded-full min-w-5 h-5 flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Quick filter pills */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <FilterPill
              icon={<UserCheck className="w-3.5 h-3.5" />}
              label="Verified"
              active={filters.verifiedOnly}
              onClick={() => toggleFilter('verifiedOnly')}
              overlay
              info="Show only ID-verified workers"
            />
            <FilterPill
              icon={<Clock className="w-3.5 h-3.5" />}
              label="Available"
              active={filters.availableNow}
              onClick={() => toggleFilter('availableNow')}
              overlay
              info="Workers who can start immediately"
            />
            <FilterPill
              icon={<Star className="w-3.5 h-3.5" />}
              label={filters.minRating ? `${filters.minRating}★+` : 'Rating'}
              active={filters.minRating !== undefined}
              onClick={() => {
                if (!filters.minRating) updateFilters({ minRating: 4.0 });
                else if (filters.minRating === 4.0) updateFilters({ minRating: 4.5 });
                else updateFilters({ minRating: undefined });
              }}
              overlay
              info="Filter by minimum rating"
            />
            <FilterPill
              icon={<MapPin className="w-3.5 h-3.5" />}
              label={`${filters.maxDistance}km`}
              active
              variant="info"
              onClick={handleDistanceChange}
              overlay
              info="Maximum distance from your location"
            />
          </div>
        </div>
      </div>
    );
  }

  /* ── Default opaque mode (used in empty/filter states) ── */
  return (
    <div className="bg-wh border-b border-line shadow-sm flex-shrink-0 font-body">
      <BrandScreenHeader
        onBack={onBack}
        subtitle={
          profileCount !== undefined
            ? profileCount === 0
              ? t('swipe.noMatch')
              : profileCount === 1
                ? t('swipe.oneProfile')
                : t('swipe.profilesCount', { count: profileCount })
            : t('swipe.findWorkers')
        }
      />

      <div className="px-4 pb-4">
        {/* Role Segmented Control */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1 bg-bg p-1.5 rounded-2xl flex items-center shadow-inner mr-3 border border-line">
            {roleOptions.map((option) => {
              const isActive = filters.accountType === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => handleRoleChange(option.value)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-sm font-brand font-bold transition-all',
                    isActive
                      ? 'bg-wh text-d60 shadow-sm border border-line'
                      : 'text-i2 hover:text-i0 hover:bg-d5',
                  )}
                >
                  <span className="text-base hidden sm:inline">{option.icon}</span>
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={onOpenAdvancedFilters}
            className="relative p-3.5 hover:bg-d10 rounded-2xl transition-colors bg-d5 shadow-sm"
            aria-label="Advanced filters"
          >
            <Settings className="w-6 h-6 text-d60" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-a50 text-wh text-xs font-bold rounded-full min-w-5 h-5 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Quick Filters with Popover Info */}
        <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-hide pb-1">
          <FilterPill
            icon={<UserCheck className="w-4 h-4" />}
            label="Verified"
            active={filters.verifiedOnly}
            onClick={() => toggleFilter('verifiedOnly')}
            info="Show only ID-verified workers"
          />
          <FilterPill
            icon={<Clock className="w-4 h-4" />}
            label="Available"
            active={filters.availableNow}
            onClick={() => toggleFilter('availableNow')}
            info="Workers who can start immediately"
          />
          <FilterPill
            icon={<Star className="w-4 h-4" />}
            label={filters.minRating ? `${filters.minRating}★+` : 'Rating'}
            active={filters.minRating !== undefined}
            onClick={() => {
              if (!filters.minRating) updateFilters({ minRating: 4.0 });
              else if (filters.minRating === 4.0) updateFilters({ minRating: 4.5 });
              else updateFilters({ minRating: undefined });
            }}
            info="Filter by minimum rating"
          />
          <FilterPill
            icon={<MapPin className="w-4 h-4" />}
            label={`${filters.maxDistance}km`}
            active={true}
            variant="info"
            onClick={handleDistanceChange}
            info="Maximum distance from your location"
          />
        </div>

        {profileCount !== undefined && profileCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-sm text-i2 text-center font-body font-medium"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-d5 text-d70 font-semibold text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-pos animate-pulse" />
              Swipe right = interested · left = pass
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// Filter Pill Component (with Radix Popover)
interface FilterPillProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  variant?: 'default' | 'info';
  overlay?: boolean;
  onClick: () => void;
  info?: string;
}

const FilterPill: React.FC<FilterPillProps> = ({
  icon,
  label,
  active,
  variant = 'default',
  overlay = false,
  onClick,
  info,
}) => {
  const [open, setOpen] = useState(false);

  const button = (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        'min-h-11 flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all font-body shadow-sm',
        overlay
          ? cn(
              'backdrop-blur-md border',
              active
                ? 'bg-d60 text-wh border-d60 shadow-sm'
                : 'bg-wh/25 text-wh border-wh/30 hover:bg-wh/35 shadow-sm',
            )
          : cn(
              variant === 'info' && 'bg-wh border-2 border-line text-i1 hover:bg-bg',
              variant === 'default' &&
                !active &&
                'bg-bg text-i1 hover:bg-d10 border border-line',
              variant === 'default' && active && 'bg-d60 text-wh shadow-sm border border-d60',
            ),
      )}
    >
      {icon}
      <span>{label}</span>
      {info && (
        <Info
          className={cn(
            'w-3.5 h-3.5 opacity-60 hover:opacity-100 transition-opacity',
            overlay ? 'text-wh' : active ? 'text-wh' : 'text-i2',
          )}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(!open);
          }}
        />
      )}
    </motion.button>
  );

  if (!info) return button;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{button}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="bg-i0 text-wh font-body text-xs leading-relaxed px-4 py-3 rounded-xl shadow-2xl z-[100] max-w-[240px] border border-wh/10"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
        >
          {info}
          <Popover.Arrow className="fill-i0" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
