/**
 * AuthGateModal — Themed login/signup prompt that replaces Alert.alert
 *
 * Matches the Ustad G design system: cream bg, golden accent, Inter typography.
 * Shows a polished bottom-sheet style modal with Sign In / Create Account buttons.
 */

import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, typography } from '../../theme';

interface AuthGateModalProps {
  visible: boolean;
  onClose: () => void;
  /** Short action description e.g. "book a service" */
  action?: string;
}

export default function AuthGateModal({ visible, onClose, action = 'continue' }: AuthGateModalProps) {
  const router = useRouter();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose}>
        <Pressable style={s.card} onPress={() => {}}>
          {/* Close button */}
          <Pressable style={s.closeBtn} onPress={onClose}>
            <Feather name="x" size={18} color={colors.textTertiary} />
          </Pressable>

          {/* Icon */}
          <View style={s.iconWrap}>
            <Feather name="lock" size={28} color={colors.accent} />
          </View>

          {/* Text */}
          <Text style={s.title}>Sign In Required</Text>
          <Text style={s.subtitle}>
            Please sign in or create an account to {action}.
          </Text>

          {/* Sign In Button */}
          <Pressable
            style={s.primaryBtn}
            onPress={() => {
              onClose();
              router.push('/(auth)/login');
            }}
          >
            <Feather name="log-in" size={16} color="#FFFFFF" />
            <Text style={s.primaryBtnText}>Sign In</Text>
          </Pressable>

          {/* Create Account Button */}
          <Pressable
            style={s.secondaryBtn}
            onPress={() => {
              onClose();
              router.push('/(auth)/register');
            }}
          >
            <Feather name="user-plus" size={16} color={colors.textPrimary} />
            <Text style={s.secondaryBtnText}>Create Account</Text>
          </Pressable>

          {/* Cancel link */}
          <Pressable onPress={onClose} style={s.cancelRow}>
            <Text style={s.cancelText}>Maybe Later</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    ...shadows.lg,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.accentSoft,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 15,
    width: '100%',
    marginBottom: 10,
    ...shadows.md,
  },
  primaryBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: 999,
    paddingVertical: 15,
    width: '100%',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cancelRow: {
    marginTop: 16,
    paddingVertical: 4,
  },
  cancelText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textTertiary,
  },
});
