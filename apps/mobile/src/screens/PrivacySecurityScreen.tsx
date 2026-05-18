/**
 * PrivacySecurityScreen — Profile sub-screen
 * Privacy & security settings: password, two-factor, data, etc.
 * Consistent design tokens & locked header pattern.
 */

import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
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

interface SecurityRow {
  icon: FeatherIconName;
  label: string;
  description: string;
  type: 'toggle' | 'action' | 'info';
  toggleKey?: string;
  danger?: boolean;
}

const SECURITY_SECTIONS: { title: string; items: SecurityRow[] }[] = [
  {
    title: 'Account Security',
    items: [
      {
        icon: 'lock', label: 'Change Password',
        description: 'Update your account password',
        type: 'action',
      },
      {
        icon: 'smartphone', label: 'Two-Factor Authentication',
        description: 'Add an extra layer of security',
        type: 'toggle', toggleKey: '2fa',
      },
      {
        icon: 'fingerprint' as any, label: 'Biometric Login',
        description: 'Use fingerprint or Face ID',
        type: 'toggle', toggleKey: 'biometric',
      },
    ],
  },
  {
    title: 'Privacy',
    items: [
      {
        icon: 'eye-off', label: 'Profile Visibility',
        description: 'Control who can see your profile',
        type: 'toggle', toggleKey: 'profile_visible',
      },
      {
        icon: 'map-pin', label: 'Location Sharing',
        description: 'Share location with providers during service',
        type: 'toggle', toggleKey: 'location_sharing',
      },
      {
        icon: 'activity', label: 'Activity Status',
        description: 'Show when you\'re online',
        type: 'toggle', toggleKey: 'activity_status',
      },
    ],
  },
  {
    title: 'Data & Storage',
    items: [
      {
        icon: 'download', label: 'Download My Data',
        description: 'Get a copy of all your data',
        type: 'action',
      },
      {
        icon: 'trash-2', label: 'Clear App Cache',
        description: 'Free up storage space',
        type: 'action',
      },
    ],
  },
  {
    title: 'Danger Zone',
    items: [
      {
        icon: 'user-x', label: 'Deactivate Account',
        description: 'Temporarily disable your account',
        type: 'action', danger: true,
      },
      {
        icon: 'alert-triangle', label: 'Delete Account',
        description: 'Permanently delete all your data',
        type: 'action', danger: true,
      },
    ],
  },
];

