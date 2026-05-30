// BayaniHire Design System Tokens v3
// Based on May 2026 Brand Audit specifications

export const colors = {
  // Core Brand Colors (Dagat - Sea)
  dagat: {
    d5: '#EBF9F7',    // Subtle backgrounds, cards
    d10: '#C4EDE9',   // Background tints
    d30: '#6DD4C9',   // Light accents
    d50: '#22BFB0',   // Active states, online indicator hover
    d60: '#12A898',   // Primary brand color, verified badges, active nav
    d70: '#0D8073',   // Darker accents, active hover
    d80: '#08574D',   // Dark background hero sections
    d90: '#042E29',   // Darkest brand color
  },
  
  // Action Colors (Apoy - Fire)
  apoy: {
    a10: '#FFE8DC',   // Urgent job backgrounds
    a30: '#FFAA82',   // Light emphasis
    a50: '#FF5F1F',   // Conversion CTAs (Book Now, Post Job, Pay, Send)
    a60: '#E54D0D',   // CTA Hover states
  },
  
  // Reward & Wallet Colors (Araw - Sun)
  araw: {
    g10: '#FEF4E0',   // Gold background tints
    g50: '#F0A500',   // Credits balance, earnings, promotions
    g60: '#C88600',   // Dark gold hover states
  },
  
  // System Status Colors
  status: {
    pos: '#16A057',     // Success, Job Completed, Payment Received
    posBg: '#E3F6ED',   // Success alerts background
    neg: '#D93025',     // Errors, SOS, Emergencies
    negBg: '#FCECEA',   // Error alerts background
  },
  
  // Neutrals (Warm-tinted)
  neutral: {
    bg: '#F5F2EE',      // Page background (Lupa BG)
    wh: '#FFFFFF',      // Cards & modals background
    i0: '#1A1209',      // Primary text, headings (Ink 0)
    i1: '#36291A',      // Secondary text (Ink 1)
    i2: '#7A6E63',      // Body text, descriptions (Ink 2)
    i3: '#B5AFA8',      // Muted text, placeholders (Ink 3)
    line: '#E2DDD8',    // Borders, dividers (Line)
  },
} as const;

export const typography = {
  fontFamily: {
    brand: ['Bricolage Grotesque', 'sans-serif'], // Headings, titles, prices, rates
    body: ['Figtree', 'sans-serif'],             // Body text, labels, buttons, forms
  },
  
  fontSize: {
    // Hero / Display Titles (clamp(32px, 5vw, 56px))
    'display-lg': ['32px', { lineHeight: '40px', fontWeight: '800' }],
    // Section Headings
    'display-sm': ['24px', { lineHeight: '32px', fontWeight: '700' }],
    // Card Titles / Subsections
    'heading': ['20px', { lineHeight: '28px', fontWeight: '600' }],
    // Subheadings
    'subheading': ['16px', { lineHeight: '24px', fontWeight: '600' }],
    // Body Large
    'body-lg': ['16px', { lineHeight: '24px', fontWeight: '400' }],
    // Body Regular (Base)
    'body': ['14px', { lineHeight: '23px', fontWeight: '400' }],
    // Labels / Tags / Badges / Body Small
    'body-sm': ['12px', { lineHeight: '16px', fontWeight: '700' }],
    // Button Text (Regular)
    'button': ['14px', { lineHeight: '20px', fontWeight: '600' }],
  },
} as const;

export const spacing = {
  micro: '4px',
  tiny: '8px',
  small: '12px',
  base: '16px',
  medium: '24px',
  large: '32px',
  xlarge: '48px',
  xxlarge: '64px',
} as const;

export const borderRadius = {
  small: '8px',
  medium: '12px',
  large: '16px',
  card: '28px',       // Custom card radius v3
  modal: '20px',      // Custom modal radius v3
  pill: '999px',
  circle: '50%',
} as const;

export const shadows = {
  card: '0 12px 40px rgba(8, 87, 77, 0.16), 0 2px 8px rgba(0, 0, 0, 0.08)',
  button: '0 6px 22px rgba(12, 168, 152, 0.4)',
  apoy: '0 6px 20px rgba(255, 95, 31, 0.4)',
  premium: '0 8px 32px rgba(8, 87, 77, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)',
} as const;
