/**
 * ProviderProfileScreen — Provider's own profile page
 * Mirrors the customer ProfileScreen with provider-specific content:
 * business info, service category, stats, settings.
 * Includes role switch back to customer mode.
 */

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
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
  { iconName: 'user', label: 'Personal Information', route: '/personal-info' },
  { iconName: 'map-pin', label: 'Service Areas', route: '/saved-locations' },
  { iconName: 'globe', label: 'Language', value: 'English', route: '/language' },
  { iconName: 'bell', label: 'Notifications', route: '/notifications' },
  { iconName: 'lock', label: 'Privacy & Security', route: '/privacy-security' },
  { iconName: 'help-circle', label: 'Help & Support', route: '/support' },
  { iconName: 'log-out', label: 'Logout', route: null, danger: true },
];

export default function ProviderProfileScreen() {
  const router = useRouter();
  const { profile, user, signOut, updateProfile } = useAuthStore();
  const [providerData, setProviderData] = useState<any>(null);

  const rawName = profile?.full_name || user?.email?.split('@')[0] || 'Provider';
  const firstName = rawName.split(' ')[0];

  useEffect(() => {
    if (user?.id) {
      supabase
        .from('providers')
        .select('*, service_categories(name, icon)')
        .eq('user_id', user.id)
        .single()
        .then(({ data }) => { if (data) setProviderData(data); });
    }
  }, [user?.id]);

  const handleRowPress = async (row: SettingsRow) => {
    if (row.danger) {
      Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out', style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(tabs)/home');
          },
        },
      ]);
    } else if (row.route) {
      router.push(row.route as any);
    }
  };

  const handleSwitchToCustomer = () => {
    Alert.alert(
      'Switch to Customer',
      'Switch to customer mode? You can switch back anytime.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch',
          onPress: async () => {
            await updateProfile({ role: 'customer' });
            router.replace('/(tabs)/home');
          },
        },
      ]
    );
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="My Profile"
          subtitle={`Hello, ${firstName} 👋`}
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Provider Card */}
        <Pressable style={[s.userCard, shadows.md]}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{rawName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.userInfo}>
            <Text style={s.userName}>{rawName}</Text>
            <View style={s.roleBadge}>
              <Feather name="briefcase" size={10} color={colors.accentDeep} />
              <Text style={s.roleText}>Service Provider</Text>
            </View>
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
          </View>
          <View style={s.editBtn}>
            <Feather name="edit-2" size={14} color={colors.textSecondary} />
          </View>
        </Pressable>

        {/* Stats Row */}
        {providerData && (
          <View style={s.statsRow}>
            <View style={[s.statCard, shadows.sm]}>
              <Text style={s.statValue}>{providerData.trust_score || 0}</Text>
              <Text style={s.statLabel}>Trust Score</Text>
            </View>
            <View style={[s.statCard, shadows.sm]}>
              <Text style={s.statValue}>{Number(providerData.rating || 0).toFixed(1)}</Text>
              <Text style={s.statLabel}>Rating</Text>
            </View>
            <View style={[s.statCard, shadows.sm]}>
              <Text style={s.statValue}>{providerData.completed_jobs || 0}</Text>
              <Text style={s.statLabel}>Jobs</Text>
            </View>
          </View>
        )}

        {/* Service Info */}
        {providerData?.service_categories && (
          <View style={[s.serviceCard, shadows.sm]}>
            <View style={s.serviceIcon}>
              <Feather name="tool" size={18} color={colors.accent} />
            </View>
            <View style={s.serviceInfo}>
              <Text style={s.serviceLabel}>PRIMARY SERVICE</Text>
              <Text style={s.serviceName}>{providerData.service_categories.name}</Text>
            </View>
            {providerData.verified && (
              <View style={s.verifiedBadge}>
                <Feather name="check-circle" size={12} color={colors.success} />
                <Text style={s.verifiedText}>Verified</Text>
              </View>
            )}
          </View>
        )}

        {/* Switch to Customer */}
        <Pressable
          style={[s.switchCard, shadows.sm]}
          onPress={handleSwitchToCustomer}
        >
          <View style={s.switchIcon}>
            <Feather name="repeat" size={18} color={colors.accent} />
          </View>
          <View style={s.switchInfo}>
            <Text style={s.switchLabel}>Switch to Customer Mode</Text>
            <Text style={s.switchSub}>Browse and book services</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* Settings */}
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
              {!!row.value && <Text style={s.rowValue}>{row.value}</Text>}
              {!row.danger && <Feather name="chevron-right" size={16} color={colors.textTertiary} />}
            </Pressable>
          ))}
        </View>

        <Text style={s.versionText}>Ustad G v1.0.0 • Provider</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  logoRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  headerSub: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textTertiary },
  bellBtn: { position: 'relative', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  bellBadge: { position: 'absolute', top: 8, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },

  /* Scroll */
  scroll: { paddingTop: spacing.lg },

  /* User card */
  userCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginHorizontal: spacing.md, marginBottom: spacing.md },
  avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', flexShrink: 0, shadowColor: '#F5A900', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  avatarText: { fontSize: 26, fontWeight: '800', color: colors.primary },
  userInfo: { flex: 1 },
  userName: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary, marginBottom: 4, letterSpacing: -0.3 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accentLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.chip, borderWidth: 1, borderColor: colors.accentSoft, marginBottom: 4, alignSelf: 'flex-start' },
  roleText: { fontSize: 9, fontWeight: '800', color: colors.accentDeep, letterSpacing: 0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  userMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500' },
  editBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },

  /* Stats */
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'center' },
  statValue: { fontSize: typography.sizes.xl, fontWeight: '800', color: colors.textPrimary, marginBottom: 2 },
  statLabel: { fontSize: typography.sizes.xxs, fontWeight: '600', color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.4 },

  /* Service */
  serviceCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, backgroundColor: colors.accentLight, borderRadius: radii.card, borderWidth: 1.5, borderColor: colors.accentSoft, padding: spacing.md, marginHorizontal: spacing.md, marginBottom: spacing.md },
  serviceIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255, 194, 26, 0.25)', alignItems: 'center', justifyContent: 'center' },
  serviceInfo: { flex: 1 },
  serviceLabel: { fontSize: typography.sizes.xxs, fontWeight: '700', color: colors.accentDeep, letterSpacing: 0.6, marginBottom: 2 },
  serviceName: { fontSize: typography.sizes.md, fontWeight: '800', color: colors.textPrimary },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.successLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.chip },
  verifiedText: { fontSize: 10, fontWeight: '700', color: colors.success },

  /* Switch */
  switchCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginHorizontal: spacing.md, marginBottom: spacing.md, minHeight: 56 },
  switchIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.accentSoft },
  switchInfo: { flex: 1 },
  switchLabel: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  switchSub: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary },

  /* Settings */
  settingsCard: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, marginHorizontal: spacing.md, marginBottom: spacing.md, overflow: 'hidden' },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14, paddingHorizontal: spacing.lg, minHeight: 64 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowPressed: { backgroundColor: colors.background },
  rowIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderWidth: 1, borderColor: colors.border },
  rowIconDanger: { backgroundColor: colors.errorLight, borderColor: 'transparent' },
  rowLabel: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary },
  rowLabelDanger: { color: colors.error },
  rowValue: { fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500' },

  /* Version */
  versionText: { textAlign: 'center', fontSize: typography.sizes.xs, color: colors.textMuted, marginBottom: spacing.md, marginTop: spacing.sm },
});
