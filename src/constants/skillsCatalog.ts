/** Shared skills catalog for job posts & skill offerings */
export const SKILLS_DATABASE = {
  'Construction & Trades': [
    'Carpentry',
    'Carpenter',
    'Plumbing',
    'Plumber',
    'Electrical',
    'Electrician',
    'Masonry',
    'Mason',
    'Welding',
    'Welder',
    'Roofing',
    'Roofer',
    'Tiling',
    'Tiler',
    'Painting',
    'Painter',
    'Concrete Work',
    'Drywall Installation',
    'HVAC',
    'Scaffolding',
    'Demolition',
    'Steel Man',
    'Waterproofing',
    'Glazier',
    'Construction Helper',
  ],
  'Home Services': [
    'House Cleaning',
    'Cleaner',
    'Deep Cleaning',
    'Airbnb Cleaning',
    'Aircon Cleaning',
    'A/C Repair',
    'A/C Technician',
    'Appliance Repair',
    'Furniture Assembly',
    'General Maintenance',
    'General Repair',
    'Handyman',
    'Locksmith',
    'Pest Control',
    'Window Cleaning',
    'Upholstery Cleaning',
    'Carpet Cleaning',
  ],
  'Landscaping & Outdoor': [
    'Gardening',
    'Gardener',
    'Landscaping',
    'Landscaper',
    'Lawn Mowing',
    'Tree Trimming',
    'Pool Maintenance',
    'Plant Care',
    'Irrigation',
  ],
  'Transportation & Delivery': [
    'Driver',
    'Rider',
    'Delivery Driver',
    'Moving Services',
    'Moving',
    'Courier',
    'Logistics',
    'Motorcycle Driver',
    'Truck Driver',
    'Helper',
  ],
  'Personal Care & Beauty': [
    'Hairstylist',
    'Hair Dressing',
    'Barber',
    'Makeup Artist',
    'Nail Technician',
    'Manicure & Pedicure',
    'Massage Therapist',
    'Massage Therapy',
    'Spa Services',
    'Esthetician',
    'Beautician',
    'Cosmetics',
    'Cosmetologist',
  ],
  'Childcare & Eldercare': [
    'Nanny',
    'Babysitter',
    'Baby Sitting',
    'Tutor',
    'Tutoring',
    'Elderly Care',
    'Special Needs Care',
    'Child Minding',
  ],
  'Food & Hospitality': [
    'Cook',
    'Cooking',
    'Chef',
    'Catering',
    'Waiter/Waitress',
    'Bartender',
    'Event Server',
    'Dishwasher',
    'Kitchen Helper',
  ],
  'Technical & IT': [
    'Computer Repair',
    'Network Setup',
    'CCTV Installation',
    'Smart Home Setup',
    'WiFi Installation',
    'Data Recovery',
    'IT Support',
  ],
  'Event & Entertainment': [
    'Event Planning',
    'Photography',
    'Photographer',
    'Videography',
    'Videographer',
    'DJ',
    'Musician',
    'Party Organizer',
    'Decorator',
    'MC/Host',
  ],
  'Pet Care': [
    'Pet Grooming',
    'Dog Walking',
    'Pet Sitting',
    'Pet Training',
    'Veterinary Assistant',
    'Pet Care',
  ],
  'Other Services': [
    'Security Guard',
    'Warehouse Worker',
    'Packing Helper',
    'Tailor/Seamstress',
    'Tailoring',
    'Sewing',
    'Laundry Services',
    'Laundry',
    'Ironing',
    'Personal Assistant',
    'Errand Runner',
    'Safety Officer',
    'First Aid',
    'TESDA Certified',
    'Licensed',
  ],
} as const;

export const ALL_SKILLS = Array.from(
  new Set(Object.values(SKILLS_DATABASE).flat())
).sort((a, b) => a.localeCompare(b));

export function getSkillSuggestions(searchQuery: string): string[] {
  if (!searchQuery.trim()) return [];
  const query = searchQuery.toLowerCase();
  return ALL_SKILLS.filter((skill) =>
    skill.toLowerCase().includes(query)
  ).sort((a, b) => {
    const aStart = a.toLowerCase().startsWith(query);
    const bStart = b.toLowerCase().startsWith(query);
    if (aStart && !bStart) return -1;
    if (!aStart && bStart) return 1;
    return a.localeCompare(b);
  }).slice(0, 5);
}

export type SkillCategory = keyof typeof SKILLS_DATABASE;

