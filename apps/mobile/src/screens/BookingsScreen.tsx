/**
 * BookingsScreen — Customer's booking list with status tabs.
 *
 * Tabs: All | Upcoming | Completed | Cancelled
 * Each booking card shows provider, status badge, date, trace button.
 */

import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, EmptyState } from '../components/ui';
import { BookingCard } from '../components/features';
import { colors, radii, spacing, typography } from '../theme';

type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';
type TabFilter = 'all' | BookingStatus;

const TABS: { id: TabFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

// Demo bookings (will be replaced with Supabase data)
const DEMO_BOOKINGS = [
  {
    id: '1',
    providerName: 'CoolTech AC Services',
    serviceName: 'AC Technician',
    date: 'Tomorrow',
    time: '9:00 AM',
    area: 'G-13, Islamabad',
    bookingCode: 'UG-2026-001234',
    status: 'confirmed' as BookingStatus,
  },
  {
    id: '2',
    providerName: 'SparkFix Electricians',
    serviceName: 'Electrician',
    date: 'May 12',
    time: '2:00 PM',
    area: 'G-11, Islamabad',
    bookingCode: 'UG-2026-001189',
    status: 'completed' as BookingStatus,
  },
  {
    id: '3',
    providerName: 'ProPlumb Solutions',
    serviceName: 'Plumber',
    date: 'May 10',
    time: '11:00 AM',
    area: 'F-10, Islamabad',
    bookingCode: 'UG-2026-001102',
    status: 'cancelled' as BookingStatus,
  },
];

export default function BookingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabFilter>('all');

  const filtered = activeTab === 'all'
    ? DEMO_BOOKINGS
    : DEMO_BOOKINGS.filter((b) => b.status === activeTab);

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
      {filtered.length === 0 ? (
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
              {...item}
              onViewDetails={() => router.push('/booking-detail')}
              onTrace={() => router.push('/agent-trace')}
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
