/**
 * BookingConfirmationScreen — new_design.md §Screen 6
 *
 * Layout:
 *   - Large yellow success circle with checkmark
 *   - Heading "Booking Confirmed!" + subtitle
 *   - Booking summary card
 *   - Reminder info card (yellow bg)
 *   - Black "View Booking" CTA + White "Go Home" secondary
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { AppScreen, PrimaryButton, SecondaryButton } from '../components/ui';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

export default function BookingConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingCode?: string; providerName?: string; serviceType?: string;
    date?: string; time?: string; area?: string; trustScore?: string; sessionId?: string;
  }>();

  const bookingCode = params.bookingCode || 'UG-XXXX-XXXXXX';
  const providerName = params.providerName || 'Provider';
  const serviceType = params.serviceType || 'Service';
  const date = params.date || 'TBD';
  const time = params.time || 'TBD';
  const area = params.area || 'Islamabad';

  const details = [
    { label: 'Provider',    value: providerName },
    { label: 'Service',     value: serviceType },
    { label: 'Date & Time', value: `${date} • ${time}` },
    { label: 'Location',    value: area },
    { label: 'Booking ID',  value: bookingCode },
  ];

  return (
    <AppScreen padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
      >
        {/* ── Yellow success circle ─────────────────────────── */}
        <View style={styles.successArea}>
          <View style={[styles.successCircle, shadows.yellowBtn]}>
            <Feather name="check" size={48} color={colors.primary} />
          </View>
          <Text style={styles.title}>Booking Confirmed!</Text>
          <Text style={styles.subtitle}>
            Your booking has been confirmed. We've sent the details to your phone.
          </Text>
        </View>

        {/* ── Summary card ─────────────────────────────────── */}
        <View style={[styles.detailCard, shadows.md]}>
          <Text style={styles.cardTitle}>{providerName}</Text>
          {details.map((item, i) => (
            <View
              key={i}
              style={[
                styles.detailRow,
                i < details.length - 1 && styles.detailBorder,
              ]}
            >
              <Text style={styles.detailLabel}>{item.label}</Text>
              <Text style={[
                styles.detailValue,
                item.label === 'Booking ID' && styles.codeValue,
              ]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* ── Reminder card ─────────────────────────────────── */}
        <View style={[styles.reminderCard, shadows.sm]}>
          <View style={styles.reminderIcon}>
            <Feather name="bell" size={22} color={colors.accentDeep} />
          </View>
          <View style={styles.reminderContent}>
            <Text style={styles.reminderTitle}>Reminder Set</Text>
            <Text style={styles.reminderText}>
              Our technician will arrive on time. Please be available at the location.
            </Text>
          </View>
        </View>

        {/* ── CTAs ─────────────────────────────────────────── */}
        <View style={styles.ctaRow}>
          <PrimaryButton
            title="View Booking"
            variant="black"
            onPress={() => router.push('/(tabs)/bookings')}
            style={styles.cta}
          />
          <SecondaryButton
            title="Go Home"
            onPress={() => router.replace('/(tabs)/home')}
            style={styles.cta}
          />
        </View>

        {/* Trace link */}
        <PrimaryButton
          title="View Agent Trace"
          variant="yellow"
          iconName="activity"
          onPress={() =>
            router.push({ pathname: '/agent-trace', params: { sessionId: params.sessionId || '' } })
          }
          style={styles.traceBtn}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingTop: spacing.ml },

  // Success area
  successArea: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.ml,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.accent,   // #FFC21A yellow
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    paddingHorizontal: spacing.md,
  },

  // Summary card
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginHorizontal: spacing.ml,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  detailBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  detailLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing.sm,
  },
  codeValue: {
    color: colors.accent,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Reminder card
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    marginHorizontal: spacing.ml,
    marginBottom: spacing.lg,
  },
  reminderIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 194, 26, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  reminderContent: { flex: 1 },
  reminderTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  reminderText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 17,
    fontWeight: '500',
  },

  // CTAs
  ctaRow: {
    paddingHorizontal: spacing.ml,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  cta: { width: '100%' },
  traceBtn: {
    marginHorizontal: spacing.ml,
    marginBottom: spacing.md,
  },
});
