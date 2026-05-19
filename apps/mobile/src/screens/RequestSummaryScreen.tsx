/**
 * RequestSummaryScreen — Service request form / new request entry.
 *
 * The primary entry for the agentic pipeline.
 * User can type a natural language request or fill structured fields.
 * Triggers the orchestrate-service-request Edge Function.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, TextInputCard, SectionHeader } from '../components/ui';
import { ServiceChip } from '../components/features';
import { getCategories } from '../services/categories';
import { orchestrateRequest } from '../services/agent';
import { colors, radii, shadows, spacing, typography } from '../theme';
import type { ServiceCategory } from '../../../../packages/shared/types';

const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening', 'ASAP'];

export default function RequestSummaryScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');
  const [location, setLocation] = useState('');
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    const result = await getCategories();
    if (result.data) setCategories(result.data);
  };

  const canSubmit = (selectedCategory && location.trim()) || description.trim();

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      // Build natural language input from form or use raw description
      let rawInput = description.trim();
      if (!rawInput && selectedCategoryName && location) {
        rawInput = `I need a ${selectedCategoryName} in ${location}`;
        if (selectedTime) rawInput += ` ${selectedTime === 'ASAP' ? 'as soon as possible' : selectedTime.toLowerCase()}`;
      }

      if (!rawInput) {
        Alert.alert('Missing Info', 'Please describe what you need or select a service and location.');
        setIsSubmitting(false);
        return;
      }

      const result = await orchestrateRequest(rawInput);

      if (result.status === 'completed' && result.providers?.length) {
        router.push({
          pathname: '/provider-matching',
          params: {
            providers: JSON.stringify(result.providers),
            sessionId: result.sessionId || '',
            intent: JSON.stringify(result.intent || {}),
          },
        });
      } else if (result.status === 'clarification_needed') {
        Alert.alert('Need More Info', result.clarificationQuestion || 'Please provide more details.');
      } else {
        Alert.alert('No Providers Found', result.error || 'Try a different area or service type.');
      }
    } catch (e) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="New Request" onBack={() => router.back()} />

        {/* Natural Language Input */}
        <View style={[styles.nlCard, shadows.md]}>
          <Text style={styles.nlLabel}>✨ Describe what you need</Text>
          <TextInputCard
            placeholder='e.g. "Mujhe kal subah Gulberg mein AC technician chahiye"'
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
          {categories.map((cat) => (
            <ServiceChip
              key={cat.id}
              icon={cat.icon || '🔧'}
              label={cat.name}
              selected={selectedCategory === cat.id}
              onPress={() => {
                setSelectedCategory(cat.id);
                setSelectedCategoryName(cat.name);
              }}
            />
          ))}
        </ScrollView>

        {/* Location */}
        <SectionHeader title="Location" />
        <TextInputCard
          placeholder="Enter area, e.g. Gulberg, Lahore"
          leftIconName="map-pin"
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
          title={isSubmitting ? 'Finding Providers...' : 'Find Providers ✨'}
          onPress={handleSubmit}
          disabled={!canSubmit || isSubmitting}
          loading={isSubmitting}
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
