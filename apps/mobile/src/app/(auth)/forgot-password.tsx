/**
 * apps/mobile/src/app/(auth)/forgot-password.tsx
 *
 * Forgot Password route.
 */

import { useRouter } from 'expo-router';
import ForgotPasswordScreen from '../../screens/ForgotPasswordScreen';

export default function ForgotPasswordRoute() {
  const router = useRouter();

  return (
    <ForgotPasswordScreen
      onNavigateBack={() => router.back()}
    />
  );
}
