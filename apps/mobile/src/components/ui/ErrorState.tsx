/**
 * ErrorState — Error message with retry button.
 * AGENTS.md Section 17: Friendly message + suggested action + retry button.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography, TOUCH_TARGET } from '../../theme';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export default function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
  style,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <Pressable
          style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
          onPress={onRetry}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  icon: { fontSize: 48, marginBottom: spacing.md },
  message: {
    fontSize: typography.sizes.md, color: colors.textSecondary,
    textAlign: 'center', marginBottom: spacing.lg, lineHeight: 24,
  },
  retry: {
    backgroundColor: colors.primary, borderRadius: radii.md,
    paddingVertical: 14, paddingHorizontal: spacing.xl,
    minHeight: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center',
  },
  retryPressed: { opacity: 0.85 },
  retryText: {
    color: colors.textOnPrimary, fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
});
