/**
 * apps/mobile/src/screens/SignupScreen.tsx
 *
 * Registration screen with email/password.
 * On success → EmailConfirmationScreen or Role Selection.
 */

import React, { useState } from 'react';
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
import EmailConfirmationScreen from './EmailConfirmationScreen';

interface SignupScreenProps {
  onNavigateToLogin: () => void;
  onSignupSuccess: () => void;
}

export default function SignupScreen({ onNavigateToLogin, onSignupSuccess }: SignupScreenProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const { signUp, session, isLoading, error, clearError } = useAuthStore();
  const [signupSuccess, setSignupSuccess] = useState(false);

  const handleSignup = async () => {
    console.log('[SIGNUP SCREEN] handleSignup called');
    console.log('[SIGNUP SCREEN] fullName:', fullName, 'email:', email);
    setLocalError(null);
    clearError();

    if (!fullName.trim()) { setLocalError('Please enter your full name.'); return; }
    if (!email.trim()) { setLocalError('Please enter your email.'); return; }
    if (password.length < 6) { setLocalError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { setLocalError('Passwords do not match.'); return; }

    console.log('[SIGNUP SCREEN] Validation passed, calling signUp...');
    const result = await signUp(email.trim(), password);
    console.log('[SIGNUP SCREEN] signUp returned:', JSON.stringify(result));

    if (!result.error) {
      // Check if we got a session immediately (email confirmation disabled)
      const currentSession = useAuthStore.getState().session;
      console.log('[SIGNUP SCREEN] Current session after signup:', currentSession ? 'YES' : 'NULL');
      if (currentSession) {
        console.log('[SIGNUP SCREEN] → Navigating to onSignupSuccess (role selection)');
        onSignupSuccess();
      } else {
        console.log('[SIGNUP SCREEN] → Showing email confirmation screen');
        setSignupSuccess(true);
      }
    } else {
      console.log('[SIGNUP SCREEN] signUp had error:', result.error);
    }
  };

  const displayError = localError || error;
  const isDisabled = isLoading || !fullName.trim() || !email.trim() || !password || !confirmPassword;

  // ─── Email Confirmation Screen ────────────────────────────────────
  if (signupSuccess) {
    return (
      <EmailConfirmationScreen
        email={email}
        onNavigateToLogin={onNavigateToLogin}
        onEmailConfirmed={onSignupSuccess}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Ustad G to find trusted local services</Text>
        </View>

        {/* Form Card */}
        <View style={[styles.card, shadows.md]}>
          {displayError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="words"
              autoComplete="name"
              value={fullName}
              onChangeText={(t) => { setFullName(t); setLocalError(null); }}
              editable={!isLoading}
            />
          </View>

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
              onChangeText={(t) => { setEmail(t); setLocalError(null); }}
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              value={password}
              onChangeText={(t) => { setPassword(t); setLocalError(null); }}
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Re-enter your password"
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); setLocalError(null); }}
              editable={!isLoading}
            />
          </View>

          <Pressable
            style={[styles.primaryButton, isDisabled && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={isDisabled}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Create Account</Text>
            )}
          </Pressable>
        </View>

        {/* Login Link */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={onNavigateToLogin} disabled={isLoading}>
            <Text style={styles.footerLink}>Sign In</Text>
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
  title: { fontSize: typography.sizes.xxl, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: spacing.sm, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg },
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
