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
 * - Bell: 38×38 circle with red dot badge
 *
 * Props:
 *   title        — screen title (e.g. "Services", "Bookings")
 *   subtitle     — optional subtitle text
 *   showBack     — show back button (default: false)
 *   onBack       — back handler (defaults to router.back)
 *   showBell     — show bell icon (default: true)
 *   onBellPress  — bell press handler
 *   rightElement — optional custom right element
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from './LogoImage';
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
        <Pressable style={s.bellBtn} onPress={onBellPress}>
          <Feather name="bell" size={18} color={colors.textPrimary} />
          <View style={s.bellBadge} />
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
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF3B30',
  },
});
