import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import { AvailabilityCalendar as AvailabilityCalendarType } from '../../types/matching';

interface AvailabilityCalendarProps {
  availability: AvailabilityCalendarType;
  isEditable?: boolean;
  onChange?: (availability: AvailabilityCalendarType) => void;
  onBack?: () => void;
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

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  availability,
  isEditable = false,
  onChange,
  onBack,
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<(typeof daysOfWeek)[number] | null>(null);
  const [showTimeSlotEditor, setShowTimeSlotEditor] = useState(false);

  // Calendar logic
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay(); // 0 = Sunday

    const days: (Date | null)[] = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days in month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const isDateBlocked = (date: Date | null): boolean => {
    if (!date) return false;
    const dateString = date.toISOString().split('T')[0];
    return availability.blockedDates.includes(dateString);
  };

  const toggleDateBlocked = (date: Date) => {
    if (!isEditable || !onChange) return;

    const dateString = date.toISOString().split('T')[0];
    const isBlocked = availability.blockedDates.includes(dateString);

    const newBlockedDates = isBlocked
      ? availability.blockedDates.filter((d) => d !== dateString)
      : [...availability.blockedDates, dateString];

    onChange({
      ...availability,
      blockedDates: newBlockedDates,
      lastUpdated: new Date(),
    });
  };

  const addTimeSlot = (day: (typeof daysOfWeek)[number], startTime: string, endTime: string) => {
    if (!onChange) return;

    const newSchedule = {
      ...availability.weeklySchedule,
      [day]: [...availability.weeklySchedule[day], { startTime, endTime }],
    };

    onChange({
      ...availability,
      weeklySchedule: newSchedule,
      lastUpdated: new Date(),
    });
  };

  const removeTimeSlot = (day: (typeof daysOfWeek)[number], index: number) => {
    if (!onChange) return;

    const newSchedule = {
      ...availability.weeklySchedule,
      [day]: availability.weeklySchedule[day].filter((_, i) => i !== index),
    };

    onChange({
      ...availability,
      weeklySchedule: newSchedule,
      lastUpdated: new Date(),
    });
  };

