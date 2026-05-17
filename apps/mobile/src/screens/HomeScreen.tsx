/**
 * HomeScreen — Customer landing page.
 *
 * Layout (from reference mockup):
 *   - Greeting header with user name
 *   - Search bar for services
 *   - Service category grid (chips) — from DB
 *   - Hero banner card
 *   - Top rated providers section — from DB
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, TextInputCard } from '../components/ui';
import { ServiceChip, ActionCard, ProviderCard } from '../components/features';
import { useAuthStore } from '../store/authStore';
import { getCategories } from '../services/categories';
import { getTopProviders } from '../services/providers';
import { colors, spacing, typography } from '../theme';
import type { ServiceCategory, Provider } from '../../../../packages/shared/types';

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const firstName = profile?.full_name?.split(' ')[0] || 'there';

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [providers, setProviders] = useState<(Provider & { service_categories?: { name: string; slug: string; icon: string } })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [catResult, provResult] = await Promise.all([
      getCategories(),
      getTopProviders(5),
    ]);
    if (catResult.data) setCategories(catResult.data);
    if (provResult.data) setProviders(provResult.data as any);
    setLoading(false);
  };

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <AppHeader
          title="Ustad"
          accentTitle="G"
          rightIcon="🔔"
          onRightPress={() => {}}
          rightIcon2="⚙️"
          onRightPress2={() => router.push('/(tabs)/profile')}
        />

        {/* Greeting */}
        <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
        <Text style={styles.greetingSub}>What service do you need today?</Text>

        {/* Search */}
        <TextInputCard
          placeholder="Search for services..."
          leftIcon="🔍"
          containerStyle={styles.searchContainer}
        />

        {/* Categories */}
        <SectionHeader title="Services" actionLabel="View All" onAction={() => {}} />
        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ paddingVertical: spacing.lg }} />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {categories.map((cat) => (
              <ServiceChip
                key={cat.id}
                icon={cat.icon || '🔧'}
                label={cat.name}
                onPress={() => router.push('/(tabs)/new-request')}
              />
            ))}
          </ScrollView>
        )}

        {/* Hero Banner */}
        <ActionCard
          title="Verified Experts. Trusted Services."
          subtitle="Find skilled professionals near you, powered by AI matching."
          actionLabel="Find Now"
          onAction={() => router.push('/(tabs)/new-request')}
          icon="🏆"
          style={styles.heroCard}
        />

        {/* Top Providers */}
        <SectionHeader title="Top Rated" actionLabel="See All" onAction={() => {}} />
        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ paddingVertical: spacing.lg }} />
        ) : providers.length === 0 ? (
          <Text style={styles.emptyText}>No providers available yet.</Text>
        ) : (
          providers.map((p) => (
            <ProviderCard
              key={p.id}
              businessName={p.business_name}
              categoryName={(p as any).service_categories?.name || ''}
              rating={Number(p.rating)}
              completedJobs={p.completed_jobs}
              distance={p.area}
              area={p.area}
              verified={p.verified}
              trustScore={p.trust_score}
              onPress={() => router.push({ pathname: '/provider-detail', params: { providerId: p.id } })}
            />
          ))
        )}

        {/* Bottom padding */}
        <View style={{ height: spacing.xxxl }} />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  greeting: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  greetingSub: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  searchContainer: { marginBottom: spacing.lg },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.lg },
  heroCard: { marginTop: spacing.sm },
  emptyText: {
    textAlign: 'center',
    color: colors.textTertiary,
    fontSize: typography.sizes.sm,
    paddingVertical: spacing.lg,
  },
});
