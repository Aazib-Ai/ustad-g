/**
 * apps/mobile/src/screens/ForgotPasswordScreen.tsx
 *
 * Modern 2026 Forgot Password Screen.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  radii,
  spacing,
  typography,
  shadows,
  TOUCH_TARGET,
} from '../theme';
import LogoImage from '../components/ui/LogoImage';
import { supabase } from '../lib/supabase';
import OtpVerificationScreen from './OtpVerificationScreen';

interface ForgotPasswordScreenProps {
  onNavigateBack: () => void;
}

export default function ForgotPasswordScreen({ onNavigateBack }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    let hasError = false;
    if (!email.trim()) {
      setEmailError('Please enter your email address.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);
    setError(null);
    setEmailError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
    setIsLoading(false);

    if (resetError) {
      setError(resetError.message);
    } else {
      setSuccess(true);
    }
  };

  const isDisabled = isLoading || !email.trim();

  if (success) {
    return (
      <OtpVerificationScreen
        email={email.trim()}
        type="recovery"
        onSuccess={onNavigateBack} // Usually goes to reset password or login
        onCancel={() => {
          setSuccess(false);
          setError(null);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={onNavigateBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>

        {/* ── Header ────────────────────────────────────────────── */}
        <View style={styles.header}>
          <LogoImage variant="primary" style={styles.logoImage} />
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>Enter your email to receive a password reset link.</Text>
        </View>

        {/* ── Form Card ─────────────────────────────────────────── */}
        <View style={styles.card}>
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={20} color="#FFFFFF" style={styles.errorIcon} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          )}

          {/* ── Email Input ──────────────────────────────────── */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address</Text>
            <View style={[styles.inputWrapper, emailError && styles.inputWrapperError]}>
              <Ionicons name="mail-outline" size={20} color={emailError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={email}
                onChangeText={(t) => { setEmail(t); setError(null); setEmailError(null); }}
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={handleReset}
              />
            </View>
            {emailError && <Text style={styles.fieldErrorText}>{emailError}</Text>}
          </View>

          {/* ── Reset Button ──────────────────────────────── */}
          <Pressable
            style={[styles.primaryButton, isDisabled && styles.buttonDisabled]}
            onPress={handleReset}
            disabled={isDisabled}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Send OTP Code</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: spacing.xl * 2,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logoImage: { marginBottom: spacing.md },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.xl,
    ...shadows.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF4D4F',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  errorIcon: { marginTop: 0 },
  errorBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#FFFFFF',
    fontWeight: '600',
    lineHeight: 20,
  },
  successBanner: {
    alignItems: 'center',
    padding: spacing.md,
  },
  successText: {
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    textAlign: 'center',
    marginVertical: spacing.lg,
    lineHeight: 24,
  },
  inputGroup: { marginBottom: spacing.xl },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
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
  inputIcon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    height: 56,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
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
    width: '100%',
    ...shadows.md,
  },
  buttonDisabled: { opacity: 0.6 },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
});
