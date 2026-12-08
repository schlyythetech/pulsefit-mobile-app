export interface ThemeColors {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceCard: string;
  surfaceHover: string;
  border: string;
  borderLight: string;
  borderAccent: string;
  primary: string;
  primaryDark: string;
  primaryGlow: string;
  primaryLightGlow: string;
  secondary: string;
  cyan: string;
  orange: string;
  purple: string;
  rose: string;
  blue: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textDark: string;
  textAccent: string;
  textOnPrimary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  isDark: boolean;
}

export const DarkColors: ThemeColors = {
  // Backgrounds
  background: '#0B0B0E',
  backgroundSecondary: '#111117',
  surface: '#15151E',
  surfaceElevated: '#1D1D2B',
  surfaceCard: '#181822',
  surfaceHover: '#232332',

  // Borders
  border: '#262638',
  borderLight: '#32324A',
  borderAccent: '#CCFF00',

  // Brand Accents
  primary: '#CCFF00', // Electric neon lime
  primaryDark: '#A3CC00',
  primaryGlow: 'rgba(204, 255, 0, 0.15)',
  primaryLightGlow: 'rgba(204, 255, 0, 0.08)',

  // Auxiliary Accents
  secondary: '#10B981', // Emerald
  cyan: '#06B6D4',
  orange: '#F97316',
  purple: '#A855F7',
  rose: '#F43F5E',
  blue: '#3B82F6',

  // Text
  text: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDark: '#0B0B0E',
  textAccent: '#CCFF00',
  textOnPrimary: '#0B0B0E',

  // Status
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  isDark: true,
};

export const LightColors: ThemeColors = {
  // Backgrounds
  background: '#F8FAFC',
  backgroundSecondary: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  surfaceCard: '#FFFFFF',
  surfaceHover: '#E2E8F0',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderAccent: '#84CC16',

  // Brand Accents
  primary: '#84CC16', // Vibrant energetic lime for light background
  primaryDark: '#65A30D',
  primaryGlow: 'rgba(132, 204, 22, 0.18)',
  primaryLightGlow: 'rgba(132, 204, 22, 0.08)',

  // Auxiliary Accents
  secondary: '#16A34A',
  cyan: '#0284C7',
  orange: '#EA580C',
  purple: '#9333EA',
  rose: '#E11D48',
  blue: '#2563EB',

  // Text
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textDark: '#0F172A',
  textAccent: '#65A30D',
  textOnPrimary: '#FFFFFF',

  // Status
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  info: '#2563EB',
  isDark: false,
};

// Default backwards compatibility export
export const Colors = DarkColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
};

export const BorderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
};

export const Typography = {
  sizes: {
    hero: 34,
    title1: 28,
    title2: 22,
    title3: 18,
    body: 16,
    subhead: 14,
    caption: 12,
    tiny: 10,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
  },
};
