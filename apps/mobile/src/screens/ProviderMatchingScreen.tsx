/**
 * ProviderMatchingScreen — Shows matched providers from the AI pipeline.
 * Receives ranked providers from route params.
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, EmptyState } from '../components/ui';
import { ProviderCard } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';
import type { RankedProviderResult } from '../services/agent';

export default function ProviderMatchingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ providers?: string; sessionId?: string; intent?: string }>();

  const providers: RankedProviderResult[] = useMemo(() => {
    try { return params.providers ? JSON.parse(params.providers) : []; } catch { return []; }
  }, [params.providers]);

  const intent = useMemo(() => {
    try { return params.intent ? JSON.parse(params.intent) : {}; } catch { return {}; }
  }, [params.intent]);

  if (!providers.length) {
    return (
      <AppScreen>
        <AppHeader title="Matched Providers" onBack={() => router.back()} />
        <EmptyState iconName="search" title="No providers found" message="Try a different service or area." actionLabel="Try Again" onAction={() => router.back()} />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Matched Providers" onBack={() => router.back()} />
        <View style={[styles.summaryCard, shadows.sm]}>
          <Text style={styles.summaryEmoji}>🤖</Text>
          <View style={styles.summaryContent}>
            <Text style={styles.summaryTitle}>AI found {providers.length} providers</Text>
            <Text style={styles.summaryText}>
              {intent.serviceType || 'Service'} in {intent.area || 'your area'}{intent.requestedDate ? `, ${intent.requestedDate}` : ''}. Ranked by trust score, distance & availability.
            </Text>
          </View>
        </View>
        <SectionHeader title="Best Matches" />
        {providers.map((p, i) => (
          <View key={p.id || i}>
            {i === 0 && (<View style={styles.topBadge}><Text style={styles.topBadgeText}>⭐ Top Recommendation</Text></View>)}
            <ProviderCard
              businessName={p.business_name} categoryName={intent.serviceType || ''} rating={p.rating}
              completedJobs={p.completed_jobs} distance={p.distance_text || `${p.distance_km.toFixed(1)} km`}
              area={p.area} verified={p.verified} trustScore={p.trust_score}
              onPress={() => router.push({ pathname: '/provider-detail', params: { providerId: p.id, sessionId: params.sessionId || '', serviceType: intent.serviceType || '', requestDate: intent.requestedDate || '', slots: JSON.stringify(p.available_slots || []) } })}
            />
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  summaryCard: { flexDirection: 'row', backgroundColor: colors.surfaceElevated, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.lg, gap: spacing.md },
  summaryEmoji: { fontSize: 32 },
  summaryContent: { flex: 1 },
  summaryTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary, marginBottom: spacing.xs },
  summaryText: { fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  topBadge: { alignSelf: 'flex-start', backgroundColor: colors.accentLight, paddingHorizontal: spacing.md, paddingVertical: spacing.xxs, borderRadius: radii.full, marginBottom: spacing.sm },
  topBadgeText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, color: colors.accentDark },
});
