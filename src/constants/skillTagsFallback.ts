/** Default skill chip list when `appMetadata/skillTags` is missing (client + seed script safe). */
export const FALLBACK_SKILL_TAGS: readonly string[] = [
  // 🏗️ Construction & Trades
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Welder',
  'Painter',
  'Roofing',
  'Tile Setter',
  'Drywall Installer',
  'Steel Man',
  'Waterproofing',
  'Glazier',
  'Construction Helper',
  'Septic & Plumbing',
  'Landscaper',
  'Swimming Pool Service',

  // 🔧 Technical Services
  'A/C Repair',
  'Appliance Repair',
  'Refrigeration Technician',
  'Auto Mechanic',
  'IT Support / Computer Tech',
  'CCTV Installation',
  'Solar Panel Installation',
  'Generator Repair',
  'Signage & Tarpaulin',

  // 🏠 Home Services
  'Cleaner',
  'Pest Control',
  'Nanny / Housekeeper',
  'Cook',
  'Laundry Service',
  'Janitorial / Office',

  // 🚗 Transportation & Logistics
  'Driver / Rider',
  'Household Driver',
  'Delivery & Logistics',
  'Moving & Relocation',

  // 💅 Beauty & Wellness
  'Barber / Haircut',
  'Manicurist / Spa',
  'Massage Therapist',
  'Makeup Artist',
  'Hairdresser',

  // 👶 Care Services
  'Pet Care',
  'Elderly Care',
  'Physical Therapy',

  // 📚 Education & Tutoring
  'Tutor',
  'English Teacher',
  'Music Lessons',
  'Arts & Crafts Instructor',
  'Driving Instructor',
  'Fitness Trainer',

  // ⚖️ Professional Services
  'Lawyer',
  'Accountant / Bookkeeper',
  'Architect',
  'Civil Engineer',
  'Surveyor',
  'Notary Public',
  'Tax Preparer',
  'Insurance Agent',
  'Real Estate Broker',
  'HR & Recruitment',

  // 💻 Creative & Digital
  'Photographer / Videographer',
  'Graphic Designer',
  'Videographer / Video Editor',
  'Social Media Manager',
  'Web Developer',
  'Data Encoder / Virtual Assistant',
  'Content Creator',
  'Translator / Interpreter',

  // 🎉 Events & Entertainment
  'Event Planner',
  'Caterer',
  'Sound System & DJ',
  'Emcee / Host',
  'Florist',

  // 🪡 Craft & Specialty
  'Seamstress / Tailor',
  'Shoe Repair',
  'Watchmaker',
  'Jeweler',
  'Security Guard',
] as const;
