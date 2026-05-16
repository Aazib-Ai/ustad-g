/**
 * IconButton — Circular icon button for header/toolbar actions.
 * Used for notification bell, settings gear, back arrow, etc.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, shadows, TOUCH_TARGET } from '../../theme';

interface IconButtonProps {
  icon: string;
  onPress: () => void;
  size?: number;
  /** Show surface background (white circle) */
  surface?: boolean;
  style?: ViewStyle;
}

export default function IconButton({
  icon, onPress, size = TOUCH_TARGET, surface, style,
}: IconButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        surface && [styles.surface, shadows.sm],
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
      hitSlop={8}
    >
      <Text style={[styles.icon, { fontSize: size * 0.45 }]}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center', justifyContent: 'center',
  },
  surface: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight,
  },
  pressed: { opacity: 0.6, transform: [{ scale: 0.92 }] },
  icon: { color: colors.textPrimary },
});
