/**
 * BookingConfirmationScreen — Booking confirmed celebration.
 *
 * Shows booking code, provider info, and next steps.
 * AGENTS.md: Booking code format UG-YYYY-XXXXXX.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, PrimaryButton, SecondaryButton } from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';

export default function BookingConfirmationScreen() {
  const router = useRouter();

  return (
    <AppScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Success Animation Area */}
        <View style={styles.successArea}>
          <Text style={styles.checkmark}>✅</Text>
          <Text style={styles.title}>Booking Confirmed!</Text>
          <Text style={styles.subtitle}>Your service has been booked successfully</Text>
        </View>

        {/* Booking Details Card */}
        <View style={[styles.detailCard, shadows.md]}>
          <Text style={styles.bookingCode}>UG-2026-001234</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Service</Text>
            <Text style={styles.detailValue}>AC Technician</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Provider</Text>
            <Text style={styles.detailValue}>CoolTech AC Services</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date & Time</Text>
            <Text style={styles.detailValue}>Tomorrow, 9:00 AM</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Location</Text>
            <Text style={styles.detailValue}>G-13, Islamabad</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Trust Score</Text>
            <Text style={[styles.detailValue, styles.trustValue]}>🛡️ 98/100</Text>
          </View>
        </View>

        {/* Reminder Info */}
        <View style={[styles.reminderCard, shadows.sm]}>
          <Text style={styles.reminderIcon}>🔔</Text>
          <View style={styles.reminderContent}>
            <Text style={styles.reminderTitle}>Reminder Set</Text>
            <Text style={styles.reminderText}>
              You'll receive a reminder at 8:30 AM tomorrow
            </Text>
          </View>
        </View>

        {/* Actions */}
        <PrimaryButton
          title="View Agent Trace 🔍"
          onPress={() => router.push('/agent-trace')}
          style={styles.primaryAction}
        />
        <SecondaryButton
          title="Go to Home"
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.secondaryAction}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  successArea: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  checkmark: { fontSize: 72, marginBottom: spacing.md },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  bookingCode: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.accent,
    textAlign: 'center',
    marginBottom: spacing.lg,
    letterSpacing: 1,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  detailLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  trustValue: { color: colors.accent },
  reminderCard: {
    flexDirection: 'row',
    backgroundColor: colors.accentLight,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  reminderIcon: { fontSize: 28 },
  reminderContent: { flex: 1 },
  reminderTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  reminderText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  primaryAction: { marginBottom: spacing.sm },
  secondaryAction: {},
});
