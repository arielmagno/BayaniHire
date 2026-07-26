/**
 * Job Posting Helpers
 * Utility functions for smart defaults and suggestions in job posting flow
 */

/**
 * Market rate estimates per skill category (PHP daily rates)
 * Based on typical Filipino blue-collar wages 2024-2026
 */
const SKILL_BUDGET_RANGES: Record<string, { min: number; max: number; avg: number }> = {
  // Construction & Trades - Higher rates for specialized work
  Plumbing: { min: 500, max: 1500, avg: 800 },
  Plumber: { min: 500, max: 1500, avg: 800 },
  Electrical: { min: 600, max: 2000, avg: 1000 },
  Electrician: { min: 600, max: 2000, avg: 1000 },
  Carpentry: { min: 500, max: 1200, avg: 700 },
  Carpenter: { min: 500, max: 1200, avg: 700 },
  Masonry: { min: 500, max: 1000, avg: 650 },
  Mason: { min: 500, max: 1000, avg: 650 },
  Welding: { min: 600, max: 1500, avg: 900 },
  Welder: { min: 600, max: 1500, avg: 900 },
  Painting: { min: 400, max: 800, avg: 550 },
  Painter: { min: 400, max: 800, avg: 550 },
  Tiling: { min: 500, max: 1200, avg: 750 },
  Tiler: { min: 500, max: 1200, avg: 750 },
  Roofing: { min: 500, max: 1000, avg: 700 },
  Roofer: { min: 500, max: 1000, avg: 700 },
  HVAC: { min: 800, max: 2500, avg: 1500 },
  'A/C Repair': { min: 500, max: 1500, avg: 800 },
  'A/C Technician': { min: 500, max: 1500, avg: 800 },
  Waterproofing: { min: 600, max: 1500, avg: 900 },
  'Concrete Work': { min: 500, max: 1200, avg: 750 },
  Demolition: { min: 400, max: 800, avg: 550 },
  'Construction Helper': { min: 350, max: 600, avg: 450 },
  'Steel Man': { min: 500, max: 1000, avg: 700 },

  // Home Services - Moderate rates
  'House Cleaning': { min: 300, max: 600, avg: 400 },
  Cleaner: { min: 300, max: 600, avg: 400 },
  'Deep Cleaning': { min: 400, max: 800, avg: 550 },
  'Airbnb Cleaning': { min: 350, max: 700, avg: 500 },
  'Aircon Cleaning': { min: 300, max: 600, avg: 400 },
  'Appliance Repair': { min: 400, max: 1000, avg: 600 },
  'Furniture Assembly': { min: 300, max: 600, avg: 400 },
  'General Maintenance': { min: 400, max: 800, avg: 550 },
  'General Repair': { min: 400, max: 800, avg: 550 },
  Handyman: { min: 400, max: 800, avg: 550 },
  Locksmith: { min: 400, max: 1000, avg: 600 },
  'Pest Control': { min: 500, max: 1500, avg: 800 },

  // Landscaping - Moderate rates
  Gardening: { min: 300, max: 600, avg: 400 },
  Gardener: { min: 300, max: 600, avg: 400 },
  Landscaping: { min: 400, max: 1000, avg: 600 },
  Landscaper: { min: 400, max: 1000, avg: 600 },
  'Lawn Mowing': { min: 250, max: 500, avg: 350 },
  'Tree Trimming': { min: 400, max: 1000, avg: 600 },
  'Pool Maintenance': { min: 400, max: 800, avg: 550 },

  // Transportation - Per day rates
  Driver: { min: 500, max: 1200, avg: 700 },
  Rider: { min: 400, max: 800, avg: 550 },
  'Delivery Driver': { min: 400, max: 900, avg: 600 },
  'Moving Services': { min: 500, max: 1500, avg: 900 },
  Moving: { min: 500, max: 1500, avg: 900 },
  Courier: { min: 350, max: 700, avg: 500 },
  'Truck Driver': { min: 600, max: 1500, avg: 900 },
  Helper: { min: 350, max: 600, avg: 450 },

  // Personal Care - Per session/service
  Hairstylist: { min: 300, max: 800, avg: 500 },
  'Hair Dressing': { min: 300, max: 800, avg: 500 },
  Barber: { min: 200, max: 500, avg: 300 },
  'Makeup Artist': { min: 500, max: 2000, avg: 1000 },
  'Nail Technician': { min: 200, max: 500, avg: 350 },
  'Massage Therapist': { min: 400, max: 1000, avg: 600 },
  'Massage Therapy': { min: 400, max: 1000, avg: 600 },

  // Childcare & Eldercare - Daily rates
  Nanny: { min: 400, max: 800, avg: 550 },
  Babysitter: { min: 300, max: 600, avg: 400 },
  'Baby Sitting': { min: 300, max: 600, avg: 400 },
  Tutor: { min: 300, max: 800, avg: 500 },
  Tutoring: { min: 300, max: 800, avg: 500 },
  'Elderly Care': { min: 500, max: 1000, avg: 700 },
  'Special Needs Care': { min: 600, max: 1200, avg: 800 },

  // Food & Hospitality
  Cook: { min: 400, max: 800, avg: 550 },
  Cooking: { min: 400, max: 800, avg: 550 },
  Chef: { min: 600, max: 1500, avg: 900 },
  Catering: { min: 500, max: 2000, avg: 1000 },
  Waiter: { min: 350, max: 600, avg: 450 },
  Waitress: { min: 350, max: 600, avg: 450 },
  Bartender: { min: 400, max: 800, avg: 550 },
  'Event Staff': { min: 400, max: 800, avg: 550 },

  // Default for unknown skills
  default: { min: 400, max: 800, avg: 550 },
};

