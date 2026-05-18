/**
 * apps/mobile/src/components/ui/themed.tsx
 *
 * LAYER 3 — Themed UI Primitives
 *
 * Pre-built components that consume useTheme() internally.
 * Screens should prefer these over raw View/Text + manual styling.
 *
 * Components:
 *   Screen / ScreenScroll  — page containers
 *   Surface                — cards (flat, elevated, outlined)
 *   Heading                — display / headline / title / subtitle
 *   Body                   — body text (lg, md, sm, xs + muted/bold)
 *   ThemeButton            — buttons (primary, secondary, outline, ghost, accent, danger)
 *   ThemeInput             — text input with label + error
 *   Chip                   — filter/selection chips
 *   StatusBadge            — colored status pills
 *   Section                — page section with title + optional action
 *   Divider                — horizontal separator
 */

import React, { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/theme-context';

// ═══════════════════════════════════════════════════════════════════════
// SCREEN — full-page safe-area container
// ═══════════════════════════════════════════════════════════════════════

interface ScreenProps {
  children: ReactNode;
  padded?: boolean;
  style?: ViewStyle;
}

export function Screen({ children, padded = true, style }: ScreenProps) {
  const { colors, layout } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View
        style={[
          { flex: 1, backgroundColor: colors.background },
          padded && { paddingHorizontal: layout.pagePaddingX },
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

export function ScreenScroll({ children, padded = true, style }: ScreenProps) {
  const { colors, layout } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        style={[
          { flex: 1, backgroundColor: colors.background },
          padded && { paddingHorizontal: layout.pagePaddingX },
          style,
        ]}
        contentContainerStyle={{ paddingBottom: layout.listBottomPad }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// SURFACE — card container
// ═══════════════════════════════════════════════════════════════════════

interface SurfaceProps {
  children: ReactNode;
  /** flat = no shadow, elevated = shadow, outlined = border only */
  variant?: 'flat' | 'elevated' | 'outlined';
  style?: ViewStyle;
}

export function Surface({ children, variant = 'elevated', style }: SurfaceProps) {
  const { colors, radius: r, shadows: s } = useTheme();

  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: r.card,
    padding: 24,
  };

  const variantStyle: ViewStyle =
    variant === 'outlined'
      ? { borderWidth: 1, borderColor: colors.border }
      : variant === 'elevated'
      ? { ...s.md, borderWidth: 1, borderColor: colors.border }
      : {};

  return <View style={[base, variantStyle, style]}>{children}</View>;
}

// ═══════════════════════════════════════════════════════════════════════
// HEADING — display / headline / title / subtitle
// ═══════════════════════════════════════════════════════════════════════

interface HeadingProps {
  children: ReactNode;
  level?: 'display' | 'headline' | 'title' | 'subtitle';
  color?: string;
  align?: 'left' | 'center' | 'right';
  style?: TextStyle;
}

export function Heading({ children, level = 'title', color, align, style }: HeadingProps) {
  const { colors, textStyles: ts } = useTheme();

  return (
    <Text
      style={[
        ts[level],
        { color: color ?? colors.textPrimary },
        align && { textAlign: align },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// BODY — body text with variants
// ═══════════════════════════════════════════════════════════════════════

interface BodyProps {
  children: ReactNode;
  size?: 'lg' | 'md' | 'sm' | 'xs';
  muted?: boolean;
  bold?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  style?: TextStyle;
}

const bodySizeMap = {
  lg: 'subtitle',
  md: 'body',
  sm: 'bodySmall',
  xs: 'caption',
} as const;

export function Body({
  children, size = 'md', muted, bold, color, align, numberOfLines, style,
}: BodyProps) {
  const { colors, textStyles: ts } = useTheme();
  const base = ts[bodySizeMap[size]];

  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        base,
        { color: color ?? (muted ? colors.textSecondary : colors.textPrimary) },
        bold && { fontWeight: '700' as const },
        align && { textAlign: align },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// THEME BUTTON — primary / secondary / outline / ghost / accent / danger
// ═══════════════════════════════════════════════════════════════════════

interface ThemeButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function ThemeButton({
  label, onPress, variant = 'primary', loading, disabled, icon, fullWidth = true, style,
}: ThemeButtonProps) {
  const { colors, radius: r, textStyles: ts, layout: l } = useTheme();

  const configs = {
    primary: { bg: colors.primary, text: colors.textOnPrimary, border: undefined },
    secondary: { bg: 'transparent', text: colors.textPrimary, border: colors.border },
    outline: { bg: 'transparent', text: colors.accent, border: colors.accent },
    ghost: { bg: 'transparent', text: colors.textSecondary, border: undefined },
    accent: { bg: colors.accent, text: colors.textOnAccent, border: undefined },
    danger: { bg: colors.error, text: '#FFFFFF', border: undefined },
  };

  const cfg = configs[variant];

  return (
    <Pressable
      style={({ pressed }) => [
        {
          backgroundColor: cfg.bg,
          borderRadius: r.button,
          paddingVertical: 16,
          paddingHorizontal: 32,
          minHeight: l.touchTarget,
          flexDirection: 'row' as const,
          alignItems: 'center' as const,
          justifyContent: 'center' as const,
          gap: 8,
        },
        cfg.border ? { borderWidth: 1.5, borderColor: cfg.border } : {},
        fullWidth && { width: '100%' as any },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        (disabled || loading) && { opacity: 0.4 },
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={cfg.text} size="small" />
      ) : (
        <>
          {icon && <Text style={{ fontSize: 18, color: cfg.text }}>{icon}</Text>}
          <Text style={[ts.button, { color: cfg.text }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// THEME INPUT — text input with label + error
// ═══════════════════════════════════════════════════════════════════════

interface ThemeInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  leftIcon?: string;
  rightIcon?: string;
  containerStyle?: ViewStyle;
}

export function ThemeInput({
  label, error, leftIcon, rightIcon, containerStyle, ...inputProps
}: ThemeInputProps) {
  const { colors, radius: r, shadows: s, textStyles: ts, spacing: sp, layout: l } = useTheme();

  return (
    <View style={[{ marginBottom: sp[4] }, containerStyle]}>
      {label && (
        <Text style={[ts.label, { color: colors.textPrimary, marginBottom: sp[1] }]}>
          {label}
        </Text>
      )}
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.inputBg,
            borderRadius: r.input,
            borderWidth: 1,
            borderColor: error ? colors.error : colors.inputBorder,
            paddingHorizontal: sp[4],
            minHeight: l.touchTarget,
          },
          s.sm,
        ]}
      >
        {leftIcon && (
          <Text style={{ fontSize: 18, color: colors.textTertiary, marginRight: sp[2] }}>
            {leftIcon}
          </Text>
        )}
        <TextInput
          style={[
            ts.body,
            {
              flex: 1,
              color: colors.textPrimary,
              paddingVertical: 14,
            },
            leftIcon ? { paddingLeft: 0 } : {},
          ]}
          placeholderTextColor={colors.placeholder}
          {...inputProps}
        />
        {rightIcon && (
          <Text style={{ fontSize: 18, color: colors.textTertiary, marginLeft: sp[2] }}>
            {rightIcon}
          </Text>
        )}
      </View>
      {error && (
        <Text style={[ts.caption, { color: colors.error, marginTop: sp[1] }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// CHIP — filter / selection chip
// ═══════════════════════════════════════════════════════════════════════

interface ChipProps {
  label: string;
  onPress: () => void;
  active?: boolean;
  icon?: string;
  style?: ViewStyle;
}

export function Chip({ label, onPress, active, icon, style }: ChipProps) {
  const { colors, radius: r, shadows: s, textStyles: ts, spacing: sp } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          flexDirection: 'row' as const,
          alignItems: 'center' as const,
          paddingHorizontal: sp[3],
          paddingVertical: sp[2],
          borderRadius: r.chip,
          backgroundColor: active ? colors.accentLight : colors.surface,
          borderWidth: active ? 1.5 : 1,
          borderColor: active ? colors.accent : colors.border,
          gap: sp[1],
        },
        !active && s.xs,
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {icon && <Text style={{ fontSize: 14 }}>{icon}</Text>}
      <Text
        style={[
          ts.caption,
          {
            color: active ? colors.textPrimary : colors.textSecondary,
            fontWeight: active ? '700' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// STATUS BADGE — colored status pill
// ═══════════════════════════════════════════════════════════════════════

interface StatusBadgeProps {
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled';
  style?: ViewStyle;
}

export function StatusBadge({ status, style }: StatusBadgeProps) {
  const { statusConfig: cfg, radius: r, spacing: sp, textStyles: ts } = useTheme();
  const c = cfg[status];

  return (
    <View
      style={[
        {
          backgroundColor: c.bg,
          borderRadius: r.badge,
          paddingHorizontal: sp[2],
          paddingVertical: sp[0.5],
        },
        style,
      ]}
    >
      <Text style={[ts.micro, { color: c.text, fontWeight: '700' }]}>{c.label}</Text>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// SECTION — page section with title + optional action
// ═══════════════════════════════════════════════════════════════════════

interface SectionProps {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
  style?: ViewStyle;
}

export function Section({ title, action, onAction, children, style }: SectionProps) {
  const { colors, textStyles: ts, spacing: sp } = useTheme();

  return (
    <View style={[{ marginBottom: sp[8] }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: sp[4] }}>
        <Text style={[ts.subtitle, { color: colors.textPrimary }]}>{title}</Text>
        {action && onAction && (
          <Pressable onPress={onAction} hitSlop={8}>
            <Text style={[ts.bodySmall, { color: colors.accent, fontWeight: '600' }]}>{action}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// DIVIDER — horizontal separator
// ═══════════════════════════════════════════════════════════════════════

interface DividerProps {
  style?: ViewStyle;
}

export function Divider({ style }: DividerProps) {
  const { colors, spacing: sp } = useTheme();
  return (
    <View
      style={[
        { height: 1, backgroundColor: colors.divider, marginVertical: sp[4] },
        style,
      ]}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ERROR BOX — inline error display
// ═══════════════════════════════════════════════════════════════════════

interface ErrorBoxProps {
  message: string;
  style?: ViewStyle;
}

export function ErrorBox({ message, style }: ErrorBoxProps) {
  const { colors, radius: r, spacing: sp, textStyles: ts } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.errorLight,
          borderRadius: r.md,
          padding: sp[4],
          marginBottom: sp[4],
          borderWidth: 1,
          borderColor: colors.errorBorder,
        },
        style,
      ]}
    >
      <Text style={[ts.bodySmall, { color: colors.error }]}>{message}</Text>
    </View>
  );
}
