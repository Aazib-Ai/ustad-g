/**
 * ChatProviderCard — Compact inline provider card for the AI chat
 *
 * Designed to fit inside chat bubbles. Shows provider info with
 * trust score, rating, distance, availability and action buttons.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';

interface ChatProviderCardProps {
  rank: number;
  businessName: string;
  categoryName?: string;
  rating: number;
  trustScore: number;
  distance?: string;
  area: string;
  completedJobs: number;
  responseTime?: number;
  priceMin?: number;
  priceMax?: number;
  verified: boolean;
  available: boolean;
  onViewProfile: () => void;
  onBook: () => void;
  recommended?: boolean;
}

export default function ChatProviderCard({
  rank, businessName, categoryName, rating, trustScore,
  distance, area, completedJobs, responseTime, priceMin, priceMax,
  verified, available, onViewProfile, onBook, recommended,
}: ChatProviderCardProps) {
  return (
    <View style={[styles.card, recommended && styles.recommended]}>
      {/* Top row: Avatar + Info + Trust */}
      <View style={styles.topRow}>
        {/* Avatar */}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{businessName.charAt(0)}</Text>
          {verified && (
            <View style={styles.verifiedBadge}>
              <Feather name="check" size={8} color={colors.primary} />
            </View>
          )}
          {/* Rank badge */}
          <View style={styles.rankBadge}>
            <Text style={styles.rankText}>#{rank}</Text>
          </View>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{businessName}</Text>
          {categoryName && <Text style={styles.category}>{categoryName}</Text>}
          <View style={styles.metricsRow}>
            <Feather name="star" size={11} color={colors.accent} />
            <Text style={styles.metricVal}>{rating.toFixed(1)}</Text>
            <View style={styles.metricDot} />
            <Feather name="map-pin" size={10} color={colors.textTertiary} />
            <Text style={styles.metricSub}>{distance || area}</Text>
          </View>
        </View>

        {/* Trust Score */}
        <View style={[
          styles.trustBadge,
          trustScore >= 90 ? styles.trustHigh :
          trustScore >= 70 ? styles.trustMed : styles.trustLow,
        ]}>
          <Text style={styles.trustValue}>{trustScore}</Text>
          <Text style={styles.trustLabel}>Trust</Text>
        </View>
      </View>

      {/* Stats pills */}
      <View style={styles.statsRow}>
        <View style={styles.statPill}>
          <Feather name="briefcase" size={10} color={colors.textSecondary} />
          <Text style={styles.statText}>{completedJobs} jobs</Text>
        </View>
        {responseTime != null && (
          <View style={styles.statPill}>
            <Feather name="clock" size={10} color={colors.textSecondary} />
            <Text style={styles.statText}>{responseTime}min</Text>
          </View>
        )}
        <View style={[styles.statPill, available ? styles.statAvailable : styles.statBusy]}>
          <View style={[styles.availDot, { backgroundColor: available ? '#22C55E' : colors.error }]} />
          <Text style={[styles.statText, available && { color: '#22C55E' }]}>
            {available ? 'Available' : 'Busy'}
          </Text>
        </View>
        {priceMin != null && (
          <View style={styles.statPill}>
            <Text style={styles.statText}>PKR {priceMin.toLocaleString()}{priceMax ? `–${priceMax.toLocaleString()}` : '+'}</Text>
          </View>
        )}
      </View>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <Pressable style={styles.secondaryBtn} onPress={onViewProfile}>
          <Feather name="user" size={13} color={colors.textPrimary} />
          <Text style={styles.secondaryBtnText}>Profile</Text>
        </Pressable>
        <Pressable style={styles.primaryBtn} onPress={onBook}>
          <Text style={styles.primaryBtnText}>Book Now</Text>
          <Feather name="arrow-right" size={13} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.ms,
    marginTop: spacing.sm,
  },
  recommended: {
    borderColor: colors.accent,
    borderWidth: 1.5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  rankBadge: {
    position: 'absolute',
    top: -4,
    left: -4,
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  rankText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFF',
  },
  info: { flex: 1 },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 1,
  },
  category: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
    marginBottom: 3,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metricDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textTertiary,
    marginHorizontal: 2,
  },
  metricSub: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  trustBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 42,
    borderRadius: 12,
  },
  trustHigh: { backgroundColor: 'rgba(34,197,94,0.12)' },
  trustMed:  { backgroundColor: 'rgba(255,194,26,0.12)' },
  trustLow:  { backgroundColor: 'rgba(239,68,68,0.1)' },
  trustValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  trustLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  statAvailable: {
    backgroundColor: 'rgba(34,197,94,0.08)',
  },
  statBusy: {
    backgroundColor: 'rgba(239,68,68,0.06)',
  },
  availDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  primaryBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 8,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
