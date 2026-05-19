/**
 * apps/mobile/src/app/(auth)/profile-setup.tsx
 *
 * Profile setup route — role-aware, reads `role` search param
 * passed from register screen.
 * Routes to correct dashboard after setup based on role.
 */

import { useRouter, useLocalSearchParams } from 'expo-router';
import ProfileSetupScreen from '../../screens/ProfileSetupScreen';
import type { UserRole } from '../../services/profile';

export default function ProfileSetupRoute() {
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role: UserRole }>();

  return (
    <ProfileSetupScreen
      role={role ?? 'customer'}
      onProfileComplete={() => {
        if (role === 'provider') {
          router.replace('/(provider-tabs)/provider-dashboard');
        } else {
          router.replace('/(tabs)/home');
        }
      }}
    />
  );
}
