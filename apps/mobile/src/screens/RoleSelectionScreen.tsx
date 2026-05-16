/**
 * apps/mobile/src/screens/RoleSelectionScreen.tsx
 *
 * Role selection after signup — customer or provider.
 * Cards with icons, parrot-yellow selection highlight.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing, typography, shadows, TOUCH_TARGET } from '../theme';
import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../services/profile';

interface RoleSelectionScreenProps {
  onRoleSelected: () => void;
}

const ROLES: { id: UserRole; title: string; description: string; icon: string }[] = [
  {
    id: 'customer',
    title: 'I need services',
    description: 'Find and book trusted local service providers near you',
    icon: '🔍',
  },
  {
    id: 'provider',
    title: 'I provide services',
    description: 'List your services and get bookings from customers',
    icon: '🛠️',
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
      full_name: '', // Will be set in profile setup
      role: selectedRole,
    });

    if (!result.error) {
      onRoleSelected();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>How will you use Ustad G?</Text>
          <Text style={styles.subtitle}>Choose your role to get started</Text>
        </View>

        {/* Error */}
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Role Cards */}
        {ROLES.map((role) => {
          const isSelected = selectedRole === role.id;
          return (
            <Pressable
              key={role.id}
              style={[
                styles.roleCard,
                shadows.md,
                isSelected && styles.roleCardSelected,
              ]}
              onPress={() => { setSelectedRole(role.id); clearError(); }}
              disabled={isLoading}
            >
              <Text style={styles.roleIcon}>{role.icon}</Text>
              <View style={styles.roleInfo}>
                <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
                  {role.title}
                </Text>
                <Text style={styles.roleDescription}>{role.description}</Text>
              </View>
              {/* Selection indicator */}
              <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </Pressable>
          );
        })}

        {/* Continue Button */}
        <Pressable
          style={[styles.accentButton, !selectedRole && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!selectedRole || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.textOnAccent} />
          ) : (
            <Text style={styles.accentButtonText}>Continue</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { fontSize: typography.sizes.xxl, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  subtitle: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: spacing.sm },
  errorBox: { backgroundColor: '#FFF2F0', borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: '#FFCCC7' },
  errorText: { color: colors.error, fontSize: typography.sizes.sm },
  roleCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.md,
    borderWidth: 2, borderColor: 'transparent',
  },
  roleCardSelected: { borderColor: colors.accent, backgroundColor: '#FDFFF0' },
  roleIcon: { fontSize: 36, marginRight: spacing.md },
  roleInfo: { flex: 1 },
  roleTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.primary },
  roleTitleSelected: { color: colors.primary },
  roleDescription: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: spacing.xs },
  radioOuter: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOuterSelected: { borderColor: colors.primary },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  accentButton: {
    backgroundColor: colors.accent, borderRadius: radii.md, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center', minHeight: TOUCH_TARGET,
    marginTop: spacing.lg,
  },
  buttonDisabled: { opacity: 0.4 },
  accentButtonText: { color: colors.textOnAccent, fontSize: typography.sizes.md, fontWeight: '700' },
});
