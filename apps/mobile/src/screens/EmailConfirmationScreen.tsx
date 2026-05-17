/**
 * apps/mobile/src/screens/EmailConfirmationScreen.tsx
 *
 * Premium email confirmation screen shown after signup when
 * email verification is required.
 *
 * Features:
 *   - Animated envelope icon with subtle pulse
 *   - Auto-detects email provider (Gmail, Outlook, Yahoo, etc.)
 *   - "Open Gmail" / "Open Email" button using Linking API
 *   - Listens for auth state changes → auto-navigates on confirmation
 *   - Fallback "Go to Sign In" link
 *
 * AGENTS.md Section 15: cream bg, black CTA, parrot-yellow accent.
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing, typography, shadows, TOUCH_TARGET } from '../theme';
import { useAuthStore } from '../store/authStore';

// ─── Types ──────────────────────────────────────────────────────────

interface EmailConfirmationScreenProps {
  email: string;
  onNavigateToLogin: () => void;
  onEmailConfirmed: () => void;
}

// ─── Email Provider Detection ───────────────────────────────────────

interface EmailProvider {
  name: string;
  icon: string;
  /** Deep link for mobile app. Falls back to web URL. */
  appUrl: string;
  webUrl: string;
  color: string;
}

function getEmailProvider(email: string): EmailProvider {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return {
      name: 'Gmail',
      icon: '📬',
      appUrl: Platform.select({
        ios: 'googlegmail://',
        android: 'intent://mail/#Intent;package=com.google.android.gm;end',
        default: 'https://mail.google.com',
      }) as string,
      webUrl: 'https://mail.google.com',
      color: '#EA4335',
    };
  }

  if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('live.com') || domain === 'msn.com') {
    return {
      name: 'Outlook',
      icon: '📧',
      appUrl: Platform.select({
        ios: 'ms-outlook://',
        android: 'intent://mail/#Intent;package=com.microsoft.office.outlook;end',
        default: 'https://outlook.live.com',
      }) as string,
      webUrl: 'https://outlook.live.com',
      color: '#0078D4',
    };
  }

  if (domain === 'yahoo.com' || domain === 'ymail.com') {
    return {
      name: 'Yahoo Mail',
      icon: '📧',
      appUrl: Platform.select({
        ios: 'ymail://',
        android: 'intent://mail/#Intent;package=com.yahoo.mobile.client.android.mail;end',
        default: 'https://mail.yahoo.com',
      }) as string,
      webUrl: 'https://mail.yahoo.com',
      color: '#6001D2',
    };
  }

  // Default fallback
  return {
    name: 'Email',
    icon: '📮',
    appUrl: 'mailto:',
    webUrl: 'mailto:',
    color: colors.primary,
  };
}

async function openEmailApp(provider: EmailProvider): Promise<void> {
  try {
    const canOpen = await Linking.canOpenURL(provider.appUrl);
    if (canOpen) {
      await Linking.openURL(provider.appUrl);
    } else {
      // Fallback to web URL
      await Linking.openURL(provider.webUrl);
    }
  } catch {
    // Last resort: try web URL
    try {
      await Linking.openURL(provider.webUrl);
    } catch {
      // Silently fail — user can open manually
    }
  }
}

// ─── Component ──────────────────────────────────────────────────────

