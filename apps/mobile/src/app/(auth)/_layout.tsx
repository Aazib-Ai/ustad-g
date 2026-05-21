/**
 * apps/mobile/src/app/(auth)/_layout.tsx
 *
 * Auth group layout — headerless stack for login/register/onboarding.
 *
 * Routes authenticated users to their correct dashboard based on role.
 */

import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme';

export default function AuthLayout() {
  const { session, profile, isProviderSetupComplete } = useAuthStore();

  // If fully authenticated with profile → route based on role
  if (session && profile?.role) {
    if (profile.role === 'admin') {
      return <Redirect href="/(admin-tabs)/admin-dashboard" />;
    }
    if (profile.role === 'provider') {
      // Only redirect to the provider dashboard once setup is fully complete.
      // Incomplete providers fall through to the Stack below so profile-setup
      // (which lives in this group) can render without a redirect loop.
      if (isProviderSetupComplete) {
        return <Redirect href="/(provider-tabs)/provider-dashboard" />;
      }
      // fall through → Stack renders profile-setup
    } else {
      // customer (and any other future role) → home
      return <Redirect href="/(tabs)/home" />;
    }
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
