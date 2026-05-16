/**
 * EmptyState — Illustration + helpful text when no data exists.
 * AGENTS.md Section 17: Illustration + helpful text.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography, TOUCH_TARGET } from '../../theme';

interface EmptyStateProps {
  icon?: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export default function EmptyState({
  icon = '📭', title, message, actionLabel, onAction, style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction && (
        <Pressable
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          onPress={onAction}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: {
    fontSize: typography.sizes.xl, fontWeight: typography.weights.bold,
    color: colors.textPrimary, marginBottom: spacing.sm, textAlign: 'center',
  },
  message: {
    fontSize: typography.sizes.md, color: colors.textSecondary,
    textAlign: 'center', lineHeight: 24, marginBottom: spacing.lg,
  },
  action: {
    backgroundColor: colors.accent, borderRadius: radii.md,
    paddingVertical: 14, paddingHorizontal: spacing.xl,
    minHeight: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center',
  },
  actionPressed: { opacity: 0.85 },
  actionText: {
    color: colors.textOnAccent, fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
});
