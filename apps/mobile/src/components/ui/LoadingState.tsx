/**
 * LoadingState — Centered spinner with optional message.
 * AGENTS.md Section 17: Always show a loading state during API calls.
 */

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';

interface LoadingStateProps {
  message?: string;
  style?: ViewStyle;
}

export default function LoadingState({ message = 'Loading...', style }: LoadingStateProps) {
  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  message: {
    fontSize: typography.sizes.md, color: colors.textSecondary,
    marginTop: spacing.md, textAlign: 'center',
  },
});
