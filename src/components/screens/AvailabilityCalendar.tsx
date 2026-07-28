/**
 * Availability calendar — status-first, quick day plotting for workers.
 * Online status (Available / Away) mirrors the profile toggle via applyToggleToCalendar.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Radio,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  applyToggleToCalendar,
  effectiveOpenForWorkToday,
} from '../../lib/availabilityTodaySync';
import type { AvailabilityCalendar as AvailabilityCalendarModel } from '../../types/matching';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';

type WeekDay = keyof AvailabilityCalendarModel['weeklySchedule'];

const DAYS_OF_WEEK: WeekDay[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const DAY_LABEL_KEYS = [
  'avail.dayMon',
  'avail.dayTue',
  'avail.dayWed',
  'avail.dayThu',
  'avail.dayFri',
  'avail.daySat',
  'avail.daySun',
] as const;

const DEFAULT_SLOT = { startTime: '09:00', endTime: '17:00' };

interface AvailabilityCalendarProps {
  availability: AvailabilityCalendarModel;
  isEditable?: boolean;
  onChange?: (availability: AvailabilityCalendarModel) => void;
  onBack?: () => void;
  saveState?: 'idle' | 'saving' | 'saved';
}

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
    const sun = new Date(d);
    sun.setDate(sun.getDate() + 1);
    return [stripMidnight(d), stripMidnight(sun)];
  }
  if (dow === 0) {
    const sat = new Date(d);
    sat.setDate(sat.getDate() - 1);
    return [stripMidnight(sat), stripMidnight(d)];
  }
  const sat = new Date(d);
  sat.setDate(sat.getDate() + ((6 - dow + 7) % 7));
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

function readSharedHours(cal: AvailabilityCalendarModel): { start: string; end: string } {
  for (const day of DAYS_OF_WEEK) {
    const slot = cal.weeklySchedule[day][0];
    if (slot) return { start: slot.startTime, end: slot.endTime };
  }
  return { start: DEFAULT_SLOT.startTime, end: DEFAULT_SLOT.endTime };
}

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  availability,
  isEditable = false,
  onChange,
  onBack,
  saveState = 'idle',
}) => {
  const { t, language } = useTranslation();
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [hoursOpen, setHoursOpen] = useState(false);

  const openToday = effectiveOpenForWorkToday(availability);
  const sharedHours = useMemo(() => readSharedHours(availability), [availability]);
  const locale = language === 'tl' ? 'fil-PH' : 'en-PH';

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    let lead = firstDay.getDay();
    lead = (lead + 6) % 7;
    const grid: (Date | null)[] = [];
    for (let i = 0; i < lead; i++) grid.push(null);
    for (let i = 1; i <= lastDay.getDate(); i++) {
      grid.push(new Date(year, month, i));
    }
    return grid;
  };

  const emit = (next: AvailabilityCalendarModel) => {
    onChange?.(next);
  };

  const setOnlineStatus = (wantOpen: boolean) => {
    if (!isEditable || !onChange) return;
    setActivePreset(wantOpen ? 'today' : null);
    emit(applyToggleToCalendar(availability, wantOpen));
    if (wantOpen) setCurrentMonth(new Date(todayStrip().getFullYear(), todayStrip().getMonth(), 1));
  };

  const toggleDateBlocked = (date: Date) => {
    if (!isEditable || !onChange) return;
    const key = localISODate(date);
    const blocked = availability.blockedDates.includes(key);
    const nextBlocked = blocked
      ? availability.blockedDates.filter((d) => d !== key)
      : [...availability.blockedDates, key];
    setActivePreset(null);
    emit({
      ...availability,
      blockedDates: nextBlocked,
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
    emit(build(availability));
    if (focus) setCurrentMonth(new Date(focus.getFullYear(), focus.getMonth(), 1));
  };

  const toggleWeekday = (day: WeekDay) => {
    if (!isEditable || !onChange) return;
    const hasSlots = availability.weeklySchedule[day].length > 0;
    const nextSlots = hasSlots
      ? []
      : [{ startTime: sharedHours.start, endTime: sharedHours.end }];
    emit({
      ...availability,
      weeklySchedule: { ...availability.weeklySchedule, [day]: nextSlots },
      lastUpdated: new Date(),
    });
  };

  const setSharedHours = (start: string, end: string) => {
    if (!isEditable || !onChange || !start || !end || start >= end) return;
    const nextSchedule = { ...availability.weeklySchedule };
    for (const day of DAYS_OF_WEEK) {
      if (nextSchedule[day].length > 0) {
        nextSchedule[day] = [{ startTime: start, endTime: end }];
      }
    }
    emit({
      ...availability,
      weeklySchedule: nextSchedule,
      lastUpdated: new Date(),
    });
  };

  const days = getDaysInMonth(currentMonth);
  const monthTitle = currentMonth.toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      data-presence="operational"
      data-tour="availability-calendar"
      className="flex min-h-dvh flex-col bg-bg font-body text-i0"
    >
      <div className="sticky top-0 z-20">
        <BrandScreenHeader onBack={onBack} subtitle={t('avail.subtitle')} />
      </div>

      <div className="mx-auto w-full max-w-lg flex-1 space-y-4 px-4 py-5 pb-28">
        {/* Online status — same meaning as profile Available / Away */}
        {isEditable && onChange ? (
          <section className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
            <div className="mb-3 flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  openToday ? 'bg-pos/15 text-pos' : 'bg-i0/5 text-i2'
                }`}
              >
                <Radio className="h-5 w-5" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-brand text-[17px] font-extrabold tracking-tight text-i0">
                  {t('avail.statusTitle')}
                </h2>
                <p className="mt-1 font-body text-sm leading-relaxed text-i2">
                  {openToday ? t('avail.openDesc') : t('avail.awayDesc')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-bg p-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setOnlineStatus(true)}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-body text-sm font-bold transition-colors ${
                  openToday ? 'bg-pos text-wh shadow-sm' : 'text-i2 hover:text-i0'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${openToday ? 'bg-wh' : 'bg-i3'}`}
                  aria-hidden
                />
                {t('avail.open')}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setOnlineStatus(false)}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-body text-sm font-bold transition-colors ${
                  !openToday ? 'bg-i0 text-wh shadow-sm' : 'text-i2 hover:text-i0'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${!openToday ? 'bg-wh' : 'bg-i3'}`}
                  aria-hidden
                />
                {t('avail.away')}
              </motion.button>
            </div>
          </section>
        ) : null}

        {/* Quick free presets */}
        {isEditable && onChange ? (
          <section className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="h-5 w-5 shrink-0 text-d60" aria-hidden />
              <h2 className="font-brand text-[17px] font-bold tracking-tight text-i0">
                {t('avail.presetsTitle')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: 'today',
                    label: t('avail.presetToday'),
                    run: () =>
                      applyPreset(
                        'today',
                        (prev) => applyToggleToCalendar(unblockMany(prev, [todayStrip()]), true),
                        todayStrip(),
                      ),
                  },
                  {
                    id: 'weekend',
                    label: t('avail.presetWeekend'),
                    run: () => {
                      const [sat, sun] = upcomingSaturdaySunday();
                      applyPreset('weekend', (prev) => unblockMany(prev, [sat, sun]), sat);
                    },
                  },
                  {
                    id: 'nextweek',
                    label: t('avail.presetWeek'),
                    run: () => {
                      const range = nextMondayWeekRange();
                      applyPreset('nextweek', (prev) => unblockMany(prev, range), range[0]);
                    },
                  },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={preset.run}
                  className={`min-h-11 rounded-full border-2 px-4 py-2 font-body text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
                    activePreset === preset.id
                      ? 'border-d60 bg-d60 text-wh'
                      : 'border-line bg-bg text-i0 hover:border-d60/40'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="mt-3 font-body text-sm leading-relaxed text-i2">{t('avail.presetsHint')}</p>
          </section>
        ) : null}

        {/* Month grid */}
        <section className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-brand text-[17px] font-bold tracking-tight text-i0">
                {t('avail.calendarTitle')}
              </h2>
              {isEditable ? (
                <p className="mt-1 font-body text-sm leading-relaxed text-i2">
                  {t('avail.calendarHint')}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
                  )
                }
                className="flex h-11 w-11 items-center justify-center rounded-full text-i0 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('avail.prevMonth')}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="min-w-[8.5rem] text-center font-body text-sm font-semibold text-i0">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
                  )
                }
                className="flex h-11 w-11 items-center justify-center rounded-full text-i0 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('avail.nextMonth')}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1">
            {DAY_LABEL_KEYS.map((key) => (
              <div
                key={key}
                className="py-1 text-center font-body text-[11px] font-semibold text-i2"
              >
                {t(key)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {days.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} className="aspect-square" />;

              const blocked = availability.blockedDates.includes(localISODate(date));
              const isToday = sameDay(date, new Date());
              const isPast = stripMidnight(date).getTime() < todayStrip().getTime() && !isToday;

              return (
                <motion.button
                  type="button"
                  key={localISODate(date)}
                  onClick={() => isEditable && !isPast && toggleDateBlocked(date)}
                  disabled={!isEditable || isPast}
                  whileTap={isEditable && !isPast ? { scale: 0.94 } : {}}
                  aria-label={
                    blocked
                      ? t('avail.dayAriaOff', { day: String(date.getDate()) })
                      : t('avail.dayAriaOpen', { day: String(date.getDate()) })
                  }
                  className={`aspect-square rounded-xl border font-body text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 ${
                    isPast
                      ? 'cursor-not-allowed border-transparent bg-bg text-i3'
                      : blocked
                        ? 'border-neg bg-neg/90 text-wh'
                        : isToday
                          ? 'border-d60 bg-d60 text-wh ring-2 ring-d30 ring-offset-2 ring-offset-wh'
                          : 'border-line bg-d5 text-i0 hover:border-d60/50'
                  }`}
                >
                  {date.getDate()}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-body text-sm text-i2">
            <div className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 rounded-md border border-line bg-d5" />
              <span>{t('avail.legendOpen')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 rounded-md bg-neg/90" />
              <span>{t('avail.legendOff')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 rounded-md bg-d60" />
              <span>{t('avail.legendToday')}</span>
            </div>
          </div>
        </section>

        {/* Usual hours — optional, one window for all working days */}
        <section className="rounded-[28px] border border-line bg-wh p-4 shadow-sm">
          <button
            type="button"
            onClick={() => setHoursOpen((v) => !v)}
            className="flex w-full items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 rounded-xl"
            aria-expanded={hoursOpen}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-d5 text-d60">
              <Clock className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-brand text-[17px] font-bold tracking-tight text-i0">
                {t('avail.hoursTitle')}
              </h2>
              <p className="mt-0.5 font-body text-sm text-i2">{t('avail.hoursHint')}</p>
            </div>
            <ChevronRight
              className={`h-5 w-5 shrink-0 text-i3 transition-transform duration-200 ${
                hoursOpen ? 'rotate-90' : ''
              }`}
              aria-hidden
            />
          </button>

          <AnimatePresence initial={false}>
            {hoursOpen ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-4 border-t border-line pt-4">
                  <div>
                    <p className="mb-2 font-body text-sm font-semibold text-i1">
                      {t('avail.workDays')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {DAYS_OF_WEEK.map((day, index) => {
                        const on = availability.weeklySchedule[day].length > 0;
                        return (
                          <button
                            key={day}
                            type="button"
                            disabled={!isEditable}
                            onClick={() => toggleWeekday(day)}
                            className={`min-h-11 min-w-11 rounded-full border-2 px-3 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 disabled:opacity-60 ${
                              on
                                ? 'border-d60 bg-d60 text-wh'
                                : 'border-line bg-bg text-i2'
                            }`}
                          >
                            {t(DAY_LABEL_KEYS[index])}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isEditable ? (
                    <div>
                      <p className="mb-2 font-body text-sm font-semibold text-i1">
                        {t('avail.workHours')}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1.5 block font-body text-xs font-semibold text-i2">
                            {t('avail.from')}
                          </label>
                          <input
                            type="time"
                            value={sharedHours.start}
                            onChange={(e) => setSharedHours(e.target.value, sharedHours.end)}
                            className="h-14 w-full rounded-xl border-2 border-line bg-wh px-3 font-body text-[16px] text-i0 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block font-body text-xs font-semibold text-i2">
                            {t('avail.to')}
                          </label>
                          <input
                            type="time"
                            value={sharedHours.end}
                            onChange={(e) => setSharedHours(sharedHours.start, e.target.value)}
                            className="h-14 w-full rounded-xl border-2 border-line bg-wh px-3 font-body text-[16px] text-i0 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>

        {isEditable ? (
          <p
            className="flex items-center justify-center gap-1.5 font-body text-xs text-i2"
            aria-live="polite"
          >
            {saveState === 'saving' ? (
              t('avail.saving')
            ) : saveState === 'saved' ? (
              <>
                <Check className="h-3.5 w-3.5 text-pos" aria-hidden />
                {t('avail.saved')}
              </>
            ) : (
              t('avail.autoSave')
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
};
