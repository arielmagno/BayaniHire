export type Language = 'en' | 'tl' | 'ceb';

export const translations = {
  en: {
    // Navigation
    "nav.home": "Home",
    "nav.map": "Map",
    "nav.bookings": "Bookings",
    "nav.profile": "Profile",
    
    // Map View
    "map.currentLocation": "Current Location",
    "map.nearby": "Nearby Neighborhood",
    "map.services": "Services",
    "map.equipment": "Equipment",
    "map.viewDetails": "View Details",
    "map.rate": "Rate",
    "map.away": "away",
    "map.items": "items",
    
    // Common Actions & Headers
    "common.search": "Search for services or equipment...",
    "common.filter": "Filter",
    "common.bookNow": "Book Now",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.loading": "Loading...",
    
    // App Header
    "header.greeting": "Hello, Bayani!",
    "header.subtitle": "What do you need help with today?",
  },
  tl: {
    // Navigation
    "nav.home": "Home",
    "nav.map": "Mapa",
    "nav.bookings": "Mga Booking",
    "nav.profile": "Profile",
    
    // Map View
    "map.currentLocation": "Kasalukuyang Lokasyon",
    "map.nearby": "Mga Kalapit na Lugar",
    "map.services": "Mga Serbisyo",
    "map.equipment": "Mga Kagamitan",
    "map.viewDetails": "Tingnan ang Detalye",
    "map.rate": "Presyo",
    "map.away": "layo",
    "map.items": "mga item",
    
    // Common Actions & Headers
    "common.search": "Maghanap ng serbisyo o kagamitan...",
    "common.filter": "I-filter",
    "common.bookNow": "Mag-book Ngayon",
    "common.cancel": "Kanselahin",
    "common.save": "I-save",
    "common.loading": "Naglo-load...",
    
    // App Header
    "header.greeting": "Kamusta, Bayani!",
    "header.subtitle": "Ano ang maitutulong namin sa'yo ngayon?",
  },
  ceb: {
    // Navigation
    "nav.home": "Home",
    "nav.map": "Mapa",
    "nav.bookings": "Mga Booking",
    "nav.profile": "Profile",
    
    // Map View
    "map.currentLocation": "Lokasyon Karon",
    "map.nearby": "Mga Duol nga Lugar",
    "map.services": "Mga Serbisyo",
    "map.equipment": "Mga Gamit",
    "map.viewDetails": "Tan-awa ang Detalye",
    "map.rate": "Presyo",
    "map.away": "layo",
    "map.items": "mga butang",
    
    // Common Actions & Headers
    "common.search": "Pangita ug serbisyo o gamit...",
    "common.filter": "Pagsala",
    "common.bookNow": "Pag-book Karon",
    "common.cancel": "Kanselaha",
    "common.save": "I-save",
    "common.loading": "Gakarga...",
    
    // App Header
    "header.greeting": "Kumusta, Bayani!",
    "header.subtitle": "Unsa ang among matabang nimo karon?",
  }
};

export type TranslationKey = keyof typeof translations['en'];
