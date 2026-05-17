import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AvailabilityCalendar as AvailabilityCalendarModel } from '../../types/matching';

interface AvailabilityCalendarProps {
  availability: AvailabilityCalendarModel;
  isEditable?: boolean;
  onChange?: (availability: AvailabilityCalendarModel) => void;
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

function stripMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function localISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayStrip(): Date {
  return stripMidnight(new Date());
}

function sameDay(a: Date, b: Date): boolean {
  return localISODate(a) === localISODate(b);
}

function upcomingSaturdaySunday(from: Date = new Date()): [Date, Date] {
  const d = stripMidnight(from);
  const dow = d.getDay();
  if (dow === 6) {
    const sat = new Date(d);
    const sun = new Date(d);
    sun.setDate(sun.getDate() + 1);
    return [stripMidnight(sat), stripMidnight(sun)];
  }
  if (dow === 0) {
    const sun = new Date(d);
    const sat = new Date(d);
    sat.setDate(sat.getDate() - 1);
    return [stripMidnight(sat), stripMidnight(sun)];
  }
  const sat = new Date(d);
  const add = (6 - dow + 7) % 7;
  sat.setDate(sat.getDate() + add);
  const sun = new Date(sat);
  sun.setDate(sun.getDate() + 1);
  return [stripMidnight(sat), stripMidnight(sun)];
}

function nextMondayWeekRange(from: Date = new Date()): Date[] {
  const start = stripMidnight(from);
  const dow = start.getDay();
  let add = (8 - dow) % 7;
  if (add === 0) add = 7;
  const mon = new Date(start);
  mon.setDate(mon.getDate() + add);
  const out: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const x = new Date(mon);
    x.setDate(x.getDate() + i);
    out.push(stripMidnight(x));
  }
  return out;
}

function entireNextCalendarMonth(from: Date = new Date()): Date[] {
  const y = from.getFullYear();
  const m = from.getMonth();
  const lastDay = m === 11 ? new Date(y + 1, 1, 0) : new Date(y, m + 2, 0);
  const out: Date[] = [];
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const d =
      m === 11
        ? stripMidnight(new Date(y + 1, 0, day))
        : stripMidnight(new Date(y, m + 1, day));
    out.push(d);
  }
  return out;
}

