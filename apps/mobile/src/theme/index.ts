/**
 * apps/mobile/src/theme/index.ts
 *
 * Unified Theme — Backward-Compatible Re-Exports
 * Updated for new_design.md: golden yellow #FFC21A, floating black nav,
 * yellow-gradient CTA buttons, 22px card radius, 16px button radius.
 */

export {
  palette,
  semanticColors,
  textStyles,
  layout,
  radius,
  shadows,
  animation,
  iconSize,
  zIndex,
  categoryColors,
  statusConfig,
  gradients,
  type AppRole,
  type SemanticColors,
} from './design-tokens';

export { ThemeProvider, useTheme, useColors, useRole } from './theme-context';

import {
  semanticColors,
  typography as _typography,
  textStyles as _textStyles,
  spacing as _spacing,
  layout as _layout,
  radius as _radius,
  shadows as _shadows,
  statusConfig as _statusConfig,
  gradients as _gradients,
} from './design-tokens';

// ═══════════════════════════════════════════════════════════════════════
// BACKWARD COMPATIBILITY — flat color exports for existing screens
// Resolves to customer-role colors. New code: use useTheme() / useColors().
// ═══════════════════════════════════════════════════════════════════════

export const colors = {
  background: semanticColors.customer.background,
  surface: semanticColors.customer.surface,
  surfaceElevated: semanticColors.customer.surfaceElevated,
  primary: semanticColors.customer.primary,
  accent: semanticColors.customer.accent,
  accentDeep: semanticColors.customer.accentDeep,
  accentBright: semanticColors.customer.accentBright,
  accentSoft: semanticColors.customer.accentSoft,
  accentLight: semanticColors.customer.accentLight,
  accentDark: semanticColors.customer.accentDark,    // #F5A900 — same as accentDeep

  textPrimary: semanticColors.customer.textPrimary,
  textSecondary: semanticColors.customer.textSecondary,
  textTertiary: semanticColors.customer.textTertiary,
  textMuted: semanticColors.customer.textMuted,
  textOnPrimary: semanticColors.customer.textOnPrimary,
  textOnAccent: semanticColors.customer.textOnAccent,

  success: semanticColors.customer.success,
  successLight: semanticColors.customer.successLight,
  error: semanticColors.customer.error,
  errorLight: semanticColors.customer.errorLight,
  errorBorder: semanticColors.customer.errorBorder,
  warning: semanticColors.customer.warning,
  warningLight: semanticColors.customer.warningLight,
  info: semanticColors.customer.info,
  infoLight: semanticColors.customer.infoLight,

  border: semanticColors.customer.border,
  borderLight: semanticColors.customer.borderLight,
  divider: semanticColors.customer.divider,
  inputBg: semanticColors.customer.inputBg,
  inputBorder: semanticColors.customer.inputBorder,
  inputFocus: semanticColors.customer.inputFocus,
  placeholder: semanticColors.customer.placeholder,

  overlay: semanticColors.customer.overlay,
  overlayLight: semanticColors.customer.overlayLight,

  chatUserBubble: semanticColors.customer.chatUserBubble,
  chatAiBubble: semanticColors.customer.chatAiBubble,
  chatUserText: semanticColors.customer.chatUserText,
  chatAiText: semanticColors.customer.chatAiText,

  // Floating nav (new_design.md §10)
  tabBarBg: semanticColors.customer.tabBarBg,
  tabBarBorder: semanticColors.customer.tabBarBorder,
  tabInactive: semanticColors.customer.tabInactive,
  tabActive: semanticColors.customer.tabActive,

  selectionBg: semanticColors.customer.selectionBg,
} as const;

export const spacing = {
  xxs: _spacing[0.5],   // 2
  xs: _spacing[1],      // 4
  sm: _spacing[2],      // 8
  ms: _spacing[3],      // 12
  md: _spacing[4],      // 16
  ml: _spacing[5],      // 20
  lg: _spacing[6],      // 24
  xl: _spacing[8],      // 32
  xxl: _spacing[10],    // 40
  xxxl: _spacing[16],   // 64
} as const;

