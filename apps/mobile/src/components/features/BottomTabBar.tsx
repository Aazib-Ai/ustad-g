/**
 * BottomTabBar — 4-tab navigation bar.
 * Matches reference: Home, Bookings, Chat, Profile with icons.
 * Active tab uses accent yellow.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, shadows, spacing, typography, TOUCH_TARGET } from '../../theme';

export type TabId = 'home' | 'bookings' | 'chat' | 'profile';

interface Tab {
  id: TabId;
  label: string;
  icon: string;
  activeIcon: string;
}

const TABS: Tab[] = [
  { id: 'home', label: 'Home', icon: '🏠', activeIcon: '🏠' },
  { id: 'bookings', label: 'Bookings', icon: '📋', activeIcon: '📋' },
  { id: 'chat', label: 'Chat', icon: '💬', activeIcon: '💬' },
  { id: 'profile', label: 'Profile', icon: '👤', activeIcon: '👤' },
];

interface BottomTabBarProps {
  activeTab: TabId;
  onTabPress: (tab: TabId) => void;
  style?: ViewStyle;
}

export default function BottomTabBar({ activeTab, onTabPress, style }: BottomTabBarProps) {
  return (
    <View style={[styles.container, shadows.lg, style]}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            style={styles.tab}
            onPress={() => onTabPress(tab.id)}
            hitSlop={4}
          >
            <Text style={[styles.icon, isActive && styles.iconActive]}>
              {isActive ? tab.activeIcon : tab.icon}
            </Text>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
            {isActive && <View style={styles.indicator} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', backgroundColor: colors.surface,
    paddingBottom: spacing.sm, paddingTop: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.borderLight,
  },
  tab: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    minHeight: TOUCH_TARGET, paddingTop: spacing.xs,
  },
  icon: { fontSize: 22, marginBottom: spacing.xxs },
  iconActive: { /* emoji stays same, label color changes */ },
  label: {
    fontSize: typography.sizes.xxs, fontWeight: typography.weights.medium,
    color: colors.tabInactive,
  },
  labelActive: {
    color: colors.tabActive, fontWeight: typography.weights.bold,
  },
  indicator: {
    position: 'absolute', top: 0, width: 20, height: 3,
    backgroundColor: colors.accent, borderRadius: 2,
  },
});
