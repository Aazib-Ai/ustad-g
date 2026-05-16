/**
 * BookingCard — Booking card with status badge, provider info, and actions.
 * Matches reference: white card, colored status pill, date/location row, action buttons.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing, typography, TOUCH_TARGET } from '../../theme';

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

const STATUS_CONFIG: Record<BookingStatus, { label: string; bg: string; text: string }> = {
  confirmed: { label: 'Confirmed', bg: colors.successLight, text: colors.success },
  pending: { label: 'Pending', bg: colors.warningLight, text: colors.warning },
  completed: { label: 'Completed', bg: colors.accentLight, text: colors.accentDark },
  cancelled: { label: 'Cancelled', bg: colors.errorLight, text: colors.error },
};

export default function BookingCard({
  providerName, serviceName, date, time, area,
  bookingCode, status, onViewDetails, onTrace, style,
}: BookingCardProps) {
  const statusCfg = STATUS_CONFIG[status];

  return (
    <View style={[styles.card, shadows.md, style]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        {/* Avatar */}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{providerName.charAt(0)}</Text>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.providerName} numberOfLines={1}>{providerName}</Text>
          <Text style={styles.serviceName}>{serviceName}</Text>
        </View>

        {/* Status Badge */}
        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.statusText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
        </View>
      </View>

      {/* Meta Row */}
      <View style={styles.metaRow}>
        <Text style={styles.metaItem}>📅  {date}, {time}</Text>
        <Text style={styles.metaItem}>📍  {area}</Text>
        <Text style={styles.metaItem}>🔖  {bookingCode}</Text>
      </View>

      {/* Actions */}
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
          <Text style={styles.traceBtnText}>🔍 Trace</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: radii.xl,
    padding: spacing.lg, marginBottom: spacing.md,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  avatarText: {
    fontSize: typography.sizes.lg, fontWeight: typography.weights.bold,
    color: colors.accent,
  },
  info: { flex: 1 },
  providerName: {
    fontSize: typography.sizes.md, fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  serviceName: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radii.full },
  statusText: { fontSize: typography.sizes.xxs, fontWeight: typography.weights.bold },
  metaRow: {
    marginTop: spacing.md, gap: spacing.xs, paddingLeft: 60,
  },
  metaItem: {
    fontSize: typography.sizes.xs, color: colors.textSecondary, lineHeight: 18,
  },
  actions: {
    flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md,
    paddingLeft: 60,
  },
  actionBtn: {
    flex: 1, paddingVertical: 10, borderRadius: radii.sm,
    alignItems: 'center', justifyContent: 'center', minHeight: 40,
  },
  detailsBtn: { borderWidth: 1, borderColor: colors.border },
  traceBtn: { backgroundColor: colors.primary },
  btnPressed: { opacity: 0.7 },
  detailsBtnText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  traceBtnText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semiBold,
    color: colors.textOnPrimary,
  },
});
