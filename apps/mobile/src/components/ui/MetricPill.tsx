/**
 * MetricPill — Small rounded stat indicator.
 * Used for "20+ Jobs done", "4.9 ★", distance, etc.
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';

interface MetricPillProps {
  icon?: string;
  label: string;
  value?: string;
  /** Accent background (yellow) vs subtle (cream) */
  variant?: 'subtle' | 'accent' | 'surface';
  style?: ViewStyle;
}

export default function MetricPill({
  icon, label, value, variant = 'subtle', style,
}: MetricPillProps) {
  const bg = variant === 'accent' ? colors.accentLight
    : variant === 'surface' ? colors.surface
    : colors.inputBg;

  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      {icon && <Text style={styles.icon}>{icon}</Text>}
      {value && <Text style={styles.value}>{value}</Text>}
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  icon: { fontSize: 12 },
  value: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  label: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
});
