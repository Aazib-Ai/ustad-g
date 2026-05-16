/**
 * SecondaryButton — Outlined button for secondary actions.
 * Matches reference: border, transparent bg, dark text.
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography, TOUCH_TARGET } from '../../theme';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
  /** Use accent color for border + text */
  accent?: boolean;
}

export default function SecondaryButton({
  title, onPress, loading, disabled, style, icon, accent,
}: SecondaryButtonProps) {
  const borderColor = accent ? colors.accent : colors.border;
  const textColor = accent ? colors.accent : colors.textPrimary;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        { borderColor },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon && <Text style={[styles.icon, { color: textColor }]}>{icon}</Text>}
          <Text style={[styles.text, { color: textColor }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1.5, borderRadius: radii.md,
    paddingVertical: 14, paddingHorizontal: spacing.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minHeight: TOUCH_TARGET, gap: spacing.sm, backgroundColor: 'transparent',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  icon: { fontSize: 18 },
  text: { fontSize: typography.sizes.md, fontWeight: typography.weights.semiBold },
});
