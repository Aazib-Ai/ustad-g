/**
 * ProviderPortalScreen — Provider's management dashboard.
 *
 * Shows provider stats, upcoming bookings, and availability management.
 * Only accessible to users with role === 'provider'.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, SecondaryButton } from '../components/ui';
import { BookingCard } from '../components/features';
import { useAuthStore } from '../store/authStore';
import { colors, radii, shadows, spacing, typography } from '../theme';

export default function ProviderPortalScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Provider Portal" onBack={() => router.back()} />

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          {[
            { label: 'Trust Score', value: '98', icon: '🛡️' },
            { label: 'Rating', value: '4.9', icon: '⭐' },
            { label: 'Jobs Done', value: '120', icon: '✅' },
            { label: 'This Month', value: '12', icon: '📈' },
          ].map((stat, i) => (
            <View key={i} style={[styles.statCard, shadows.sm]}>
              <Text style={styles.statIcon}>{stat.icon}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Upcoming Bookings */}
        <SectionHeader title="Upcoming Bookings" actionLabel="View All" onAction={() => {}} />
        <BookingCard
          providerName={profile?.full_name || 'Provider'}
          serviceName="AC Repair"
          date="Tomorrow"
          time="9:00 AM"
          area="G-13, Islamabad"
          bookingCode="UG-2026-001234"
          status="confirmed"
          onViewDetails={() => router.push('/booking-detail')}
          onTrace={() => router.push('/agent-trace')}
        />

        {/* Availability */}
        <SectionHeader title="Manage Availability" />
        <SecondaryButton
          title="📅 Edit Available Slots"
          accent
          onPress={() => {}}
          style={styles.manageBtn}
        />

        <SecondaryButton
          title="🔧 Edit Services & Pricing"
          onPress={() => {}}
          style={styles.manageBtn}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    alignItems: 'center',
  },
  statIcon: { fontSize: 24, marginBottom: spacing.sm },
  statValue: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  manageBtn: { marginBottom: spacing.sm },
});
