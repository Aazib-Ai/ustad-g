/**
 * BookingDetailScreen — Detailed view of a single booking.
 * Modal presentation.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, SecondaryButton, MetricPill } from '../components/ui';
import { TrustScoreBadge } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';

export default function BookingDetailScreen() {
  const router = useRouter();

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Booking Details" onBack={() => router.back()} />

        {/* Status Header */}
        <View style={[styles.statusCard, shadows.md]}>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Confirmed</Text>
          </View>
          <Text style={styles.bookingCode}>UG-2026-001234</Text>
        </View>

        {/* Provider Card */}
        <View style={[styles.card, shadows.sm]}>
          <Text style={styles.sectionTitle}>Provider</Text>
          <View style={styles.providerRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>C</Text>
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>CoolTech AC Services</Text>
              <Text style={styles.providerCategory}>AC Technician</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.star}>★</Text>
                <Text style={styles.rating}>4.9</Text>
              </View>
            </View>
            <TrustScoreBadge score={98} size="sm" />
          </View>
        </View>

        {/* Booking Info */}
        <View style={[styles.card, shadows.sm]}>
          <Text style={styles.sectionTitle}>Booking Information</Text>
          {[
            { label: 'Service', value: 'AC Technician' },
            { label: 'Date', value: 'Tomorrow' },
            { label: 'Time', value: '9:00 AM' },
            { label: 'Location', value: 'G-13, Islamabad' },
            { label: 'Status', value: 'Confirmed' },
          ].map((item, i) => (
            <View key={i} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <PrimaryButton
          title="View Agent Trace 🔍"
          onPress={() => router.push('/agent-trace')}
          style={styles.actionBtn}
        />
        <SecondaryButton
          title="Cancel Booking"
          onPress={() => router.back()}
          style={styles.cancelBtn}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  statusBadge: {
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    marginBottom: spacing.sm,
  },
  statusText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.success,
  },
  bookingCode: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.accent,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  providerRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.accent },
  providerInfo: { flex: 1 },
  providerName: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary },
  providerCategory: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, marginTop: spacing.xxs },
  star: { fontSize: 12, color: colors.accent },
  rating: { fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, color: colors.textPrimary },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  infoValue: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  actionBtn: { marginBottom: spacing.sm },
  cancelBtn: {},
});
