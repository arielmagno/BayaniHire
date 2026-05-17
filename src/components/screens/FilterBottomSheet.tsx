/**
 * FilterBottomSheet Component
 *
 * Full-screen bottom sheet for advanced filtering
 * Used in Tahanan tab (GridMapView)
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Award, MapPin, Sliders, X, Zap } from 'lucide-react';
import React from 'react';
import { cn } from '../../lib/utils';

interface FilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;

  // Filter states
  maxDistance: number;
  setMaxDistance: (value: number) => void;

  verifiedOnly: boolean;
  setVerifiedOnly: (value: boolean) => void;

  availableOnly: boolean;
  setAvailableOnly: (value: boolean) => void;

  minRating: number | undefined;
  setMinRating: (value: number | undefined) => void;

  onReset: () => void;
  onApply: () => void;
}

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  isOpen,
  onClose,
  maxDistance,
  setMaxDistance,
  verifiedOnly,
  setVerifiedOnly,
  availableOnly,
  setAvailableOnly,
  minRating,
  setMinRating,
  onReset,
  onApply,
}) => {
  const activeFilterCount = [
    maxDistance !== 25,
    verifiedOnly,
    availableOnly,
    minRating !== undefined,
  ].filter(Boolean).length;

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
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed bg-white inset-x-0 bottom-0 z-50 bg-wh rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
          >
            {/* Drag Handle */}
            <div className="pt-2 pb-4 flex justify-center">
              <div className="w-12 h-1.5 bg-line rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 border-b border-line">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-d10 rounded-xl flex items-center justify-center">
                  <Sliders className="w-5 h-5 text-d60" />
                </div>
                <div>
                  <h2 className="font-brand text-xl font-extrabold text-i0">Filters</h2>
                  <p className="font-body text-xs text-i2">
                    {activeFilterCount > 0
                      ? `${activeFilterCount} active filter${activeFilterCount > 1 ? 's' : ''}`
                      : 'Customize your search'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-d5 rounded-full transition-colors"
                aria-label="Close filters"
              >
                <X className="w-5 h-5 text-i1" />
              </button>
            </div>

            {/* Content - Scrollable */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {/* Distance Range */}
              <div className="bg-d5 rounded-2xl p-5 border border-d30">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-d60 rounded-xl flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-wh" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-base text-i0">Distance Range</h3>
                    <p className="font-body text-xs text-i2">How far can they be?</p>
                  </div>
                </div>

                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(parseInt(e.target.value))}
                  className="w-full h-2 bg-d10 rounded-lg appearance-none cursor-pointer accent-d60"
                />

                <div className="flex justify-between items-center mt-4">
                  <span className="font-body text-sm text-i2">5 km</span>
                  <div className="flex items-center gap-2 bg-d60 px-5 py-2.5 rounded-full shadow-md">
                    <span className="font-brand font-extrabold text-xl text-wh">{maxDistance}</span>
                    <span className="font-body text-sm font-bold text-wh">km away</span>
                  </div>
                  <span className="font-body text-sm text-i2">100 km</span>
                </div>
              </div>

              {/* Quality Filters */}
              <div className="bg-g10 rounded-2xl p-5 border border-g50/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-g50 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-wh" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-brand font-bold text-base text-i0">Quality Standards</h3>
                    <p className="font-body text-xs text-i2">Trust and reliability filters</p>
                  </div>
                </div>

                {/* Minimum Rating */}
                <div className="mb-4">
                  <label className="font-body font-bold text-sm text-i0 mb-3 block">
                    Minimum Rating
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'Any', value: undefined },
                      { label: '3★+', value: 3.0 },
                      { label: '4★+', value: 4.0 },
                      { label: '4.5★+', value: 4.5 },
                    ].map((option) => (
                      <button
                        key={option.label}
                        onClick={() => setMinRating(option.value)}
                        className={cn(
                          'py-3 px-3 rounded-xl font-body font-bold text-sm transition-all border-2',
                          minRating === option.value
                            ? 'bg-g50 text-wh border-g50 shadow-md scale-105'
                            : 'bg-wh text-i1 border-line hover:border-g50 hover:bg-g10',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggle Switches */}
                <div className="space-y-3">
                  {/* Verified Only */}
                  <label className="flex items-center justify-between p-4 bg-wh rounded-xl border border-line cursor-pointer gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-d60 rounded-lg flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5 text-wh" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-body font-bold text-sm text-i0 block">
                          Verified workers only
                        </span>
                        <span className="font-body text-xs text-i2">
                          Background checked & ID verified
                        </span>
                      </div>
                    </div>
                    <div className="relative flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={verifiedOnly}
                        onChange={(e) => setVerifiedOnly(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-14 h-7 bg-line peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-d60/20 rounded-full peer peer-checked:after:translate-x-7 peer-checked:after:border-wh after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-wh after:border-line after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-d60 shadow-inner" />
                    </div>
                  </label>

                  {/* Available Now */}
                  <label className="flex items-center justify-between p-4 bg-wh rounded-xl border border-line cursor-pointer gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-pos rounded-lg flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 text-wh" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-body font-bold text-sm text-i0 block">Available now</span>
                        <span className="font-body text-xs text-i2">Can start work immediately</span>
                      </div>
                    </div>
                    <div className="relative flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={availableOnly}
                        onChange={(e) => setAvailableOnly(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-14 h-7 bg-line peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pos/20 rounded-full peer peer-checked:after:translate-x-7 peer-checked:after:border-wh after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-wh after:border-line after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-pos shadow-inner" />
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex gap-3 px-6 py-4 bg-wh border-t border-line">
              <button
                onClick={onReset}
                className="flex-1 py-4 px-4 bg-wh border-2 border-d60 text-d60 font-body font-extrabold rounded-2xl hover:bg-d5 transition-colors text-base"
              >
                Reset All
              </button>
              <button
                onClick={onApply}
                className="flex-1 py-4 px-4 bg-gradient-to-r from-d60 to-d50 text-wh font-body font-extrabold rounded-2xl hover:shadow-lg transition-all shadow-md active:scale-[0.98] text-base"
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