/**
 * Get budget suggestion based on selected skills
 * Returns the highest avg among selected skills for better worker attraction
 */
export function getBudgetSuggestion(skills: string[]): {
  min: number;
  max: number;
  avg: number;
  primarySkill: string;
} {
  if (skills.length === 0) {
    return { ...SKILL_BUDGET_RANGES.default, primarySkill: '' };
  }

  // Find the skill with highest average rate (usually the most specialized)
  let bestMatch = { ...SKILL_BUDGET_RANGES.default, primarySkill: skills[0] };

  for (const skill of skills) {
    const range = SKILL_BUDGET_RANGES[skill] || SKILL_BUDGET_RANGES.default;
    if (range.avg > bestMatch.avg) {
      bestMatch = { ...range, primarySkill: skill };
    }
  }

  return bestMatch;
}

/**
 * Format budget suggestion as readable text
 */
export function formatBudgetHint(skills: string[]): string {
  const suggestion = getBudgetSuggestion(skills);
  if (!suggestion.primarySkill) return '';

  return `${suggestion.primarySkill} jobs typically pay ₱${suggestion.min.toLocaleString()}–₱${suggestion.max.toLocaleString()}/day`;
}

/**
 * Get user's current GPS location
 * Returns Promise with coordinates or null if denied/unavailable
 */
export function getCurrentLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        // User denied or error - silently fail
        resolve(null);
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000, // Cache for 5 minutes
      },
    );
  });
}

/**
 * Reverse geocode coordinates to address using Nominatim
 */
export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<{
  address: string;
  city: string;
} | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': 'HireHero/1.0',
      },
    });

    if (!res.ok) return null;

    const data = await res.json();
    const addr = data.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.municipality ||
      addr.village ||
      addr.suburb ||
      addr.state ||
      'Unknown';

    return {
      address: data.display_name || 'Unknown location',
      city,
    };
  } catch {
    return null;
  }
}

/**
 * Generate a conversational job summary
 */
export function generateJobSummary(formData: {
  title: string;
  skillsRequired: string[];
  location: { address: string; city: string };
  budgetMin: number;
  budgetMax: number;
  budgetType: 'hourly' | 'fixed' | 'daily' | 'negotiable';
}): string {
  const skills = formData.skillsRequired.slice(0, 2).join(' & ');
  if (formData.budgetType === 'negotiable') {
    return `Looking for ${skills} to "${formData.title}" in ${formData.location.city} — budget negotiable`;
  }
  const budget =
    formData.budgetType === 'fixed' || formData.budgetMin === formData.budgetMax
      ? `₱${formData.budgetMin.toLocaleString()}`
      : `₱${formData.budgetMin.toLocaleString()}–₱${formData.budgetMax.toLocaleString()}`;

  const payPeriod =
    formData.budgetType === 'hourly' ? '/hr' : formData.budgetType === 'daily' ? '/day' : '';

  return `Looking for ${skills} to "${formData.title}" in ${formData.location.city} for ${budget}${payPeriod}`;
}
