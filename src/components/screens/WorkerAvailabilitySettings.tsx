/**
 * Worker Availability Settings
 * Allows workers to set their weekly availability schedule
 */

import { motion } from 'framer-motion';
import { ChevronLeft, Clock, Plus, Save, X } from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import type { TimeSlot, WorkerAvailability } from '../../types/workflow';

interface WorkerAvailabilitySettingsProps {
  availability: WorkerAvailability;
  onSave: (availability: WorkerAvailability) => void;
  onBack: () => void;
}

const DAYS_OF_WEEK = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
] as const;

export const WorkerAvailabilitySettings: React.FC<WorkerAvailabilitySettingsProps> = ({
  availability,
  onSave,
  onBack,
}) => {
  const [localAvailability, setLocalAvailability] = useState<WorkerAvailability>(availability);
  const [hasChanges, setHasChanges] = useState(false);

  const addTimeSlot = (day: keyof typeof localAvailability.weeklySchedule) => {
    setLocalAvailability((prev) => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: [...prev.weeklySchedule[day], { startTime: '09:00', endTime: '17:00' }],
      },
    }));
    setHasChanges(true);
  };

  const removeTimeSlot = (day: keyof typeof localAvailability.weeklySchedule, index: number) => {
    setLocalAvailability((prev) => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: prev.weeklySchedule[day].filter((_, i) => i !== index),
      },
    }));
    setHasChanges(true);
  };

  const updateTimeSlot = (
    day: keyof typeof localAvailability.weeklySchedule,
    index: number,
    field: 'startTime' | 'endTime',
    value: string,
  ) => {
    setLocalAvailability((prev) => ({
      ...prev,
      weeklySchedule: {
        ...prev.weeklySchedule,
        [day]: prev.weeklySchedule[day].map((slot, i) =>
          i === index ? { ...slot, [field]: value } : slot,
        ),
      },
    }));
    setHasChanges(true);
  };

  const toggleAvailableNow = () => {
    setLocalAvailability((prev) => ({
      ...prev,
      availableNow: !prev.availableNow,
    }));
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave({
      ...localAvailability,
      lastUpdated: new Date(),
    });
    setHasChanges(false);
  };

  const copyToAllDays = (sourceDay: keyof typeof localAvailability.weeklySchedule) => {
    const sourceSlots = localAvailability.weeklySchedule[sourceDay];
    setLocalAvailability((prev) => ({
      ...prev,
      weeklySchedule: {
        monday: [...sourceSlots],
        tuesday: [...sourceSlots],
        wednesday: [...sourceSlots],
        thursday: [...sourceSlots],
        friday: [...sourceSlots],
        saturday: [...sourceSlots],
        sunday: [...sourceSlots],
      },
    }));
    setHasChanges(true);
  };

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
      {/* Header */}
      <div className="bg-wh border-b border-line px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-d10 rounded-xl transition-colors"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5 text-i1" />
          </button>
          <div>
            <h1 className="font-brand text-xl font-bold text-i0">My Availability</h1>
            <p className="font-body text-xs text-i2 mt-0.5">Set your weekly schedule</p>
          </div>
        </div>

        {hasChanges && (
          <button
            onClick={handleSave}
            className="flex items-center gap-2 bg-d60 text-wh px-4 py-2 rounded-xl font-body font-bold text-sm hover:bg-d60/90 transition-colors"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Available Now Toggle */}
        <div className="bg-wh border border-line rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-brand text-base font-bold text-i0 mb-1">Available Now</h3>
              <p className="font-body text-xs text-i2">Show as available for immediate bookings</p>
            </div>
            <button
              onClick={toggleAvailableNow}
              className={cn(
                'relative w-14 h-8 rounded-full transition-colors',
                localAvailability.availableNow ? 'bg-pos' : 'bg-i3',
              )}
            >
              <motion.div
                animate={{ x: localAvailability.availableNow ? 26 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-6 h-6 bg-wh rounded-full shadow-md"
              />
            </button>
          </div>
        </div>

        {/* Weekly Schedule */}
        <div className="space-y-4">
          <h2 className="font-brand text-lg font-bold text-i0">Weekly Schedule</h2>

          {DAYS_OF_WEEK.map(({ key, label }) => (
            <div key={key} className="bg-wh border border-line rounded-2xl p-4">
              {/* Day Header */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-brand text-base font-bold text-i0">{label}</h3>
                <div className="flex gap-2">
                  {localAvailability.weeklySchedule[key].length > 0 && (
                    <button
                      onClick={() => copyToAllDays(key)}
                      className="text-xs font-body font-semibold text-d60 hover:text-d60/80 transition-colors"
                    >
                      Copy to all days
                    </button>
                  )}
                  <button
                    onClick={() => addTimeSlot(key)}
                    className="p-1.5 bg-d10 hover:bg-d20 rounded-lg transition-colors"
                    aria-label="Add time slot"
                  >
                    <Plus className="w-4 h-4 text-d60" />
                  </button>
                </div>
              </div>

              {/* Time Slots */}
              {localAvailability.weeklySchedule[key].length === 0 ? (
                <p className="text-sm font-body text-i3 text-center py-2">Not available</p>
              ) : (
                <div className="space-y-2">
                  {localAvailability.weeklySchedule[key].map((slot, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-i3 flex-shrink-0" />
                      <input
                        type="time"
                        value={slot.startTime}
                        onChange={(e) => updateTimeSlot(key, index, 'startTime', e.target.value)}
                        className="flex-1 px-3 py-2 bg-bg border border-line rounded-xl font-body text-sm text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
                      />
                      <span className="text-i3 font-body text-sm">to</span>
                      <input
                        type="time"
                        value={slot.endTime}
                        onChange={(e) => updateTimeSlot(key, index, 'endTime', e.target.value)}
                        className="flex-1 px-3 py-2 bg-bg border border-line rounded-xl font-body text-sm text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
                      />
                      <button
                        onClick={() => removeTimeSlot(key, index)}
                        className="p-2 hover:bg-neg/10 rounded-lg transition-colors flex-shrink-0"
                        aria-label="Remove time slot"
                      >
                        <X className="w-4 h-4 text-neg" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick Presets */}
        <div className="bg-d10 rounded-2xl p-4">
          <h3 className="font-brand text-sm font-bold text-i0 mb-3">Quick Presets</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                const weekdaySlots: TimeSlot[] = [{ startTime: '08:00', endTime: '17:00' }];
                setLocalAvailability((prev) => ({
                  ...prev,
                  weeklySchedule: {
                    monday: weekdaySlots,
                    tuesday: weekdaySlots,
                    wednesday: weekdaySlots,
                    thursday: weekdaySlots,
                    friday: weekdaySlots,
                    saturday: [],
                    sunday: [],
                  },
                }));
                setHasChanges(true);
              }}
              className="py-2 px-3 bg-wh hover:bg-d20 rounded-xl font-body text-sm font-semibold text-i0 transition-colors"
            >
              Mon-Fri 8AM-5PM
            </button>
            <button
              onClick={() => {
                const allDaySlots: TimeSlot[] = [{ startTime: '00:00', endTime: '23:59' }];
                setLocalAvailability((prev) => ({
                  ...prev,
                  weeklySchedule: {
                    monday: allDaySlots,
                    tuesday: allDaySlots,
                    wednesday: allDaySlots,
                    thursday: allDaySlots,
                    friday: allDaySlots,
                    saturday: allDaySlots,
                    sunday: allDaySlots,
                  },
                }));
                setHasChanges(true);
              }}
              className="py-2 px-3 bg-wh hover:bg-d20 rounded-xl font-body text-sm font-semibold text-i0 transition-colors"
            >
              24/7 Available
            </button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-a50/10 border border-a50/30 rounded-2xl p-4">
          <p className="font-body text-sm text-i1 leading-relaxed">
            <span className="font-bold">Note:</span> Your availability helps hiring managers know
            when they can schedule appointments with you. You'll still manually accept or decline
            each request.
          </p>
        </div>
      </div>
    </div>
  );
};
