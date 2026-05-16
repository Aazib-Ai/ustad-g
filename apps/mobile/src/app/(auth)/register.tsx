/**
 * apps/mobile/src/app/(auth)/register.tsx
 *
 * Register route — connects SignupScreen to Expo Router.
 */

import { useRouter } from 'expo-router';
import SignupScreen from '../../screens/SignupScreen';

export default function RegisterRoute() {
  const router = useRouter();

  return (
    <SignupScreen
      onNavigateToLogin={() => router.back()}
      onSignupSuccess={() => router.replace('/(auth)/role-selection')}
    />
  );
}
