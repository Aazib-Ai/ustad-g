/**
 * LanguageScreen — Profile sub-screen
 * Shows English as the only available language with "More coming soon".
 */

import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '../theme';

export default function LanguageScreen() {
  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Language"
          subtitle="App language settings"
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
      <View style={s.content}>
        {/* Current language */}
        <View style={[s.langCard, shadows.sm]}>
          <View style={s.langRow}>
            <Text style={s.langFlag}>🇺🇸</Text>
            <View style={s.langInfo}>
              <Text style={s.langName}>English</Text>
              <Text style={s.langSub}>Default app language</Text>
            </View>
            <View style={s.checkWrap}>
              <Feather name="check" size={16} color="#FFF" />
            </View>
          </View>
        </View>

        {/* Coming soon */}
        <View style={[s.comingSoonCard, shadows.sm]}>
          <View style={s.comingSoonIcon}>
            <Feather name="clock" size={24} color={colors.accent} />
          </View>
          <Text style={s.comingSoonTitle}>More Languages Coming Soon</Text>
          <Text style={s.comingSoonSub}>
            We're working on adding Urdu, Punjabi, and other regional languages. Stay tuned for updates!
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
  globeIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  content: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },

  langCard: {
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.accent,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 18,
    paddingHorizontal: spacing.md,
  },
  langFlag: { fontSize: 30 },
  langInfo: { flex: 1 },
  langName: {
    fontSize: 17, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 2,
  },
  langSub: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary,
  },
  checkWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },

  comingSoonCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  comingSoonIcon: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  comingSoonTitle: {
    fontSize: 16, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 8,
    textAlign: 'center',
  },
  comingSoonSub: {
    fontSize: 13, fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
