import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    textInverse: '#FFFFFF',
    background: '#F8FAFC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E2E8F0',
    border: '#E2E8F0',
    tint: '#0F766E',
    tintSoft: '#CCFBF1',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    success: '#16A34A',
    warning: '#D97706',
  },
  dark: {
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    textInverse: '#0F172A',
    background: '#0B1120',
    backgroundElement: '#151E2E',
    backgroundSelected: '#1E293B',
    border: '#1E293B',
    tint: '#2DD4BF',
    tintSoft: '#134E4A',
    danger: '#F87171',
    dangerSoft: '#450A0A',
    success: '#4ADE80',
    warning: '#FBBF24',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
