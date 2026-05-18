/**
 * MetricPill — Small rounded stat indicator.
 * Used for "20+ Jobs done", "4.9 ★", distance, etc.
 * Uses Feather SVG icon for optional icon support.
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface MetricPillProps {
  /** Feather icon name */
  iconName?: FeatherIconName;
  label: string;
  value?: string;
  /** Accent background (yellow) vs subtle (cream) */
  variant?: 'subtle' | 'accent' | 'surface';
  style?: ViewStyle;
}

export default function MetricPill({
  iconName, label, value, variant = 'subtle', style,
}: MetricPillProps) {
  const bg = variant === 'accent' ? colors.accentLight
    : variant === 'surface' ? colors.surface
    : colors.inputBg;

  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      {iconName && <Feather name={iconName} size={11} color={colors.textTertiary} />}
      {value && <Text style={styles.value}>{value}</Text>}
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  value: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
});
