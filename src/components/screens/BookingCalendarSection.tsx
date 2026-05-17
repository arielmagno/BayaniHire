import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import React from 'react';
import type { AvailabilityCalendar } from '../../types/matching';
import { localISODate } from '../../lib/availabilityTodaySync';
import {
  isBeforeToday,
  isCalendarDateSelectable,
  startOfCalendarGrid,
} from '../../lib/bookingAvailability';

export interface BookingCalendarSectionProps {
  viewMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  cal: AvailabilityCalendar;
  selectedKeys: string[];
  onToggleDate: (d: Date) => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function BookingCalendarSection(props: BookingCalendarSectionProps) {
  const { viewMonth, onPrevMonth, onNextMonth, cal, selectedKeys, onToggleDate } = props;
  const selectedSet = React.useMemo(() => new Set(selectedKeys), [selectedKeys]);

  const gridStart = startOfCalendarGrid(viewMonth);
  const calendarCells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });

  const viewMonthRef = viewMonth;

  return (
    <div className="rounded-2xl border border-line bg-wh p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevMonth}
          className="rounded-xl border border-line p-2.5 text-i0 transition-colors hover:bg-d5"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="font-brand text-base font-bold text-i0">
          {viewMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
        </p>
        <button
          type="button"
          onClick={onNextMonth}
          className="rounded-xl border border-line p-2.5 text-i0 transition-colors hover:bg-d5"
          aria-label="Next month"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="mb-3 flex gap-1">
        <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-pos-bg px-2 py-1.5 font-body text-[10px] font-semibold text-pos">
          <span className="inline-block size-2 rounded-full bg-pos" aria-hidden /> Puwede
        </span>
        <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-a50/15 px-2 py-1.5 font-body text-[10px] font-semibold text-a50">
          <span className="inline-block size-2 rounded-full bg-a50" aria-hidden /> Napili na
        </span>
        <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-bg px-2 py-1.5 font-body text-[10px] font-semibold text-i3">
          <span className="inline-block size-2 rounded-full bg-i3 opacity-65" aria-hidden /> Sarado
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center font-body text-[11px] font-semibold uppercase text-i3">
        {DAY_LABELS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {calendarCells.map((d) => {
          const sameMonth =
            d.getMonth() === viewMonthRef.getMonth() && d.getFullYear() === viewMonthRef.getFullYear();
          const past = isBeforeToday(d);
          const selectable = !past && isCalendarDateSelectable(cal, d);
          const blocked = sameMonth && !past && !selectable;
          const key = localISODate(d);
          const picked = selectedSet.has(key);

          return (
            <button
              key={key + d.toISOString()}
              type="button"
              disabled={!selectable || !sameMonth}
              onClick={() => onToggleDate(d)}
              aria-pressed={picked}
              className={[
                'relative flex aspect-square max-h-[48px] min-h-[40px] w-full flex-col items-center justify-center rounded-xl border-2 font-brand text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-a50/45 focus-visible:ring-offset-1',
                !sameMonth ? 'pointer-events-none border-transparent opacity-25' : '',
                sameMonth && !selectable ? 'cursor-not-allowed border-line bg-bg text-i3 opacity-90' : '',
                selectable && !picked
                  ? 'cursor-pointer border-d60/35 bg-wh text-i0 hover:border-a50 hover:bg-a10 active:scale-[0.97]'
                  : '',
                picked
                  ? '!border-a50 !bg-a50 text-wh hover:!bg-a50 shadow-[0_4px_14px_-2px_rgba(255,95,31,0.45)]'
                  : '',
                blocked ? 'opacity-95' : '',
              ].join(' ')}
            >
              <span>{d.getDate()}</span>
              {blocked && sameMonth ? (
                <span
                  className="pointer-events-none absolute bottom-1.5 size-1 rounded-full bg-i3 opacity-95"
                  aria-hidden
                />
              ) : null}
              {selectable && sameMonth && !picked ? (
                <span
                  className="pointer-events-none absolute bottom-1.5 size-1.5 rounded-full bg-pos shadow-[0_0_0_2px_white]"
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex items-start gap-2 font-body text-[11px] font-medium leading-relaxed text-i2">
        <CalendarDays className="size-3.5 shrink-0 text-d60" />
        Pumili ng isa o mahigit pang bukas na araw — puwedeng hindi magkadikit. Parehong window ng oras dapat
        umiiral sa lahat ng piniling petsa.
      </p>
    </div>
  );
}
