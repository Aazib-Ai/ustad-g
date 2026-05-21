/**
 * apps/mobile/src/screens/SignupScreen.tsx
 *
 * Modern 2026 Registration Screen.
 */

import React, { useState, useMemo } from 'react';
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
  selectionHighlightBg,
} from '../theme';
import { useAuthStore } from '../store/authStore';
import OtpVerificationScreen from './OtpVerificationScreen';
import type { UserRole } from '../services/profile';
import LogoImage from '../components/ui/LogoImage';

// ─── Role Options ──────────────────────────────────────────────────────
const ROLES: { id: UserRole; title: string; subtitle: string; icon: any; badge: string }[] = [
  {
    id: 'customer',
    title: 'I need services',
    subtitle: 'Find & book trusted experts',
    icon: 'search',
    badge: 'Customer',
  },
  {
    id: 'provider',
    title: 'I provide services',
    subtitle: 'Get bookings & grow business',
    icon: 'briefcase',
    badge: 'Provider',
  },
];

// ─── Password rules ────────────────────────────────────────────────────
interface PasswordRule {
  key: string;
  label: string;
  test: (pw: string) => boolean;
}

const PASSWORD_RULES: PasswordRule[] = [
  { key: 'length',  label: 'At least 8 characters',       test: (p) => p.length >= 8 },
  { key: 'upper',   label: 'One uppercase letter (A-Z)',   test: (p) => /[A-Z]/.test(p) },
  { key: 'number',  label: 'One number (0-9)',              test: (p) => /[0-9]/.test(p) },
  { key: 'special', label: 'One special character (!@#…)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <Ionicons
      name={visible ? 'eye-outline' : 'eye-off-outline'}
      size={20}
      color={colors.placeholder}
    />
  );
}

// ─── Helper: map Supabase/store error → friendly message ──────────────
interface MappedError {
  message: string;
  type: 'duplicate_email' | 'rate_limit' | 'invalid_email' | 'password' | 'network' | 'generic';
}

function mapSignupError(raw: string): MappedError {
  const msg = raw.toLowerCase();
  if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('email already in use')) {
    return { message: 'This email is already registered. Try signing in instead.', type: 'duplicate_email' };
  }
  if (msg.includes('rate limit') || msg.includes('too many')) {
    return { message: 'Too many attempts. Please wait a moment and try again.', type: 'rate_limit' };
  }
  if (msg.includes('invalid email') || msg.includes('email address')) {
    return { message: 'Please enter a valid email address.', type: 'invalid_email' };
  }
  if (msg.includes('password')) {
    return { message: 'Password does not meet requirements. Please check the rules below.', type: 'password' };
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return { message: 'Network error. Check your connection and try again.', type: 'network' };
  }
  return { message: raw, type: 'generic' };
}

function errorIcon(type: MappedError['type']): "mail" | "time" | "lock-closed" | "flash" | "alert-circle" {
  switch (type) {
    case 'duplicate_email': return 'mail';
    case 'rate_limit':      return 'time';
    case 'invalid_email':   return 'mail';
    case 'password':        return 'lock-closed';
    case 'network':         return 'flash';
    default:                return 'alert-circle';
  }
}

// ─── Props ─────────────────────────────────────────────────────────────
interface SignupScreenProps {
  onNavigateToLogin: () => void;
  onSignupSuccess: (role: UserRole) => void;
}