export const typography = {
  sizes: _typography.fontSize,
  weights: _typography.fontWeight,
  fontSize: _typography.fontSize,
  fontWeight: _typography.fontWeight,
  fontFamily: _typography.fontFamily,
  lineHeight: _typography.lineHeight,
} as const;

export const radii = _radius;

export const TOUCH_TARGET = _layout.touchTarget;
export const CARD_PADDING = _layout.cardPadding;
export const SCREEN_PADDING = _layout.pagePaddingX;
export const TAB_BAR_HEIGHT = _layout.tabBarHeight;
export const LIST_BOTTOM_PADDING = _layout.listBottomPad;

// ─── Semantic Style Objects ─────────────────────────────────────────

export const cardStyle = {
  backgroundColor: colors.surface,
  borderRadius: _radius.card,
  borderWidth: 1,
  borderColor: colors.border,
  padding: _layout.cardPadding,
} as const;

export const cardStyleNoBorder = {
  backgroundColor: colors.surface,
  borderRadius: _radius.card,
  padding: _layout.cardPadding,
} as const;

/**
 * Yellow gradient primary button (new_design.md §11).
 * Note: LinearGradient must be used for actual gradient rendering.
 * For Pressable fallback, use backgroundColor: colors.accent.
 */
export const buttonStyles = {
  primary: {
    backgroundColor: colors.accent,          // yellow fallback
    borderRadius: _radius.button,            // 16px
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 54,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
  },
  // Black primary (new_design.md §11)
  primaryBlack: {
    backgroundColor: colors.primary,
    borderRadius: _radius.button,
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 54,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderRadius: _radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 32,
    minHeight: 50,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
  },
  accent: {
    backgroundColor: colors.accent,
    borderRadius: _radius.button,
    paddingVertical: 16,
    paddingHorizontal: 32,
    minHeight: 54,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
} as const;

export const inputStyle = {
  backgroundColor: colors.inputBg,
  borderWidth: 1,
  borderColor: colors.inputBorder,
  borderRadius: _radius.input,             // 16px
  paddingHorizontal: 14,
  paddingVertical: 14,
  fontSize: _typography.fontSize.md,
  color: colors.textPrimary,
  minHeight: 54,
} as const;

export const errorBoxStyle = {
  backgroundColor: colors.errorLight,
  borderRadius: _radius.md,
  padding: 16,
  marginBottom: 16,
  borderWidth: 1,
  borderColor: colors.errorBorder,
} as const;

export const errorTextStyle = {
  color: colors.error,
  fontSize: _typography.fontSize.sm,
} as const;

export const formCardStyle = {
  backgroundColor: colors.surface,
  borderRadius: _radius.card,
  borderWidth: 1,
  borderColor: colors.border,
  padding: _layout.cardPadding,
} as const;

export const formLabelStyle = {
  fontSize: _typography.fontSize.sm,
  fontWeight: '600' as const,
  color: colors.textPrimary,
  marginBottom: 6,
} as const;

export const selectionHighlightBg = colors.selectionBg;
export const statusColors = _statusConfig;
export const fontFamily = _typography.fontFamily;

// Gradient arrays for LinearGradient
export const yellowGradient = _gradients.yellow;
export const yellowSoftGradient = _gradients.yellowSoft;
export const navGradient = _gradients.navBg;

// ─── Combined Theme Export ──────────────────────────────────────────

export const theme = {
  colors,
  spacing: _spacing,
  radii: _radius,
  typography: _typography,
  fontFamily: _typography.fontFamily,
  shadows: _shadows,
  cardStyle,
  cardStyleNoBorder,
  buttonStyles,
  inputStyle,
  errorBoxStyle,
  errorTextStyle,
  formCardStyle,
  formLabelStyle,
  selectionHighlightBg,
  statusColors: _statusConfig,
  gradients: _gradients,
  TOUCH_TARGET: _layout.touchTarget,
  CARD_PADDING: _layout.cardPadding,
  SCREEN_PADDING: _layout.pagePaddingX,
  TAB_BAR_HEIGHT: _layout.tabBarHeight,
  LIST_BOTTOM_PADDING: _layout.listBottomPad,
} as const;

export type Theme = typeof theme;
export default theme;
