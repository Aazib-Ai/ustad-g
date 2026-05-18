/**
 * ServiceChip — Category chip with Feather SVG icon.
 * new_design.md §Screen 2 categories grid.
 * Selected: yellow bg + yellow border.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, typography } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

export const SERVICE_ICONS: Record<string, FeatherIconName> = {
  ac_technician: 'wind',
  electrician:   'zap',
  plumber:       'droplet',
  tutor:         'book-open',
  beautician:    'scissors',
  cleaner:       'trash-2',
  carpenter:     'tool',
  mechanic:      'settings',
  painter:       'edit-3',
  more:          'grid',
  default:       'briefcase',
};

interface ServiceChipProps {
  icon: string;
  label: string;
  onPress: () => void;
  selected?: boolean;
  style?: ViewStyle;
}

export default function ServiceChip({ icon, label, onPress, selected, style }: ServiceChipProps) {
  const iconName: FeatherIconName =
    SERVICE_ICONS[icon] ??
    SERVICE_ICONS[icon.toLowerCase().replace(/\s+/g, '_')] ??
    SERVICE_ICONS.default;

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
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.iconContainer, selected && styles.iconContainerSelected]}>
        <Feather
          name={iconName}
          size={22}
          color={selected ? colors.accentDeep : colors.textSecondary}
        />
      </View>
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.smallCard,
    padding: spacing.md,
    width: 90,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: {
    backgroundColor: colors.accentLight,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  iconContainerSelected: { backgroundColor: 'rgba(255, 194, 26, 0.25)' },
  label: {
    fontSize: typography.sizes.xxs,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  labelSelected: {
    color: colors.accentDeep,
    fontWeight: '700',
  },
});
