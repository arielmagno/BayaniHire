/**
 * Utility Functions for HireHero
 *
 * Shared utilities used across v1 and v2 UI components
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with proper precedence
 * Combines clsx for conditional classes + tailwind-merge for deduplication
 *
 * @example
 * cn('px-4 py-2', isActive && 'bg-blue-500', 'px-6') // => 'py-2 bg-blue-500 px-6'
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as Philippine Peso currency
 *
 * @param amount - The amount to format
 * @param period - Optional period suffix ('hr', 'day', 'project')
 * @returns Formatted currency string (e.g., "₱2,500", "₱150/hr")
 *
 * @example
 * formatPHP(2500) // => "₱2,500"
 * formatPHP(150, 'hr') // => "₱150/hr"
 * formatPHP(5000, 'project') // => "₱5,000/project"
 */
export function formatPHP(amount: number, period?: 'hr' | 'day' | 'project'): string {
  const formatted = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(amount);

  return period ? `${formatted}/${period}` : formatted;
}

/**
 * Format a JobPosting budget into a readable rate string
 *
 * @param budget - Budget object with min/max amounts and rate type
 * @returns Formatted budget string (e.g., "₱500–₱800/hr", "₱5,000 fixed")
 *
 * @example
 * formatJobBudget({ min: 500, max: 800, currency: 'PHP', type: 'hourly' }) // => "₱500–₱800/hr"
 */
export function formatJobBudget(budget?: {
  min: number;
  max: number;
  type: 'hourly' | 'fixed' | 'daily' | 'negotiable';
}): string {
  if (!budget || budget.type === 'negotiable' || (budget.min <= 0 && budget.max <= 0)) {
    return 'Rate negotiable';
  }
  const range =
    budget.min === budget.max || budget.max === 0
      ? formatPHP(budget.min)
      : `${formatPHP(budget.min)}–${formatPHP(budget.max)}`;
  const suffix = budget.type === 'hourly' ? '/hr' : budget.type === 'daily' ? '/day' : ' fixed';
  return `${range}${suffix}`;
}

/**
 * Format time to 12-hour format with AM/PM
 *
 * @param time24 - Time in 24-hour format (e.g., "14:30", "09:00")
 * @returns Time in 12-hour format with AM/PM (e.g., "2:30 PM", "9:00 AM")
 *
 * @example
 * format12Hour("14:30") // => "2:30 PM"
 * format12Hour("09:00") // => "9:00 AM"
 * format12Hour("00:00") // => "12:00 AM"
 */
export function format12Hour(time24: string): string {
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Format Date object to 12-hour time with AM/PM
 *
 * @param date - Date object
 * @returns Time in 12-hour format with AM/PM
 *
 * @example
 * formatDateTime(new Date()) // => "2:30 PM"
 */
export function formatDateTime(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Format relative time (e.g., "2 hours ago", "Just now")
 *
 * @param date - Date to compare
 * @returns Relative time string
 *
 * @example
 * formatRelativeTime(new Date(Date.now() - 3600000)) // => "1 hour ago"
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;

  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: now.getFullYear() !== new Date(date).getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Human-readable timestamp for a chat message bubble.
 * Today → "3:07 PM"; yesterday → "Yesterday 3:07 PM";
 * this year → "May 29, 3:07 PM"; older → "May 29, 2025, 3:07 PM".
 * Accepts a Date, ISO string, or epoch millis; invalid input → ''.
 */
export function formatChatTimestamp(input: Date | string | number): string {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';

  const now = new Date();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(d, now)) return time;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return `Yesterday ${time}`;

  const datePart = d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
  return `${datePart}, ${time}`;
}

/**
 * Calculate Haversine distance between two lat/lng coordinates
 *
 * @param lat1 - Latitude of first point
 * @param lng1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lng2 - Longitude of second point
 * @returns Distance in kilometers
 *
 * @example
 * distanceKm(14.5995, 120.9842, 14.6091, 121.0223) // => ~4.2 km (Manila to Makati)
 */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Generate initials from a name
 *
 * @param name - Full name
 * @returns Two-letter initials (e.g., "Juan Dela Cruz" => "JD")
 *
 * @example
 * getInitials("Juan Dela Cruz") // => "JD"
 * getInitials("Maria") // => "M"
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Generate a random accent color for avatars
 * Uses brand-compatible colors from the design system
 *
 * @returns Hex color string
 */
export function getRandomAccentColor(): string {
  const colors = [
    '#12A898', // d60 - teal
    '#22BFB0', // d50 - lighter teal
    '#FF5F1F', // a50 - orange
    '#F0A500', // g50 - gold
    '#16A057', // pos - green
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Clamp a number between min and max values
 *
 * @param value - The value to clamp
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Debounce a function call
 *
 * @param fn - Function to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Check if a value is a valid Philippine mobile number
 *
 * @param phone - Phone number string
 * @returns True if valid PH mobile number
 */
export function isValidPHMobile(phone: string): boolean {
  // Remove spaces, dashes, and parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check formats: +639xxxxxxxxx, 639xxxxxxxxx, 09xxxxxxxxx
  return /^(\+?63|0)9\d{9}$/.test(cleaned);
}

/**
 * Format Philippine mobile number
 *
 * @param phone - Phone number string
 * @returns Formatted phone number (e.g., "+63 917 123 4567")
 */
export function formatPHMobile(phone: string): string {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  if (/^09\d{9}$/.test(cleaned)) {
    // Convert 09xx to +639xx
    return `+63 ${cleaned.slice(1, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
  }

  if (/^\+?639\d{9}$/.test(cleaned)) {
    const num = cleaned.replace(/^\+/, '');
    return `+${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5, 8)} ${num.slice(8)}`;
  }

  return phone;
}
