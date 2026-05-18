/**
 * PersonalInfoScreen — Profile sub-screen
 * Allows user to view & edit personal details (name, phone, email, city, area).
 * Uses the same locked header pattern & design tokens as other screens.
 */

import React, { useState, useEffect } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { profile, user, updateProfile, isLoading } = useAuthStore();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || '');
  const [area, setArea] = useState(profile?.area || '');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    setCity(profile?.city || '');
    setArea(profile?.area || '');
  }, [profile]);

  const handleSave = async () => {
    const result = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      area: area.trim(),
    });
    if (result.error) {
      Alert.alert('Error', result.error);
    } else {
      setEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    }
  };

  const fields = [
    { label: 'Full Name', value: fullName, setter: setFullName, icon: 'user' as const, placeholder: 'Enter full name' },
    { label: 'Email', value: user?.email || '', setter: null, icon: 'mail' as const, placeholder: '' },
    { label: 'Phone', value: phone, setter: setPhone, icon: 'phone' as const, placeholder: '+92 xxx xxxxxxx', keyboardType: 'phone-pad' as const },
    { label: 'City', value: city, setter: setCity, icon: 'map' as const, placeholder: 'e.g. Islamabad' },
    { label: 'Area', value: area, setter: setArea, icon: 'map-pin' as const, placeholder: 'e.g. G-13' },
  ];

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Personal Info"
          subtitle="Manage your details"
          showBack={true}
          rightElement={
            <Pressable
              style={[s.editToggle, editing && s.editToggleActive]}
              onPress={() => setEditing(!editing)}
            >
              <Feather name={editing ? 'x' : 'edit-2'} size={16} color={editing ? colors.error : colors.textSecondary} />
            </Pressable>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Section */}
          <View style={s.avatarSection}>
            <View style={s.avatarLarge}>
              <Text style={s.avatarText}>
                {(fullName || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={s.avatarName}>{fullName || 'User'}</Text>
            {profile?.role && (
              <View style={s.roleBadge}>
                <Feather
                  name={profile.role === 'provider' ? 'briefcase' : 'user'}
                  size={11}
                  color={colors.accentDeep}
                />
                <Text style={s.roleText}>
                  {profile.role === 'provider' ? 'Service Provider' : 'Customer'}
                </Text>
              </View>
            )}
          </View>

          {/* Fields */}
          <View style={[s.fieldsCard, shadows.sm]}>
            {fields.map((field, idx) => (
              <View
                key={field.label}
                style={[s.fieldRow, idx < fields.length - 1 && s.fieldDivider]}
              >
                <View style={s.fieldIcon}>
                  <Feather name={field.icon} size={16} color={colors.accent} />
                </View>
                <View style={s.fieldContent}>
                  <Text style={s.fieldLabel}>{field.label}</Text>
                  {editing && field.setter ? (
                    <TextInput
                      style={s.fieldInput}
                      value={field.value}
                      onChangeText={field.setter}
                      placeholder={field.placeholder}
                      placeholderTextColor={colors.placeholder}
                      keyboardType={field.keyboardType || 'default'}
                    />
                  ) : (
                    <Text style={s.fieldValue}>
                      {field.value || '—'}
                    </Text>
                  )}
                </View>
                {!field.setter && (
                  <View style={s.lockedBadge}>
                    <Feather name="lock" size={11} color={colors.textTertiary} />
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Save Button */}
          {editing && (
            <Pressable
              style={({ pressed }) => [s.saveBtn, pressed && s.saveBtnPressed]}
              onPress={handleSave}
              disabled={isLoading}
            >
              <Feather name="check" size={18} color={colors.primary} />
              <Text style={s.saveBtnText}>
                {isLoading ? 'Saving…' : 'Save Changes'}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 26, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary,
  },
  editToggle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  editToggleActive: {
    backgroundColor: colors.errorLight,
    borderColor: colors.errorBorder,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.lg },

  /* Avatar */
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarLarge: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.ms,
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarText: { fontSize: 34, fontWeight: '800', color: colors.primary },
  avatarName: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 4,
  },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: radii.chip,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  roleText: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep,
  },

  /* Fields Card */
  fieldsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    overflow: 'hidden',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    minHeight: 64,
  },
  fieldDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  fieldIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
    flexShrink: 0,
  },
  fieldContent: { flex: 1 },
  fieldLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.textTertiary, marginBottom: 2,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  fieldValue: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary,
  },
  fieldInput: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.accent,
    paddingVertical: 2,
    paddingHorizontal: 0,
    marginTop: 1,
  },
  lockedBadge: {
    width: 26, height: 26, borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },

  /* Save button */
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    paddingVertical: 16,
    borderRadius: radii.button,
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  saveBtnPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  saveBtnText: {
    fontSize: typography.sizes.md, fontWeight: '800',
    color: colors.primary,
  },
});
