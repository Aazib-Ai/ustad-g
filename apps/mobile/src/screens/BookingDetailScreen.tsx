/**
 * BookingDetailScreen — Detailed view of a single booking from DB.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View, Linking, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, SecondaryButton } from '../components/ui';
import { TrustScoreBadge } from '../components/features';
import { getBookingById, cancelBooking, BookingWithProvider } from '../services/bookings';
import { colors, radii, spacing, typography, shadows, statusColors as themeStatusColors } from '../theme';

export default function BookingDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const [booking, setBooking] = useState<BookingWithProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => { loadBooking(); }, [params.bookingId]);

  const loadBooking = async () => {
    if (!params.bookingId) return;
    setLoading(true);
    const result = await getBookingById(params.bookingId);
    if (result.data) setBooking(result.data);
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleCancel = () => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel Booking', style: 'destructive', onPress: async () => {
        setCancelling(true);
        const result = await cancelBooking(booking!.id);
        if (result.error) Alert.alert('Error', result.error);
        else { Alert.alert('Cancelled', 'Your booking has been cancelled.'); router.back(); }
        setCancelling(false);
      }},
    ]);
  };

  const localStatusColors: Record<string, { bg: string; text: string }> = {
    confirmed: { bg: themeStatusColors.confirmed.bg, text: themeStatusColors.confirmed.text },
    completed: { bg: themeStatusColors.completed.bg, text: themeStatusColors.completed.text },
    cancelled: { bg: themeStatusColors.cancelled.bg, text: themeStatusColors.cancelled.text },
    pending: { bg: themeStatusColors.pending.bg, text: themeStatusColors.pending.text },
  };

  if (loading) {
    return <AppScreen><AppHeader title="Booking Details" onBack={() => router.back()} /><ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} /></AppScreen>;
  }
  if (!booking) {
    return <AppScreen><AppHeader title="Booking Details" onBack={() => router.back()} /><Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xxxl }}>Booking not found.</Text></AppScreen>;
  }

  const sc = localStatusColors[booking.status] || localStatusColors.pending;
  const prov = booking.providers;

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Booking Details" onBack={() => router.back()} />
        <View style={[styles.statusCard, shadows.md]}>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <Text style={[styles.statusText, { color: sc.text }]}>{booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}</Text>
          </View>
          <Text style={styles.bookingCode}>{booking.booking_code}</Text>
        </View>

        {prov && (
          <View style={[styles.card, shadows.sm]}>
            <Text style={styles.sectionTitle}>Provider</Text>
            <View style={styles.providerRow}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{prov.business_name.charAt(0)}</Text></View>
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{prov.business_name}</Text>
                <Text style={styles.providerCategory}>{prov.service_categories?.name || booking.service_category}</Text>
                <View style={styles.ratingRow}><Text style={styles.star}>★</Text><Text style={styles.rating}>{Number(prov.rating).toFixed(1)}</Text></View>
              </View>
              <TrustScoreBadge score={prov.trust_score} size="sm" />
            </View>

            {/* Contact Action Row */}
            <View style={styles.contactActionRow}>
              <Pressable
                style={[styles.contactBtn, styles.callBtn]}
                onPress={() => {
                  const phone = (prov as any).profiles?.phone;
                  if (phone) {
                    Linking.openURL(`tel:${phone}`);
                  } else {
                    Alert.alert('Not Available', 'Helpline support at 03180769805');
                  }
                }}
              >
                <Feather name="phone" size={14} color={colors.primary} />
                <Text style={styles.contactBtnText}>Call Provider</Text>
              </Pressable>

              <Pressable
                style={[styles.contactBtn, styles.chatBtn]}
                onPress={() => {
                  router.push({
                    pathname: '/chat-detail',
                    params: {
                      bookingId: booking.id,
                      senderId: booking.customer_id,
                      receiverId: (prov as any).user_id,
                      receiverName: prov.business_name,
                      receiverPhone: (prov as any).profiles?.phone || '',
                    },
                  });
                }}
              >
                <Feather name="message-square" size={14} color={colors.primary} />
                <Text style={styles.contactBtnText}>Chat Live</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={[styles.card, shadows.sm]}>
          <Text style={styles.sectionTitle}>Booking Information</Text>
          {[
            { label: 'Service', value: prov?.service_categories?.name || booking.service_category },
            { label: 'Date', value: formatDate(booking.booking_date) },
            { label: 'Time', value: formatTime(booking.start_time) },
            { label: 'Location', value: booking.location_text || prov?.area || '' },
            { label: 'Status', value: booking.status.charAt(0).toUpperCase() + booking.status.slice(1) },
          ].map((item, i) => (
            <View key={i} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        <PrimaryButton title="View Agent Trace 🔍" onPress={() => router.push({ pathname: '/agent-trace', params: { bookingId: booking.id } })} style={styles.actionBtn} />
        {booking.status === 'confirmed' && (
          <SecondaryButton title="Cancel Booking" onPress={handleCancel} loading={cancelling} style={styles.cancelBtn} />
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  statusCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, alignItems: 'center', marginBottom: spacing.lg },
  statusBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.full, marginBottom: spacing.sm },
  statusText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold },
  bookingCode: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extraBold, color: colors.accent, letterSpacing: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary, marginBottom: spacing.md },
  providerRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.accent },
  providerInfo: { flex: 1 },
  providerName: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary },
  providerCategory: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, marginTop: spacing.xxs },
  star: { fontSize: 12, color: colors.accent },
  rating: { fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, color: colors.textPrimary },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  infoValue: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  actionBtn: { marginBottom: spacing.sm },
  cancelBtn: {},
  contactActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: radii.lg,
  },
  callBtn: {
    backgroundColor: colors.accentLight,
  },
  chatBtn: {
    backgroundColor: colors.accent,
  },
  contactBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
});
