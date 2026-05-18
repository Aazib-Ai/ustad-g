/**
 * ProviderCard — new_design.md §Screen 4 & §14 (Provider card component)
 *
 * Always shows:
 *   - Avatar (initial circle in yellow)
 *   - Verified badge (yellow checkmark)
 *   - Business name + service type
 *   - Rating (star) + distance + trust score
 *   - Price from
 *   - "View Details" button
 *
 * Recommended card: yellow 2px border + "Recommended" badge (new_design.md §Screen 4)
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '../../theme';
import TrustScoreBadge from './TrustScoreBadge';
import { Image } from 'react-native';

interface ProviderCardProps {
  businessName: string;
  categoryName: string;
  rating: number;
  completedJobs: number;
  distance?: string;
  area: string;
  verified: boolean;
  trustScore: number;
  priceFrom?: number;
  profileImageUrl?: string;
  onTimeRate?: number;
  cancellationRate?: number;
  onPress: () => void;
  recommended?: boolean;
  style?: ViewStyle;
}

export default function ProviderCard({
  businessName, categoryName, rating, completedJobs,
  distance, area, verified, trustScore, priceFrom,
  profileImageUrl, onTimeRate = 95, cancellationRate = 2,
  onPress, recommended, style,
}: ProviderCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        shadows.md,
        recommended && styles.recommended,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
    >
      {/* ── Recommended badge ──────────────────────────────── */}
      {recommended && (
        <View style={styles.recBadge}>
          <Feather name="award" size={11} color={colors.primary} />
          <Text style={styles.recBadgeText}>Recommended</Text>
        </View>
      )}

      {/* ── Header row ─────────────────────────────────────── */}
      <View style={styles.headerRow}>
        {/* Avatar */}
        <View style={styles.avatar}>
          {profileImageUrl ? (
            <Image source={{ uri: profileImageUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{businessName.charAt(0)}</Text>
          )}
          {verified && (
            <View style={styles.verifiedDot}>
              <Feather name="check" size={9} color={colors.primary} />
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{businessName}</Text>
          <Text style={styles.category}>{categoryName}</Text>
          {/* Rating row */}
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color={colors.accent} />
            <Text style={styles.ratingVal}>{rating.toFixed(1)}</Text>
            <Text style={styles.ratingCount}>({completedJobs})</Text>
            {distance && (
              <>
                <Text style={styles.dot}>•</Text>
                <Feather name="map-pin" size={11} color={colors.textTertiary} />
                <Text style={styles.distanceText}>{distance}</Text>
              </>
            )}
          </View>
        </View>

        {/* Trust score */}
        <TrustScoreBadge score={trustScore} size="sm" />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Feather name="clock" size={12} color={colors.success} />
          <Text style={styles.statText}>{onTimeRate}% On Time</Text>
        </View>
        <View style={styles.statItem}>
          <Feather name="x-circle" size={12} color={colors.error} />
          <Text style={styles.statText}>{cancellationRate}% Cancellation</Text>
        </View>
      </View>

      {/* ── Footer row ─────────────────────────────────────── */}
      <View style={styles.footerRow}>
        <View>
          {priceFrom && (
            <Text style={styles.price}>From PKR {priceFrom.toLocaleString()}</Text>
          )}
          <Text style={styles.area}>{area}</Text>
        </View>
        <Pressable style={styles.viewBtn} onPress={onPress}>
          <Text style={styles.viewBtnText}>View Details</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 0,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
  },
  recommended: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  pressed: { opacity: 0.95, transform: [{ scale: 0.98 }] },

  // Recommended badge
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: radii.chip,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: spacing.sm,
  },
  recBadgeText: {
    fontSize: typography.sizes.xxs,
    fontWeight: '700',
    color: colors.primary,
  },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarText: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  verifiedDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  info: { flex: 1 },
  name: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  category: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 5,
    fontWeight: '500',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexWrap: 'wrap',
  },
  ratingVal: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  ratingCount: { fontSize: typography.sizes.xxs, color: colors.textTertiary },
  dot: { fontSize: 10, color: colors.textTertiary },
  distanceText: { fontSize: typography.sizes.xxs, color: colors.textSecondary },
  
  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: 4,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  statText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Footer
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  price: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  area: {
    fontSize: typography.sizes.xs,
    color: colors.textTertiary,
    fontWeight: '500',
  },
  viewBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.primary,
  },
});
