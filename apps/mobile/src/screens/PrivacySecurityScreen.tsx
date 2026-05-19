/**
 * PrivacySecurityScreen — Profile sub-screen
 * Two working options: Change Password (email reset link) & Delete Account
 * Beautiful consistent styling & theme color tokens.
 */

import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '../theme';

export default function PrivacySecurityScreen() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();

  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Change Password handler via Supabase Email Reset ──
  const handleChangePasswordPress = () => {
    if (!user?.email) {
      Alert.alert('Error', 'User email address not found.');
      return;
    }

    Alert.alert(
      '🔑 Reset Password',
      `We will send a secure password reset link to your registered email address:\n\n${user.email}\n\nWould you like to proceed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Link',
          onPress: () => sendResetLink(),
        },
      ]
    );
  };

  const sendResetLink = async () => {
    if (!user?.email) return;

    setIsSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: 'ustadg://reset-password',
      });

      if (error) {
        Alert.alert('Error', error.message);
      } else {
        Alert.alert(
          '📬 Link Sent Successfully',
          'A password reset link has been sent to your email. Please check your inbox (and spam/junk folders) to update your password.',
          [{ text: 'OK' }]
        );
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to send reset link. Please try again.');
    } finally {
      setIsSendingReset(false);
    }
  };

  // ── Delete Account handler ──
  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account',
      'This action is permanent and cannot be undone. All your data, bookings, and profile information will be deleted forever.\n\nAre you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: () => confirmDeleteAccount(),
        },
      ]
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Final Confirmation',
      'This will completely remove your profile. Are you absolutely certain you want to proceed?',
      [
        { text: 'Go Back', style: 'cancel' },
        {
          text: 'Yes, Delete Everything',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              if (user?.id) {
                await supabase.from('profiles').delete().eq('id', user.id);
              }
              await signOut();
              router.replace('/(auth)/login');
            } catch (e) {
              Alert.alert('Error', 'Failed to delete account. Please contact support.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Privacy & Security"
          subtitle="Manage your account"
          showBack={true}
          showBell={false}
          rightElement={
            <View style={s.shieldIcon}>
              <Feather name="shield" size={20} color={colors.accent} />
            </View>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <View style={s.content}>
        {/* Change Password */}
        <Pressable
          style={[s.optionCard, shadows.sm]}
          onPress={handleChangePasswordPress}
          disabled={isSendingReset}
        >
          <View style={[s.optionIconWrap, { backgroundColor: colors.accentLight }]}>
            {isSendingReset ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Feather name="lock" size={22} color={colors.accent} />
            )}
          </View>
          <View style={s.optionInfo}>
            <Text style={s.optionTitle}>Change Password</Text>
            <Text style={s.optionSub}>Get a secure password reset link via Gmail</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* Delete Account */}
        <Pressable
          style={[s.optionCard, s.deleteCard, shadows.sm]}
          onPress={handleDeleteAccount}
          disabled={isDeleting}
        >
          <View style={[s.optionIconWrap, { backgroundColor: colors.errorLight }]}>
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.error} />
            ) : (
              <Feather name="trash-2" size={22} color={colors.error} />
            )}
          </View>
          <View style={s.optionInfo}>
            <Text style={[s.optionTitle, { color: colors.error }]}>Delete Account</Text>
            <Text style={s.optionSub}>Permanently remove your account and data</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textTertiary} />
        </Pressable>

        {/* Info note */}
        <View style={s.noteCard}>
          <Feather name="info" size={14} color={colors.textTertiary} />
          <Text style={s.noteText}>
            Deleting your account will permanently remove all your data including bookings, reviews, and saved locations. This action cannot be undone.
          </Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  shieldIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  content: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },

  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  deleteCard: {
    borderColor: colors.errorLight,
  },
  optionIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  optionInfo: { flex: 1 },
  optionTitle: {
    fontSize: 16, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 3,
  },
  optionSub: {
    fontSize: 13, fontWeight: '500',
    color: colors.textSecondary, lineHeight: 18,
  },

  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.smallCard,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  noteText: {
    flex: 1,
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textTertiary, lineHeight: 18,
  },
});
