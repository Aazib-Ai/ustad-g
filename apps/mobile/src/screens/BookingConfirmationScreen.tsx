/**
 * BookingConfirmationScreen — Booking confirmed celebration.
 * Receives real booking data from route params.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AppScreen, PrimaryButton, SecondaryButton } from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';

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
  const trustScore = params.trustScore || '0';

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.successArea}>
          <Text style={styles.checkmark}>✅</Text>
          <Text style={styles.title}>Booking Confirmed!</Text>
          <Text style={styles.subtitle}>Your service has been booked successfully</Text>
        </View>

        <View style={[styles.detailCard, shadows.md]}>
          <Text style={styles.bookingCode}>{bookingCode}</Text>
          {[
            { label: 'Service', value: serviceType },
            { label: 'Provider', value: providerName },
            { label: 'Date & Time', value: `${date}, ${time}` },
            { label: 'Location', value: area },
            { label: 'Trust Score', value: `🛡️ ${trustScore}/100` },
          ].map((item, i) => (
            <View key={i} style={styles.detailRow}>
              <Text style={styles.detailLabel}>{item.label}</Text>
              <Text style={[styles.detailValue, item.label === 'Trust Score' && styles.trustValue]}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.reminderCard, shadows.sm]}>
          <Text style={styles.reminderIcon}>🔔</Text>
          <View style={styles.reminderContent}>
            <Text style={styles.reminderTitle}>Reminder Set</Text>
            <Text style={styles.reminderText}>You'll receive a reminder before your appointment</Text>
          </View>
        </View>

        <PrimaryButton
          title="View Agent Trace 🔍"
          onPress={() => router.push({ pathname: '/agent-trace', params: { sessionId: params.sessionId || '' } })}
          style={styles.primaryAction}
        />
        <SecondaryButton title="Go to Home" onPress={() => router.replace('/(tabs)/home')} style={styles.secondaryAction} />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  successArea: { alignItems: 'center', paddingVertical: spacing.xxxl },
  checkmark: { fontSize: 72, marginBottom: spacing.md },
  title: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extraBold, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sizes.md, color: colors.textSecondary, textAlign: 'center' },
  detailCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, marginBottom: spacing.lg },
  bookingCode: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extraBold, color: colors.accent, textAlign: 'center', marginBottom: spacing.lg, letterSpacing: 1 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  detailLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  detailValue: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  trustValue: { color: colors.accent },
  reminderCard: { flexDirection: 'row', backgroundColor: colors.accentLight, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.xl, gap: spacing.md, alignItems: 'center' },
  reminderIcon: { fontSize: 28 },
  reminderContent: { flex: 1 },
  reminderTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary, marginBottom: spacing.xxs },
  reminderText: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  primaryAction: { marginBottom: spacing.sm },
  secondaryAction: {},
});
