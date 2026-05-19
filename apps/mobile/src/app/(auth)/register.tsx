/**
 * apps/mobile/src/app/(auth)/register.tsx
 *
 * Register route — connects SignupScreen to Expo Router.
 * After signup, saves role to profile, then routes based on role:
 *   - Provider → profile-setup (to collect business details)
 *   - Customer → (tabs)/home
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

    if (role === 'provider') {
      // Providers must complete their business profile setup first
      router.replace({ pathname: '/(auth)/profile-setup', params: { role: 'provider' } });
    } else {
      // Customers go directly to the home screen
      router.replace('/(tabs)/home');
    }
  };

  return (
    <SignupScreen
      onNavigateToLogin={() => router.back()}
      onSignupSuccess={handleSignupSuccess}
    />
  );
}
