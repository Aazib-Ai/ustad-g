/**
 * ProviderDetailScreen — Detailed provider view with services, slots, reviews.
 * Fetches real data from Supabase. Books via booking-actions Edge Function.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { AppScreen, AppHeader, PrimaryButton, MetricPill, SectionHeader } from '../components/ui';
import AuthGateModal from '../components/ui/AuthGateModal';
import { TrustScoreBadge } from '../components/features';
import { getProviderById, getProviderSlots } from '../services/providers';
import { createBooking } from '../services/bookings';
import { useAuthStore } from '../store/authStore';
import { colors, radii, shadows, spacing, typography } from '../theme';
import type { Provider, ProviderService, AvailabilitySlot } from '../../../../packages/shared/types';

export default function ProviderDetailScreen() {
  const router = useRouter();
  const { user, session } = useAuthStore();
  const isGuest = !session;
  const params = useLocalSearchParams<{ providerId?: string; sessionId?: string; serviceType?: string; requestDate?: string; slots?: string }>();

  const [provider, setProvider] = useState<(Provider & { service_categories?: { name: string } }) | null>(null);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [gateVisible, setGateVisible] = useState(false);

  // Pre-passed slots from matching screen
  const preSlots = useMemo(() => {
    try { return params.slots ? JSON.parse(params.slots) : []; } catch { return []; }
  }, [params.slots]);

  useEffect(() => {
    loadProvider();
  }, [params.providerId]);

  const loadProvider = async () => {
    if (!params.providerId) return;
    setLoading(true);
    const result = await getProviderById(params.providerId);
    if (result.provider) setProvider(result.provider as any);
    if (result.services) setServices(result.services);

    // Use pre-passed slots or fetch from DB
    if (preSlots.length) {
      setSlots(preSlots);
    } else {
      const slotResult = await getProviderSlots(params.providerId, params.requestDate);
      if (slotResult.data) setSlots(slotResult.data);
    }
    setLoading(false);
  };

  const formatTime = (t: string) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const handleBook = async () => {
    // Auth gate — guests must sign in to book
    if (isGuest) {
      setGateVisible(true);
      return;
    }
    if (!selectedSlot || !provider || booking) return;
    setBooking(true);
    try {
      const result = await createBooking({
        providerId: provider.id,
        slotId: selectedSlot.id,
        serviceType: params.serviceType || (provider as any).service_categories?.name || '',
        date: selectedSlot.slot_date || params.requestDate || '',
        time: selectedSlot.start_time,
        area: provider.area,
        locationText: `${provider.area}, ${provider.city}`,
      });
      if (result.error) {
        Alert.alert('Booking Failed', result.error);
      } else if (result.data) {
        router.push({
          pathname: '/booking-confirmation',
          params: {
            bookingCode: result.data.booking_code,
            providerName: result.data.provider_name || provider.business_name,
            serviceType: result.data.service_category,
            date: result.data.date,
            time: formatTime(result.data.start_time || result.data.time),
            area: result.data.area || provider.area,
            trustScore: String(provider.trust_score),
            sessionId: params.sessionId || '',
          },
        });
      }
    } catch (e) {
      Alert.alert('Error', 'Booking failed. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <AppScreen>
        <AppHeader title="Provider Details" onBack={() => router.back()} />
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} />
      </AppScreen>
    );
  }

  if (!provider) {
    return (
      <AppScreen>
        <AppHeader title="Provider Details" onBack={() => router.back()} />
        <Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xxxl }}>Provider not found.</Text>
      </AppScreen>
    );
  }

  const catName = (provider as any).service_categories?.name || params.serviceType || '';

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Provider Details" onBack={() => router.back()} />
        {/* Header Card */}
        <View style={[styles.headerCard, shadows.md]}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{provider.business_name.charAt(0)}</Text>
              {provider.verified && (<View style={styles.verifiedDot}><Feather name="check" size={10} color={colors.textOnAccent} /></View>)}
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{provider.business_name}</Text>
              <Text style={styles.category}>{catName}</Text>
              <View style={styles.ratingRow}>
                <Feather name="star" size={13} color={colors.accent} />
                <Text style={styles.ratingVal}>{Number(provider.rating).toFixed(1)}</Text>
                <Text style={styles.ratingCount}>({provider.completed_jobs} jobs)</Text>
              </View>
            </View>
            <TrustScoreBadge score={provider.trust_score} size="lg" />
          </View>
          <View style={styles.metrics}>
            <MetricPill iconName="map-pin" label={provider.area} value={provider.city} variant="subtle" />
            <MetricPill value={`${provider.completed_jobs}+`} label="Jobs" variant="accent" />
            <MetricPill iconName="clock" label={`~${provider.response_time_minutes || 30} min`} variant="surface" />
          </View>
        </View>

        {/* About */}
        {provider.address && (
          <>
            <SectionHeader title="Address" />
            <View style={[styles.aboutCard, shadows.sm]}><Text style={styles.aboutText}>{provider.address}</Text></View>
          </>
        )}

        {/* Services */}
        {services.length > 0 && (
          <>
            <SectionHeader title="Services & Pricing" />
            <View style={[styles.servicesCard, shadows.sm]}>
              {services.map((svc, i) => (
                <View key={svc.id} style={[styles.serviceRow, i < services.length - 1 && styles.serviceRowBorder]}>
                  <Text style={styles.serviceName}>{svc.service_name}</Text>
                  <Text style={styles.servicePrice}>Rs. {svc.base_price.toLocaleString()}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Slots */}
        <SectionHeader title="Available Slots" />
        {slots.length === 0 ? (
          <Text style={styles.noSlots}>No available slots found.</Text>
        ) : (
          <View style={styles.slotsRow}>
            {slots.map((slot) => {
              const isSelected = selectedSlot?.id === slot.id;
              return (
                <Pressable key={slot.id} style={[styles.slot, isSelected && styles.slotSelected]} onPress={() => setSelectedSlot(slot)}>
                  <Text style={[styles.slotText, isSelected && styles.slotTextSelected]}>{formatTime(slot.start_time)}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Book */}
        <PrimaryButton
          title={booking ? 'Booking...' : selectedSlot ? `Book at ${formatTime(selectedSlot.start_time)}` : 'Select a time slot'}
          onPress={handleBook}
          disabled={!selectedSlot || booking}
          loading={booking}
          iconName="calendar"
          style={styles.bookBtn}
        />
      </ScrollView>
      <AuthGateModal
        visible={gateVisible}
        onClose={() => setGateVisible(false)}
        action="book this provider"
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  headerCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.lg },
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  avatarText: { fontSize: 26, fontWeight: '800', color: colors.accent },
  verifiedDot: { position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
  verifiedIcon: { fontSize: 11, color: colors.textOnAccent, fontWeight: '800' },
  info: { flex: 1 },
  name: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textPrimary },
  category: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  ratingVal: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  ratingCount: { fontSize: typography.sizes.xs, color: colors.textTertiary },
  metrics: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  aboutCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.lg },
  aboutText: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 22 },
  servicesCard: { backgroundColor: colors.surface, borderRadius: radii.xl, overflow: 'hidden', marginBottom: spacing.lg },
  serviceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  serviceRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  serviceName: { fontSize: typography.sizes.md, color: colors.textPrimary },
  servicePrice: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.accent },
  noSlots: { textAlign: 'center', color: colors.textTertiary, fontSize: typography.sizes.sm, paddingVertical: spacing.lg },
  slotsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  slot: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.chip, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  slotSelected: { borderColor: colors.accent, backgroundColor: colors.accentLight },
  slotText: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textSecondary },
  slotTextSelected: { color: colors.accentDeep, fontWeight: '700' },
  bookBtn: { marginTop: spacing.sm },
});
