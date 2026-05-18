/**
 * apps/mobile/src/screens/ProfileSetupScreen.tsx
 *
 * Role-aware profile setup — Step 2 of the signup flow.
 * Modern 2026 Layout.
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
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  radii,
  spacing,
  typography,
  shadows,
  TOUCH_TARGET,
} from '../theme';
import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../services/profile';
import LogoImage from '../components/ui/LogoImage';

const AREAS = [
  'G-13', 'G-11', 'G-10', 'G-9',
  'F-10', 'F-11', 'F-8', 'F-7',
  'I-8', 'I-10', 'I-14',
  'Blue Area', 'Bahria Town', 'E-11', 'DHA',
  'Rawalpindi Saddar',
];

const SERVICE_CATEGORIES = [
  { id: 'ac_technician', label: 'AC Technician', icon: 'snow-outline' },
  { id: 'plumber', label: 'Plumber', icon: 'water-outline' },
  { id: 'electrician', label: 'Electrician', icon: 'flash-outline' },
  { id: 'carpenter', label: 'Carpenter', icon: 'hammer-outline' },
  { id: 'painter', label: 'Painter', icon: 'color-palette-outline' },
  { id: 'cleaner', label: 'Cleaner', icon: 'trash-outline' },
  { id: 'gardener', label: 'Gardener', icon: 'leaf-outline' },
  { id: 'security_guard', label: 'Security Guard', icon: 'shield-checkmark-outline' },
  { id: 'driver', label: 'Driver', icon: 'car-outline' },
  { id: 'other', label: 'Other', icon: 'construct-outline' },
];

interface ProfileSetupScreenProps {
  onProfileComplete: () => void;
  role?: UserRole;
}

export default function ProfileSetupScreen({
  onProfileComplete,
  role: initialRole = 'customer',
}: ProfileSetupScreenProps) {
  const role = initialRole;
  const isProvider = role === 'provider';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [localError, setLocalError] = useState<string | null>(null);
  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [businessNameError, setBusinessNameError] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const { user, updateProfile, createProfile, isLoading, error, clearError } = useAuthStore();

  const handleComplete = async () => {
    setLocalError(null);
    clearError();
    setFullNameError(null);
    setPhoneError(null);
    setBusinessNameError(null);
    setAreaError(null);
    setCategoryError(null);

    let hasError = false;

    if (!fullName.trim()) { setFullNameError('Please enter your full name.'); hasError = true; }
    else if (fullName.trim().length > 100) { setFullNameError('Name must be under 100 characters.'); hasError = true; }

    if (!selectedArea) { setAreaError('Please select your area in Islamabad.'); hasError = true; }

    if (isProvider) {
      if (!phone.trim()) { setPhoneError('Phone number is required for service providers.'); hasError = true; }
      else {
        const phoneClean = phone.replace(/[-\s]/g, '');
        if (!/^03\d{9}$/.test(phoneClean)) {
          setPhoneError('Enter a valid Pakistani phone number (e.g., 03001234567).');
          hasError = true;
        }
      }
      if (!businessName.trim()) { setBusinessNameError('Please enter your business or professional name.'); hasError = true; }
      else if (businessName.trim().length > 100) { setBusinessNameError('Business name must be under 100 characters.'); hasError = true; }
      if (!selectedCategory) { setCategoryError('Please select a primary service category.'); hasError = true; }
    }

    if (hasError) return;

    if (user) {
      const createResult = await createProfile({
        id: user.id,
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        role,
        city: 'Islamabad',
        area: selectedArea || undefined,
      });

      if (createResult.error) return;

      if (isProvider && selectedCategory) {
        await updateProfile({
          full_name: businessName.trim(), // Use business name as display name
          phone: phone.trim(),
          city: 'Islamabad',
          area: selectedArea || undefined,
        });
      }
    }

    onProfileComplete();
  };

  const displayError = localError || error;

  const roleBadge = isProvider
    ? { icon: 'briefcase', label: 'Provider Account', color: colors.accent }
    : { icon: 'person', label: 'Customer Account', color: colors.primary };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ─────────────────────────────────────────────── */}
        <View style={styles.header}>
          <LogoImage variant="primary" style={styles.logoImage} />
          <Text style={styles.title}>Profile Details</Text>
          <Text style={styles.subtitle}>Let's set up your {roleBadge.label.toLowerCase()}</Text>

          <View style={[styles.roleBadge, { borderColor: roleBadge.color }]}>
            <Ionicons name={roleBadge.icon as any} size={14} color={roleBadge.color === colors.accent ? '#0B0B0B' : roleBadge.color} />
            <Text style={[styles.roleBadgeText, { color: roleBadge.color === colors.accent ? '#0B0B0B' : roleBadge.color }]}>
              {roleBadge.label}
            </Text>
          </View>
        </View>

        {/* ── Form Card ─────────────────────────────────────────── */}
        <View style={styles.card}>
          {displayError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={20} color="#FFFFFF" style={styles.errorIcon} />
              <Text style={styles.errorBannerText}>{displayError}</Text>
            </View>
          )}

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <View style={[styles.inputWrapper, fullNameError && styles.inputWrapperError]}>
              <Ionicons name="person-outline" size={20} color={fullNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="words"
                autoComplete="name"
                value={fullName}
                onChangeText={(t) => { setFullName(t); setLocalError(null); setFullNameError(null); }}
                editable={!isLoading}
              />
            </View>
            {fullNameError && <Text style={styles.fieldErrorText}>{fullNameError}</Text>}
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Phone Number</Text>
              {isProvider
                ? <Text style={styles.requiredTag}>Required</Text>
                : <Text style={styles.optionalTag}>Optional</Text>}
            </View>
            <View style={[styles.inputWrapper, phoneError && styles.inputWrapperError]}>
              <Ionicons name="call-outline" size={20} color={phoneError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="03XX-XXXXXXX"
                placeholderTextColor={colors.placeholder}
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={(t) => { setPhone(t); setLocalError(null); setPhoneError(null); }}
                editable={!isLoading}
              />
            </View>
            {phoneError && <Text style={styles.fieldErrorText}>{phoneError}</Text>}
            {isProvider && !phoneError && (
              <Text style={styles.fieldHint}>
                Customers will contact you on this number for bookings.
              </Text>
            )}
          </View>

          {/* Provider-only: Business Name */}
          {isProvider && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Name *</Text>
              <View style={[styles.inputWrapper, businessNameError && styles.inputWrapperError]}>
                <Ionicons name="briefcase-outline" size={20} color={businessNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. CoolTech AC Services"
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="words"
                  value={businessName}
                  onChangeText={(t) => { setBusinessName(t); setLocalError(null); setBusinessNameError(null); }}
                  editable={!isLoading}
                />
              </View>
              {businessNameError && <Text style={styles.fieldErrorText}>{businessNameError}</Text>}
            </View>
          )}

          {/* City */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>City</Text>
            <View style={[styles.inputWrapper, { backgroundColor: '#F0F0F0', borderColor: '#E0E0E0' }]}>
              <Ionicons name="location" size={20} color={colors.primary} style={styles.inputIcon} />
              <Text style={[styles.input, { color: colors.textSecondary, lineHeight: 56 }]}>Islamabad</Text>
            </View>
            <Text style={styles.fieldHint}>More cities coming soon.</Text>
          </View>

          {/* Area Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {isProvider ? 'Service Area *' : 'Your Area *'}
            </Text>
            <View style={styles.areaGrid}>
              {AREAS.map((area) => {
                const isSelected = selectedArea === area;
                return (
                  <Pressable
                    key={area}
                    style={[
                      styles.areaChip, 
                      isSelected && styles.areaChipSelected,
                      areaError && !selectedArea && { borderColor: '#FF4D4F' }
                    ]}
                    onPress={() => { setSelectedArea(area); setLocalError(null); setAreaError(null); }}
                    disabled={isLoading}
                  >
                    <Text style={[styles.areaChipText, isSelected && styles.areaChipTextSelected]}>
                      {area}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {areaError && <Text style={styles.fieldErrorText}>{areaError}</Text>}
          </View>

          {/* Provider-only: Service Category */}
          {isProvider && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Primary Service *</Text>
              <View style={styles.categoryGrid}>
                {SERVICE_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      style={[
                        styles.categoryChip, 
                        isSelected && styles.categoryChipSelected,
                        categoryError && !selectedCategory && { borderColor: '#FF4D4F' }
                      ]}
                      onPress={() => { setSelectedCategory(cat.id); setLocalError(null); setCategoryError(null); }}
                      disabled={isLoading}
                    >
                      <Ionicons name={cat.icon as any} size={18} color={isSelected ? '#FFF' : colors.textSecondary} />
                      <Text style={[styles.categoryLabel, isSelected && styles.categoryLabelSelected]}>
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {categoryError && <Text style={styles.fieldErrorText}>{categoryError}</Text>}
            </View>
          )}

          {/* Provider note */}
          {isProvider && (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={20} color="#003A70" />
              <Text style={styles.infoText}>
                You can manage services and set your pricing from the Provider Portal later.
              </Text>
            </View>
          )}

          {/* Submit */}
          <Pressable
            style={[
              styles.primaryButton,
              (!fullName.trim() || !selectedArea || (isProvider && (!businessName.trim() || !selectedCategory))) && styles.buttonDisabled,
            ]}
            onPress={handleComplete}
            disabled={isLoading || !fullName.trim() || !selectedArea || (isProvider && (!businessName.trim() || !selectedCategory))}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>
                Complete Setup →
              </Text>
            )}
          </Pressable>
        </View>

        {/* Step indicator */}
        <View style={styles.stepIndicator}>
          <View style={[styles.stepDot, styles.stepDotDone]} />
          <View style={styles.stepLine} />
          <View style={[styles.stepDot, styles.stepDotActive]} />
        </View>
        <Text style={styles.stepLabel}>Step 2 of 2</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl * 1.5,
    paddingBottom: spacing.xl * 2,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logoImage: { marginBottom: spacing.sm },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.md,
    gap: spacing.xs,
    backgroundColor: '#FFF',
  },
  roleBadgeText: {
    fontSize: typography.sizes.sm,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.xl,
    ...shadows.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF4D4F',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  errorIcon: { marginTop: 0 },
  errorBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#FFFFFF',
    fontWeight: '600',
    lineHeight: 20,
  },
  inputGroup: { marginBottom: spacing.lg },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  requiredTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D4380D',
    backgroundColor: '#FFF1F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  optionalTag: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingHorizontal: spacing.md,
  },
  inputWrapperError: {
    borderColor: '#FF4D4F',
    backgroundColor: '#FFF1F0',
  },
  inputIcon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    height: 56,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
  fieldErrorText: {
    color: '#FF4D4F',
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
  fieldHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    paddingLeft: spacing.xs,
    fontStyle: 'italic',
  },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  areaChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  areaChipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  areaChipText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  areaChipTextSelected: { color: '#0B0B0B', fontWeight: '800' },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  categoryChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  categoryLabelSelected: { color: '#fff', fontWeight: '800' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: '#BAE0FF',
    gap: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#003A70',
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...shadows.md,
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.4 },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.sizes.md,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    gap: 8,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
  },
  stepDotDone: { backgroundColor: colors.accent },
  stepDotActive: { backgroundColor: colors.primary, width: 24, borderRadius: 5 },
  stepLine: { width: 32, height: 2, backgroundColor: colors.border },
  stepLabel: {
    textAlign: 'center',
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    fontWeight: '600',
  },
});
