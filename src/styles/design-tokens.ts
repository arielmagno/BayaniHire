// BayaniHire Design System Tokens
// Generated from Milestone 0 specifications

export const colors = {
  // Primary Colors
  primary: {
    DEFAULT: '#16A696',
    dark: '#0E7A6F',
    light: '#4DC2B5',
  },
  
  // Secondary Colors
  secondary: {
    DEFAULT: '#FDB913',
    dark: '#E5A611',
  },
  
  // Accent & Status
  accent: '#FF6B6B',
  success: '#51CF66',
  warning: '#FFA94D',
  error: '#FF6B6B',
  
  // Neutrals
  background: '#F8F9FA',
  surface: '#FFFFFF',
  border: '#E9ECEF',
  
  text: {
    primary: '#212529',
    secondary: '#6C757D',
    tertiary: '#ADB5BD',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', 'sans-serif'],
  },
  
  fontSize: {
    // H1 - Display Large
    'display-lg': ['32px', { lineHeight: '40px', fontWeight: '700' }],
    // H2 - Display Small
    'display-sm': ['24px', { lineHeight: '32px', fontWeight: '700' }],
    // H3 - Heading
    'heading': ['20px', { lineHeight: '28px', fontWeight: '600' }],
    // Body Large
    'body-lg': ['16px', { lineHeight: '24px', fontWeight: '400' }],
    // Body Regular
    'body': ['14px', { lineHeight: '20px', fontWeight: '400' }],
    // Body Small
    'body-sm': ['12px', { lineHeight: '16px', fontWeight: '400' }],
    // Button Large
    'button-lg': ['16px', { lineHeight: '24px', fontWeight: '600' }],
    // Button Regular
    'button': ['14px', { lineHeight: '20px', fontWeight: '600' }],
    // Label
    'label': ['12px', { lineHeight: '16px', fontWeight: '500', letterSpacing: '0.5px' }],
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
  xlarge: '20px',
  pill: '999px',
  circle: '50%',
} as const;

export const shadows = {
  low: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  medium: '0px 4px 16px rgba(0, 0, 0, 0.12)',
  high: '0px 8px 24px rgba(0, 0, 0, 0.16)',
} as const;
