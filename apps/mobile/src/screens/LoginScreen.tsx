/**
 * apps/mobile/src/screens/LoginScreen.tsx
 *
 * Login screen with email/password authentication.
 * Follows AGENTS.md Section 15: cream background, black CTA,
 * parrot-yellow accent, rounded cards, 44px+ touch targets.
 */

import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radii, spacing, typography, shadows, TOUCH_TARGET } from '../theme';
import { useAuthStore } from '../store/authStore';

interface LoginScreenProps {
  onNavigateToSignup: () => void;
}

export default function LoginScreen({ onNavigateToSignup }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const { signIn, isLoading, error, clearError } = useAuthStore();

  // Clear stale errors from previous screens (e.g. signup rate limit)
  useEffect(() => { clearError(); }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    clearError();
    await signIn(email.trim(), password);
  };

  const isDisabled = isLoading || !email.trim() || !password.trim();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>اُستاد جی</Text>
          <Text style={styles.logoEnglish}>Ustad G</Text>
          <Text style={styles.subtitle}>Trusted local services, powered by AI</Text>
        </View>

        {/* Form Card */}
        <View style={[styles.card, shadows.md]}>
          <Text style={styles.cardTitle}>Welcome back</Text>

          {/* Error Message */}
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={(t) => { setEmail(t); clearError(); }}
              editable={!isLoading}
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              autoComplete="password"
              value={password}
              onChangeText={(t) => { setPassword(t); clearError(); }}
              editable={!isLoading}
            />
          </View>

          {/* Sign In Button */}
          <Pressable
            style={[styles.primaryButton, isDisabled && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isDisabled}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Sign In</Text>
            )}
          </Pressable>
        </View>

        {/* Sign Up Link */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Pressable onPress={onNavigateToSignup} disabled={isLoading}>
            <Text style={styles.footerLink}>Sign Up</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logo: { fontSize: 40, fontWeight: '800', color: colors.primary, marginBottom: spacing.xs },
  logoEnglish: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg },
  cardTitle: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.primary, marginBottom: spacing.lg },
  errorBox: { backgroundColor: '#FFF2F0', borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: '#FFCCC7' },
  errorText: { color: colors.error, fontSize: typography.sizes.sm },
  inputGroup: { marginBottom: spacing.md },
  label: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary, marginBottom: spacing.xs },
  input: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: radii.md, paddingHorizontal: spacing.md, paddingVertical: 14, fontSize: typography.sizes.md, color: colors.textPrimary, minHeight: TOUCH_TARGET },
  primaryButton: { backgroundColor: colors.primary, borderRadius: radii.md, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', minHeight: TOUCH_TARGET, marginTop: spacing.sm },
  buttonDisabled: { opacity: 0.5 },
  primaryButtonText: { color: colors.textOnPrimary, fontSize: typography.sizes.md, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  footerText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  footerLink: { color: colors.primary, fontSize: typography.sizes.sm, fontWeight: '700' },
});
