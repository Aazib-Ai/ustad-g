/**
 * apps/mobile/src/app/(auth)/register.tsx
 *
 * Register route — connects SignupScreen to Expo Router.
 * After signup, routes based on role:
 *   - Provider → profile-setup (to collect business details)
 *   - Customer → (tabs)/home
 *
 * NOTE: The profile row is created by the DB trigger during signUp().
 * No need to call createProfile() here — that would cause a duplicate write.
 */

import { useRouter } from 'expo-router';
import SignupScreen from '../../screens/SignupScreen';
import type { UserRole } from '../../services/profile';

export default function RegisterRoute() {
  const router = useRouter();

  const handleSignupSuccess = (role: UserRole) => {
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
