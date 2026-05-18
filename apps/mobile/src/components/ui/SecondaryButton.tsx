/**
 * SecondaryButton — new_design.md §11
 *
 * Spec:
 *   height: 50px
 *   border-radius: 16px
 *   background: #FFFFFF
 *   border: 1px solid #EFE5D4
 *   color: #0B0B0B
 *   font-weight: 700
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, typography } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  iconName?: FeatherIconName;
  /** Use yellow accent border + text */
  accent?: boolean;
}

export default function SecondaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
  iconName,
  accent,
}: SecondaryButtonProps) {
  const borderColor = accent ? colors.accent : colors.border;
  const textColor = accent ? colors.accent : colors.textPrimary;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.btn,
        { borderColor },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {iconName && <Feather name={iconName} size={18} color={textColor} />}
          <Text style={[styles.label, { color: textColor }]}>{title}</Text>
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
    minHeight: 50,
    borderRadius: radii.button,  // 16px
    paddingHorizontal: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  label: {
    fontSize: typography.sizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
