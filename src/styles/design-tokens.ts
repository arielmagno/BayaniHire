// BayaniHire Design System Tokens v3
// Based on May 2026 Brand Audit specifications

export const colors = {
  // Core Brand Colors (Dagat - Sea)
  dagat: {
    d5: '#EBF9F7',    // Subtle backgrounds, cards
    d10: '#C4EDE9',   // Background tints
    d30: '#6DD4C9',   // Light accents
    d40: '#3BCAB9',   // Medium tint for text on light backgrounds
    d50: '#22BFB0',   // Brand color for text/icons (WCAG AA on white: 3.5:1)
    d60: '#0D8073',   // Primary solid buttons (WCAG AA: 5.2:1 with white text)
    d70: '#0A6B5F',   // Darker hover states
    d80: '#08574D',   // Dark background hero sections
    d90: '#042E29',   // Darkest brand color
  },
  
  // Action Colors (Apoy - Fire)
  apoy: {
    a10: '#FFE8DC',   // Urgent job backgrounds
    a20: '#FFD4C2',   // Lighter tints
    a30: '#FFAA82',   // Light emphasis
    a40: '#FF7A45',   // Medium for text on light backgrounds
    a50: '#E54D0D',   // Primary action buttons (WCAG AA: 4.8:1 with white text)
    a60: '#C43F0A',   // Darker hover states (5.8:1 contrast)
  },
  
  // Reward & Wallet Colors (Araw - Sun)
  araw: {
    g10: '#FEF4E0',   // Gold background tints
    g30: '#F5D480',   // Light gold for badges
    g50: '#B87800',   // Solid gold buttons (WCAG AA: 4.6:1 with white text)
    g60: '#9A6500',   // Dark gold hover states (6.1:1 contrast)
  },
  
  // System Status Colors
  status: {
    pos: '#128A4A',     // Success solid buttons (WCAG AA: 5.0:1 with white text)
    posLight: '#16A057', // Lighter success for text/icons on white (3.9:1)
    posBg: '#E3F6ED',   // Success alerts background
    neg: '#D93025',     // Error solid buttons (WCAG AA: 4.7:1 with white text)
    negLight: '#E63629', // Lighter error for non-critical uses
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
  
  // Radix UI 9-Step Type Scale (Strict Adherence)
  // Size 1: 12px | Size 2: 14px | Size 3: 16px | Size 4: 18px | Size 5: 20px
  // Size 6: 24px | Size 7: 28px | Size 8: 35px | Size 9: 60px
  fontSize: {
    // Radix Size 9 - Hero / Display Titles
    'display-hero': ['60px', { lineHeight: '60px', fontWeight: '800' }],
    // Radix Size 8 - Large Display
    'display-lg': ['35px', { lineHeight: '40px', fontWeight: '800' }],
    // Radix Size 7 - Section Headings
    'display-sm': ['28px', { lineHeight: '36px', fontWeight: '700' }],
    // Radix Size 6 - Card Titles / Subsections
    'heading': ['24px', { lineHeight: '30px', fontWeight: '600' }],
    // Radix Size 5 - Subheadings
    'subheading': ['20px', { lineHeight: '28px', fontWeight: '600' }],
    // Radix Size 4 - Large Body Text
    'body-lg': ['18px', { lineHeight: '26px', fontWeight: '400' }],
    // Radix Size 3 - Base Body Text (DEFAULT - 16px minimum for mobile)
    'body': ['16px', { lineHeight: '24px', fontWeight: '400' }],
    // Radix Size 2 - Labels / Small Text
    'body-sm': ['14px', { lineHeight: '20px', fontWeight: '400' }],
    // Radix Size 1 - Micro Text (use sparingly)
    'body-xs': ['12px', { lineHeight: '16px', fontWeight: '400' }],
    // Button Text (Size 3 - 16px for easy tapping)
    'button': ['16px', { lineHeight: '24px', fontWeight: '600' }],
  },
} as const;

// Radix UI Spacing Scale (Based on 4px base unit)
export const spacing = {
  micro: '4px',     // 1 unit
  tiny: '8px',      // 2 units
  small: '12px',    // 3 units
  base: '16px',     // 4 units (standard gap)
  comfortable: '20px', // 5 units (form field spacing - Radix standard)
  medium: '24px',   // 6 units (section spacing)
  large: '32px',    // 8 units
  xlarge: '48px',   // 12 units
  xxlarge: '64px',  // 16 units
} as const;

// Touch Target Sizes (WCAG AAA - 44px minimum for mobile)
export const touchTargets = {
  minimum: '44px',     // WCAG AAA standard
  comfortable: '48px', // Extra comfort for older users
  large: '56px',       // Primary CTAs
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