  const days = getDaysInMonth(currentMonth);
  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-wh shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 -ml-2 hover:bg-d5 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-i0" />
            </button>
          )}
          <div className="flex-1 text-center">
            <h1 className="text-xl font-brand font-bold text-i0">Availability Calendar</h1>
            <p className="text-xs text-i2">
              {isEditable ? 'Manage your schedule' : 'View availability'}
            </p>
          </div>
          <div className="w-10" /> {/* Spacer for centering */}
        </div>
      </div>

      <div className="px-5 py-6 space-y-6">
        {/* Calendar Section */}
        <div className="card-grab p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-brand font-semibold text-i0 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-d60" />
              Blocked Dates
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))
                }
                className="p-2 hover:bg-d5 rounded-full transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-i1" />
              </button>
              <span className="text-sm font-medium text-i0 min-w-[140px] text-center">
                {monthName}
              </span>
              <button
                onClick={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))
                }
                className="p-2 hover:bg-d5 rounded-full transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-i1" />
              </button>
            </div>
          </div>

          {isEditable && <p className="text-xs text-i2 mb-4">Tap dates to mark as unavailable</p>}

          {/* Day Labels */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {dayLabels.map((day) => (
              <div key={day} className="text-center text-xs font-semibold text-i2 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} className="aspect-square" />;
              }

              const isBlocked = isDateBlocked(date);
              const isToday = date.toDateString() === new Date().toDateString();
              const isPast = date < new Date() && !isToday;

              return (
                <motion.button
                  key={date.toISOString()}
                  onClick={() => isEditable && !isPast && toggleDateBlocked(date)}
                  disabled={!isEditable || isPast}
                  whileTap={isEditable && !isPast ? { scale: 0.95 } : {}}
                  className={`aspect-square rounded-lg text-sm font-medium transition-colors ${
                    isPast
                      ? 'text-i3 bg-bg cursor-not-allowed'
                      : isBlocked
                        ? 'bg-neg text-wh'
                        : isToday
                          ? 'bg-d60 text-wh ring-2 ring-d60 ring-offset-2'
                          : 'bg-d5 text-i0 hover:bg-d10'
                  }`}
                >
                  {date.getDate()}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-neg rounded" />
              <span className="text-i2">Unavailable</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-d5 rounded" />
              <span className="text-i2">Available</span>
            </div>
          </div>
        </div>

        {/* Weekly Schedule Section */}
        <div className="card-grab p-5">
          <h2 className="font-brand font-semibold text-i0 flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-d60" />
            Weekly Time Slots
          </h2>

          {isEditable && (
            <p className="text-xs text-i2 mb-4">Set your available hours for each day</p>
          )}

          <div className="space-y-3">
            {daysOfWeek.map((day, index) => {
              const timeSlots = availability.weeklySchedule[day];
              const hasSlots = timeSlots.length > 0;

              return (
                <div key={day} className="border border-line rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-i0 capitalize">{day}</span>
                    {isEditable && (
                      <button
                        onClick={() => {
                          setSelectedDay(day);
                          setShowTimeSlotEditor(true);
                        }}
                        className="text-d60 text-sm font-medium flex items-center gap-1 hover:text-d70"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    )}
                  </div>

                  {hasSlots ? (
                    <div className="space-y-2">
                      {timeSlots.map((slot, slotIndex) => (
                        <div
                          key={slotIndex}
                          className="flex items-center justify-between bg-d5 rounded-lg px-3 py-2"
                        >
                          <span className="text-sm text-i1">
                            {slot.startTime} - {slot.endTime}
                          </span>
                          {isEditable && (
                            <button
                              onClick={() => removeTimeSlot(day, slotIndex)}
                              className="p-1 hover:bg-neg/10 rounded-full transition-colors"
                            >
                              <X className="w-4 h-4 text-neg" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-i3">No time slots set</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Toggle */}
        {isEditable && onChange && (
          <div className="card-grab p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-i0 mb-1">Available Now</h3>
                <p className="text-xs text-i2">Show as immediately available for booking</p>
              </div>
              <button
                onClick={() =>
                  onChange({
                    ...availability,
                    availableNow: !availability.availableNow,
                    lastUpdated: new Date(),
                  })
                }
                className={`relative w-14 h-8 rounded-full transition-colors ${
                  availability.availableNow ? 'bg-pos' : 'bg-i4'
                }`}
              >
                <motion.div
                  layout
                  className="absolute top-1 w-6 h-6 bg-wh rounded-full shadow-md"
                  style={{ left: availability.availableNow ? 'calc(100% - 28px)' : '4px' }}
                />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Time Slot Editor Modal */}
      <AnimatePresence>
        {showTimeSlotEditor && selectedDay && (
          <TimeSlotEditorModal
            day={selectedDay}
            onAdd={(startTime, endTime) => {
              addTimeSlot(selectedDay, startTime, endTime);
              setShowTimeSlotEditor(false);
              setSelectedDay(null);
            }}
            onClose={() => {
              setShowTimeSlotEditor(false);
              setSelectedDay(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Time Slot Editor Modal
interface TimeSlotEditorModalProps {
  day: string;
  onAdd: (startTime: string, endTime: string) => void;
  onClose: () => void;
}

const TimeSlotEditorModal: React.FC<TimeSlotEditorModalProps> = ({ day, onAdd, onClose }) => {
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const handleAdd = () => {
    if (startTime && endTime && startTime < endTime) {
      onAdd(startTime, endTime);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-bl/50 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="w-full max-w-lg bg-wh rounded-t-3xl shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-brand font-bold text-i0 capitalize">Add Time Slot - {day}</h2>
          <button onClick={onClose} className="p-2 hover:bg-d5 rounded-full transition-colors">
            <X className="w-6 h-6 text-i1" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-i1 mb-2">Start Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-4 py-3 bg-bg border border-line rounded-xl text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-i1 mb-2">End Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-4 py-3 bg-bg border border-line rounded-xl text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-bg hover:bg-d5 text-i0 rounded-xl font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={!startTime || !endTime || startTime >= endTime}
            className="flex-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add Time Slot
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