export default function EmailConfirmationScreen({
  email,
  onNavigateToLogin,
  onEmailConfirmed,
}: EmailConfirmationScreenProps) {
  const provider = getEmailProvider(email);

  // ─── Animations ─────────────────────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Looping pulse on the icon
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, []);

  // ─── Auto-detect email confirmation ─────────────────────────────
  // Listen for auth state change — if user confirms email and session
  // appears, auto-navigate to role selection.
  useEffect(() => {
    const { session } = useAuthStore.getState();
    if (session) {
      onEmailConfirmed();
      return;
    }

    const unsubscribe = useAuthStore.subscribe((state) => {
      if (state.session) {
        onEmailConfirmed();
      }
    });

    return unsubscribe;
  }, [onEmailConfirmed]);

  // ─── Masking email for privacy ──────────────────────────────────
  const maskedEmail = (() => {
    const [local, domain] = email.split('@');
    if (local.length <= 3) return email;
    return `${local.slice(0, 2)}${'•'.repeat(Math.min(local.length - 3, 6))}${local.slice(-1)}@${domain}`;
  })();

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* ─── Animated Icon ──────────────────────────────────── */}
        <Animated.View
          style={[
            styles.iconContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <View style={styles.iconCircle}>
            <Text style={styles.iconEmoji}>✉️</Text>
          </View>
        </Animated.View>

        {/* ─── Title & Description ────────────────────────────── */}
        <Text style={styles.title}>Check your inbox</Text>
        <Text style={styles.description}>
          We've sent a confirmation link to
        </Text>
        <View style={[styles.emailPill, shadows.sm]}>
          <Text style={styles.emailText}>{maskedEmail}</Text>
        </View>

        {/* ─── Steps Card ─────────────────────────────────────── */}
        <View style={[styles.stepsCard, shadows.md]}>
          <StepItem number={1} text="Open your email inbox" />
          <View style={styles.stepDivider} />
          <StepItem number={2} text="Tap the confirmation link" />
          <View style={styles.stepDivider} />
          <StepItem number={3} text="Come back to sign in" active />
        </View>

        {/* ─── Open Email Button ──────────────────────────────── */}
        <Pressable
          style={({ pressed }) => [
            styles.openEmailButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => openEmailApp(provider)}
        >
          <Text style={styles.openEmailIcon}>{provider.icon}</Text>
          <Text style={styles.openEmailText}>
            Open {provider.name}
          </Text>
        </Pressable>

        {/* ─── Sign In Link ───────────────────────────────────── */}
        <Pressable
          style={({ pressed }) => [
            styles.signInButton,
            pressed && styles.signInPressed,
          ]}
          onPress={onNavigateToLogin}
        >
          <Text style={styles.signInText}>I've confirmed — Go to Sign In</Text>
        </Pressable>

        {/* ─── Resend Hint ────────────────────────────────────── */}
        <Text style={styles.hintText}>
          Didn't receive the email? Check your spam folder{'\n'}or try signing up again.
        </Text>
      </Animated.View>
    </View>
  );
}

// ─── Step Item Component ────────────────────────────────────────────

function StepItem({
  number,
  text,
  active = false,
}: {
  number: number;
  text: string;
  active?: boolean;
}) {
  return (
    <View style={styles.stepRow}>
      <View style={[styles.stepBadge, active && styles.stepBadgeActive]}>
        <Text style={[styles.stepNumber, active && styles.stepNumberActive]}>
          {number}
        </Text>
      </View>
      <Text style={[styles.stepText, active && styles.stepTextActive]}>
        {text}
      </Text>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },

  // Icon
  iconContainer: {
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.accent,
  },
  iconEmoji: {
    fontSize: 44,
  },

  // Title
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },

  // Email pill
  emailPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  emailText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semiBold,
    color: colors.primary,
    letterSpacing: 0.3,
  },

  // Steps card
  stepsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    width: '100%',
    marginBottom: spacing.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stepBadgeActive: {
    backgroundColor: colors.accent,
  },
  stepNumber: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  stepNumberActive: {
    color: colors.textOnAccent,
  },
  stepText: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    flex: 1,
  },
  stepTextActive: {
    color: colors.primary,
    fontWeight: typography.weights.semiBold,
  },
  stepDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginLeft: 48,
  },

  // Open email button
  openEmailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 16,
    paddingHorizontal: spacing.xl,
    width: '100%',
    minHeight: TOUCH_TARGET,
    gap: 10,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  openEmailIcon: {
    fontSize: 22,
  },
  openEmailText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textOnPrimary,
  },

  // Sign in link
  signInButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    width: '100%',
    alignItems: 'center',
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
  },
  signInPressed: {
    backgroundColor: colors.inputBg,
  },
  signInText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semiBold,
    color: colors.primary,
  },

  // Hint
  hintText: {
    fontSize: typography.sizes.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 18,
  },
});
