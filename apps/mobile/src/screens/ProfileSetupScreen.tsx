/**
 * apps/mobile/src/screens/ProfileSetupScreen.tsx
 *
 * Profile setup screen — collects name, phone, city, area.
 * Shown after role selection for new users.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radii, spacing, typography, shadows, TOUCH_TARGET } from '../theme';
import { useAuthStore } from '../store/authStore';

// Islamabad areas for the picker (AGENTS.md demo areas)
const AREAS = [
  'G-13', 'G-11', 'F-10', 'F-11', 'I-8',
  'Blue Area', 'Bahria Town', 'E-11', 'DHA', 'Rawalpindi Saddar',
];

interface ProfileSetupScreenProps {
  onProfileComplete: () => void;
}

export default function ProfileSetupScreen({ onProfileComplete }: ProfileSetupScreenProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const { updateProfile, isLoading, error, clearError } = useAuthStore();

  const handleComplete = async () => {
    setLocalError(null);
    clearError();

    if (!fullName.trim()) { setLocalError('Please enter your full name.'); return; }
    if (!selectedArea) { setLocalError('Please select your area.'); return; }

    const result = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim() || undefined,
      city: 'Islamabad',
      area: selectedArea,
    });

    if (!result.error) {
      onProfileComplete();
    }
  };

  const displayError = localError || error;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Complete your profile</Text>
          <Text style={styles.subtitle}>Help us personalize your experience</Text>
        </View>

        {/* Form Card */}
        <View style={[styles.card, shadows.md]}>
          {displayError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          )}

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="words"
              autoComplete="name"
              value={fullName}
              onChangeText={(t) => { setFullName(t); setLocalError(null); }}
              editable={!isLoading}
            />
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="03XX-XXXXXXX"
              placeholderTextColor={colors.placeholder}
              keyboardType="phone-pad"
              autoComplete="tel"
              value={phone}
              onChangeText={setPhone}
              editable={!isLoading}
            />
          </View>

          {/* City (fixed for MVP) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>City</Text>
            <View style={[styles.input, styles.fixedField]}>
              <Text style={styles.fixedFieldText}>Islamabad</Text>
            </View>
          </View>

          {/* Area Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Area *</Text>
            <View style={styles.areaGrid}>
              {AREAS.map((area) => {
                const isSelected = selectedArea === area;
                return (
                  <Pressable
                    key={area}
                    style={[styles.areaChip, isSelected && styles.areaChipSelected]}
                    onPress={() => { setSelectedArea(area); setLocalError(null); }}
                    disabled={isLoading}
                  >
                    <Text style={[styles.areaChipText, isSelected && styles.areaChipTextSelected]}>
                      {area}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Complete Button */}
          <Pressable
            style={[styles.accentButton, (!fullName.trim() || !selectedArea) && styles.buttonDisabled]}
            onPress={handleComplete}
            disabled={isLoading || !fullName.trim() || !selectedArea}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnAccent} />
            ) : (
              <Text style={styles.accentButtonText}>Get Started</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.xl },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { fontSize: typography.sizes.xxl, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg },
  errorBox: { backgroundColor: '#FFF2F0', borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: '#FFCCC7' },
  errorText: { color: colors.error, fontSize: typography.sizes.sm },
  inputGroup: { marginBottom: spacing.md },
  label: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.xs },
  input: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: radii.md, paddingHorizontal: spacing.md, paddingVertical: 14, fontSize: typography.sizes.md, color: colors.textPrimary, minHeight: TOUCH_TARGET },
  fixedField: { justifyContent: 'center' },
  fixedFieldText: { fontSize: typography.sizes.md, color: colors.textSecondary },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  areaChip: {
    paddingHorizontal: spacing.md, paddingVertical: 10, borderRadius: radii.full,
    backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.inputBorder,
  },
  areaChipSelected: { backgroundColor: colors.accent, borderColor: colors.accentDark },
  areaChipText: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: '500' },
  areaChipTextSelected: { color: colors.textOnAccent, fontWeight: '700' },
  accentButton: {
    backgroundColor: colors.accent, borderRadius: radii.md, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center', minHeight: TOUCH_TARGET,
    marginTop: spacing.lg,
  },
  buttonDisabled: { opacity: 0.4 },
  accentButtonText: { color: colors.textOnAccent, fontSize: typography.sizes.md, fontWeight: '700' },
});