function unblockMany(
  availability: AvailabilityCalendarModel,
  dates: Date[],
): AvailabilityCalendarModel {
  const remove = new Set(dates.map(localISODate));
  return {
    ...availability,
    blockedDates: availability.blockedDates.filter((d) => !remove.has(d)),
    lastUpdated: new Date(),
  };
}

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  availability,
  isEditable = false,
  onChange,
  onBack,
}) => {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<(typeof daysOfWeek)[number] | null>(null);
  const [showTimeSlotEditor, setShowTimeSlotEditor] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    let lead = firstDay.getDay();
    lead = (lead + 6) % 7;

    const grid: (Date | null)[] = [];
    for (let i = 0; i < lead; i++) {
      grid.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      grid.push(new Date(year, month, i));
    }
    return grid;
  };

  const isDateBlocked = (date: Date | null): boolean => {
    if (!date) return false;
    return availability.blockedDates.includes(localISODate(date));
  };

  const toggleDateBlocked = (date: Date) => {
    if (!isEditable || !onChange) return;

    const key = localISODate(date);
    const blocked = availability.blockedDates.includes(key);
    const nextBlocked = blocked
      ? availability.blockedDates.filter((d) => d !== key)
      : [...availability.blockedDates, key];

    setActivePreset(null);
    onChange({
      ...availability,
      blockedDates: nextBlocked,
      lastUpdated: new Date(),
    });
  };

  const addTimeSlot = (day: (typeof daysOfWeek)[number], startTime: string, endTime: string) => {
    if (!onChange) return;

    const newSchedule = {
      ...availability.weeklySchedule,
      [day]: [...availability.weeklySchedule[day], { startTime, endTime }],
    };

    setActivePreset(null);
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

    setActivePreset(null);
    onChange({
      ...availability,
      weeklySchedule: newSchedule,
      lastUpdated: new Date(),
    });
  };

  const applyPreset = (
    id: string,
    build: (prev: AvailabilityCalendarModel) => AvailabilityCalendarModel,
    focus?: Date,
  ) => {
    if (!isEditable || !onChange) return;
    setActivePreset(id);
    const next = build(availability);
    onChange(next);
    if (focus) {
      setCurrentMonth(new Date(focus.getFullYear(), focus.getMonth(), 1));
    }
  };

  const days = getDaysInMonth(currentMonth);
  const monthTitle = currentMonth.toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-bg pb-28">
      <div className="sticky top-0 z-20 bg-white border-b border-line shadow-sm">
        <div className="flex items-center gap-2 px-4 py-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 -ml-2 rounded-full hover:bg-d5 text-i0 transition-colors"
              aria-label="Bumalik"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-brand font-bold text-xl text-i0 truncate">Availability</h1>
            <p className="text-sm text-i2 font-body mt-0.5 leading-snug">
              {isEditable ? 'Walang shaded araw = bukas ka' : 'Available dates'}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-5 max-w-lg mx-auto">
        {isEditable && onChange && (
          <div className="bg-white border border-line rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-d60 shrink-0" />
              <span className="font-brand font-semibold text-base text-i0">Mga mabilis na preset</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  applyPreset(
                    'today',
                    (prev) => ({ ...unblockMany(prev, [todayStrip()]), availableNow: true }),
                    todayStrip(),
                  )
                }
                className={`px-3.5 py-2.5 rounded-full text-base font-body font-semibold border transition-colors ${
                  activePreset === 'today'
                    ? 'bg-d60 text-wh border-d60'
                    : 'bg-bg text-i0 border-line hover:border-d60/40'
                }`}
              >
                Bukas ako ngayon
              </button>
              <button
                type="button"
                onClick={() => {
                  const [sat, sun] = upcomingSaturdaySunday();
                  applyPreset('weekend', (prev) => unblockMany(prev, [sat, sun]), sat);
                }}
                className={`px-3.5 py-2.5 rounded-full text-base font-body font-semibold border transition-colors ${
                  activePreset === 'weekend'
                    ? 'bg-d60 text-wh border-d60'
                    : 'bg-bg text-i0 border-line hover:border-d60/40'
                }`}
              >
                Ngayong weekend
              </button>
              <button
                type="button"
                onClick={() => {
                  const range = nextMondayWeekRange();
                  applyPreset('nextweek', (prev) => unblockMany(prev, range), range[0]);
                }}
                className={`px-3.5 py-2.5 rounded-full text-base font-body font-semibold border transition-colors ${
                  activePreset === 'nextweek'
                    ? 'bg-d60 text-wh border-d60'
                    : 'bg-bg text-i0 border-line hover:border-d60/40'
                }`}
              >
                Susunod na linggo
              </button>
              <button
                type="button"
                onClick={() => {
                  const range = entireNextCalendarMonth();
                  applyPreset('nextmonth', (prev) => unblockMany(prev, range), range[0]);
                }}
                className={`px-3.5 py-2.5 rounded-full text-base font-body font-semibold border transition-colors ${
                  activePreset === 'nextmonth'
                    ? 'bg-d60 text-wh border-d60'
                    : 'bg-bg text-i0 border-line hover:border-d60/40'
                }`}
              >
                Susunod na buwan
              </button>
            </div>
            <p className="text-sm text-i3 mt-3 font-body leading-relaxed">
              Tinatanggal ang block sa piniling panahon. Pagkatapos ay puwede mong i-fine tune ang isa-isang araw sa
              grid.
            </p>
          </div>
        )}

        <div className="bg-white border border-line rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarDays className="w-5 h-5 text-d60 shrink-0" />
              <h2 className="font-brand font-semibold text-base text-i0 truncate">Mga araw</h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
                }
                className="p-2 rounded-full hover:bg-d5 text-i0"
                aria-label="Nakaraang buwan"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-base font-semibold font-body text-i0 min-w-[9.5rem] text-center">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
                }
                className="p-2 rounded-full hover:bg-d5 text-i0"
                aria-label="Susunod na buwan"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {dayLabels.map((day) => (
              <div key={day} className="text-center text-xs font-semibold text-i2 py-1 font-body">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {days.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} className="aspect-square" />;
              }

              const blocked = isDateBlocked(date);
              const isToday = sameDay(date, new Date());
              const t0 = stripMidnight(date).getTime();
              const isPast = t0 < todayStrip().getTime() && !isToday;

              return (
                <motion.button
                  type="button"
                  key={localISODate(date)}
                  onClick={() => isEditable && !isPast && toggleDateBlocked(date)}
                  disabled={!isEditable || isPast}
                  whileTap={isEditable && !isPast ? { scale: 0.94 } : {}}
                  className={`aspect-square rounded-xl text-base font-semibold font-body transition-colors border ${
                    isPast
                      ? 'text-i4 bg-bg border-transparent cursor-not-allowed'
                      : blocked
                        ? 'bg-neg/90 text-white border-neg shadow-inner'
                        : isToday
                          ? 'bg-d60 text-white border-d60 ring-2 ring-d30 ring-offset-2 ring-offset-white'
                          : 'bg-d5 text-i0 border-line hover:border-d60/50'
                  }`}
                >
                  {date.getDate()}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-body text-i2">
            <div className="flex items-center gap-2">
              <span className="inline-block w-4 h-4 rounded-md bg-d5 border border-line" />
              <span>Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-4 h-4 rounded-md bg-neg/90" />
              <span>Blocked day</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-4 h-4 rounded-md bg-d60" />
              <span>Today</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-line rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-5 h-5 text-d60" />
            <h2 className="font-brand font-semibold text-base text-i0">Lingguhang oras</h2>
          </div>
          <p className="text-sm text-i2 mb-4 font-body leading-relaxed">
            Default na window kada araw (tulad ng Airbnb hosting hours).
          </p>

          <div className="space-y-2.5">
            {daysOfWeek.map((day) => {
              const timeSlots = availability.weeklySchedule[day];
              const hasSlots = timeSlots.length > 0;

              return (
                <div
                  key={day}
                  className="rounded-xl border border-line bg-d5 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2"
                >
                  <div className="flex items-center justify-between sm:w-28 shrink-0">
                    <span className="font-semibold text-i0 text-base capitalize font-body">
                      {day.slice(0, 3)}
                    </span>
                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDay(day);
                          setShowTimeSlotEditor(true);
                        }}
                        className="text-d60 text-sm font-bold flex items-center gap-1 hover:text-d70 font-body"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    {hasSlots ? (
                      <div className="flex flex-wrap gap-1.5">
                        {timeSlots.map((slot, slotIndex) => (
                          <div
                            key={`${slot.startTime}-${slot.endTime}-${slotIndex}`}
                            className="inline-flex items-center gap-1.5 bg-white border border-line rounded-lg px-2.5 py-1.5 text-sm text-i0 font-body"
                          >
                            <span>
                              {slot.startTime} – {slot.endTime}
                            </span>
                            {isEditable && (
                              <button
                                type="button"
                                onClick={() => removeTimeSlot(day, slotIndex)}
                                className="p-0.5 rounded-full hover:bg-neg/10 text-neg"
                                aria-label="Alisin ang slot"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-i3 italic font-body">Walang nakatakdang oras</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {isEditable && onChange && (
          <div className="bg-white border border-line rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm">
            <div>
              <h3 className="font-brand font-semibold text-base text-i0">Available ngayon</h3>
              <p className="text-sm text-i2 font-body mt-1 leading-relaxed">
                Ipakitang handa kang kumuha ng agarang trabaho.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActivePreset(null);
                onChange({
                  ...availability,
                  availableNow: !availability.availableNow,
                  lastUpdated: new Date(),
                });
              }}
              className={`relative w-14 h-8 shrink-0 rounded-full transition-colors ${
                availability.availableNow ? 'bg-pos' : 'bg-i4'
              }`}
            >
              <motion.div
                layout
                className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md border border-line/50"
                style={{
                  left: availability.availableNow ? 'calc(100% - 28px)' : '4px',
                }}
              />
            </button>
          </div>
        )}
      </div>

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
      className="fixed inset-0 z-50 bg-i0/50 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        className="w-full max-w-lg bg-white rounded-t-3xl shadow-2xl p-6 border-t border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-brand font-bold text-i0 capitalize">Oras · {day}</h2>
          <button type="button" onClick={onClose} className="p-2 hover:bg-bg rounded-full text-i2">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-semibold text-i0 mb-2 font-body">Mula</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-4 py-3.5 bg-bg border-2 border-line rounded-xl text-base font-body text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-i0 mb-2 font-body">Hanggang</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-4 py-3.5 bg-bg border-2 border-line rounded-xl text-base font-body text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-bg hover:bg-d5 text-i0 rounded-xl font-semibold transition-colors font-body"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!startTime || !endTime || startTime >= endTime}
            className="flex-1 py-3 bg-d60 hover:bg-d70 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-colors font-body"
          >
            Idagdag
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
