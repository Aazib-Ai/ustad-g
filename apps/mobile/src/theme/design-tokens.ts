/**
 * apps/mobile/src/theme/design-tokens.ts
 *
 * LAYER 1 — Raw Design Tokens (new_design.md compliant)
 *
 * Brand identity (new_design.md §5):
 *   Background : warm cream   #FBF7EF
 *   Surface    : white        #FFFFFF
 *   Yellow     : golden warm  #FFC21A   (NOT parrot/lime)
 *   CTA/text   : near-black   #0B0B0B
 *   Nav        : floating dark pill  #141414
 */

import { Platform } from 'react-native';

// ═══════════════════════════════════════════════════════════════════════
// 1. PALETTE — raw color scales (new_design.md §5)
// ═══════════════════════════════════════════════════════════════════════

export const palette = {
  // ── Black / charcoal scale ──
  black: {
    DEFAULT: '#0B0B0B',
    900: '#111111',
    800: '#171717',
    700: '#2D2D2D',
    600: '#404040',
    500: '#555555',
    navBg: '#141414',      // floating nav background
    charcoal: '#1C1C1C',
  },

  // ── Cream / warm neutral scale ──
  cream: {
    DEFAULT: '#FBF7EF',    // main app background
    50: '#FFFDF8',
    100: '#FFF9F2',
    200: '#F7F1E7',        // cream-2
    300: '#EFE5D4',        // border color
    400: '#E8DDD0',
    500: '#D4C8B8',
    600: '#9B9B9B',        // text muted
    700: '#888888',
    800: '#626262',        // text secondary
    900: '#A89080',
  },

  // ── Golden yellow scale (new_design.md §5) ──
  yellow: {
    DEFAULT: '#FFC21A',    // primary yellow
    deep: '#F5A900',       // dark gradient stop
    bright: '#FFD95A',     // light gradient stop
    soft: '#FFE9A8',       // soft yellow highlight
    pale: '#FFF6DA',       // pale yellow bg tint
    glow: 'rgba(255, 194, 26, 0.65)', // nav active glow
    topGlow: 'rgba(255, 194, 26, 0.22)', // screen top gradient
  },

  // ── White ──
  white: '#FFFFFF',

  // ── Status: success ──
  green: {
    DEFAULT: '#25C46B',
    light: '#E9F9EF',
    dark: '#1E9F55',
  },

  // ── Status: error ──
  red: {
    DEFAULT: '#FF4D4F',
    light: '#FFECEC',
    dark: '#DC2626',
    border: '#FCA5A5',
  },

  // ── Status: warning ──
  amber: {
    DEFAULT: '#FFB020',
    light: '#FFF2D6',
    text: '#B66E00',
  },

  // ── Transparent ──
  transparent: 'transparent',
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 2. SEMANTIC COLORS — role-based (new_design.md §5)
// ═══════════════════════════════════════════════════════════════════════

export type AppRole = 'customer' | 'provider';

const baseColors = {
  // Backgrounds
  background: palette.cream.DEFAULT,        // #FBF7EF
  surface: palette.white,                   // #FFFFFF
  surfaceElevated: palette.cream[50],       // #FFFDF8

  // Text (new_design.md §6)
  textPrimary: palette.black[900],          // #111111
  textSecondary: palette.cream[800],        // #626262
  textTertiary: palette.cream[600],         // #9B9B9B
  textMuted: palette.cream[600],            // #9B9B9B
  textOnPrimary: palette.white,
  textOnAccent: palette.black.DEFAULT,      // black text on yellow

  // Borders
  border: palette.cream[300],               // #EFE5D4
  borderLight: palette.cream[400],
  divider: palette.cream[300],

  // Input (new_design.md §12)
  inputBg: palette.white,
  inputBorder: palette.cream[300],
  inputFocus: palette.yellow.DEFAULT,
  placeholder: palette.cream[600],

  // Status
  success: palette.green.DEFAULT,
  successLight: palette.green.light,
  error: palette.red.DEFAULT,
  errorLight: palette.red.light,
  errorBorder: palette.red.border,
  warning: palette.amber.DEFAULT,
  warningLight: palette.amber.light,
  info: palette.black[900],
  infoLight: palette.cream[50],

  // Overlay
  overlay: 'rgba(11, 11, 11, 0.5)',
  overlayLight: 'rgba(11, 11, 11, 0.25)',

  // Tab bar (floating black pill — new_design.md §10)
  tabBarBg: palette.black.navBg,            // #141414
  tabBarBorder: 'rgba(255, 255, 255, 0.08)',
  tabInactive: '#EDEDED',
  tabActive: palette.yellow.DEFAULT,
};

export const semanticColors = {
  customer: {
    ...baseColors,
    primary: palette.black.DEFAULT,
    accent: palette.yellow.DEFAULT,
    accentDeep: palette.yellow.deep,
    accentBright: palette.yellow.bright,
    accentSoft: palette.yellow.soft,
    accentLight: palette.yellow.pale,
    accentDark: palette.yellow.deep,
    // Chat
    chatUserBubble: palette.yellow.soft,
    chatAiBubble: palette.white,
    chatUserText: palette.black.DEFAULT,
    chatAiText: palette.black[900],
    // Selection
    selectionBg: palette.yellow.pale,
  },
  provider: {
    ...baseColors,
    primary: palette.black.DEFAULT,
    accent: palette.yellow.DEFAULT,
    accentDeep: palette.yellow.deep,
    accentBright: palette.yellow.bright,
    accentSoft: palette.yellow.soft,
    accentLight: palette.yellow.pale,
    accentDark: palette.yellow.deep,
    chatUserBubble: palette.yellow.soft,
    chatAiBubble: palette.white,
    chatUserText: palette.black.DEFAULT,
    chatAiText: palette.black[900],
    selectionBg: palette.yellow.pale,
  },
} as const;

export type SemanticColors = typeof semanticColors.customer;

// ═══════════════════════════════════════════════════════════════════════
// 3. TYPOGRAPHY (new_design.md §6 — Plus Jakarta Sans → Inter fallback)
// ═══════════════════════════════════════════════════════════════════════

export const typography = {
  fontFamily: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    extraBold: 'Inter_800ExtraBold',
    system: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
  },

  fontSize: {
    xxs: 10,   // caption/badge
    xs: 12,    // small meta
    sm: 13,    // body small
    md: 15,    // body
    lg: 16,    // card title
    xl: 20,    // section title
    xxl: 24,   // screen title
    hero: 30,  // welcome hero
    display: 34, // large display
  },

  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },

  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.7,
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 4. TEXT STYLES — pre-composed presets
// ═══════════════════════════════════════════════════════════════════════

