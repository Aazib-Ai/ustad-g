/**
 * ProviderDashboardScreen — Main provider home/dashboard
 * Shows stats, earnings overview, upcoming jobs, quick actions.
 * Matches customer HomeScreen design pattern with locked header.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  const [isAvailable, setIsAvailable] = useState(true);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  // Animated gradient for stat cards
  const gradientAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(gradientAnim, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(gradientAnim, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const rawName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Provider');
  const firstName = rawName.split(' ')[0];

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

    console.log('[ProviderDashboard] Fetching provider record for user_id:', user.id);
    const { data: provider, error } = await supabase
      .from('providers')
      .select('*, service_categories(name, icon)')
      .eq('user_id', user.id)
      .single();

    if (error) {
      console.warn('[ProviderDashboard] Error fetching provider:', error.message);
    }

    if (provider) {
      console.log('[ProviderDashboard] Provider record found:', provider);
      setProviderData(provider);
      setIsAvailable(provider.status === 'available');
      const result = await getProviderBookings(provider.id);
      if (result.data) setBookings(result.data);
    } else {
      console.warn('[ProviderDashboard] No provider row found. Auto-creating a default provider profile...');
      try {
        const { data: categories } = await supabase
          .from('service_categories')
          .select('id')
          .limit(1);
        const defaultCatId = categories?.[0]?.id || null;

        const { data: newProvider, error: createError } = await supabase
          .from('providers')
          .insert({
            user_id: user.id,
            business_name: profile?.full_name || user.email?.split('@')[0] || 'My Business',
            category_id: defaultCatId,
            area: profile?.area || '',
            city: profile?.city || '',
            status: 'available',
            verified: false,
            trust_score: 50,
            rating: 5.0,
            completed_jobs: 0,
            response_time_minutes: 30,
          })
          .select()
          .single();

        if (newProvider) {
          console.log('[ProviderDashboard] Successfully auto-created provider row:', newProvider);
          const { data: refetchedProvider } = await supabase
            .from('providers')
            .select('*, service_categories(name, icon)')
            .eq('user_id', user.id)
            .single();

          setProviderData(refetchedProvider || newProvider);
          setIsAvailable(true);
          const result = await getProviderBookings(newProvider.id);
          if (result.data) setBookings(result.data);
        } else {
          console.error('[ProviderDashboard] Auto-create failed:', createError?.message);
        }
      } catch (err: any) {
        console.error('[ProviderDashboard] Auto-create exception:', err.message);
      }
    }
    setLoading(false);
  }, [user?.id, profile]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const upcomingBookings = bookings.filter(b => b.status === 'confirmed');
  const completedCount = bookings.filter(b => b.status === 'completed').length;
  const todayBookings = upcomingBookings.filter(b => {
    const today = new Date().toISOString().split('T')[0];
    return b.booking_date === today;
  });

  const hasJobs = providerData && providerData.completed_jobs > 0;
  const stats = [
    { label: 'Trust Score', value: hasJobs && providerData.trust_score ? `${providerData.trust_score}%` : '—', icon: 'shield' as const, color: colors.success },
    { label: 'Rating', value: hasJobs && providerData.rating ? Number(providerData.rating).toFixed(1) : '—', icon: 'star' as const, color: colors.accent },
    { label: 'Jobs Done', value: providerData?.completed_jobs?.toString() || '0', icon: 'check-circle' as const, color: colors.accentDeep },
    { label: 'Upcoming', value: upcomingBookings.length.toString(), icon: 'calendar' as const, color: colors.textPrimary },
  ];

  const quickActions = [
    { icon: 'clock' as const, label: 'Availability', route: '/provider-availability' },
    { icon: 'calendar' as const, label: 'My Jobs', route: '/(provider-tabs)/provider-jobs' },
    { icon: 'message-circle' as const, label: 'Messages', route: '/(provider-tabs)/provider-messages' },
    { icon: 'user' as const, label: 'Profile', route: '/(provider-tabs)/provider-profile' },
  ];

  const handleToggleAvailability = async (val: boolean) => {
    if (!providerData?.id) {
      console.warn('[Availability] No provider data found');
      return;
    }
    setTogglingAvailability(true);
    setIsAvailable(val);
    const newStatus = val ? 'available' : 'offline';
    console.log('[Availability] Updating status to:', newStatus, 'for provider:', providerData.id);
    const { error, data } = await supabase
      .from('providers')
      .update({ status: newStatus })
      .eq('id', providerData.id)
      .select();
    if (error) {
      console.error('[Availability] Update failed:', error.message, error.code, error.details);
      Alert.alert('Error', `Failed to update availability: ${error.message}`);
      setIsAvailable(!val);
    } else {
      console.log('[Availability] Updated successfully:', data);
    }
    setTogglingAvailability(false);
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
            {/* Stats Grid — Animated Gradient Cards */}
            <View style={s.statsGrid}>
              {stats.map((stat, i) => {
                const GRADIENT_COMBOS = [
                  ['#1C1C1C', '#2D2D2D', '#3A3A3A'] as const,
                  ['#1A1A2E', '#16213E', '#0F3460'] as const,
                  ['#2B1B3D', '#3B1D5E', '#4A2175'] as const,
                  ['#1B2838', '#203A43', '#2C5364'] as const,
                ];
                const gradient = GRADIENT_COMBOS[i % GRADIENT_COMBOS.length];
                return (
                  <Animated.View
                    key={i}
                    style={[s.statCard, shadows.md, { transform: [{ scale: gradientAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.02, 1] }) }] }]}
                  >
                    <LinearGradient
                      colors={[...gradient]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={s.statGradient}
                    >
                      <View style={[s.statIconWrap, { backgroundColor: `${stat.color}30` }]}>
                        <Feather name={stat.icon} size={18} color={stat.color} />
                      </View>
                      <Text style={s.statValue}>{stat.value}</Text>
                      <Text style={s.statLabel}>{stat.label}</Text>
                    </LinearGradient>
                  </Animated.View>
                );
              })}
            </View>

            {/* Availability Toggle */}
            <View style={[s.availabilityCard, shadows.sm]}>
              <View style={s.availabilityLeft}>
                <View style={[s.availabilityDot, { backgroundColor: isAvailable ? '#22C55E' : '#EF4444' }]} />
                <View>
                  <Text style={s.availabilityTitle}>
                    {isAvailable ? 'You are Available' : 'You are Offline'}
                  </Text>
                  <Text style={s.availabilitySub}>
                    {isAvailable ? 'Customers can see and book you' : 'You are hidden from customers'}
                  </Text>
                </View>
              </View>
              <Switch
                value={isAvailable}
                onValueChange={handleToggleAvailability}
                disabled={togglingAvailability}
                trackColor={{ false: '#E5E7EB', true: '#86EFAC' }}
                thumbColor={isAvailable ? '#22C55E' : '#9CA3AF'}
              />
            </View>

            {/* Quick Actions */}
            <Text style={s.sectionTitle}>Quick Actions</Text>
            <View style={s.actionsGrid}>
              {quickActions.map((action, i) => (
                <Pressable
                  key={i}
                  style={[s.actionCard, shadows.sm]}
                  onPress={() => router.push(action.route as any)}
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
                  <Text style={s.earningsLabel}>This Week (Est.)</Text>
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
    width: '47.5%', borderRadius: radii.card, overflow: 'hidden',
  },
  statGradient: {
    padding: spacing.md, alignItems: 'center', gap: 6, minHeight: 130, justifyContent: 'center',
  },
  statIconWrap: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: '800', color: '#FFFFFF' },
  statLabel: { fontSize: typography.sizes.xxs, fontWeight: '600', color: 'rgba(255,255,255,0.65)', textTransform: 'uppercase', letterSpacing: 0.5 },

  /* Availability Toggle */
  availabilityCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
    marginBottom: spacing.lg,
  },
  availabilityLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  availabilityDot: { width: 12, height: 12, borderRadius: 6 },
  availabilityTitle: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  availabilitySub: { fontSize: typography.sizes.xxs, color: colors.textSecondary, fontWeight: '500', marginTop: 2 },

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
