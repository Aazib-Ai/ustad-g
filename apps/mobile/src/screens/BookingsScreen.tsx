/**
 * BookingsScreen — Customer's booking list with status tabs.
 *
 * Tabs: All | Upcoming | Completed | Cancelled
 * Each booking card shows provider, status badge, date, trace button.
 * Data fetched from Supabase bookings table with provider join.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { AppScreen, AppHeader, EmptyState } from '../components/ui';
import { BookingCard } from '../components/features';
import { useAuthStore } from '../store/authStore';
import { getUserBookings, BookingWithProvider } from '../services/bookings';
import { colors, radii, spacing, typography } from '../theme';

type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';
type TabFilter = 'all' | BookingStatus;

const TABS: { id: TabFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function BookingsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [bookings, setBookings] = useState<BookingWithProvider[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const result = await getUserBookings(user.id);
    if (result.data) setBookings(result.data);
    setLoading(false);
  }, [user?.id]);

  // Reload bookings when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const filtered = activeTab === 'all'
    ? bookings
    : bookings.filter((b) => b.status === activeTab);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${m} ${ampm}`;
  };

  return (
    <AppScreen>
      <AppHeader title="My Bookings" />

      {/* Status Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
      >
        {TABS.map((tab) => (
          <Pressable
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.tabActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Bookings List */}
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No bookings yet"
          message="Your bookings will appear here once you make a service request."
          actionLabel="Find a Service"
          onAction={() => router.push('/(tabs)/new-request')}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <BookingCard
              providerName={item.providers?.business_name || 'Provider'}
              serviceName={item.providers?.service_categories?.name || item.service_category}
              date={formatDate(item.booking_date)}
              time={formatTime(item.start_time)}
              area={item.location_text || item.providers?.area || ''}
              bookingCode={item.booking_code}
              status={item.status as any}
              onViewDetails={() => router.push({ pathname: '/booking-detail', params: { bookingId: item.id } })}
              onTrace={() => router.push({ pathname: '/agent-trace', params: { bookingId: item.id } })}
            />
          )}
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.textOnPrimary,
    fontWeight: typography.weights.bold,
  },
  list: {
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
});
