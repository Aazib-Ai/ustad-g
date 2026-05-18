/**
 * TrustScoreBadge — new_design.md: yellow trust score badge.
 * Uses shield Feather icon instead of emoji.
 * Yellow bg (#FFF6DA) + yellow border (#FFE9A8).
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
  const iconSize = size === 'sm' ? 11 : size === 'lg' ? 18 : 14;
  const pad = size === 'sm' ? spacing.xs : spacing.sm;

  return (
    <View style={[styles.badge, { paddingHorizontal: pad, paddingVertical: size === 'sm' ? 3 : 5 }, style]}>
      <Feather name="shield" size={iconSize} color={colors.accentDeep} />
      <Text style={[styles.score, { fontSize }]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accentLight,  // #FFF6DA
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.accentSoft,        // #FFE9A8
  },
  score: {
    fontWeight: '700',
    color: colors.accentDeep,             // #F5A900
  },
});