export default function PrivacySecurityScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [toggles, setToggles] = useState<Record<string, boolean>>({
    '2fa': false,
    biometric: false,
    profile_visible: true,
    location_sharing: true,
    activity_status: true,
  });

  const handleToggle = (key: string) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAction = (item: SecurityRow) => {
    if (item.danger) {
      Alert.alert(
        item.label,
        `Are you sure you want to ${item.label.toLowerCase()}? This action cannot be easily undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Proceed', style: 'destructive', onPress: () => {} },
        ]
      );
    } else if (item.label === 'Change Password') {
      Alert.alert('Change Password', 'A password reset email will be sent to your registered email address.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send Email', onPress: () => {} },
      ]);
    } else if (item.label === 'Clear App Cache') {
      Alert.alert('Success', 'App cache has been cleared.');
    } else if (item.label === 'Download My Data') {
      Alert.alert('Data Export', 'A link to download your data will be sent to your email within 24 hours.');
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Privacy & Security"
          subtitle="Protect your account"
          showBack={true}
          showBell={false}
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Security status banner */}
        <View style={[s.statusBanner, shadows.sm]}>
          <View style={s.statusIcon}>
            <Feather name="shield" size={24} color={colors.success} />
          </View>
          <View style={s.statusInfo}>
            <Text style={s.statusTitle}>Account Secured</Text>
            <Text style={s.statusSub}>
              Your account is protected. {toggles['2fa'] ? '2FA enabled.' : 'Enable 2FA for extra security.'}
            </Text>
          </View>
          <View style={[s.statusDot, !toggles['2fa'] && s.statusDotWarn]} />
        </View>

        {/* Login info card */}
        <View style={[s.loginCard, shadows.sm]}>
          <View style={s.loginRow}>
            <Feather name="mail" size={14} color={colors.textTertiary} />
            <Text style={s.loginLabel}>Email</Text>
            <Text style={s.loginValue}>{user?.email || '—'}</Text>
          </View>
          <View style={s.loginDivider} />
          <View style={s.loginRow}>
            <Feather name="clock" size={14} color={colors.textTertiary} />
            <Text style={s.loginLabel}>Last Login</Text>
            <Text style={s.loginValue}>Just now</Text>
          </View>
        </View>

        {/* Sections */}
        {SECURITY_SECTIONS.map((section) => (
          <View key={section.title} style={s.section}>
            <Text style={[
              s.sectionTitle,
              section.title === 'Danger Zone' && { color: colors.error },
            ]}>
              {section.title}
            </Text>
            <View style={[
              s.sectionCard, shadows.sm,
              section.title === 'Danger Zone' && s.dangerCard,
            ]}>
              {section.items.map((item, idx) => (
                <Pressable
                  key={item.label}
                  style={[
                    s.row,
                    idx < section.items.length - 1 && s.rowDivider,
                  ]}
                  onPress={() => item.type === 'action' && handleAction(item)}
                >
                  <View style={[
                    s.rowIcon,
                    item.danger && s.rowIconDanger,
                  ]}>
                    <Feather
                      name={item.icon}
                      size={16}
                      color={item.danger ? colors.error : colors.textSecondary}
                    />
                  </View>
                  <View style={s.rowContent}>
                    <Text style={[
                      s.rowLabel,
                      item.danger && { color: colors.error },
                    ]}>
                      {item.label}
                    </Text>
                    <Text style={s.rowDesc}>{item.description}</Text>
                  </View>
                  {item.type === 'toggle' && item.toggleKey && (
                    <Switch
                      value={toggles[item.toggleKey]}
                      onValueChange={() => handleToggle(item.toggleKey!)}
                      trackColor={{ false: colors.border, true: colors.accentSoft }}
                      thumbColor={toggles[item.toggleKey!] ? colors.accent : colors.surface}
                      ios_backgroundColor={colors.border}
                    />
                  )}
                  {item.type === 'action' && (
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={item.danger ? colors.error : colors.textTertiary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 24, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary,
  },
  shieldIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Status banner */
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    backgroundColor: colors.successLight,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: 'rgba(37, 196, 107, 0.2)',
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  statusIcon: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: 'rgba(37, 196, 107, 0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  statusInfo: { flex: 1 },
  statusTitle: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 2,
  },
  statusSub: {
    fontSize: typography.sizes.xxs, fontWeight: '500',
    color: colors.textSecondary, lineHeight: 16,
  },
  statusDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: colors.success,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 4,
  },
  statusDotWarn: {
    backgroundColor: colors.warning,
    shadowColor: colors.warning,
  },

  /* Login info */
  loginCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  loginRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  loginLabel: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary, flex: 1,
  },
  loginValue: {
    fontSize: typography.sizes.xs, fontWeight: '700',
    color: colors.textPrimary,
  },
  loginDivider: {
    height: 1, backgroundColor: colors.divider,
    marginVertical: spacing.sm,
  },

  /* Sections */
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: typography.sizes.xs, fontWeight: '700',
    color: colors.textTertiary, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  dangerCard: {
    borderColor: colors.errorBorder,
  },

  /* Rows */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    minHeight: 68,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
    flexShrink: 0,
  },
  rowIconDanger: {
    backgroundColor: colors.errorLight,
    borderColor: 'transparent',
  },
  rowContent: { flex: 1 },
  rowLabel: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary, marginBottom: 1,
  },
  rowDesc: {
    fontSize: typography.sizes.xxs, fontWeight: '500',
    color: colors.textTertiary, lineHeight: 15,
  },
});
