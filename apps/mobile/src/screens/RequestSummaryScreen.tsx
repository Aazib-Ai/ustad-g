/**
 * RequestSummaryScreen — Service request form / new request entry.
 *
 * The primary entry for the agentic pipeline.
 * User can type a natural language request or fill structured fields.
 * Triggers the orchestrate-service-request Edge Function.
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, TextInputCard, SectionHeader } from '../components/ui';
import { ServiceChip } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';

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

const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening', 'ASAP'];

export default function RequestSummaryScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [description, setDescription] = useState('');

  const canSubmit = selectedCategory && location.trim();

  const handleSubmit = () => {
    // Will trigger Edge Function → LangGraph pipeline
    router.push('/provider-matching');
  };

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="New Request" onBack={() => router.back()} />

        {/* Natural Language Input */}
        <View style={[styles.nlCard, shadows.md]}>
          <Text style={styles.nlLabel}>✨ Describe what you need</Text>
          <TextInputCard
            placeholder='e.g. "Mujhe kal subah G-13 mein AC technician chahiye"'
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
          <Text style={styles.nlHint}>
            Supports English, Urdu & Roman Urdu
          </Text>
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or choose manually</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Service Category */}
        <SectionHeader title="Service Type" />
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
              selected={selectedCategory === cat.id}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>

        {/* Location */}
        <SectionHeader title="Location" />
        <TextInputCard
          placeholder="Enter area, e.g. G-13, Islamabad"
          leftIcon="📍"
          value={location}
          onChangeText={setLocation}
        />

        {/* Time Preference */}
        <SectionHeader title="When do you need it?" />
        <View style={styles.timeRow}>
          {TIME_SLOTS.map((slot) => (
            <View key={slot} style={styles.timeChipWrap}>
              <ServiceChip
                icon={slot === 'Morning' ? '🌅' : slot === 'Afternoon' ? '☀️' : slot === 'Evening' ? '🌆' : '⚡'}
                label={slot}
                selected={selectedTime === slot}
                onPress={() => setSelectedTime(slot)}
              />
            </View>
          ))}
        </View>

        {/* Submit */}
        <PrimaryButton
          title="Find Providers ✨"
          onPress={handleSubmit}
          disabled={!canSubmit && !description.trim()}
          style={styles.submitBtn}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  nlCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  nlLabel: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  nlHint: {
    fontSize: typography.sizes.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    fontSize: typography.sizes.xs,
    color: colors.textTertiary,
    fontWeight: typography.weights.medium,
  },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.lg },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  timeChipWrap: {},
  submitBtn: { marginTop: spacing.md },
});
