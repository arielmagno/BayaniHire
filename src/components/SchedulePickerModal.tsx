/**
 * SchedulePickerModal
 * Quick schedule picker showing availability and allowing work scheduling
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, CheckCircle2, Clock, MapPin, Send, X } from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../lib/utils';
import type { AvailabilityCalendar, TimeSlot } from '../types/matching';

interface SchedulePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  availability: AvailabilityCalendar;
  workerName: string;
  onSchedule: (date: string, timeSlot: TimeSlot, location: string, notes: string) => void;
}

const daysOfWeek = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SchedulePickerModal: React.FC<SchedulePickerModalProps> = ({
  isOpen,
  onClose,
  availability,
  workerName,
  onSchedule,
}) => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  // Get next 7 days excluding blocked dates
  const getNextAvailableDays = () => {
    const days: Date[] = [];
    let currentDate = new Date();
    let daysAdded = 0;

    while (daysAdded < 14) {
      // Check 14 days to ensure we find 7 available
      const dateString = currentDate.toISOString().split('T')[0];
      if (!availability.blockedDates.includes(dateString)) {
        days.push(new Date(currentDate));
        daysAdded++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
      if (days.length >= 7) break; // Stop when we have 7 available days
    }

    return days;
  };

  const getTimeSlotsForDate = (date: Date): TimeSlot[] => {
    const dayIndex = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayName = daysOfWeek[(dayIndex + 6) % 7]; // Convert to our format (Monday = 0)
    return availability.weeklySchedule[dayName] || [];
  };

  const handleSchedule = () => {
    if (selectedDate && selectedTimeSlot && location.trim()) {
      const dateString = selectedDate.toISOString().split('T')[0];
      onSchedule(dateString, selectedTimeSlot, location.trim(), notes.trim());
      onClose();
      // Reset form
      setSelectedDate(null);
      setSelectedTimeSlot(null);
      setLocation('');
      setNotes('');
    }
  };

  const availableDays = getNextAvailableDays();
  const timeSlots = selectedDate ? getTimeSlotsForDate(selectedDate) : [];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center font-body">
        {/* Backdrop — dark scrim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-d90/80"
        />

        {/* Modal */}
        <motion.div
          data-presence="focused"
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="relative w-full max-w-md bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast overflow-hidden z-10 max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-line bg-wh sticky top-0 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-d10 rounded-full flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-d60" />
                </div>
                <div>
                  <h2 className="font-brand font-bold text-lg text-i0">Schedule Work</h2>
                  <p className="font-body text-sm text-i2">with {workerName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-d5 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                aria-label="Close schedule picker"
              >
                <X className="w-5 h-5 text-i1" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Available Now Badge */}
            {availability.availableNow && (
              <div className="bg-pos/10 border border-pos/30 rounded-xl p-3 flex items-center gap-3">
                <div className="w-2 h-2 bg-pos rounded-full animate-pulse" />
                <span className="font-body font-bold text-sm text-pos">Available Now</span>
              </div>
            )}

            {/* Date Selection */}
            <div>
              <h3 className="font-brand font-bold text-sm text-i0 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-d60" />
                Select Date
              </h3>
              <div className="grid grid-cols-7 gap-2">
                {availableDays.map((day) => {
                  const isSelected = selectedDate?.toDateString() === day.toDateString();
                  const isToday = day.toDateString() === new Date().toDateString();

                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => {
                        setSelectedDate(day);
                        setSelectedTimeSlot(null);
                      }}
                      className={cn(
                        'aspect-square min-h-11 rounded-xl border flex flex-col items-center justify-center p-1 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
                        isSelected
                          ? 'bg-d60 border-d60 text-wh'
                          : isToday
                            ? 'bg-d10 border-d30 text-d60'
                            : 'bg-wh border-line text-i1 hover:border-d30',
                      )}
                    >
                      <span className="font-body text-xs font-bold">
                        {dayLabels[day.getDay() === 0 ? 6 : day.getDay() - 1]}
                      </span>
                      <span className="font-brand text-lg font-bold">{day.getDate()}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slot Selection */}
            {!selectedDate ? (
              <div className="bg-a50/10 border border-a50/20 rounded-xl p-4 text-center">
                <p className="font-body text-sm text-a50 font-semibold">
                  Select a date to view available time slots.
                </p>
              </div>
            ) : (
              <div>
                <h3 className="font-brand font-bold text-sm text-i0 mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-d60" />
                  Select Time Slot
                </h3>
                {timeSlots.length === 0 ? (
                  <div className="bg-i0/5 rounded-xl p-4 text-center">
                    <p className="font-body text-sm text-i2">
                      No available time slots for this date
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {timeSlots.map((slot, index) => {
                      const isSelected =
                        selectedTimeSlot?.startTime === slot.startTime &&
                        selectedTimeSlot?.endTime === slot.endTime;

                      return (
                        <button
                          key={index}
                          onClick={() => setSelectedTimeSlot(slot)}
                          className={cn(
                            'min-h-11 rounded-xl border px-4 py-3 transition-all duration-150 text-center focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
                            isSelected
                              ? 'bg-d60 border-d60 text-wh'
                              : 'bg-wh border-line text-i0 hover:border-d30',
                          )}
                        >
                          <div className="font-brand font-bold text-sm">{slot.startTime}</div>
                          <div className="font-body text-xs opacity-80">to {slot.endTime}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Location Input */}
            <div>
              <h3 className="font-brand font-bold text-sm text-i0 mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-d60" />
                Work Location
              </h3>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter address or location"
                className="w-full bg-bg border border-line focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 rounded-xl px-4 py-3 font-body text-[16px] text-i0 placeholder:text-i3 transition-colors outline-none"
              />
            </div>

            {/* Notes (Optional) */}
            <div>
              <h3 className="font-brand font-bold text-sm text-i0 mb-3">
                Additional Notes <span className="text-i3 font-normal">(Optional)</span>
              </h3>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific requirements or details..."
                rows={3}
                className="w-full bg-bg border border-line focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 rounded-xl px-4 py-3 font-body text-[16px] text-i0 placeholder:text-i3 transition-colors outline-none resize-none"
              />
            </div>

            {/* Schedule Summary */}
            {selectedDate && selectedTimeSlot && location.trim() && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-d10 border border-d30 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-d60" />
                  <h4 className="font-brand font-bold text-sm text-d60">Schedule Summary</h4>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="font-body text-i2">Date:</span>
                    <span className="font-body font-bold text-i0">
                      {selectedDate.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-body text-i2">Time:</span>
                    <span className="font-body font-bold text-i0">
                      {selectedTimeSlot.startTime} - {selectedTimeSlot.endTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-body text-i2">Location:</span>
                    <span className="font-body font-bold text-i0 text-right flex-1 ml-2">
                      {location}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-5 py-4 bg-wh border-t border-line sticky bottom-0">
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 min-h-11 bg-bg hover:bg-d5 text-i0 border border-line rounded-xl py-3 font-body font-bold text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={handleSchedule}
                disabled={!selectedDate || !selectedTimeSlot || !location.trim()}
                className={cn(
                  'flex-1 min-h-11 rounded-xl py-3 font-body font-bold text-sm transition-colors duration-150 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]',
                  selectedDate && selectedTimeSlot && location.trim()
                    ? 'bg-a50 hover:bg-a60 text-wh shadow-apoy'
                    : 'bg-bg text-i3 cursor-not-allowed shadow-none',
                )}
              >
                <Send className="w-4 h-4" />
                Schedule
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
