/**
 * apps/mobile/src/screens/RoleSelectionScreen.tsx
 *
 * Role selection screen — now a fallback only.
 * Role is typically selected during SignupScreen.
 * Modern 2026 Layout.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
  selectionHighlightBg,
} from '../theme';
import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../services/profile';
import LogoImage from '../components/ui/LogoImage';

interface RoleSelectionScreenProps {
  onRoleSelected: (role: UserRole) => void;
}

const ROLES: { id: UserRole; title: string; description: string; icon: any; badge: string }[] = [
  {
    id: 'customer',
    title: 'I need services',
    description: 'Find and book trusted local service providers near you',
    icon: 'search',
    badge: 'Customer',
  },
  {
    id: 'provider',
    title: 'I provide services',
    description: 'List your services and get bookings from customers in your area',
    icon: 'briefcase',
    badge: 'Provider',
  },
];

export default function RoleSelectionScreen({ onRoleSelected }: RoleSelectionScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const { user, createProfile, isLoading, error, clearError } = useAuthStore();

  const handleContinue = async () => {
    if (!selectedRole || !user) return;
    clearError();

    const result = await createProfile({
      id: user.id,
      full_name: '',
      role: selectedRole,
    });

    if (!result.error) {
      onRoleSelected(selectedRole);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <LogoImage variant="primary" style={styles.logoImage} />
        <Text style={styles.title}>Welcome to Ustad G</Text>
        <Text style={styles.subtitle}>How will you be using the app?</Text>
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={20} color="#FFFFFF" style={styles.errorIcon} />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      {/* Role Cards */}
      <View style={styles.roleContainer}>
        {ROLES.map((role) => {
          const isSelected = selectedRole === role.id;
          return (
            <Pressable
              key={role.id}
              style={[styles.roleCard, isSelected && styles.roleCardSelected]}
              onPress={() => { setSelectedRole(role.id); clearError(); }}
              disabled={isLoading}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <View style={[styles.roleIconBox, isSelected && styles.roleIconBoxSelected]}>
                <Ionicons name={role.icon} size={28} color={isSelected ? '#0B0B0B' : colors.textSecondary} />
              </View>
              <View style={styles.roleInfo}>
                <View style={styles.roleTitleRow}>
                  <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
                    {role.title}
                  </Text>
                  {isSelected && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{role.badge}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.roleDescription}>{role.description}</Text>
              </View>
              {/* Radio indicator */}
              <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Continue Button */}
      <Pressable
        style={[styles.primaryButton, !selectedRole && styles.buttonDisabled]}
        onPress={handleContinue}
        disabled={!selectedRole || isLoading}
        accessibilityRole="button"
      >
        {isLoading ? (
          <ActivityIndicator color={colors.textOnPrimary} />
        ) : (
          <Text style={styles.primaryButtonText}>Continue →</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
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
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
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
  roleContainer: { gap: spacing.md, marginBottom: spacing.xl },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadows.sm,
  },
  roleCardSelected: {
    borderColor: colors.accent,
    backgroundColor: selectionHighlightBg,
  },
  roleIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  roleIconBoxSelected: { backgroundColor: '#FFF' },
  roleInfo: { flex: 1 },
  roleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  roleTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
    color: colors.primary,
  },
  roleTitleSelected: { color: colors.primary },
  badge: {
    backgroundColor: colors.accent,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0B0B0B',
  },
  roleDescription: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  radioOuterSelected: { borderColor: colors.primary },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...shadows.md,
  },
  buttonDisabled: { opacity: 0.4 },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.sizes.md,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
