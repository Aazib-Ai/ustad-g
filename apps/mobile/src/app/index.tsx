/**
 * apps/mobile/src/app/index.tsx
 *
 * Entry screen — redirects based on auth state + role.
 *
 * RULES:
 *   1. First launch → onboarding
 *   2. No session → (tabs)/home (guest browsing)
 *   3. Session + no profile → role-selection
 *   4. Session + profile.role === 'provider' → provider dashboard
 *   5. Session + profile.role === 'customer' → customer dashboard
 */

import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme';

const ONBOARDING_KEY = '@ustad_g_onboarding_seen';

export default function EntryScreen() {
  const { session, profile, isInitialized, isProviderSetupComplete } = useAuthStore();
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

  // Route admins to admin dashboard
  if (session && profile?.role === 'admin') {
    return <Redirect href="/(admin-tabs)/admin-dashboard" />;
  }

  // Route providers to their dashboard ONLY if setup is complete
  if (session && profile?.role === 'provider') {
    if (!isProviderSetupComplete) {
      return <Redirect href={{ pathname: '/(auth)/profile-setup', params: { role: 'provider' } }} />;
    }
    return <Redirect href="/(provider-tabs)/provider-dashboard" />;
  }

  // Default: customer home or guest browsing
  return <Redirect href="/(tabs)/home" />;
}
