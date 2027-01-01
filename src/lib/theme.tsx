import React, { createContext, useContext } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { Language } from './types';

export type AppearancePref = 'system' | 'light' | 'dark';

export interface Palette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceElevated: string;
  fill: string;
  separator: string;
  separatorOpaque: string;

  label: string;
  labelSecondary: string;
  labelTertiary: string;

  blue: string;
  blueBg: string;
  red: string;
  redBg: string;
  green: string;
  greenBg: string;
  orange: string;
  orangeBg: string;

  glassBg: string;
  glassBorder: string;
}

export const LIGHT_PALETTE: Palette = {
  mode: 'light',
  bg: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  fill: '#E5E5EA',
  separator: 'rgba(60, 60, 67, 0.16)',
  separatorOpaque: '#C6C6C8',

  label: '#000000',
  labelSecondary: '#54545A',
  labelTertiary: '#76767D',

  blue: '#007AFF',
  blueBg: '#EBF4FF',
  red: '#D70015',
  redBg: '#FFEBEA',
  green: '#1B873F',
  greenBg: '#EAF7EE',
  orange: '#B25000',
  orangeBg: '#FFF4E5',

  glassBg: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(0, 0, 0, 0.08)',
};

export const DARK_PALETTE: Palette = {
  mode: 'dark',
  bg: '#000000',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  fill: '#2C2C2E',
  separator: 'rgba(235, 235, 245, 0.16)',
  separatorOpaque: '#38383A',

  label: '#FFFFFF',
  labelSecondary: '#AEAEB2',
  labelTertiary: '#8E8E93',

  blue: '#0A84FF',
  blueBg: 'rgba(10, 132, 255, 0.18)',
  red: '#FF453A',
  redBg: 'rgba(255, 69, 58, 0.18)',
  green: '#30D158',
  greenBg: 'rgba(48, 209, 88, 0.18)',
  orange: '#FF9F0A',
  orangeBg: 'rgba(255, 159, 10, 0.18)',

  glassBg: 'rgba(28, 28, 30, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
};

// Apple HIG type scale (pt)
export const TYPE = {
  largeTitle: { fontSize: 34, fontWeight: '700' as const, letterSpacing: -0.6 },
  title1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  title2: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.4 },
  headline: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 17, fontWeight: '400' as const, letterSpacing: -0.1 },
  callout: { fontSize: 16, fontWeight: '400' as const, letterSpacing: -0.1 },
  subheadline: { fontSize: 15, fontWeight: '400' as const, letterSpacing: 0 },
  footnote: { fontSize: 13, fontWeight: '400' as const, letterSpacing: 0 },
  caption: { fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.1 },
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
  group: 16,
  button: 14,
  pill: 999,
};

export const MOTION = {
  pressScale: 0.96,
  pressMs: 140,
  useNativeDriver: Platform.OS !== 'web',
};

export function lineHeightFor(base: number, language: Language): number {
  return language === 'hi' ? Math.round(base * 1.4) : Math.round(base * 1.28);
}

const ThemeContext = createContext<{
  palette: Palette;
  preference: AppearancePref;
  setPreference: (p: AppearancePref) => void;
}>({
  palette: LIGHT_PALETTE,
  preference: 'system',
  setPreference: () => {},
});

export const ThemeProvider = ThemeContext.Provider;

export function usePalette(): Palette {
  return useContext(ThemeContext).palette;
}

export function useThemePref() {
  return useContext(ThemeContext);
}

export function resolvePalette(pref: AppearancePref, systemScheme: ReturnType<typeof useColorScheme>): Palette {
  if (pref === 'dark') return DARK_PALETTE;
  if (pref === 'light') return LIGHT_PALETTE;
  return systemScheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
