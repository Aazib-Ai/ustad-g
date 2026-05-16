/**
 * TrustScoreBadge — Yellow trust score indicator.
 * Shows trust score with a shield icon, used on ProviderCard.
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';

interface TrustScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export default function TrustScoreBadge({ score, size = 'md', style }: TrustScoreBadgeProps) {
  const fontSize = size === 'sm' ? typography.sizes.xxs
    : size === 'lg' ? typography.sizes.md
    : typography.sizes.sm;
  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 20 : 16;
  const pad = size === 'sm' ? spacing.xs : spacing.sm;

  return (
    <View style={[styles.badge, { paddingHorizontal: pad, paddingVertical: spacing.xxs }, style]}>
      <Text style={{ fontSize: iconSize }}>🛡️</Text>
      <Text style={[styles.score, { fontSize }]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xxs,
    backgroundColor: colors.accentLight, borderRadius: radii.full,
  },
  score: {
    fontWeight: typography.weights.bold, color: colors.textPrimary,
  },
});
