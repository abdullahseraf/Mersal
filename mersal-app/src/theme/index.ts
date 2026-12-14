import { DarkTheme, Theme } from '@react-navigation/native';
import { colors } from './colors';
import { fontFamilies, typography } from './typography';
import { radius, shadows, sizes, spacing } from './spacing';

export { colors, palette } from './colors';
export { fontFamilies, typography } from './typography';
export type { TypographyVariant } from './typography';
export { radius, shadows, sizes, spacing } from './spacing';

export const theme = {
  colors,
  typography,
  fontFamilies,
  spacing,
  radius,
  sizes,
  shadows,
} as const;

export const navigationTheme: Theme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: colors.action.primary,
    background: colors.background.canvas,
    card: colors.background.base,
    text: colors.text.primary,
    border: colors.border.subtle,
    notification: colors.status.info,
  },
};
