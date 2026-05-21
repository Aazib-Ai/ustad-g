/**
 * BookingsScreen — 2026 redesign
 * Header matches ServiceBrowseScreen exactly:
 *   SafeAreaView (locked top block, cream bg) →
 *     Header row: Logo 52×52 + "My Bookings" 26px bold | count text
 *     Pill chips row: All / Upcoming / Completed / Cancelled
 *   Flex:1 content area below
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { getUserBookings, BookingWithProvider } from '../services/bookings';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
  statusColors,
} from '../theme';

// ─── Tab config ───────────────────────────────────────────────────────────────
type TabFilter = 'all' | 'confirmed' | 'completed' | 'cancelled';
type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

const TABS: { id: TabFilter; label: string }[] = [
  { id: 'all',       label: 'All' },
  { id: 'confirmed', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

// ─── Booking Card ─────────────────────────────────────────────────────────────
interface BookingCardProps {
  providerName: string;
  serviceName: string;
  date: string;
  time: string;
  area: string;
  bookingCode: string;
  status: BookingStatus;
  onViewDetails: () => void;
  onTrace: () => void;
}

function BookingCard({
  providerName, serviceName, date, time, area,
  bookingCode, status, onViewDetails, onTrace,
}: BookingCardProps) {
  const statusCfg = statusColors[status] || statusColors.pending;

  return (
    <View style={[card.wrap, shadows.sm]}>
      <View style={card.topRow}>
        <View style={card.avatar}>
          <Text style={card.avatarText}>{providerName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={card.info}>
          <Text style={card.providerName} numberOfLines={1}>{providerName}</Text>
          <Text style={card.serviceName} numberOfLines={1}>{serviceName}</Text>
        </View>
        <View style={[card.badge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[card.badgeText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
        </View>
      </View>

      <View style={card.divider} />

      <View style={card.meta}>
        <View style={card.metaRow}>
          <Feather name="calendar" size={13} color={colors.accent} />
          <Text style={card.metaText}>{date}{time ? `, ${time}` : ''}</Text>
        </View>
        {!!area && (
          <View style={card.metaRow}>
            <Feather name="map-pin" size={13} color={colors.accent} />
            <Text style={card.metaText}>{area}</Text>
          </View>
        )}
        <View style={card.metaRow}>
          <Feather name="hash" size={13} color={colors.textTertiary} />
          <Text style={[card.metaText, { color: colors.textTertiary }]}>{bookingCode}</Text>
        </View>
      </View>

      <View style={card.actions}>
        <Pressable
          style={({ pressed }) => [card.btn, card.btnOutline, pressed && card.btnPressed]}
          onPress={onViewDetails}
        >
          <Feather name="eye" size={13} color={colors.textPrimary} />
          <Text style={card.btnOutlineText}>Details</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [card.btn, card.btnAccent, pressed && card.btnPressed]}
          onPress={onTrace}
        >
          <Feather name="activity" size={13} color={colors.primary} />
          <Text style={card.btnAccentText}>AI Trace</Text>
        </Pressable>
      </View>
    </View>
  );
}

const card = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.ms,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: colors.accentDeep },
  info: { flex: 1, gap: 2 },
  providerName: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  serviceName: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500' },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.chip },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.sm },
  meta: { gap: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500', flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 10, borderRadius: radii.chip, minHeight: 40,
  },
  btnOutline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  btnAccent: { backgroundColor: colors.accentLight, borderWidth: 1, borderColor: colors.accentSoft },
  btnPressed: { opacity: 0.72 },
  btnOutlineText: { fontSize: typography.sizes.xs, fontWeight: '700', color: colors.textPrimary },
  btnAccentText: { fontSize: typography.sizes.xs, fontWeight: '700', color: colors.accentDeep },
});

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyBookings({ tab, onAction }: { tab: TabFilter; onAction: () => void }) {
  const msgs: Record<TabFilter, { title: string; sub: string }> = {
    all:       { title: 'No bookings yet',   sub: 'Request a service to get started.' },
    confirmed: { title: 'No upcoming jobs',  sub: 'Book a service and it will appear here.' },
    completed: { title: 'No completed jobs', sub: 'Completed bookings will show here.' },
    cancelled: { title: 'Nothing cancelled', sub: "You haven't cancelled any bookings." },
  };
  const { title, sub } = msgs[tab];
  return (
    <View style={empty.wrap}>
      <View style={empty.iconBox}>
        <Feather name="calendar" size={32} color={colors.accent} />
      </View>
      <Text style={empty.title}>{title}</Text>
      <Text style={empty.sub}>{sub}</Text>
      <Pressable style={empty.btn} onPress={onAction}>
        <Text style={empty.btnText}>Find a Service</Text>
        <Feather name="arrow-right" size={14} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const empty = StyleSheet.create({
  wrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: spacing.xl, paddingBottom: 80,
  },
  iconBox: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: spacing.xs, textAlign: 'center',
  },
  sub: {
    fontSize: typography.sizes.sm, color: colors.textSecondary,
    textAlign: 'center', marginBottom: spacing.xl, lineHeight: 20,
  },
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg, paddingVertical: 12,
    borderRadius: radii.button,
  },
  btnText: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.primary },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BookingsScreen() {
  const router  = useRouter();
  const { user, session } = useAuthStore();
  const isGuest = !session;
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [bookings, setBookings]   = useState<BookingWithProvider[]>([]);
  const [loading, setLoading]     = useState(!isGuest);

  const loadBookings = useCallback(async () => {
    if (!user?.id || isGuest) return;
    setLoading(true);
    const result = await getUserBookings(user.id);
    if (result.data) setBookings(result.data);
    setLoading(false);
  }, [user?.id, isGuest]);

  useFocusEffect(useCallback(() => { if (!isGuest) loadBookings(); }, [loadBookings, isGuest]));

  const filtered =
    activeTab === 'all'
      ? bookings
      : bookings.filter((b) => b.status === activeTab);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today    = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString())    return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h);
    return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED TOP BLOCK — header + chips (never moves) ══════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>

        {/* Header row */}
        <LockedHeader
          title="My Bookings"
          subtitle={loading ? 'Loading…' : `${filtered.length} total`}
          rightElement={
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable
                style={s.msgBtn}
                onPress={() => router.push('/customer-messages' as any)}
              >
                <Feather name="message-circle" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
          }
        />

        {/* Pill chip tabs */}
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
                  borderColor:     active ? colors.primary : colors.border,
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

      {/* ══ CONTENT AREA — flex:1 below locked header ════════════════════ */}
      <View style={s.contentArea}>
        {isGuest ? (
          <View style={s.guestWrap}>
            <View style={s.guestIcon}>
              <Feather name="calendar" size={32} color={colors.accent} />
            </View>
            <Text style={s.guestTitle}>Sign in to view bookings</Text>
            <Text style={s.guestSub}>Create an account or sign in to book services and track your appointments.</Text>
            <Pressable style={s.guestBtn} onPress={() => router.push('/(auth)/login')}>
              <Feather name="log-in" size={15} color={colors.textOnPrimary} />
              <Text style={s.guestBtnText}>Sign In</Text>
            </Pressable>
            <Pressable style={s.guestBtnOutline} onPress={() => router.push('/(auth)/register')}>
              <Text style={s.guestBtnOutlineText}>Create Account</Text>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={s.centerState}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={s.centerStateText}>Loading bookings…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <EmptyBookings tab={activeTab} onAction={() => router.push('/(tabs)/chat')} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[s.list, { paddingBottom: LIST_BOTTOM_PADDING }]}
            renderItem={({ item }) => (
              <BookingCard
                providerName={item.providers?.business_name || 'Provider'}
                serviceName={
                  item.providers?.service_categories?.name || item.service_category
                }
                date={formatDate(item.booking_date)}
                time={formatTime(item.start_time)}
                area={item.location_text || item.providers?.area || ''}
                bookingCode={item.booking_code}
                status={item.status as BookingStatus}
                onViewDetails={() =>
                  router.push({
                    pathname: '/booking-detail',
                    params: { bookingId: item.id },
                  })
                }
                onTrace={() =>
                  router.push({
                    pathname: '/agent-trace',
                    params: { bookingId: item.id },
                  })
                }
              />
            )}
          />
        )}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Messages button */
  msgBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
  },

  /* Locked header block — same pattern as ServiceBrowseScreen */
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingBottom: spacing.sm,
  },

  /* Header row */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  logoRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  countText: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  bellBtn: {
    position: 'relative',
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  bellBadge: {
    position: 'absolute', top: 8, right: 10,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#FF3B30',
  },

  /* Chips row — mirrors ServiceBrowse exactly */
  chipsScroll: { flexGrow: 0 },
  chipsRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  chip: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 17,          // true pill = borderRadius = height / 2
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  chipText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
  },

  /* Content area */
  contentArea: { flex: 1 },

  /* Loading / empty */
  centerState: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md,
  },
  centerStateText: {
    fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500',
  },

  /* List */
  list: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },

  /* Guest view */
  guestWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl, paddingBottom: 80 },
  guestIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  guestTitle: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.xs, textAlign: 'center' },
  guestSub: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: spacing.xl, fontWeight: '500' },
  guestBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, width: '80%', marginBottom: spacing.ms, ...shadows.md },
  guestBtnText: { fontSize: typography.sizes.md, fontWeight: '800', color: colors.textOnPrimary },
  guestBtnOutline: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 999, paddingVertical: 14, width: '80%', borderWidth: 1, borderColor: colors.border },
  guestBtnOutlineText: { fontSize: typography.sizes.md, fontWeight: '700', color: colors.textPrimary },
});
