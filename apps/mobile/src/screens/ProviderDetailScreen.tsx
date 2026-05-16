/**
 * ProviderDetailScreen — Detailed provider view with services, slots, reviews.
 * Modal presentation.
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, MetricPill, SectionHeader } from '../components/ui';
import { TrustScoreBadge } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';

const AVAILABLE_SLOTS = ['9:00 AM', '10:00 AM', '11:00 AM', '2:00 PM', '3:00 PM'];

export default function ProviderDetailScreen() {
  const router = useRouter();
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Provider Details" onBack={() => router.back()} />

        {/* Provider Header Card */}
        <View style={[styles.headerCard, shadows.md]}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>C</Text>
              <View style={styles.verifiedDot}>
                <Text style={styles.verifiedIcon}>✓</Text>
              </View>
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>CoolTech AC Services</Text>
              <Text style={styles.category}>AC Technician</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.star}>★</Text>
                <Text style={styles.ratingVal}>4.9</Text>
                <Text style={styles.ratingCount}>(120 reviews)</Text>
              </View>
            </View>
            <TrustScoreBadge score={98} size="lg" />
          </View>

          {/* Metrics */}
          <View style={styles.metrics}>
            <MetricPill icon="📍" label="G-13" value="0.6 km" variant="subtle" />
            <MetricPill value="120+" label="Jobs" variant="accent" />
            <MetricPill icon="⏱️" label="~15 min" variant="surface" />
          </View>
        </View>

        {/* About */}
        <SectionHeader title="About" />
        <View style={[styles.aboutCard, shadows.sm]}>
          <Text style={styles.aboutText}>
            Professional AC installation, repair, and maintenance services. 
            Serving Islamabad for 5+ years. Specializing in split AC, 
            window AC, and central air conditioning systems.
          </Text>
        </View>

        {/* Services */}
        <SectionHeader title="Services & Pricing" />
        <View style={[styles.servicesCard, shadows.sm]}>
          {[
            { name: 'AC Repair', price: 'Rs. 1,500 - 3,000' },
            { name: 'AC Installation', price: 'Rs. 3,000 - 5,000' },
            { name: 'AC Servicing', price: 'Rs. 1,000 - 2,000' },
            { name: 'Gas Refill', price: 'Rs. 2,000 - 4,000' },
          ].map((svc, i) => (
            <View key={i} style={[styles.serviceRow, i < 3 && styles.serviceRowBorder]}>
              <Text style={styles.serviceName}>{svc.name}</Text>
              <Text style={styles.servicePrice}>{svc.price}</Text>
            </View>
          ))}
        </View>

        {/* Available Slots */}
        <SectionHeader title="Available Tomorrow" />
        <View style={styles.slotsRow}>
          {AVAILABLE_SLOTS.map((slot) => (
            <Pressable
              key={slot}
              style={[styles.slot, selectedSlot === slot && styles.slotSelected]}
              onPress={() => setSelectedSlot(slot)}
            >
              <Text style={[styles.slotText, selectedSlot === slot && styles.slotTextSelected]}>
                {slot}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Book Button */}
        <PrimaryButton
          title={selectedSlot ? `Book at ${selectedSlot}` : 'Select a time slot'}
          onPress={() => router.push('/booking-confirmation')}
          disabled={!selectedSlot}
          icon="📅"
          style={styles.bookBtn}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: colors.accent },
  verifiedDot: {
    position: 'absolute', bottom: -2, right: -2,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surface,
  },
  verifiedIcon: { fontSize: 11, color: colors.textOnAccent, fontWeight: '800' },
  info: { flex: 1 },
  name: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textPrimary },
  category: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  star: { fontSize: 14, color: colors.accent },
  ratingVal: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  ratingCount: { fontSize: typography.sizes.xs, color: colors.textTertiary },
  metrics: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  aboutCard: {
    backgroundColor: colors.surface, borderRadius: radii.xl,
    padding: spacing.lg, marginBottom: spacing.lg,
  },
  aboutText: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 22 },
  servicesCard: {
    backgroundColor: colors.surface, borderRadius: radii.xl,
    overflow: 'hidden', marginBottom: spacing.lg,
  },
  serviceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
  },
  serviceRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  serviceName: { fontSize: typography.sizes.md, color: colors.textPrimary },
  servicePrice: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.accent },
  slotsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  slot: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radii.full, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  slotSelected: { borderColor: colors.accent, backgroundColor: colors.accentLight },
  slotText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: colors.textSecondary },
  slotTextSelected: { color: colors.accentDark, fontWeight: typography.weights.bold },
  bookBtn: { marginTop: spacing.sm },
});
