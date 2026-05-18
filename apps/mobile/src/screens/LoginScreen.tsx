/**
 * apps/mobile/src/screens/LoginScreen.tsx
 *
 * Modern 2026 Login Screen.
 *
 * Features:
 *   - Glass/soft cards, pill buttons, floating inputs with icons
 *   - Eye icon for password
 *   - Clean error banners
 */

import React, { useState, useEffect } from 'react';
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
} from '../theme';
import LogoImage from '../components/ui/LogoImage';
import { useAuthStore } from '../store/authStore';

// ─── Eye Icon ────────────────────────────────────────────────────────
function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <Ionicons
      name={visible ? 'eye-outline' : 'eye-off-outline'}
      size={20}
      color={colors.textSecondary}
    />
  );
}

// ─── Error Mapper ─────────────────────────────────────────────────────
interface MappedError {
  message: string;
  type: 'credentials' | 'email' | 'rate_limit' | 'network' | 'server' | 'session' | 'generic';
}

function mapLoginError(raw: string): MappedError {
  const msg = raw.toLowerCase();

  if (msg.includes('invalid email') || msg.includes('invalid login') || msg.includes('check and try')) {
    return { message: 'Incorrect email or password. Please try again.', type: 'credentials' };
  }
  if (msg.includes('not confirmed') || msg.includes('confirm')) {
    return { message: 'Your email is not confirmed yet. Check your inbox for the verification link.', type: 'email' };
  }
  if (msg.includes('already exists') || msg.includes('already registered')) {
    return { message: 'This email is registered. Try signing in or reset your password.', type: 'email' };
  }
  if (msg.includes('rate limit') || msg.includes('too many') || msg.includes('wait')) {
    return { message: 'Too many login attempts. Please wait a moment and try again.', type: 'rate_limit' };
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('connection')) {
    return { message: 'Network error. Please check your internet connection.', type: 'network' };
  }
  if (msg.includes('server') || msg.includes('500')) {
    return { message: 'Server error. Please try again in a moment.', type: 'server' };
  }
  if (msg.includes('session') || msg.includes('token')) {
    return { message: 'Session expired. Please sign in again.', type: 'session' };
  }
  return { message: raw, type: 'generic' };
}

// Error icon selector
function errorIcon(type: MappedError['type']): "key" | "mail" | "time" | "flash" | "settings" | "refresh" | "alert-circle" {
  switch (type) {
    case 'credentials': return 'key';
    case 'email':       return 'mail';
    case 'rate_limit':  return 'time';
    case 'network':     return 'flash';
    case 'server':      return 'settings';
    case 'session':     return 'refresh';
    default:            return 'alert-circle';
  }
}

// ─── Props ─────────────────────────────────────────────────────────────
interface LoginScreenProps {
  onNavigateToSignup: () => void;
  onNavigateToForgotPassword?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────
export default function LoginScreen({ onNavigateToSignup, onNavigateToForgotPassword }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { signIn, isLoading, error, clearError } = useAuthStore();

  useEffect(() => { clearError(); }, []);

  const handleLogin = async () => {
    let hasError = false;
    if (!email.trim()) {
      setEmailError('Please enter your email address.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (!password.trim()) {
      setPasswordError('Please enter your password.');
      hasError = true;
    }

    if (hasError) return;

    clearError();
    setEmailError(null);
    setPasswordError(null);
    await signIn(email.trim(), password);
  };

  const isDisabled = isLoading || !email.trim() || !password.trim();
  const displayError = error ? mapLoginError(error) : null;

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
        {/* ── Header ────────────────────────────────────────────── */}
        <View style={styles.header}>
          <LogoImage variant="primary" style={styles.logoImage} />
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue to Ustad G</Text>
        </View>

        {/* ── Form Card ─────────────────────────────────────────── */}
        <View style={styles.card}>

          {/* ── Error Banner ──────────────────────────────────── */}
          {displayError && (
            <View style={styles.errorBanner}>
              <View style={styles.errorBannerRow}>
                <View style={styles.errorIconBadge}>
                  <Ionicons name={errorIcon(displayError.type)} size={14} color="#FFF" />
                </View>
                <Text style={styles.errorBannerText}>{displayError.message}</Text>
              </View>
              {displayError.type === 'email' && (
                <Pressable onPress={onNavigateToSignup} style={styles.errorActionBtn}>
                  <Text style={styles.errorActionText}>Create a new account instead →</Text>
                </Pressable>
              )}
              {displayError.message.toLowerCase().includes('confirmed') && (
                <Text style={styles.errorHint}>
                  Check your spam folder if you can't find the confirmation email.
                </Text>
              )}
            </View>
          )}

          {/* ── Email Input ──────────────────────────────────── */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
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
                onChangeText={(t) => { setEmail(t); clearError(); setEmailError(null); }}
                editable={!isLoading}
                returnKeyType="next"
              />
            </View>
            {emailError && <Text style={styles.fieldErrorText}>{emailError}</Text>}
          </View>

          {/* ── Password Input ────────────────────────────────── */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.inputWrapper, passwordError && styles.inputWrapperError]}>
              <Ionicons name="lock-closed-outline" size={20} color={passwordError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showPassword}
                autoComplete="password"
                value={password}
                onChangeText={(t) => { setPassword(t); clearError(); setPasswordError(null); }}
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
              >
                <EyeIcon visible={showPassword} />
              </Pressable>
            </View>
            {passwordError && <Text style={styles.fieldErrorText}>{passwordError}</Text>}
          </View>

          {/* ── Forgot Password ─────────────────────────────── */}
          {onNavigateToForgotPassword && (
            <View style={styles.forgotPasswordContainer}>
              <Pressable onPress={onNavigateToForgotPassword} hitSlop={10}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </Pressable>
            </View>
          )}

          {/* ── Sign In Button ──────────────────────────────── */}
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

        {/* ── Footer ────────────────────────────────────────────── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Pressable onPress={onNavigateToSignup} disabled={isLoading} hitSlop={10}>
            <Text style={styles.footerLink}>Sign Up</Text>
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
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl * 2,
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
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.xl,
    ...shadows.lg,
  },
  errorBanner: {
    backgroundColor: '#FFF1F0',
    borderWidth: 1,
    borderColor: '#FFCCC7',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  errorIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF4D4F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  errorBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#A8071A',
    lineHeight: 20,
    fontWeight: '600',
  },
  errorActionBtn: {
    marginTop: spacing.sm,
    marginLeft: 32,
  },
  errorActionText: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  errorHint: {
    marginTop: spacing.xs,
    marginLeft: 32,
    fontSize: 11,
    color: '#8C1A1A',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  inputGroup: { marginBottom: spacing.lg },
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
  eyeButton: { padding: spacing.xs },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: spacing.xl,
  },
  forgotPasswordText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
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
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { color: colors.textSecondary, fontSize: typography.sizes.md },
  footerLink: { color: colors.primary, fontSize: typography.sizes.md, fontWeight: '800' },
});
