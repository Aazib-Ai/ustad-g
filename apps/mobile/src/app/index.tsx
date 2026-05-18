/**
 * apps/mobile/src/app/index.tsx
 *
 * Entry screen — redirects based on auth state + first-launch check.
 *
 * Flow:
 *   First launch (never seen onboarding) → (auth)/onboarding
 *   No session                           → (auth)/login
 *   Session + no role/profile            → (auth)/role-selection
 *   Session + profile complete           → (tabs)/home
 */

import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme';

const ONBOARDING_KEY = '@ustad_g_onboarding_seen';

export default function EntryScreen() {
  const { session, profile, isInitialized } = useAuthStore();
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY).then((value) => {
      setOnboardingSeen(value === 'true');
    });
  }, []);

  // Still checking onboarding status
  if (onboardingSeen === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  // First time user → show onboarding
  if (!onboardingSeen) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  // Not authenticated → login
  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  // Authenticated but no profile → role selection
  if (!profile || !profile.role) {
    return <Redirect href="/(auth)/role-selection" />;
  }

  // Fully set up → main app
  return <Redirect href="/(tabs)/home" />;
}
