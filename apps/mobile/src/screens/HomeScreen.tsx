/**
 * HomeScreen — Customer landing page.
 *
 * Layout (from reference mockup):
 *   - Greeting header with user name
 *   - Search bar for services
 *   - Service category grid (chips)
 *   - Hero banner card
 *   - Top rated providers section
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, TextInputCard } from '../components/ui';
import { ServiceChip, ActionCard, ProviderCard } from '../components/features';
import { useAuthStore } from '../store/authStore';
import { colors, spacing, typography } from '../theme';

// Service categories from seed data
const CATEGORIES = [
  { id: '1', icon: '❄️', label: 'AC Tech' },
  { id: '2', icon: '⚡', label: 'Electrician' },
  { id: '3', icon: '🔧', label: 'Plumber' },
  { id: '4', icon: '📚', label: 'Tutor' },
  { id: '5', icon: '💇', label: 'Beautician' },
  { id: '6', icon: '🧹', label: 'Cleaner' },
  { id: '7', icon: '🪚', label: 'Carpenter' },
  { id: '8', icon: '🔩', label: 'Mechanic' },
];

// Demo provider (CoolTech AC Services — Phase 7 seed)
const DEMO_PROVIDERS = [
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
    businessName: 'SparkFix Electricians',
    categoryName: 'Electrician',
    rating: 4.7,
    completedJobs: 85,
    distance: '1.2 km',
    area: 'G-11',
    verified: true,
    trustScore: 92,
  },
  {
    businessName: 'ProPlumb Solutions',
    categoryName: 'Plumber',
    rating: 4.8,
    completedJobs: 96,
    distance: '2.1 km',
    area: 'F-10',
    verified: true,
    trustScore: 95,
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const firstName = profile?.full_name?.split(' ')[0] || 'there';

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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {CATEGORIES.map((cat) => (
            <ServiceChip
              key={cat.id}
              icon={cat.icon}
              label={cat.label}
              onPress={() => router.push('/(tabs)/new-request')}
            />
          ))}
        </ScrollView>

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
        {DEMO_PROVIDERS.map((p, i) => (
          <ProviderCard
            key={i}
            {...p}
            onPress={() => router.push('/provider-detail')}
          />
        ))}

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
});
