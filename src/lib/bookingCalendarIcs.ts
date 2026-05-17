/**
 * Add-to-calendar helpers for booking flows (single VEVENT spanning start → end).
 */

function escapeIcsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n');
}

function toUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const mi = String(dt.getUTCMinutes()).padStart(2, '0');
  const s = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${mi}${s}Z`;
}

export function bookingScheduleWindow(b: {
  scheduledAt: { toDate: () => Date };
  durationHours: number;
}): { start: Date; end: Date } {
  const start = b.scheduledAt.toDate();
  const hrs = Math.max(0.25, b.durationHours);
  const end = new Date(start.getTime() + hrs * 3600 * 1000);
  return { start, end };
}

export function bookingToGoogleCalendarUrl(args: {
  title: string;
  details: string;
  location?: string;
  start: Date;
  end: Date;
}): string {
  const base = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  const d1 = toUtc(args.start).replace(/:/g, '');
  const d2 = toUtc(args.end).replace(/:/g, '');
  const p = new URLSearchParams({
    text: args.title.slice(0, 900),
    details: args.details.slice(0, 4000),
    location: (args.location ?? '').slice(0, 900),
    dates: `${d1}/${d2}`,
  });
  return `${base}&${p.toString()}`;
}

export function bookingToIcsDownload(args: {
  uid: string;
  title: string;
  description: string;
  location?: string;
  start: Date;
  end: Date;
}): { href: string; filename: string } {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'PRODID:-//BayaniHire//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(args.uid)}`,
    `DTSTAMP:${toUtc(new Date())}`,
    `DTSTART:${toUtc(args.start)}`,
    `DTEND:${toUtc(args.end)}`,
    `SUMMARY:${escapeIcsText(args.title)}`,
    `DESCRIPTION:${escapeIcsText(args.description)}`,
  ];
  if (args.location?.trim()) {
    lines.push(`LOCATION:${escapeIcsText(args.location.trim())}`);
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  const body = `${lines.join('\r\n')}\r\n`;
  const blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const filename = `bayani-booking-${args.uid.replace(/[^\w.-]+/g, '-').slice(0, 40)}.ics`;
  return { href, filename };
}

export function downloadIcsHref(href: string, filename: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.rel = 'noopener';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1200);
}