export default function SignupScreen({ onNavigateToLogin, onSignupSuccess }: SignupScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);
  const [confirmPasswordErrorMsg, setConfirmPasswordErrorMsg] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  const { signUp, isLoading, error, clearError } = useAuthStore();

  const ruleResults = useMemo(
    () => PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(password) })),
    [password]
  );
  const allRulesPassed = ruleResults.every((r) => r.passed);

  const confirmMismatch = confirmTouched && confirmPassword.length > 0 && password !== confirmPassword;
  const confirmMatch    = confirmTouched && confirmPassword.length > 0 && password === confirmPassword;

  const handleSignup = async () => {
    setLocalError(null);
    clearError();
    setFullNameError(null);
    setEmailError(null);
    setPhoneError(null);
    setPasswordErrorMsg(null);
    setConfirmPasswordErrorMsg(null);

    let hasError = false;

    if (!selectedRole) { setLocalError('Please select how you will use Ustad G.'); return; }
    if (!fullName.trim()) { setFullNameError('Please enter your full name.'); hasError = true; }
    else if (fullName.trim().length > 100) { setFullNameError('Name must be under 100 characters.'); hasError = true; }

    if (!email.trim()) { setEmailError('Please enter your email address.'); hasError = true; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (!allRulesPassed) {
      setPasswordTouched(true);
      setPasswordErrorMsg('Password does not meet all requirements.');
      hasError = true;
    }
    if (password !== confirmPassword) {
      setConfirmTouched(true);
      setConfirmPasswordErrorMsg('Passwords do not match.');
      hasError = true;
    }

    if (selectedRole === 'provider') {
      if (!phone.trim()) { setPhoneError('Phone number is required for service providers.'); hasError = true; }
      else {
        const phoneClean = phone.replace(/[-\s]/g, '');
        if (!/^03\d{9}$/.test(phoneClean)) {
          setPhoneError('Enter a valid Pakistani phone number (e.g., 03001234567).');
          hasError = true;
        }
      }
    }

    if (hasError) return;

    const result = await signUp(
      email.trim(),
      password,
      fullName.trim(),
      selectedRole,
      selectedRole === 'provider' ? phone.trim() : undefined
    );

    if (!result.error) {
      const currentSession = useAuthStore.getState().session;
      if (currentSession) {
        onSignupSuccess(selectedRole);
      } else {
        setSignupSuccess(true);
      }
    }
  };

  const rawError = localError || error;
  const displayError = rawError ? mapSignupError(rawError) : null;

  const isDisabled =
    isLoading ||
    !selectedRole ||
    !fullName.trim() ||
    !email.trim() ||
    !password ||
    !confirmPassword;

  if (signupSuccess) {
    return (
      <OtpVerificationScreen
        email={email.trim()}
        type="signup"
        onSuccess={() => onSignupSuccess(selectedRole!)}
        onCancel={() => {
          setSignupSuccess(false);
          setPassword('');
          setConfirmPassword('');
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
        <View style={styles.header}>
          <LogoImage variant="primary" style={styles.logoImage} />
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Ustad G for trusted services</Text>
        </View>

        {/* ── Role Selection ── */}
        <View style={styles.roleSectionHeader}>
          <Text style={styles.roleSectionLabel}>How will you use Ustad G?</Text>
          <View style={styles.requiredBadge}>
            <Text style={styles.requiredBadgeText}>Required</Text>
          </View>
        </View>
        <View style={styles.roleContainer}>
          {ROLES.map((role) => {
            const isSelected = selectedRole === role.id;
            return (
              <Pressable
                key={role.id}
                style={[styles.roleCard, isSelected && styles.roleCardSelected, !selectedRole && styles.roleCardUnselected]}
                onPress={() => { setSelectedRole(role.id); setLocalError(null); clearError(); }}
                disabled={isLoading}
              >
                <View style={[styles.roleIconBox, isSelected && styles.roleIconBoxSelected]}>
                  <Ionicons name={role.icon} size={28} color={isSelected ? '#0B0B0B' : colors.textSecondary} />
                </View>
                <View style={styles.roleTextContent}>
                  <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
                    {role.title}
                  </Text>
                  <Text style={[styles.roleSubtitle, isSelected && styles.roleSubtitleSelected]}>
                    {role.subtitle}
                  </Text>
                </View>
                <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          {displayError && (
            <View style={styles.errorBanner}>
              <View style={styles.errorBannerRow}>
                <View style={styles.errorIconBadge}>
                  <Ionicons name={errorIcon(displayError.type)} size={14} color="#FFF" />
                </View>
                <Text style={styles.errorBannerText}>{displayError.message}</Text>
              </View>
              {displayError.type === 'duplicate_email' && (
                <Pressable onPress={onNavigateToLogin} style={styles.errorActionBtn}>
                  <Text style={styles.errorActionText}>Sign in to your existing account →</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={[styles.inputWrapper, fullNameError && styles.inputWrapperError]}>
              <Ionicons name="person-outline" size={20} color={fullNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="words"
                autoComplete="name"
                value={fullName}
                onChangeText={(t) => { setFullName(t); setLocalError(null); clearError(); setFullNameError(null); }}
                editable={!isLoading}
              />
            </View>
            {fullNameError && <Text style={styles.fieldErrorText}>{fullNameError}</Text>}
          </View>

          {/* Email */}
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
                onChangeText={(t) => { setEmail(t); setLocalError(null); clearError(); setEmailError(null); }}
                editable={!isLoading}
              />
            </View>
            {emailError && <Text style={styles.fieldErrorText}>{emailError}</Text>}
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Phone Number</Text>
              {selectedRole === 'provider' ? (
                <Text style={styles.requiredTag}>Required</Text>
              ) : (
                <Text style={styles.optionalTag}>Optional</Text>
              )}
            </View>
            <View style={[styles.inputWrapper, phoneError && styles.inputWrapperError]}>
              <Ionicons name="call-outline" size={20} color={phoneError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="03XX-XXXXXXX"
                placeholderTextColor={colors.placeholder}
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={(t) => { setPhone(t); setLocalError(null); clearError(); setPhoneError(null); }}
                editable={!isLoading}
              />
            </View>
            {phoneError && <Text style={styles.fieldErrorText}>{phoneError}</Text>}
            {selectedRole === 'provider' && !phoneError && (
              <Text style={styles.fieldHint}>Customers will contact you via this number.</Text>
            )}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.inputWrapper, passwordErrorMsg && styles.inputWrapperError]}>
              <Ionicons name="lock-closed-outline" size={20} color={passwordErrorMsg ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Create a strong password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(t) => {
                  setPassword(t); setLocalError(null); clearError(); setPasswordErrorMsg(null);
                  if (!passwordTouched && t.length > 0) setPasswordTouched(true);
                }}
                editable={!isLoading}
              />
              <Pressable style={styles.eyeButton} onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                <EyeIcon visible={showPassword} />
              </Pressable>
            </View>
            {passwordErrorMsg && <Text style={styles.fieldErrorText}>{passwordErrorMsg}</Text>}

            {passwordTouched && (
              <View style={styles.rulesBox}>
                {ruleResults.map((rule) => (
                  <View key={rule.key} style={styles.ruleRow}>
                    <Ionicons name={rule.passed ? "checkmark-circle" : "close-circle"} size={14} color={rule.passed ? "#52C41A" : "#FF4D4F"} />
                    <Text style={[styles.ruleLabel, rule.passed ? styles.ruleLabelPass : styles.ruleLabelFail]}>
                      {rule.label}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={[
              styles.inputWrapper,
              confirmMismatch && styles.inputWrapperError,
              confirmMatch && styles.inputWrapperSuccess
            ]}>
              <Ionicons name="lock-closed-outline" size={20} color={confirmMismatch ? '#FF4D4F' : confirmMatch ? '#52C41A' : colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Re-enter your password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showConfirm}
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t); setLocalError(null); clearError();
                  if (!confirmTouched) setConfirmTouched(true);
                }}
                editable={!isLoading}
              />
              <Pressable style={styles.eyeButton} onPress={() => setShowConfirm((v) => !v)} hitSlop={10}>
                <EyeIcon visible={showConfirm} />
              </Pressable>
            </View>

            {confirmTouched && confirmPassword.length > 0 && (
              <View style={styles.confirmFeedbackRow}>
                <Ionicons name={confirmMismatch ? "close-circle" : "checkmark-circle"} size={14} color={confirmMismatch ? "#FF4D4F" : "#52C41A"} />
                <Text style={[styles.confirmFeedbackText, confirmMismatch ? styles.confirmFeedbackError : styles.confirmFeedbackSuccess]}>
                  {confirmMismatch ? 'Passwords do not match' : 'Passwords match'}
                </Text>
              </View>
            )}
          </View>

          {selectedRole === 'provider' && (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={20} color="#614700" />
              <Text style={styles.infoText}>
                As a service provider, you'll complete your business profile next.
              </Text>
            </View>
          )}

          <Pressable
            style={[styles.primaryButton, isDisabled && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={isDisabled}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {selectedRole === 'provider' ? 'Register as Provider' : 'Create Account'}
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={onNavigateToLogin} disabled={isLoading} hitSlop={10}>
            <Text style={styles.footerLink}>Sign In</Text>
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
    paddingTop: spacing.xl * 1.5,
    paddingBottom: spacing.xl * 2,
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
    lineHeight: 22,
  },
  roleContainer: { marginBottom: spacing.xl, gap: spacing.md },
  roleSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.ms,
  },
  roleSectionLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  requiredBadge: {
    backgroundColor: '#FFF1F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  requiredBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D4380D',
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadows.sm,
  },
  roleCardSelected: { borderColor: colors.accent, backgroundColor: selectionHighlightBg },
  roleCardUnselected: { borderColor: '#E9ECEF', borderStyle: 'dashed' },
  roleIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  roleIconBoxSelected: { backgroundColor: '#FFF' },
  roleTextContent: { flex: 1 },
  roleTitle: {
    fontSize: typography.sizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  roleTitleSelected: { color: '#000' },
  roleSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  roleSubtitleSelected: { color: '#444' },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
  },
  radioOuterSelected: { borderColor: colors.primary },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },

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
  inputGroup: { marginBottom: spacing.lg },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  requiredTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D4380D',
    backgroundColor: '#FFF1F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  optionalTag: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingHorizontal: spacing.md,
  },
  inputWrapperError: { borderColor: '#FF4D4F', backgroundColor: '#FFF1F0' },
  inputWrapperSuccess: { borderColor: '#52C41A' },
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
  fieldHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    paddingLeft: spacing.xs,
    fontStyle: 'italic',
  },
  eyeButton: { padding: spacing.xs },
  rulesBox: {
    marginTop: spacing.sm,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: spacing.md,
    gap: 6,
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleLabel: { fontSize: 13, lineHeight: 18 },
  ruleLabelPass: { color: '#237804', fontWeight: '600' },
  ruleLabelFail: { color: '#8C1A1A' },
  confirmFeedbackRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingLeft: 4, gap: 6 },
  confirmFeedbackText: { fontSize: 13, fontWeight: '600' },
  confirmFeedbackError: { color: '#FF4D4F' },
  confirmFeedbackSuccess: { color: '#52C41A' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBE6',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  infoText: { flex: 1, fontSize: typography.sizes.sm, color: '#614700', lineHeight: 20 },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...shadows.md,
    marginTop: spacing.sm,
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
