/**
 * apps/mobile/src/app/(auth)/login.tsx
 *
 * Login route — connects LoginScreen component to Expo Router.
 */

import { useRouter } from 'expo-router';
import LoginScreen from '../../screens/LoginScreen';

export default function LoginRoute() {
  const router = useRouter();

  return (
    <LoginScreen
      onNavigateToSignup={() => router.push('/(auth)/register')}
      onNavigateToForgotPassword={() => router.push('/(auth)/forgot-password')}
    />
  );
}
