/**
 * ActionCard — Promotional/hero card with Feather SVG icon.
 * design.md §14: Black pill CTA button. §15: white card + border.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, typography, TOUCH_TARGET } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface ActionCardProps {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  /** Feather icon name (e.g. 'award', 'star', 'shield') */
  iconName?: FeatherIconName;
  style?: ViewStyle;
}

export default function ActionCard({
  title,
  subtitle,
  actionLabel,
  onAction,
  iconName = 'award',
  style,
}: ActionCardProps) {
  return (
    <View style={[styles.card, shadows.md, style]}>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={onAction}
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
          <Feather name="arrow-right" size={16} color={colors.textOnPrimary} />
        </Pressable>
      </View>
      <View style={styles.iconContainer}>
        <Feather name={iconName} size={48} color={colors.accentDark} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.accentLight,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  content: { flex: 1 },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    gap: spacing.xs,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textOnPrimary,
  },
  iconContainer: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
