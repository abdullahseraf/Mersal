import { TextStyle } from 'react-native';

/**
 * Mersal Design System — Typography Tokens
 * Primary App Font: Cairo (Regular, Medium, SemiBold, Bold, ExtraBold)
 * Brand Arabic Font: Almarai (Regular, ExtraBold)
 * Brand Latin Font: Montserrat (ExtraBold)
 */

export const fontFamilies = {
  cairo: {
    regular: 'Cairo_400Regular',
    medium: 'Cairo_500Medium',
    semiBold: 'Cairo_600SemiBold',
    bold: 'Cairo_700Bold',
    extraBold: 'Cairo_800ExtraBold',
  },
  almarai: {
    regular: 'Almarai_400Regular',
    extraBold: 'Almarai_800ExtraBold',
  },
  montserrat: {
    extraBold: 'Montserrat_800ExtraBold',
  },
} as const;

export const typography = {
  // Core Mersal Text Styles (from Figma TextStyles)
  h1: {
    fontFamily: fontFamilies.cairo.extraBold,
    fontSize: 32,
    lineHeight: 40,
  },
  h2: {
    fontFamily: fontFamilies.cairo.bold,
    fontSize: 24,
    lineHeight: 32,
  },
  h3: {
    fontFamily: fontFamilies.cairo.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  body: {
    fontFamily: fontFamilies.cairo.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: fontFamilies.cairo.medium,
    fontSize: 14,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fontFamilies.cairo.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  button: {
    fontFamily: fontFamilies.cairo.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  buttonSmall: {
    fontFamily: fontFamilies.cairo.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  brandArabic: {
    fontFamily: fontFamilies.almarai.extraBold,
    fontSize: 32,
    lineHeight: 40,
  },
  brandLatin: {
    fontFamily: fontFamilies.montserrat.extraBold,
    fontSize: 32,
    lineHeight: 40,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
