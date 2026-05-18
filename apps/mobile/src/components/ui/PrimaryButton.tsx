/**
 * PrimaryButton — new_design.md §11
 *
 * Two variants:
 *   'yellow' (default): yellow gradient bg, black text, yellow glow shadow.
 *   'black': solid black bg, white text.
 *
 * Spec:
 *   height: 54px
 *   border-radius: 16px
 *   font-weight: 800
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, typography } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  /** Feather icon name shown left of label */
  iconName?: FeatherIconName;
  /** 'yellow' (default) = warm yellow gradient; 'black' = solid black */
  variant?: 'yellow' | 'black';
}

export default function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
  iconName,
  variant = 'yellow',
}: PrimaryButtonProps) {
  const isBlack = variant === 'black';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.btn,
        isBlack ? styles.btnBlack : styles.btnYellow,
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={isBlack ? colors.textOnPrimary : colors.primary} size="small" />
      ) : (
        <>
          {iconName && (
            <Feather
              name={iconName}
              size={18}
              color={isBlack ? colors.textOnPrimary : colors.primary}
            />
          )}
          <Text style={[styles.label, isBlack ? styles.labelBlack : styles.labelYellow]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    borderRadius: radii.button,  // 16px
    paddingHorizontal: 24,
  },
  btnYellow: {
    backgroundColor: colors.accent,   // #FFC21A golden yellow
    // Yellow glow shadow — new_design.md §11
    ...shadows.yellowBtn,
  },
  btnBlack: {
    backgroundColor: colors.primary,  // #0B0B0B
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  label: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  labelYellow: { color: colors.primary },    // black text on yellow
  labelBlack: { color: colors.textOnPrimary }, // white text on black
});
