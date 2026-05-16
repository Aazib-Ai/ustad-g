/**
 * AppHeader — Screen header with title, optional back button and right actions.
 * Matches reference mockup: bold title, icon buttons on right.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography, TOUCH_TARGET } from '../../theme';

interface AppHeaderProps {
  title: string;
  /** Urdu-style sub-brand text (e.g. "G" in yellow) */
  accentTitle?: string;
  onBack?: () => void;
  backIcon?: string;
  rightIcon?: string;
  onRightPress?: () => void;
  rightIcon2?: string;
  onRightPress2?: () => void;
}

export default function AppHeader({
  title, accentTitle, onBack, backIcon = '←',
  rightIcon, onRightPress, rightIcon2, onRightPress2,
}: AppHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        {onBack && (
          <Pressable style={styles.iconBtn} onPress={onBack} hitSlop={8}>
            <Text style={styles.iconText}>{backIcon}</Text>
          </Pressable>
        )}
        <Text style={styles.title}>
          {title}
          {accentTitle && <Text style={styles.accentTitle}> {accentTitle}</Text>}
        </Text>
      </View>
      <View style={styles.right}>
        {rightIcon2 && (
          <Pressable style={styles.iconBtn} onPress={onRightPress2} hitSlop={8}>
            <Text style={styles.iconText}>{rightIcon2}</Text>
          </Pressable>
        )}
        {rightIcon && (
          <Pressable style={styles.iconBtn} onPress={onRightPress} hitSlop={8}>
            <Text style={styles.iconText}>{rightIcon}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing.md, minHeight: 56,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: {
    fontSize: typography.sizes.xxl, fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  accentTitle: { color: colors.accent, fontWeight: typography.weights.extraBold },
  iconBtn: {
    width: TOUCH_TARGET, height: TOUCH_TARGET, borderRadius: TOUCH_TARGET / 2,
    alignItems: 'center', justifyContent: 'center',
  },
  iconText: { fontSize: 22, color: colors.textPrimary },
});
