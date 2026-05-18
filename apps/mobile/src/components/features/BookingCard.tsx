/**
 * BookingCard — new_design.md §Screen 7 & §14
 *
 * Shows:
 *   - Provider avatar (initial, yellow bg)
 *   - Provider name + service type
 *   - Status badge (colored pill)
 *   - Date, time, location, booking ID
 *   - "View Details" + "Trace" buttons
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
  statusColors,
} from '../../theme';

type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

interface BookingCardProps {
  providerName: string;
  serviceName: string;
  date: string;
  time: string;
  area: string;
  bookingCode: string;
  status: BookingStatus;
  onViewDetails: () => void;
  onTrace: () => void;
  style?: ViewStyle;
}

export default function BookingCard({
  providerName, serviceName, date, time, area,
  bookingCode, status, onViewDetails, onTrace, style,
}: BookingCardProps) {
  const statusCfg = statusColors[status] || statusColors.pending;

  return (
    <View style={[styles.card, shadows.md, style]}>
      {/* ── Header row ─────────────────────────────────────── */}
      <View style={styles.headerRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{providerName.charAt(0)}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.providerName} numberOfLines={1}>{providerName}</Text>
          <Text style={styles.serviceName}>{serviceName}</Text>
        </View>

        {/* Status badge */}
        <View style={[styles.badge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.badgeText, { color: statusCfg.text }]}>
            {statusCfg.label}
          </Text>
        </View>
      </View>

      {/* ── Details ────────────────────────────────────────── */}
      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Feather name="calendar" size={12} color={colors.accent} />
          <Text style={styles.detailText}>{date}, {time}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="map-pin" size={12} color={colors.accent} />
          <Text style={styles.detailText}>{area}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="hash" size={12} color={colors.textTertiary} />
          <Text style={[styles.detailText, { color: colors.textTertiary }]}>{bookingCode}</Text>
        </View>
      </View>

      {/* ── Action buttons ─────────────────────────────────── */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, styles.detailsBtn, pressed && styles.btnPressed]}
          onPress={onViewDetails}
        >
          <Text style={styles.detailsBtnText}>View Details</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, styles.traceBtn, pressed && styles.btnPressed]}
          onPress={onTrace}
        >
          <Feather name="activity" size={14} color={colors.primary} />
          <Text style={styles.traceBtnText}>Trace</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.ms,
  },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  info: { flex: 1 },
  providerName: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  serviceName: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.chip,
  },
  badgeText: {
    fontSize: typography.sizes.xxs,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Details
  details: {
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Actions
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: radii.chip,
    minHeight: 40,
  },
  detailsBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  traceBtn: {
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  btnPressed: { opacity: 0.7 },
  detailsBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  traceBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.accentDeep,
  },
});
