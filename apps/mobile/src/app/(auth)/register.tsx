/**
 * apps/mobile/src/app/(auth)/register.tsx
 *
 * Register route — connects SignupScreen to Expo Router.
 * After signup, saves role to profile, then ALWAYS goes to user flow.
 * Even providers start in user flow and switch from Profile tab.
 */

import { useRouter } from 'expo-router';
import SignupScreen from '../../screens/SignupScreen';
import { useAuthStore } from '../../store/authStore';
import type { UserRole } from '../../services/profile';

export default function RegisterRoute() {
  const router = useRouter();

  const handleSignupSuccess = async (role: UserRole) => {
    const { user, createProfile } = useAuthStore.getState();

    // Save role to profile in database
    if (user) {
      await createProfile({
        id: user.id,
        full_name: user.user_metadata?.full_name || '',
        role,
      });
    }

    // Always go to user flow after signup (providers switch from Profile tab)
    router.replace('/(tabs)/home');
  };

  return (
    <SignupScreen
      onNavigateToLogin={() => router.back()}
      onSignupSuccess={handleSignupSuccess}
    />
  );
}
