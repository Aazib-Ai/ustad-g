/**
 * apps/mobile/src/screens/OtpVerificationScreen.tsx
 *
 * Modern 2026 6-digit OTP verification screen for signup and password reset.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, shadows } from '../theme';
import { useAuthStore } from '../store/authStore';
import LogoImage from '../components/ui/LogoImage';

interface OtpVerificationScreenProps {
  email: string;
  type: 'signup' | 'recovery';
  onSuccess: () => void;
  onCancel: () => void;
}

export default function OtpVerificationScreen({
  email,
  type,
  onSuccess,
  onCancel,
}: OtpVerificationScreenProps) {
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const { verifyOtp, isLoading } = useAuthStore();

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setOtpError('Please enter a valid 6-digit OTP.');
      return;
    }
    setOtpError(null);

    const { error } = await verifyOtp(email, otp, type);
    if (error) {
      setOtpError(error);
    } else {
      onSuccess();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <LogoImage variant="primary" style={styles.logoImage} />
        <Text style={styles.title}>
          {type === 'signup' ? 'Verify Your Account' : 'Reset Password'}
        </Text>
        <Text style={styles.subtitle}>
          We've sent a 6-digit code to <Text style={styles.boldEmail}>{email}</Text>
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Enter OTP Code</Text>
          <View style={[styles.inputWrapper, otpError && styles.inputWrapperError]}>
            <Ionicons name="keypad-outline" size={20} color={otpError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="123456"
              placeholderTextColor={colors.placeholder}
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={(t) => { setOtp(t.replace(/[^0-9]/g, '')); setOtpError(null); }}
              editable={!isLoading}
              returnKeyType="done"
              onSubmitEditing={handleVerify}
            />
          </View>
          {otpError && <Text style={styles.fieldErrorText}>{otpError}</Text>}
        </View>

        <Pressable
          style={[styles.primaryButton, otp.length !== 6 && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={otp.length !== 6 || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <Text style={styles.primaryButtonText}>Verify & Continue →</Text>
          )}
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={onCancel} disabled={isLoading}>
          <Text style={styles.secondaryButtonText}>Back to {type === 'signup' ? 'Sign Up' : 'Login'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl * 1.5,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl * 1.5,
  },
  logoImage: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.md,
  },
  boldEmail: {
    fontWeight: '700',
    color: colors.primary,
  },
  formContainer: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    ...shadows.md,
  },
  inputGroup: {
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingHorizontal: spacing.md,
  },
  inputWrapperError: {
    borderColor: '#FF4D4F',
    backgroundColor: '#FFF1F0',
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 4,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  fieldErrorText: {
    color: '#FF4D4F',
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.sizes.md,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  secondaryButton: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
  },
});
