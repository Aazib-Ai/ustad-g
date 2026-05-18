/**
 * ProviderDashboardScreen — Main provider home/dashboard
 * Shows stats, earnings overview, upcoming jobs, quick actions.
 * Matches customer HomeScreen design pattern with locked header.
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { getProviderBookings, BookingWithProvider } from '../services/bookings';
import { supabase } from '../lib/supabase';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

export default function ProviderDashboardScreen() {
  const router = useRouter();
  const { profile, user } = useAuthStore();
  const [providerData, setProviderData] = useState<any>(null);
  const [bookings, setBookings] = useState<BookingWithProvider[]>([]);
  const [loading, setLoading] = useState(true);

  const rawName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Provider');
  const firstName = rawName.split(' ')[0];

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

    const { data: provider } = await supabase
      .from('providers')
      .select('*, service_categories(name, icon)')
      .eq('user_id', user.id)
      .single();

    if (provider) {
      setProviderData(provider);
      const result = await getProviderBookings(provider.id);
      if (result.data) setBookings(result.data);
    }
    setLoading(false);
  }, [user?.id]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const upcomingBookings = bookings.filter(b => b.status === 'confirmed');
  const completedCount = bookings.filter(b => b.status === 'completed').length;
  const todayBookings = upcomingBookings.filter(b => {
    const today = new Date().toISOString().split('T')[0];
    return b.booking_date === today;
  });

  const stats = [
    { label: 'Trust Score', value: providerData?.trust_score?.toString() || '—', icon: 'shield' as const, color: colors.success },
    { label: 'Rating', value: providerData ? Number(providerData.rating || 0).toFixed(1) : '—', icon: 'star' as const, color: colors.accent },
    { label: 'Jobs Done', value: providerData?.completed_jobs?.toString() || '0', icon: 'check-circle' as const, color: colors.accentDeep },
    { label: 'Upcoming', value: upcomingBookings.length.toString(), icon: 'calendar' as const, color: colors.textPrimary },
  ];

  const quickActions = [
    { icon: 'calendar' as const, label: 'My Jobs', route: '/(provider-tabs)/provider-jobs' },
    { icon: 'message-circle' as const, label: 'Messages', route: '/(provider-tabs)/provider-messages' },
    { icon: 'user' as const, label: 'Profile', route: '/(provider-tabs)/provider-profile' },
    { icon: 'clock' as const, label: 'Availability', route: null },
  ];

  const formatDate = (d: string) => {
    if (!d) return '';
    const date = new Date(d + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (t: string) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Ustad G"
          subtitle="Provider Portal"
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting */}
        <View style={s.greetingWrap}>
          <Text style={s.greeting}>Hello, <Text style={s.greetingName}>{firstName}!</Text></Text>
          <Text style={s.greetingSub}>
            {todayBookings.length > 0
              ? `You have ${todayBookings.length} job${todayBookings.length > 1 ? 's' : ''} today`
              : 'No jobs scheduled for today'}
          </Text>
        </View>

        {loading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={s.loadingText}>Loading dashboard…</Text>
          </View>
        ) : (
          <>
            {/* Stats Grid */}
            <View style={s.statsGrid}>
              {stats.map((stat, i) => (
                <View key={i} style={[s.statCard, shadows.sm]}>
                  <View style={[s.statIconWrap, { backgroundColor: `${stat.color}15` }]}>
                    <Feather name={stat.icon} size={18} color={stat.color} />
                  </View>
                  <Text style={s.statValue}>{stat.value}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {/* Quick Actions */}
            <Text style={s.sectionTitle}>Quick Actions</Text>
            <View style={s.actionsGrid}>
              {quickActions.map((action, i) => (
                <Pressable
                  key={i}
                  style={[s.actionCard, shadows.sm]}
                  onPress={() => action.route && router.push(action.route as any)}
                >
                  <View style={s.actionIcon}>
                    <Feather name={action.icon} size={20} color={colors.accent} />
                  </View>
                  <Text style={s.actionLabel}>{action.label}</Text>
                </Pressable>
              ))}
            </View>

            {/* Today's Jobs */}
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Upcoming Jobs</Text>
              {upcomingBookings.length > 0 && (
                <Pressable onPress={() => router.push('/(provider-tabs)/provider-jobs' as any)}>
                  <Text style={s.sectionLink}>View All</Text>
                </Pressable>
              )}
            </View>

            {upcomingBookings.length === 0 ? (
              <View style={[s.emptyCard, shadows.sm]}>
                <View style={s.emptyIcon}>
                  <Feather name="inbox" size={28} color={colors.accent} />
                </View>
                <Text style={s.emptyTitle}>No upcoming jobs</Text>
                <Text style={s.emptySub}>New job requests will appear here.</Text>
              </View>
            ) : (
              upcomingBookings.slice(0, 3).map((booking) => (
                <Pressable
                  key={booking.id}
                  style={[s.jobCard, shadows.sm]}
                  onPress={() => router.push({ pathname: '/booking-detail', params: { bookingId: booking.id } } as any)}
                >
                  <View style={s.jobTop}>
                    <View style={s.jobAvatar}>
                      <Text style={s.jobAvatarText}>
                        {(booking.service_category || 'S').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={s.jobInfo}>
                      <Text style={s.jobService} numberOfLines={1}>
                        {booking.providers?.service_categories?.name || booking.service_category}
                      </Text>
                      <View style={s.jobMeta}>
                        <Feather name="calendar" size={11} color={colors.accent} />
                        <Text style={s.jobMetaText}>
                          {formatDate(booking.booking_date)}, {formatTime(booking.start_time)}
                        </Text>
                      </View>
                    </View>
                    <View style={s.jobBadge}>
                      <Text style={s.jobBadgeText}>Confirmed</Text>
                    </View>
                  </View>
                  {booking.location_text && (
                    <View style={s.jobLocation}>
                      <Feather name="map-pin" size={11} color={colors.textTertiary} />
                      <Text style={s.jobLocationText}>{booking.location_text}</Text>
                    </View>
                  )}
                </Pressable>
              ))
            )}

            {/* Earnings placeholder */}
            <Text style={s.sectionTitle}>Earnings Overview</Text>
            <View style={[s.earningsCard, shadows.sm]}>
              <View style={s.earningsRow}>
                <View style={s.earningsItem}>
                  <Text style={s.earningsLabel}>This Week</Text>
                  <Text style={s.earningsValue}>Rs. {completedCount > 0 ? (completedCount * 1500).toLocaleString() : '0'}</Text>
                </View>
                <View style={s.earningsDivider} />
                <View style={s.earningsItem}>
                  <Text style={s.earningsLabel}>Total Jobs</Text>
                  <Text style={s.earningsValue}>{providerData?.completed_jobs || 0}</Text>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  },
  logoRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  headerSub: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textTertiary },
  bellBtn: {
    position: 'relative', width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  bellBadge: {
    position: 'absolute', top: 8, right: 10,
    width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30',
  },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Greeting */
  greetingWrap: { marginBottom: spacing.lg },
  greeting: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 4 },
  greetingName: { fontWeight: '600', color: colors.textSecondary },
  greetingSub: { fontSize: typography.sizes.md, color: colors.textSecondary, fontWeight: '500' },

  /* Loading */
  loadingWrap: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.md },
  loadingText: { fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500' },

  /* Stats */
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: {
    width: '47.5%', backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'center', gap: 6,
  },
  statIconWrap: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: '800', color: colors.textPrimary },
  statLabel: { fontSize: typography.sizes.xxs, fontWeight: '600', color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5 },

  /* Actions */
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  actionCard: {
    width: '47.5%', backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: spacing.ms, minHeight: 60,
  },
  actionIcon: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  actionLabel: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },

  /* Section */
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.ms },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.ms },
  sectionLink: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.accent },

  /* Empty */
  emptyCard: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.xl,
    alignItems: 'center', marginBottom: spacing.lg,
  },
  emptyIcon: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.ms,
  },
  emptyTitle: { fontSize: typography.sizes.md, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  emptySub: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500' },

  /* Job card */
  jobCard: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
    marginBottom: spacing.ms,
  },
  jobTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  jobAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center',
  },
  jobAvatarText: { fontSize: 16, fontWeight: '800', color: colors.accentDeep },
  jobInfo: { flex: 1 },
  jobService: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  jobMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  jobMetaText: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textSecondary },
  jobBadge: {
    backgroundColor: colors.successLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.chip,
  },
  jobBadgeText: { fontSize: 10, fontWeight: '700', color: colors.success },
  jobLocation: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider },
  jobLocationText: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary },

  /* Earnings */
  earningsCard: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
    marginBottom: spacing.lg,
  },
  earningsRow: { flexDirection: 'row', alignItems: 'center' },
  earningsItem: { flex: 1, alignItems: 'center' },
  earningsLabel: { fontSize: typography.sizes.xxs, fontWeight: '600', color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  earningsValue: { fontSize: typography.sizes.xl, fontWeight: '800', color: colors.textPrimary },
  earningsDivider: { width: 1, height: 40, backgroundColor: colors.divider },
});
