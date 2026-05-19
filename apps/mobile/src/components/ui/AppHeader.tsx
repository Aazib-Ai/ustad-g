/**
 * AppHeader — Screen header per new_design.md §14.
 *
 * Main screen header:
 *   [Logo Icon]  Ustad G                   [Bell]
 *   [Optional location selector row]
 *
 * Detail screen header:
 *   [Back ←]    [Logo Icon] Ustad G        [Shield/Bell]
 *
 * Uses Feather SVG icons. No emoji.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import LogoImage from './LogoImage';
import { colors, spacing, typography, TOUCH_TARGET } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface AppHeaderProps {
  /** Show back arrow on left (detail screens) */
  onBack?: () => void;
  /** Override left title (defaults to "Ustad G" logo) */
  title?: string;
  /** Feather icon name for right action 1 */
  rightIconName?: FeatherIconName;
  onRightPress?: () => void;
  /** Feather icon name for right action 2 */
  rightIconName2?: FeatherIconName;
  onRightPress2?: () => void;
  /** Optional location text shown below logo row */
  location?: string;
  onLocationPress?: () => void;
}

export default function AppHeader({
  onBack,
  title,
  rightIconName = 'bell',
  onRightPress,
  rightIconName2,
  onRightPress2,
  location,
  onLocationPress,
}: AppHeaderProps) {
  return (
    <View style={styles.container}>
      {/* ── Top Row ─────────────────────────────────────────── */}
      <View style={styles.row}>
        {/* Left */}
        <View style={styles.left}>
          {onBack ? (
            <Pressable style={styles.backBtn} onPress={onBack} hitSlop={10}>
              <Feather name="arrow-left" size={22} color={colors.textPrimary} />
            </Pressable>
          ) : null}

          {/* Logo — icon + wordmark */}
          <View style={styles.logoRow}>
            <LogoImage variant="icon-dark" width={28} height={28} />
            <Text style={styles.brandName}>
              Ustad<Text style={styles.brandAccent}> G</Text>
            </Text>
          </View>
        </View>

        {/* Right actions */}
        <View style={styles.right}>
          {rightIconName2 && (
            <Pressable style={styles.iconBtn} onPress={onRightPress2} hitSlop={10}>
              <Feather name={rightIconName2} size={20} color={colors.textPrimary} />
            </Pressable>
          )}
          {rightIconName && onRightPress !== undefined && (
            <Pressable style={styles.iconBtn} onPress={onRightPress} hitSlop={10}>
              <Feather name={rightIconName} size={20} color={colors.textPrimary} />
            </Pressable>
          )}
          {rightIconName && onRightPress === undefined && (
            /* Non-interactive bell — just display */
            <View style={styles.iconBtn}>
              <Feather name={rightIconName} size={20} color={colors.textPrimary} />
            </View>
          )}
        </View>
      </View>

      {/* ── Location Row (optional) ────────────────────────── */}
      {location && (
        <Pressable style={styles.locationRow} onPress={onLocationPress} hitSlop={8}>
          <Feather name="map-pin" size={13} color={colors.accent} />
          <Text style={styles.locationText}>{location}</Text>
          <Feather name="chevron-down" size={13} color={colors.textTertiary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.ms,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDE6',
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  backBtn: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.xs,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandName: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  brandAccent: {
    color: colors.accent,  // golden yellow
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconBtn: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    marginTop: 2,
  },
  locationText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
