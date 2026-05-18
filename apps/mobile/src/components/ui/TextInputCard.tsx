/**
 * TextInputCard — new_design.md §12 (Input cards)
 *
 * Spec:
 *   min-height: 54px
 *   border-radius: 16px (radii.input)
 *   background: #FFFFFF
 *   border: 1px solid #EFE5D4
 *   padding: 0 14px
 */

import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface TextInputCardProps extends TextInputProps {
  label?: string;
  leftIconName?: FeatherIconName;
  rightIconName?: FeatherIconName;
  onRightPress?: () => void;
  containerStyle?: ViewStyle;
  error?: string;
  /** Show/hide toggle button (for passwords) */
  isPassword?: boolean;
  isPasswordVisible?: boolean;
  onTogglePassword?: () => void;
}

export default function TextInputCard({
  label,
  leftIconName,
  rightIconName,
  onRightPress,
  containerStyle,
  error,
  isPassword,
  isPasswordVisible,
  onTogglePassword,
  ...textInputProps
}: TextInputCardProps) {
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error
    ? colors.error
    : isFocused
    ? colors.accent
    : colors.border;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View style={[styles.container, { borderColor }]}>
        {leftIconName && (
          <Feather
            name={leftIconName}
            size={18}
            color={isFocused ? colors.accent : colors.textTertiary}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          style={styles.input}
          placeholderTextColor={colors.placeholder}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isPassword && !isPasswordVisible}
          {...textInputProps}
        />

        {/* Password toggle */}
        {isPassword && onTogglePassword && (
          <Pressable onPress={onTogglePassword} style={styles.rightBtn} hitSlop={8}>
            <Feather
              name={isPasswordVisible ? 'eye-off' : 'eye'}
              size={18}
              color={colors.textTertiary}
            />
          </Pressable>
        )}

        {/* Custom right icon */}
        {rightIconName && !isPassword && (
          <Pressable onPress={onRightPress} style={styles.rightBtn} hitSlop={8}>
            <Feather name={rightIconName} size={18} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderRadius: radii.input,         // 16px
    minHeight: 54,
    paddingHorizontal: 14,
  },
  leftIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    paddingVertical: 14,
    fontWeight: '500',
  },
  rightBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  errorText: {
    fontSize: typography.sizes.xs,
    color: colors.error,
    marginTop: 5,
    fontWeight: '500',
  },
});
