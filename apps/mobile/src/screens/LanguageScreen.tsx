/**
 * LanguageScreen — Profile sub-screen
 * Language selection with radio-style cards.
 * Consistent design tokens & locked header pattern.
 */

import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  description: string;
}

const LANGUAGES: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸', description: 'Default app language' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', description: 'قومی زبان' },
  { code: 'pa', name: 'Punjabi', nativeName: 'پنجابی', flag: '🇵🇰', description: 'Regional language' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', flag: '🇵🇰', description: 'Regional language' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', flag: '🇵🇰', description: 'Regional language' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', description: 'عربی' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', description: 'South Asian' },
];

export default function LanguageScreen() {
  const router = useRouter();
  const [selectedLang, setSelectedLang] = useState('en');

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Language"
          subtitle="Choose your language"
          showBack={true}
          showBell={false}
          rightElement={
            <View style={s.globeIcon}>
              <Feather name="globe" size={22} color={colors.accent} />
            </View>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Current selection banner */}
        <View style={[s.currentBanner, shadows.sm]}>
          <Text style={s.currentFlag}>
            {LANGUAGES.find(l => l.code === selectedLang)?.flag}
          </Text>
          <View style={s.currentInfo}>
            <Text style={s.currentLabel}>CURRENT LANGUAGE</Text>
            <Text style={s.currentLang}>
              {LANGUAGES.find(l => l.code === selectedLang)?.name}
            </Text>
          </View>
          <View style={s.checkMark}>
            <Feather name="check" size={16} color={colors.accent} />
          </View>
        </View>

        {/* Language list */}
        <View style={[s.langCard, shadows.sm]}>
          {LANGUAGES.map((lang, idx) => {
            const isActive = selectedLang === lang.code;
            return (
              <Pressable
                key={lang.code}
                style={[
                  s.langRow,
                  idx < LANGUAGES.length - 1 && s.langDivider,
                  isActive && s.langRowActive,
                ]}
                onPress={() => setSelectedLang(lang.code)}
              >
                <Text style={s.langFlag}>{lang.flag}</Text>
                <View style={s.langInfo}>
                  <Text style={[s.langName, isActive && s.langNameActive]}>
                    {lang.name}
                  </Text>
                  <Text style={s.langNative}>
                    {lang.nativeName} • {lang.description}
                  </Text>
                </View>
                <View style={[s.radio, isActive && s.radioActive]}>
                  {isActive && <View style={s.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Note */}
        <View style={s.noteCard}>
          <Feather name="info" size={14} color={colors.textTertiary} />
          <Text style={s.noteText}>
            Language changes will apply across the entire app. Some content from providers may remain in their original language.
          </Text>
        </View>
      </ScrollView>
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
  globeIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Current banner */
  currentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  currentFlag: { fontSize: 32 },
  currentInfo: { flex: 1 },
  currentLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep, letterSpacing: 0.8,
    marginBottom: 2,
  },
  currentLang: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary,
  },
  checkMark: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255, 194, 26, 0.25)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Language list */
  langCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    minHeight: 66,
  },
  langRowActive: {
    backgroundColor: colors.accentLight,
  },
  langDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  langFlag: { fontSize: 26 },
  langInfo: { flex: 1 },
  langName: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary, marginBottom: 1,
  },
  langNameActive: { fontWeight: '700', color: colors.textPrimary },
  langNative: {
    fontSize: typography.sizes.xxs, fontWeight: '500',
    color: colors.textTertiary,
  },
  radio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.accent,
  },
  radioDot: {
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: colors.accent,
  },

  /* Note */
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.smallCard,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  noteText: {
    flex: 1,
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textTertiary, lineHeight: 18,
  },
});
