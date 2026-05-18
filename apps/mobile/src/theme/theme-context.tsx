/**
 * apps/mobile/src/theme/theme-context.tsx
 *
 * LAYER 2 — Role-Aware Theme Context
 *
 * Wraps the app and resolves design tokens based on the active role.
 * Provides 3 hooks:
 *   useTheme()  → everything (colors, radius, shadows, spacing, textStyles, role)
 *   useColors() → shortcut for just semantic colors
 *   useRole()   → [role, setRole] tuple
 *
 * Usage:
 *   <ThemeProvider>
 *     <App />
 *   </ThemeProvider>
 */

import React, { createContext, useContext, useState, useMemo, type ReactNode } from 'react';
import {
  semanticColors,
  typography,
  textStyles,
  spacing,
  layout,
  radius,
  shadows,
  animation,
  iconSize,
  zIndex,
  statusConfig,
  categoryColors,
  type AppRole,
  type SemanticColors,
} from './design-tokens';

// ─── Theme shape ────────────────────────────────────────────────────

interface ThemeContextValue {
  /** Resolved semantic colors for the active role */
  colors: SemanticColors;
  /** Typography tokens */
  typography: typeof typography;
  /** Pre-composed text styles */
  textStyles: typeof textStyles;
  /** Spacing scale */
  spacing: typeof spacing;
  /** Layout aliases */
  layout: typeof layout;
  /** Border radius scale + named aliases */
  radius: typeof radius;
  /** Shadow presets */
  shadows: typeof shadows;
  /** Animation timing */
  animation: typeof animation;
  /** Icon size scale */
  iconSize: typeof iconSize;
  /** Z-index layers */
  zIndex: typeof zIndex;
  /** Booking status badge config */
  statusConfig: typeof statusConfig;
  /** Category colors map */
  categoryColors: typeof categoryColors;
  /** Current active role */
  role: AppRole;
  /** Switch the active role */
  setRole: (role: AppRole) => void;
}

// ─── Context ────────────────────────────────────────────────────────

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ─── Provider ───────────────────────────────────────────────────────

interface ThemeProviderProps {
  children: ReactNode;
  /** Initial role — defaults to 'customer' */
  initialRole?: AppRole;
}

export function ThemeProvider({ children, initialRole = 'customer' }: ThemeProviderProps) {
  const [role, setRole] = useState<AppRole>(initialRole);

  const value = useMemo<ThemeContextValue>(() => ({
    colors: semanticColors[role],
    typography,
    textStyles,
    spacing,
    layout,
    radius,
    shadows,
    animation,
    iconSize,
    zIndex,
    statusConfig,
    categoryColors,
    role,
    setRole,
  }), [role]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hooks ──────────────────────────────────────────────────────────

/**
 * Full theme — returns everything.
 *
 * ```tsx
 * const { colors, radius, shadows, spacing, textStyles } = useTheme();
 * ```
 */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme() must be used inside <ThemeProvider>');
  }
  return ctx;
}

/**
 * Shortcut for role-resolved semantic colors.
 *
 * ```tsx
 * const colors = useColors();
 * // colors.primary, colors.accent, colors.background, etc.
 * ```
 */
export function useColors(): SemanticColors {
  return useTheme().colors;
}

/**
 * Role getter + setter tuple.
 *
 * ```tsx
 * const [role, setRole] = useRole();
 * ```
 */
export function useRole(): [AppRole, (role: AppRole) => void] {
  const { role, setRole } = useTheme();
  return [role, setRole];
}
