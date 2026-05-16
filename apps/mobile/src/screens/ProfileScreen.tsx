/**
 * ProfileScreen — User profile with settings and sign out.
 *
 * Sections:
 *   - Profile card (avatar, name, role, area)
 *   - Settings menu items
 *   - Provider Portal access (for provider role)
 *   - Sign out button
 */

import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, PrimaryButton, SecondaryButton } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { colors, radii, shadows, spacing, typography } from '../theme';

const MENU_ITEMS = [
  { icon: '📋', label: 'My Bookings', route: '/(tabs)/bookings' },
  { icon: '⭐', label: 'My Reviews', route: null },
  { icon: '📍', label: 'Saved Locations', route: null },
  { icon: '🔔', label: 'Notifications', route: null },
  { icon: '🔒', label: 'Privacy & Security', route: null },
  { icon: '❓', label: 'Help & Support', route: null },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, signOut, isLoading } = useAuthStore();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(auth)/login');
          },
        },
      ],
    );
  };

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Profile" />

        {/* Profile Card */}
        <View style={[styles.profileCard, shadows.md]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.full_name?.charAt(0) || '?'}
            </Text>
          </View>
          <Text style={styles.name}>{profile?.full_name || 'User'}</Text>
          <Text style={styles.role}>
            {profile?.role === 'provider' ? '🔧 Service Provider' : '👤 Customer'}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaItem}>📍 {profile?.area || 'Islamabad'}</Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.metaItem}>{profile?.city || 'Islamabad'}</Text>
          </View>
        </View>

        {/* Provider Portal Button */}
        {profile?.role === 'provider' && (
          <SecondaryButton
            title="🔧  Provider Portal"
            accent
            onPress={() => router.push('/provider-portal')}
            style={styles.portalBtn}
          />
        )}

        {/* Menu Items */}
        <View style={[styles.menuCard, shadows.sm]}>
          {MENU_ITEMS.map((item, idx) => (
            <Pressable
              key={idx}
              style={({ pressed }) => [
                styles.menuItem,
                idx < MENU_ITEMS.length - 1 && styles.menuItemBorder,
                pressed && styles.menuItemPressed,
              ]}
              onPress={() => item.route && router.push(item.route as any)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
          ))}
        </View>

        {/* Sign Out */}
        <PrimaryButton
          title="Sign Out"
          icon="🚪"
          onPress={handleSignOut}
          loading={isLoading}
          style={styles.signOutBtn}
        />

        <Text style={styles.version}>Ustad G v1.0.0</Text>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    fontSize: 32, fontWeight: '800', color: colors.accent,
  },
  name: {
    fontSize: typography.sizes.xl, fontWeight: typography.weights.bold,
    color: colors.textPrimary, marginBottom: spacing.xxs,
  },
  role: {
    fontSize: typography.sizes.sm, color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
  },
  metaItem: { fontSize: typography.sizes.xs, color: colors.textTertiary },
  metaDot: { fontSize: 10, color: colors.textTertiary },
  portalBtn: { marginBottom: spacing.lg },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
  },
  menuItemBorder: {
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  menuItemPressed: { backgroundColor: colors.inputBg },
  menuIcon: { fontSize: 20, marginRight: spacing.md },
  menuLabel: {
    flex: 1, fontSize: typography.sizes.md, color: colors.textPrimary,
    fontWeight: typography.weights.medium,
  },
  menuArrow: { fontSize: 22, color: colors.textTertiary },
  signOutBtn: {
    backgroundColor: colors.error,
    marginBottom: spacing.md,
  },
  version: {
    textAlign: 'center', fontSize: typography.sizes.xs,
    color: colors.textTertiary, marginBottom: spacing.xl,
  },
});
