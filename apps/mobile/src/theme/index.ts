/**
 * apps/mobile/src/theme/index.ts
 *
 * Ustad G Design System — Core Tokens
 *
 * Apple-style, premium, minimal design.
 * Based on AGENTS.md Section 15 + reference mockups.
 *
 * Palette:
 *   Background: warm cream #F8F4EA
 *   Surface: white #FFFFFF
 *   Accent: parrot-yellow #F6C400
 *   Text: near-black #111111
 *   CTA: black #0B0B0B
 */

// ─── Colors ──────────────────────────────────────────────────────────

export const colors = {
  // Core
  background: '#F8F4EA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFCF4',
  primary: '#0B0B0B',
  accent: '#F6C400',
  accentLight: '#FFF8E0',
  accentDark: '#D4A800',

  // Text
  textPrimary: '#111111',
  textSecondary: '#6B6B6B',
  textTertiary: '#9B9B9B',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#111111',

  // Status
  success: '#22C55E',
  successLight: '#F0FDF4',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  info: '#3B82F6',
  infoLight: '#EFF6FF',

  // Borders & surfaces
  border: '#E8E1D2',
  borderLight: '#F0EBE0',
  divider: '#EDE8DD',
  inputBg: '#F5F1E8',
  inputBorder: '#E0DAC8',
  inputFocus: '#0B0B0B',
  placeholder: '#A8A090',

  // Overlay
  overlay: 'rgba(17, 17, 17, 0.5)',

  // Tab bar
  tabInactive: '#A8A090',
  tabActive: '#F6C400',
} as const;

// ─── Spacing (8-pt grid) ────────────────────────────────────────────

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

// ─── Border Radius ──────────────────────────────────────────────────

export const radii = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
  full: 9999,
} as const;

// ─── Typography ─────────────────────────────────────────────────────

export const typography = {
  sizes: {
    xxs: 10,
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 34,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },
} as const;

// ─── Shadows ────────────────────────────────────────────────────────

export const shadows = {
  sm: {
    shadowColor: '#8B7E6A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#8B7E6A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#8B7E6A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
} as const;

// ─── Constants ──────────────────────────────────────────────────────

/** Minimum touch target size (WCAG / Apple HIG: 44px+) */
export const TOUCH_TARGET = 48;

/** Standard card padding */
export const CARD_PADDING = spacing.lg;

/** Standard screen horizontal padding */
export const SCREEN_PADDING = spacing.lg;

// ─── Export ─────────────────────────────────────────────────────────

export const theme = {
  colors,
  spacing,
  radii,
  typography,
  shadows,
  TOUCH_TARGET,
  CARD_PADDING,
  SCREEN_PADDING,
} as const;

export type Theme = typeof theme;
export default theme;
