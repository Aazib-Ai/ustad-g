/**
 * ProviderPortalScreen — Provider's management dashboard.
 * Shows real provider stats, upcoming bookings, and availability.
 * Only accessible to users with role === 'provider'.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, SecondaryButton, EmptyState } from '../components/ui';
import { BookingCard } from '../components/features';
import { useAuthStore } from '../store/authStore';
import { getProviderBookings, BookingWithProvider } from '../services/bookings';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { supabase } from '../lib/supabase';

export default function ProviderPortalScreen() {
  const router = useRouter();
  const { profile, user } = useAuthStore();
  const [providerData, setProviderData] = useState<any>(null);
  const [bookings, setBookings] = useState<BookingWithProvider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadProviderData(); }, [user?.id]);

  const loadProviderData = async () => {
    if (!user?.id) return;
    setLoading(true);

    // Find provider linked to this user
    const { data: provider } = await supabase
      .from('providers')
      .select('*, service_categories(name, icon)')
      .eq('user_id', user.id)
      .single();

    if (provider) {
      setProviderData(provider);
      const result = await getProviderBookings(provider.id, 'confirmed');
      if (result.data) setBookings(result.data);
    }
    setLoading(false);
  };

  const formatTime = (t: string) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const formatDate = (d: string) => {
    if (!d) return '';
    const date = new Date(d + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const stats = providerData ? [
    { label: 'Trust Score', value: String(providerData.trust_score || 0), icon: '🛡️' },
    { label: 'Rating', value: Number(providerData.rating || 0).toFixed(1), icon: '⭐' },
    { label: 'Jobs Done', value: String(providerData.completed_jobs || 0), icon: '✅' },
    { label: 'Upcoming', value: String(bookings.length), icon: '📈' },
  ] : [
    { label: 'Trust Score', value: '—', icon: '🛡️' },
    { label: 'Rating', value: '—', icon: '⭐' },
    { label: 'Jobs Done', value: '—', icon: '✅' },
    { label: 'Upcoming', value: '—', icon: '📈' },
  ];

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Provider Portal" onBack={() => router.back()} />

        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} />
        ) : !providerData ? (
          <EmptyState
            iconName="alert-circle"
            title="No provider profile"
            message="Your account is not linked to a provider profile yet."
          />
        ) : (
          <>
            {/* Stats Cards */}
            <View style={styles.statsRow}>
              {stats.map((stat, i) => (
                <View key={i} style={[styles.statCard, shadows.sm]}>
                  <Text style={styles.statIcon}>{stat.icon}</Text>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {/* Upcoming Bookings */}
            <SectionHeader title="Upcoming Bookings" actionLabel={bookings.length ? 'View All' : undefined} onAction={() => router.push('/(provider-tabs)/provider-jobs' as any)} />
            {bookings.length === 0 ? (
              <Text style={styles.emptyText}>No upcoming bookings.</Text>
            ) : (
              bookings.slice(0, 5).map((b) => (
                <BookingCard
                  key={b.id}
                  providerName={profile?.full_name || providerData.business_name}
                  serviceName={b.providers?.service_categories?.name || b.service_category}
                  date={formatDate(b.booking_date)}
                  time={formatTime(b.start_time)}
                  area={b.location_text || providerData.area}
                  bookingCode={b.booking_code}
                  status={b.status as any}
                  onViewDetails={() => router.push({ pathname: '/booking-detail', params: { bookingId: b.id } })}
                  onTrace={() => router.push({ pathname: '/agent-trace', params: { bookingId: b.id } })}
                />
              ))
            )}

            {/* Availability */}
            <SectionHeader title="Manage Availability" />
            <SecondaryButton title="📅 Edit Available Slots" accent onPress={() => Alert.alert('Coming Soon', 'Slot management will be available in the next update.')} style={styles.manageBtn} />
            <SecondaryButton title="🔧 Edit Services & Pricing" onPress={() => Alert.alert('Coming Soon', 'Service & pricing editor will be available in the next update.')} style={styles.manageBtn} />
          </>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, alignItems: 'center' },
  statIcon: { fontSize: 24, marginBottom: spacing.sm },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extraBold, color: colors.textPrimary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: spacing.xxs },
  emptyText: { textAlign: 'center', color: colors.textTertiary, fontSize: typography.sizes.sm, paddingVertical: spacing.lg },
  manageBtn: { marginBottom: spacing.sm },
});
