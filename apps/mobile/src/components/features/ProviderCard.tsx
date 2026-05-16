/**
 * ProviderCard — Provider card with avatar, rating, distance, trust score.
 * Matches reference: white card, avatar circle, star rating, metric pills, CTA.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing, typography } from '../../theme';
import MetricPill from '../ui/MetricPill';
import TrustScoreBadge from './TrustScoreBadge';

interface ProviderCardProps {
  businessName: string;
  categoryName: string;
  rating: number;
  completedJobs: number;
  distance?: string;
  area: string;
  verified: boolean;
  trustScore: number;
  onPress: () => void;
  style?: ViewStyle;
}

export default function ProviderCard({
  businessName, categoryName, rating, completedJobs,
  distance, area, verified, trustScore, onPress, style,
}: ProviderCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card, shadows.md,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
    >
      <View style={styles.header}>
        {/* Avatar */}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{businessName.charAt(0)}</Text>
          {verified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedIcon}>✓</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{businessName}</Text>
          <Text style={styles.category}>{categoryName}</Text>
          <View style={styles.ratingRow}>
            <Text style={styles.star}>★</Text>
            <Text style={styles.ratingValue}>{rating.toFixed(1)}</Text>
            <Text style={styles.ratingCount}>({completedJobs})</Text>
            {distance && (
              <>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.distance}>{distance}</Text>
              </>
            )}
          </View>
        </View>

        {/* Trust Score */}
        <TrustScoreBadge score={trustScore} size="sm" />
      </View>

      {/* Metrics Row */}
      <View style={styles.metrics}>
        <MetricPill icon="📍" label={area} variant="subtle" />
        <MetricPill value={`${completedJobs}+`} label="Jobs done" variant="accent" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: radii.xl,
    padding: spacing.lg, marginBottom: spacing.md,
  },
  pressed: { opacity: 0.95, transform: [{ scale: 0.99 }] },
  header: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  avatarText: {
    fontSize: typography.sizes.xl, fontWeight: typography.weights.bold,
    color: colors.accent,
  },
  verifiedBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surface,
  },
  verifiedIcon: { fontSize: 10, color: colors.textOnAccent, fontWeight: '800' },
  info: { flex: 1 },
  name: {
    fontSize: typography.sizes.md, fontWeight: typography.weights.bold,
    color: colors.textPrimary, marginBottom: 2,
  },
  category: {
    fontSize: typography.sizes.xs, color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  star: { fontSize: 14, color: colors.accent },
  ratingValue: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  ratingCount: { fontSize: typography.sizes.xs, color: colors.textTertiary },
  dot: { fontSize: 12, color: colors.textTertiary, marginHorizontal: spacing.xxs },
  distance: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  metrics: {
    flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md,
  },
});
