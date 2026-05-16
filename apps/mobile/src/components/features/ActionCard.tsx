/**
 * ActionCard — Promotional/hero card with background accent.
 * Matches reference: "Verified Experts. Trusted Services." banner on Home.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing, typography, TOUCH_TARGET } from '../../theme';

interface ActionCardProps {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  icon?: string;
  style?: ViewStyle;
}

export default function ActionCard({
  title, subtitle, actionLabel, onAction, icon, style,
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
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>
      {icon && (
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: colors.accentLight,
    borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.md,
    overflow: 'hidden',
  },
  content: { flex: 1 },
  title: {
    fontSize: typography.sizes.lg, fontWeight: typography.weights.bold,
    color: colors.textPrimary, marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.sm, color: colors.textSecondary,
    marginBottom: spacing.md, lineHeight: 20,
  },
  button: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    backgroundColor: colors.primary, borderRadius: radii.sm,
    paddingVertical: 10, paddingHorizontal: spacing.md,
    minHeight: 40, gap: spacing.xs,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.bold,
    color: colors.textOnPrimary,
  },
  arrow: { fontSize: 18, color: colors.textOnPrimary, fontWeight: '700' },
  iconContainer: {
    width: 80, alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 56 },
});
