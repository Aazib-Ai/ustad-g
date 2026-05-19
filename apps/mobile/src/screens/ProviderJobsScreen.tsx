/**
 * ProviderJobsScreen — Provider's jobs/bookings list
 * Mirrors BookingsScreen design with pill chip tabs for job status filtering.
 * Shows jobs assigned to the provider with action buttons.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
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
  statusColors,
} from '../theme';

type TabFilter = 'all' | 'confirmed' | 'completed' | 'cancelled';
type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

const TABS: { id: TabFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function ProviderJobsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [bookings, setBookings] = useState<BookingWithProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [providerId, setProviderId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

    const { data: provider } = await supabase
      .from('providers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (provider) {
      setProviderId(provider.id);
      const result = await getProviderBookings(provider.id);
      if (result.data) setBookings(result.data);
    }
    setLoading(false);
  }, [user?.id]);

  useFocusEffect(useCallback(() => { loadBookings(); }, [loadBookings]));

  const filtered = activeTab === 'all'
    ? bookings
    : bookings.filter(b => b.status === activeTab);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (t: string) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const handleMarkComplete = (bookingId: string) => {
    Alert.alert('Complete Job', 'Mark this job as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          await supabase.from('bookings').update({ status: 'completed' }).eq('id', bookingId);
          loadBookings();
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER + CHIPS ══════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="My Jobs"
          subtitle={loading ? 'Loading…' : `${filtered.length} total`}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
          style={s.chipsScroll}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={[s.chip, {
                  backgroundColor: active ? colors.primary : '#FFFFFF',
                  borderColor: active ? colors.primary : colors.border,
                }]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[s.chipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <View style={s.contentArea}>
        {loading ? (
          <View style={s.centerState}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={s.centerStateText}>Loading jobs…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={s.emptyWrap}>
            <View style={s.emptyIcon}>
              <Feather name="briefcase" size={32} color={colors.accent} />
            </View>
            <Text style={s.emptyTitle}>No jobs found</Text>
            <Text style={s.emptySub}>
              {activeTab === 'all'
                ? 'New job requests will appear here when customers book your services.'
                : `No ${activeTab} jobs at the moment.`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[s.list, { paddingBottom: LIST_BOTTOM_PADDING }]}
            renderItem={({ item }) => {
              const statusCfg = statusColors[item.status as BookingStatus] || statusColors.pending;
              const customerProfile = (item as any).profiles;
              return (
                <View style={[s.jobCard, shadows.sm]}>
                  <View style={s.jobTop}>
                    <View style={s.jobAvatar}>
                      <Text style={s.jobAvatarText}>
                        {(customerProfile?.full_name || 'Customer').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={s.jobInfo}>
                      <Text style={s.jobService} numberOfLines={1}>
                        {item.providers?.service_categories?.name || item.service_category}
                      </Text>
                      <Text style={s.jobCustomer} numberOfLines={1}>
                        {customerProfile?.full_name || 'Customer Partner'} • {item.booking_code}
                      </Text>
                    </View>
                    <View style={[s.jobBadge, { backgroundColor: statusCfg.bg }]}>
                      <Text style={[s.jobBadgeText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
                    </View>
                  </View>

                  <View style={s.jobDivider} />

                  <View style={s.jobMetas}>
                    <View style={s.jobMetaRow}>
                      <Feather name="calendar" size={13} color={colors.accent} />
                      <Text style={s.jobMetaText}>
                        {formatDate(item.booking_date)}{item.start_time ? `, ${formatTime(item.start_time)}` : ''}
                      </Text>
                    </View>
                    {(item.location_text || item.providers?.area) && (
                      <View style={s.jobMetaRow}>
                        <Feather name="map-pin" size={13} color={colors.accent} />
                        <Text style={s.jobMetaText}>{item.location_text || item.providers?.area}</Text>
                      </View>
                    )}
                  </View>

                  <View style={s.jobActions}>
                    {/* Call Customer icon button */}
                    {!!customerProfile?.phone && (
                      <Pressable
                        style={[s.iconBtn, s.callBtn, shadows.sm]}
                        onPress={() => Linking.openURL(`tel:${customerProfile.phone}`)}
                      >
                        <Feather name="phone" size={14} color={colors.primary} />
                      </Pressable>
                    )}

                    {/* Live Chat with Customer */}
                    <Pressable
                      style={[s.iconBtn, s.chatBtn, shadows.sm]}
                      onPress={() => {
                        router.push({
                          pathname: '/chat-detail',
                          params: {
                            bookingId: item.id,
                            senderId: user?.id,
                            receiverId: item.customer_id,
                            receiverName: customerProfile?.full_name || 'Customer Partner',
                            receiverPhone: customerProfile?.phone || '',
                          },
                        });
                      }}
                    >
                      <Feather name="message-square" size={14} color={colors.primary} />
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [s.btn, s.btnOutline, pressed && s.btnPressed]}
                      onPress={() => router.push({ pathname: '/booking-detail', params: { bookingId: item.id } } as any)}
                    >
                      <Feather name="eye" size={13} color={colors.textPrimary} />
                      <Text style={s.btnOutlineText}>Details</Text>
                    </Pressable>
                    {item.status === 'confirmed' && (
                      <Pressable
                        style={({ pressed }) => [s.btn, s.btnAccent, pressed && s.btnPressed]}
                        onPress={() => handleMarkComplete(item.id)}
                      >
                        <Feather name="check" size={13} color={colors.accentDeep} />
                        <Text style={s.btnAccentText}>Complete</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  logoRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  countText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textTertiary },
  bellBtn: { position: 'relative', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  bellBadge: { position: 'absolute', top: 8, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },

  /* Chips */
  chipsScroll: { flexGrow: 0 },
  chipsRow: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.xs, alignItems: 'center' },
  chip: { height: 34, paddingHorizontal: 16, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: typography.sizes.sm, fontWeight: '600' },

  /* Content */
  contentArea: { flex: 1 },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  centerStateText: { fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500' },

  /* Empty */
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl, paddingBottom: 80 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.xs, textAlign: 'center' },
  emptySub: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },

  /* List */
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },

  /* Job card */
  jobCard: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.ms },
  jobTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  jobAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  jobAvatarText: { fontSize: 18, fontWeight: '800', color: colors.accentDeep },
  jobInfo: { flex: 1, gap: 2 },
  jobService: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  jobCustomer: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500' },
  jobBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.chip },
  jobBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  jobDivider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.sm },
  jobMetas: { gap: 6 },
  jobMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  jobMetaText: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500', flex: 1 },
  jobActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: radii.chip, minHeight: 40 },
  btnOutline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  btnAccent: { backgroundColor: colors.accentLight, borderWidth: 1, borderColor: colors.accentSoft },
  btnPressed: { opacity: 0.72 },
  btnOutlineText: { fontSize: typography.sizes.xs, fontWeight: '700', color: colors.textPrimary },
  btnAccentText: { fontSize: typography.sizes.xs, fontWeight: '700', color: colors.accentDeep },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  chatBtn: {
    backgroundColor: colors.accent,
  },
});
