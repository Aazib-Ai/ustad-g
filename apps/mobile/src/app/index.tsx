/**
 * apps/mobile/src/app/index.tsx
 *
 * Entry screen — redirects based on auth state.
 *
 * Routing logic:
 *   No session       → (auth)/login
 *   Session + no profile → (auth)/role-selection
 *   Session + profile → (tabs)/home
 */

import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../store/authStore';

export default function EntryScreen() {
  const { session, profile, isInitialized } = useAuthStore();

  // Not authenticated → auth flow
  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  // Authenticated but no profile → onboarding
  if (!profile || !profile.role) {
    return <Redirect href="/(auth)/role-selection" />;
  }

  // Fully set up → main app
  return <Redirect href="/(tabs)/home" />;
}