export const textStyles = {
  display: { fontSize: typography.fontSize.display, fontWeight: typography.fontWeight.extraBold },
  hero: { fontSize: typography.fontSize.hero, fontWeight: typography.fontWeight.extraBold },
  headline: { fontSize: typography.fontSize.xxl, fontWeight: typography.fontWeight.extraBold },
  title: { fontSize: typography.fontSize.xl, fontWeight: typography.fontWeight.bold },
  subtitle: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold },
  body: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.medium },
  bodySmall: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.medium },
  caption: { fontSize: typography.fontSize.xs, fontWeight: typography.fontWeight.semiBold },
  micro: { fontSize: typography.fontSize.xxs, fontWeight: typography.fontWeight.semiBold },
  label: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.semiBold },
  button: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.extraBold },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 5. SPACING — 4px base grid (new_design.md §7)
// ═══════════════════════════════════════════════════════════════════════

export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 6. LAYOUT (new_design.md §7)
// ═══════════════════════════════════════════════════════════════════════

export const layout = {
  pagePaddingX: spacing[5],         // 20px horizontal padding
  pagePaddingTop: spacing[4],       // 16px
  cardPadding: spacing[4],          // 16px card internal
  cardGap: spacing[3],              // 12px between cards
  sectionGap: spacing[8],           // 32px section gap
  tabBarHeight: 94,                 // floating pill height + margins
  listBottomPad: 112,               // content clears floating nav
  touchTarget: 44,                  // min touch target
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 7. RADIUS (new_design.md §8)
// ═══════════════════════════════════════════════════════════════════════

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 16,    // inputs
  xl: 18,    // small cards
  xxl: 22,   // main cards
  xxxl: 28,  // hero cards
  full: 9999,

  // Named aliases
  card: 22,
  smallCard: 18,
  heroCard: 28,
  input: 16,
  button: 16,   // new_design.md §11 — rectangular pill buttons
  chip: 9999,
  badge: 9999,
  avatar: 9999,
  modal: 28,
  nav: 38,      // floating nav pill
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 8. SHADOWS (new_design.md §8)
// ═══════════════════════════════════════════════════════════════════════

export const shadows = {
  xs: {
    shadowColor: '#101010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  sm: {
    shadowColor: '#101010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  // Standard card shadow: 0 10px 26px rgba(16,16,16,0.06)
  md: {
    shadowColor: '#101010',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 26,
    elevation: 4,
  },
  lg: {
    shadowColor: '#101010',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 36,
    elevation: 8,
  },
  // Floating nav: 0 16px 36px rgba(0,0,0,0.28)
  nav: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.28,
    shadowRadius: 36,
    elevation: 20,
  },
  // Yellow glow for CTA buttons
  yellowBtn: {
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 6,
  },
  // Yellow nav active glow
  yellowGlow: {
    shadowColor: '#FFC21A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 22,
    elevation: 8,
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 9. ANIMATION
// ═══════════════════════════════════════════════════════════════════════

export const animation = {
  instant: 100,
  fast: 150,
  normal: 250,
  slow: 400,
  page: 600,
  spring: {
    snappy: { damping: 20, stiffness: 300, mass: 0.8 },
    smooth: { damping: 15, stiffness: 150, mass: 1 },
    bouncy: { damping: 10, stiffness: 200, mass: 0.5 },
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 10. ICON SIZES
// ═══════════════════════════════════════════════════════════════════════

export const iconSize = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 28,
  xl: 36,
  xxl: 48,
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 11. Z-INDEX
// ═══════════════════════════════════════════════════════════════════════

export const zIndex = {
  base: 0,
  card: 1,
  sticky: 10,
  header: 20,
  overlay: 30,
  modal: 40,
  toast: 50,
  floatingNav: 60,
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 12. CATEGORY COLORS — service category chips
// ═══════════════════════════════════════════════════════════════════════

export const categoryColors = {
  ac_technician: { bg: '#EBF5FF', icon: 'wind' },
  electrician:   { bg: '#FFF8E1', icon: 'zap' },
  plumber:       { bg: '#E3F2FD', icon: 'droplet' },
  tutor:         { bg: '#F3E5F5', icon: 'book-open' },
  beautician:    { bg: '#FCE4EC', icon: 'scissors' },
  cleaner:       { bg: '#E0F2F1', icon: 'trash-2' },
  carpenter:     { bg: '#EFEBE9', icon: 'tool' },
  mechanic:      { bg: '#ECEFF1', icon: 'settings' },
  painter:       { bg: '#FFF3E0', icon: 'edit-3' },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 13. STATUS CONFIG (new_design.md §12)
// ═══════════════════════════════════════════════════════════════════════

export const statusConfig = {
  confirmed: { label: 'Confirmed', bg: '#E9F9EF', text: '#1E9F55' },
  pending:   { label: 'Pending',   bg: '#FFF2D6', text: '#B66E00' },
  completed: { label: 'Completed', bg: '#E9F9EF', text: '#1E9F55' },
  cancelled: { label: 'Cancelled', bg: '#FFECEC', text: '#FF4D4F' },
  paid:      { label: 'Paid',      bg: '#E9F9EF', text: '#1E9F55' },
  verified:  { label: 'Verified',  bg: '#FFF2D6', text: '#B66E00' },
} as const;

// ═══════════════════════════════════════════════════════════════════════
// 14. GRADIENTS — stored as arrays for LinearGradient
// ═══════════════════════════════════════════════════════════════════════

export const gradients = {
  /** Primary yellow CTA: #FFD95A → #FFC21A → #F5A900 */
  yellow: ['#FFD95A', '#FFC21A', '#F5A900'] as string[],
  /** Yellow soft for selection/bubbles */
  yellowSoft: ['#FFE9A8', '#FFD95A'] as string[],
  /** Black nav gradient */
  navBg: ['#1C1C1C', '#0F0F0F'] as string[],
  /** Cream screen bg */
  creamBg: ['#FBF7EF', '#FFFDF8'] as string[],
} as const;
