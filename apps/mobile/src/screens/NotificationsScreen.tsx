/**
 * NotificationsScreen — Profile sub-screen
 * Notification preferences with toggle switches per category.
 * Same locked header pattern & design tokens as all other screens.
 */

import React, { useState } from 'react';
import {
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
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface NotificationPref {
  id: string;
  icon: FeatherIconName;
  label: string;
  description: string;
  defaultValue: boolean;
}

const NOTIFICATION_PREFS: { section: string; items: NotificationPref[] }[] = [
  {
    section: 'Booking Updates',
    items: [
      { id: 'booking_confirmed', icon: 'check-circle', label: 'Booking Confirmed', description: 'When a provider accepts your booking', defaultValue: true },
      { id: 'booking_reminder', icon: 'clock', label: 'Booking Reminders', description: 'Reminder 1 hour before scheduled time', defaultValue: true },
      { id: 'booking_completed', icon: 'award', label: 'Job Completed', description: 'When a service job is marked done', defaultValue: true },
      { id: 'booking_cancelled', icon: 'x-circle', label: 'Cancellations', description: 'When a booking is cancelled', defaultValue: true },
    ],
  },
  {
    section: 'Promotions & Offers',
    items: [
      { id: 'promo_discount', icon: 'percent', label: 'Discounts & Deals', description: 'Special offers and seasonal discounts', defaultValue: false },
      { id: 'promo_new_service', icon: 'star', label: 'New Services', description: 'When new service categories are added', defaultValue: false },
    ],
  },
  {
    section: 'Communication',
    items: [
      { id: 'comm_chat', icon: 'message-circle', label: 'Chat Messages', description: 'Messages from providers or support', defaultValue: true },
      { id: 'comm_email', icon: 'mail', label: 'Email Notifications', description: 'Receive updates via email', defaultValue: true },
      { id: 'comm_sms', icon: 'smartphone', label: 'SMS Notifications', description: 'Receive updates via SMS', defaultValue: false },
    ],
  },
  {
    section: 'System',
    items: [
      { id: 'sys_security', icon: 'shield', label: 'Security Alerts', description: 'Login attempts and password changes', defaultValue: true },
      { id: 'sys_updates', icon: 'download', label: 'App Updates', description: 'When a new app version is available', defaultValue: true },
    ],
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    NOTIFICATION_PREFS.forEach(section =>
      section.items.forEach(item => {
        initial[item.id] = item.defaultValue;
      })
    );
    return initial;
  });

  const togglePref = (id: string) => {
    setPrefs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const enabledCount = Object.values(prefs).filter(Boolean).length;
  const totalCount = Object.keys(prefs).length;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Notifications"
          subtitle={`${enabledCount}/${totalCount} enabled`}
          showBack={true}
          showBell={false}
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Actions */}
        <View style={s.quickActions}>
          <Pressable
            style={s.quickBtn}
            onPress={() => {
              const allOn: Record<string, boolean> = {};
              Object.keys(prefs).forEach(k => (allOn[k] = true));
              setPrefs(allOn);
            }}
          >
            <Feather name="bell" size={14} color={colors.accentDeep} />
            <Text style={s.quickBtnText}>Enable All</Text>
          </Pressable>
          <Pressable
            style={[s.quickBtn, s.quickBtnOutline]}
            onPress={() => {
              const allOff: Record<string, boolean> = {};
              Object.keys(prefs).forEach(k => (allOff[k] = false));
              setPrefs(allOff);
            }}
          >
            <Feather name="bell-off" size={14} color={colors.textSecondary} />
            <Text style={[s.quickBtnText, { color: colors.textSecondary }]}>Mute All</Text>
          </Pressable>
        </View>

        {/* Sections */}
        {NOTIFICATION_PREFS.map((section) => (
          <View key={section.section} style={s.section}>
            <Text style={s.sectionTitle}>{section.section}</Text>
            <View style={[s.sectionCard, shadows.sm]}>
              {section.items.map((item, idx) => (
                <View
                  key={item.id}
                  style={[s.row, idx < section.items.length - 1 && s.rowDivider]}
                >
                  <View style={[s.rowIcon, prefs[item.id] && s.rowIconActive]}>
                    <Feather
                      name={item.icon}
                      size={16}
                      color={prefs[item.id] ? colors.accent : colors.textTertiary}
                    />
                  </View>
                  <View style={s.rowContent}>
                    <Text style={s.rowLabel}>{item.label}</Text>
                    <Text style={s.rowDesc}>{item.description}</Text>
                  </View>
                  <Switch
                    value={prefs[item.id]}
                    onValueChange={() => togglePref(item.id)}
                    trackColor={{ false: colors.border, true: colors.accentSoft }}
                    thumbColor={prefs[item.id] ? colors.accent : colors.surface}
                    ios_backgroundColor={colors.border}
                  />
                </View>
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
    fontSize: 26, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary,
  },
  bellIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.md },

  /* Quick Actions */
  quickActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accentLight,
    paddingVertical: 12,
    borderRadius: radii.button,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  quickBtnOutline: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  quickBtnText: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.accentDeep,
  },

  /* Sections */
  section: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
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
  rowIconActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accentSoft,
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
