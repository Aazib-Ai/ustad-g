/**
 * apps/mobile/src/app/index.tsx
 *
 * Entry screen — redirects based on auth state + first-launch check.
 *
 * RULES:
 *   1. First launch → onboarding
 *   2. No session → (tabs)/home (guest browsing)
 *   3. Session + no profile → role-selection
 *   4. Session + profile → ALWAYS (tabs)/home (user flow first!)
 *      Provider can switch to provider dashboard from Profile tab.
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

  // If logged in but missing profile/role → complete setup
  if (session && (!profile || !profile.role)) {
    return <Redirect href="/(auth)/role-selection" />;
  }

  // ALWAYS go to (tabs)/home — whether guest, customer, or provider
  // Providers can switch to their dashboard from the Profile tab
  return <Redirect href="/(tabs)/home" />;
}
