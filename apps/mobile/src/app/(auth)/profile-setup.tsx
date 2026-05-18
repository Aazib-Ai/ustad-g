/**
 * apps/mobile/src/app/(auth)/profile-setup.tsx
 *
 * Profile setup route — role-aware, reads `role` search param
 * passed from register screen.
 * Last step before entering main app.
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
      onProfileComplete={() => router.replace('/(tabs)/home')}
    />
  );
}
