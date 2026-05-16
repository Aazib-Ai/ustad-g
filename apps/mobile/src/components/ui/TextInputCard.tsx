/**
 * TextInputCard — Styled text input inside a card surface.
 * Matches reference: rounded input with placeholder, icon support.
 */

import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography, shadows, TOUCH_TARGET } from '../../theme';

interface TextInputCardProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  leftIcon?: string;
  rightIcon?: string;
  containerStyle?: ViewStyle;
}

export default function TextInputCard({
  label, error, leftIcon, rightIcon, containerStyle, ...inputProps
}: TextInputCardProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputWrapper, shadows.sm,
        error ? styles.inputError : null,
      ]}>
        {leftIcon && <Text style={styles.leftIcon}>{leftIcon}</Text>}
        <TextInput
          style={[styles.input, leftIcon ? styles.inputWithLeft : null]}
          placeholderTextColor={colors.placeholder}
          {...inputProps}
        />
        {rightIcon && <Text style={styles.rightIcon}>{rightIcon}</Text>}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semiBold,
    color: colors.textPrimary, marginBottom: spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md, minHeight: TOUCH_TARGET,
  },
  inputError: { borderColor: colors.error },
  leftIcon: { fontSize: 18, color: colors.textTertiary, marginRight: spacing.sm },
  rightIcon: { fontSize: 18, color: colors.textTertiary, marginLeft: spacing.sm },
  input: {
    flex: 1, fontSize: typography.sizes.md, color: colors.textPrimary,
    paddingVertical: 14,
  },
  inputWithLeft: { paddingLeft: 0 },
  errorText: {
    fontSize: typography.sizes.xs, color: colors.error, marginTop: spacing.xs,
  },
});
