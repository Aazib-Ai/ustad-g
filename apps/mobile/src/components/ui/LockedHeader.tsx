/**
 * LockedHeader — Consistent header used across all screens.
 *
 * DESIGN:
 *   ┌───────────────────────────────────────────┐
 *   │  [←]  (Logo)  Title            (🔔)      │
 *   │               Subtitle                    │
 *   └───────────────────────────────────────────┘
 *
 * - White (#FFFFFF) background
 * - Logo icon: 42×42
 * - Title: 20px, weight 800
 * - Back button: 38×38 circle with border
 * - Bell: 38×38 circle with real-time unread count badge
 *
 * Props:
 *   title        — screen title (e.g. "Services", "Bookings")
 *   subtitle     — optional subtitle text
 *   showBack     — show back button (default: false)
 *   onBack       — back handler (defaults to router.back)
 *   showBell     — show bell icon (default: true)
 *   onBellPress  — bell press handler (defaults to navigating to /notifications-list)
 *   rightElement — optional custom right element
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from './LogoImage';
import { useNotificationStore } from '../../store/notificationStore';
import { colors, spacing } from '../../theme';

interface LockedHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  showBell?: boolean;
  onBellPress?: () => void;
  rightElement?: React.ReactNode;
}

export default function LockedHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  showBell = true,
  onBellPress,
  rightElement,
}: LockedHeaderProps) {
  const router = useRouter();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const handleBellPress = () => {
    if (onBellPress) {
      onBellPress();
    } else {
      router.push('/notifications-list' as any);
    }
  };

  return (
    <View style={s.header}>
      {/* Left: Back button OR spacer */}
      {showBack ? (
        <Pressable style={s.backBtn} onPress={onBack || (() => router.back())}>
          <Feather name="arrow-left" size={18} color={colors.textPrimary} />
        </Pressable>
      ) : (
        <View style={{ width: 0 }} />
      )}

      {/* Center: Logo + Title */}
      <View style={s.centerRow}>
        <LogoImage variant="icon-dark" width={42} height={42} />
        <View style={s.titleCol}>
          <Text style={s.title} numberOfLines={1}>{title}</Text>
          {!!subtitle && (
            <Text style={s.subtitle} numberOfLines={1}>{subtitle}</Text>
          )}
        </View>
      </View>

      {/* Right: Bell or custom element */}
      {rightElement || (showBell ? (
        <Pressable style={s.bellBtn} onPress={handleBellPress}>
          <Feather name="bell" size={18} color={colors.textPrimary} />
          {unreadCount > 0 && (
            <View style={s.bellBadge}>
              {unreadCount <= 9 ? (
                <Text style={s.bellBadgeText}>{unreadCount}</Text>
              ) : (
                <Text style={s.bellBadgeText}>9+</Text>
              )}
            </View>
          )}
        </Pressable>
      ) : (
        <View style={{ width: 38 }} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },

  /* Back button */
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
  },

  /* Logo + title row */
  centerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  titleCol: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    marginTop: 1,
  },

  /* Bell */
  bellBtn: {
    position: 'relative',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
