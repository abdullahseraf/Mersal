/**
 * Mersal Design System — Color Tokens
 * Extracted directly from Figma "Design System" (node 382:2) & "Mersal · Primitives / Semantic" variables.
 */

export const palette = {
  midnightNavy: '#101828',
  electricLime: '#C6F63B',
  deepBackground: '#0B121F',
  darkSurface: '#1D2939',
  white: '#FFFFFF',
  offWhite: '#F8FAFC',
  light: '#F5F6F7',
  lightBorder: '#EAECF0',
  secondaryText: '#98A2B3',
  secondaryTextOnLight: '#667085',
  success: '#12B76A',
  warning: '#F79009',
  error: '#F04438',
  info: '#2E90FA',
  overlayScrim: 'rgba(11, 18, 31, 0.72)',
} as const;

export const colors = {
  // Backgrounds & Surfaces
  background: {
    canvas: palette.deepBackground,
    base: palette.midnightNavy,
    surface: palette.darkSurface,
    light: palette.offWhite,
    lightAlt: palette.light,
  },

  // Text
  text: {
    primary: palette.white,
    secondary: palette.secondaryText,
    onAction: palette.midnightNavy,
    onLight: palette.midnightNavy,
    secondaryOnLight: palette.secondaryTextOnLight,
    disabled: palette.secondaryTextOnLight,
  },

  // Actions
  action: {
    primary: palette.electricLime,
    secondary: palette.darkSurface,
    disabled: palette.darkSurface,
  },

  // Borders
  border: {
    default: palette.secondaryTextOnLight,
    subtle: palette.darkSurface,
    focus: palette.electricLime,
    light: palette.lightBorder,
  },

  // Semantic Status
  status: {
    success: palette.success,
    warning: palette.warning,
    error: palette.error,
    info: palette.info,
  },

  // Overlays
  overlay: {
    scrim: palette.overlayScrim,
  },

  // Gradients (Mersal/Card/Primary Gradient)
  gradients: {
    primaryCard: [palette.darkSurface, palette.midnightNavy] as const,
  },
} as const;

export type Colors = typeof colors;
