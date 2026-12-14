import { ViewStyle } from 'react-native';

/**
 * Mersal Design System — Spacing, Radius, Size & Shadow Tokens
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const sizes = {
  touchMin: 44,
  buttonHeight: 52,
  iconSm: 16,
  iconMd: 24,
  iconLg: 32,
  bottomNavHeight: 72,
  screenPaddingHorizontal: 24,
} as const;

export const shadows: Record<'card' | 'overlay', ViewStyle> = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 6,
  },
  overlay: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.36,
    shadowRadius: 32,
    elevation: 14,
  },
};
