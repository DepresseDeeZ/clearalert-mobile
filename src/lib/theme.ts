import { Language } from './types';

// Calm Daylight tokens from DESIGN.md
export const COLORS = {
  canvas: '#F7F6F2',
  surface: '#FFFFFF',
  surfaceMuted: '#EEECE5',
  divider: '#E2E0D7',
  borderStrong: '#CBC8BD',

  ink: '#141619',
  inkSecondary: '#4E545E',
  inkMuted: '#6E7480',

  safe: '#0F6E56',
  safeBg: '#EBF5F1',

  caution: '#9A4D09',
  cautionBg: '#FCF4E6',

  danger: '#B3261E',
  dangerBg: '#FCEEEE',

  official: '#1A4DB5',
  officialBg: '#EEF3FC',
};

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  sheet: 20,
  button: 14,
  pill: 999,
};

export function lineHeightFor(base: number, language: Language): number {
  return language === 'hi' ? Math.round(base * 1.38) : Math.round(base * 1.28);
}

export const MOTION = {
  pressScale: 0.96,
  pressMs: 150,
};
