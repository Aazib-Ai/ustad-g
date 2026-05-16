/**
 * ProviderMatchingScreen — Shows matched providers from the AI pipeline.
 *
 * Displays ranked providers with trust scores, distance, and booking CTAs.
 * Modal presentation (slides up from bottom).
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader } from '../components/ui';
import { ProviderCard } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';

const MATCHED_PROVIDERS = [
  {
    businessName: 'CoolTech AC Services',
    categoryName: 'AC Technician',
    rating: 4.9,
    completedJobs: 120,
    distance: '0.6 km',
    area: 'G-13',
    verified: true,
    trustScore: 98,
  },
  {
    businessName: 'QuickCool HVAC',
    categoryName: 'AC Technician',
    rating: 4.6,
    completedJobs: 67,
    distance: '1.8 km',
    area: 'G-11',
    verified: true,
    trustScore: 87,
  },
  {
    businessName: 'CityAir Cooling',
    categoryName: 'AC Technician',
    rating: 4.4,
    completedJobs: 42,
    distance: '3.5 km',
    area: 'F-10',
    verified: false,
    trustScore: 74,
  },
];

export default function ProviderMatchingScreen() {
  const router = useRouter();

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Matched Providers" onBack={() => router.back()} />

        {/* AI Summary Card */}
        <View style={[styles.summaryCard, shadows.sm]}>
          <Text style={styles.summaryEmoji}>🤖</Text>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryTitle}>AI found 3 providers</Text>
            <Text style={styles.summaryText}>
              AC Technician in G-13, tomorrow morning. Ranked by trust score, distance & availability.
            </Text>
          </View>
        </View>

        <SectionHeader title="Best Matches" />

        {MATCHED_PROVIDERS.map((p, i) => (
          <View key={i}>
            {i === 0 && (
              <View style={styles.topBadge}>
                <Text style={styles.topBadgeText}>⭐ Top Recommendation</Text>
              </View>
            )}
            <ProviderCard
              {...p}
              onPress={() => router.push('/provider-detail')}
            />
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  summaryEmoji: { fontSize: 32 },
  summaryContent: { flex: 1 },
  summaryTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  summaryText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  topBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radii.full,
    marginBottom: spacing.sm,
  },
  topBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.accentDark,
  },
});
