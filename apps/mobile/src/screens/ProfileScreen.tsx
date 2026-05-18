/**
 * ProfileScreen — 2026 redesign
 * Header: same locked SafeAreaView pattern as Services/Bookings/Chat
 *   Left: Logo 52×52 + "My Profile" 26px bold / greeting sub-text
 *   Right: Bell with red badge
 * Sections:
 *   – User card (avatar, name, meta)
 *   – Loyalty card (gold, yellow tint)
 *   – Settings rows (grouped card)
 *   – Version text
 */

import React, { useEffect } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface SettingsRow {
  iconName: FeatherIconName;
  label: string;
  value?: string;
  route: string | null;
  danger?: boolean;
}

const SETTINGS_ROWS: SettingsRow[] = [
  { iconName: 'user',          label: 'Personal Information', route: '/personal-info' },
  { iconName: 'map-pin',       label: 'Saved Locations',      route: '/saved-locations' },
  { iconName: 'globe',         label: 'Language',             value: 'English', route: '/language' },
  { iconName: 'bell',          label: 'Notifications',        route: null },
  { iconName: 'lock',          label: 'Privacy & Security',   route: '/privacy-security' },
  { iconName: 'help-circle',   label: 'Help & Support',       route: '/support' },
  { iconName: 'log-out',       label: 'Logout',               route: null, danger: true },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, user, signOut, loadProfile } = useAuthStore();

  // Reload profile from Supabase on mount to ensure fresh data
  useEffect(() => {
    if (user && (!profile || !profile.full_name)) {
      loadProfile();
    }
  }, [user?.id]);

  const rawName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'User');
  const firstName = rawName.split(' ')[0];
  const isProvider = profile?.role === 'provider';

  const handleRowPress = async (row: SettingsRow) => {
    if (row.danger) {
      Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(auth)/login');
          },
        },
      ]);
    } else if (row.route) {
      router.push(row.route as any);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* ══ LOCKED HEADER ════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <View style={s.header}>
          {/* Left: logo + title + greeting */}
          <View style={s.logoRow}>
            <LogoImage variant="icon-dark" width={52} height={52} />
            <View style={s.headingCol}>
              <Text style={s.headerBrand}>My Profile</Text>
              <Text style={s.headerSub}>Hello, {firstName} 👋</Text>
            </View>
          </View>

          {/* Right: bell */}
          <Pressable style={s.bellBtn}>
            <Feather name="bell" size={20} color={colors.textPrimary} />
            <View style={s.bellBadge} />
          </Pressable>
        </View>
      </SafeAreaView>

      {/* ══ SCROLLABLE CONTENT ═══════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── User Card ─────────────────────────────────────────── */}
        <Pressable style={[s.userCard, shadows.md]}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{rawName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.userInfo}>
            <Text style={s.userName}>{rawName}</Text>
            {!!user?.email && (
              <View style={s.metaRow}>
                <Feather name="mail" size={11} color={colors.textTertiary} />
                <Text style={s.userMeta}>{user.email}</Text>
              </View>
            )}
            {!!profile?.phone && (
              <View style={s.metaRow}>
                <Feather name="phone" size={11} color={colors.textTertiary} />
                <Text style={s.userMeta}>{profile.phone}</Text>
              </View>
            )}
            {!!(profile?.area || profile?.city) && (
              <View style={s.metaRow}>
                <Feather name="map-pin" size={11} color={colors.accent} />
                <Text style={s.userMeta}>
                  {[profile.area, profile.city].filter(Boolean).join(', ')}
                </Text>
              </View>
            )}
          </View>
          <View style={s.editBtn}>
            <Feather name="edit-2" size={14} color={colors.textSecondary} />
          </View>
        </Pressable>

        {/* ── Loyalty Card ─────────────────────────────────────── */}
        <View style={[s.loyaltyCard, shadows.sm]}>
          <View style={s.loyaltyLeft}>
            <Text style={s.loyaltyLabel}>Ustad G Loyalty</Text>
            <Text style={s.loyaltyStatus}>Gold Member</Text>
            <Text style={s.loyaltySub}>You're in the top 15% of our customers.</Text>
          </View>
          <View style={s.loyaltyIcon}>
            <Feather name="award" size={30} color={colors.accentDeep} />
          </View>
        </View>

        {/* ── Provider Portal (providers only) ─────────────────── */}
        {isProvider && (
          <Pressable
            style={[s.providerBtn, shadows.sm]}
            onPress={() => router.push('/provider-portal' as any)}
          >
            <View style={s.rowIcon}>
              <Feather name="briefcase" size={18} color={colors.accent} />
            </View>
            <Text style={s.rowLabel}>Provider Portal</Text>
            <Feather name="chevron-right" size={18} color={colors.textTertiary} />
          </Pressable>
        )}

        {/* ── Settings Rows ─────────────────────────────────────── */}
        <View style={[s.settingsCard, shadows.sm]}>
          {SETTINGS_ROWS.map((row, idx) => (
            <Pressable
              key={idx}
              style={({ pressed }) => [
                s.settingsRow,
                idx < SETTINGS_ROWS.length - 1 && s.rowDivider,
                pressed && s.rowPressed,
              ]}
              onPress={() => handleRowPress(row)}
            >
              <View style={[s.rowIcon, row.danger && s.rowIconDanger]}>
                <Feather
                  name={row.iconName}
                  size={17}
                  color={row.danger ? colors.error : colors.textSecondary}
                />
              </View>
              <Text style={[s.rowLabel, row.danger && s.rowLabelDanger]}>
                {row.label}
              </Text>
              {!!row.value && (
                <Text style={s.rowValue}>{row.value}</Text>
              )}
              {!row.danger && (
                <Feather name="chevron-right" size={16} color={colors.textTertiary} />
              )}
            </Pressable>
          ))}
        </View>

        <Text style={s.versionText}>Ustad G v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header — same locked pattern as Bookings/Services/Chat */
  headerSafe: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  logoRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  bellBtn: {
    position: 'relative',
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  bellBadge: {
    position: 'absolute', top: 8, right: 10,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#FF3B30',
  },

  /* Scroll */
  scroll: { paddingTop: spacing.lg },

  /* User card */
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  avatar: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: colors.primary },
  userInfo: { flex: 1 },
  userName: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 4, letterSpacing: -0.3,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  userMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500' },
  editBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },

  /* Loyalty card */
  loyaltyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  loyaltyLeft: { flex: 1 },
  loyaltyLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep, marginBottom: 3,
    textTransform: 'uppercase', letterSpacing: 0.8,
  },
  loyaltyStatus: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 3,
  },
  loyaltySub: {
    fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500',
  },
  loyaltyIcon: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: 'rgba(255, 194, 26, 0.25)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Provider portal */
  providerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.card, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, marginHorizontal: spacing.md,
    marginBottom: spacing.md, minHeight: 56,
  },

  /* Settings card */
  settingsCard: {
    backgroundColor: colors.surface,
    borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    marginHorizontal: spacing.md, marginBottom: spacing.md,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.ml, paddingHorizontal: spacing.lg,
    minHeight: 64,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowPressed: { backgroundColor: colors.background },
  rowIcon: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    borderWidth: 1, borderColor: colors.border,
  },
  rowIconDanger: { backgroundColor: colors.errorLight, borderColor: 'transparent' },
  rowLabel: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary },
  rowLabelDanger: { color: colors.error },
  rowValue: { fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500' },

  /* Version */
  versionText: {
    textAlign: 'center',
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
});
