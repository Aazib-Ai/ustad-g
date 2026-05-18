/**
 * apps/mobile/src/app/(auth)/register.tsx
 *
 * Register route — connects SignupScreen to Expo Router.
 * Role selected on signup → passed to profile-setup via search params.
 */

import { useRouter } from 'expo-router';
import SignupScreen from '../../screens/SignupScreen';
import type { UserRole } from '../../services/profile';

export default function RegisterRoute() {
  const router = useRouter();

  return (
    <SignupScreen
      onNavigateToLogin={() => router.back()}
      onSignupSuccess={(role: UserRole) =>
        router.replace({
          pathname: '/(auth)/profile-setup',
          params: { role },
        })
      }
    />
  );
}
