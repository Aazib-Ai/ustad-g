/**
 * ServiceChip — Category chip with icon.
 * Matches reference: rounded square with emoji icon + label.
 * Used on Home screen grid (AC Technician, Electrician, etc.)
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing, typography } from '../../theme';

interface ServiceChipProps {
  icon: string;
  label: string;
  onPress: () => void;
  selected?: boolean;
  style?: ViewStyle;
}

export default function ServiceChip({
  icon, label, onPress, selected, style,
}: ServiceChipProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.chip,
        shadows.sm,
        selected && styles.selected,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, selected && styles.iconContainerSelected]}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radii.lg, padding: spacing.md,
    width: 90,
  },
  selected: { backgroundColor: colors.accentLight, borderWidth: 1.5, borderColor: colors.accent },
  pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  iconContainer: {
    width: 48, height: 48, borderRadius: radii.md,
    backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  iconContainerSelected: { backgroundColor: colors.accentLight },
  icon: { fontSize: 24 },
  label: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.medium,
    color: colors.textSecondary, textAlign: 'center',
  },
  labelSelected: { color: colors.textPrimary, fontWeight: typography.weights.bold },
});
