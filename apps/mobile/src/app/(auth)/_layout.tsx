/**
 * apps/mobile/src/app/(auth)/_layout.tsx
 *
 * Auth group layout — headerless stack for login/register/onboarding.
 *
 * RULE: After login/signup, ALWAYS go to (tabs)/home (user flow).
 * Providers switch to their dashboard from Profile → Switch button.
 */

import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme';

export default function AuthLayout() {
  const { session, profile } = useAuthStore();

  // If fully authenticated with profile → always go to user flow
  if (session && profile?.role) {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="role-selection" />
      <Stack.Screen name="profile-setup" />
    </Stack>
  );
}
