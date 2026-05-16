/**
 * apps/mobile/src/app/(auth)/profile-setup.tsx
 *
 * Profile setup route — collects name, phone, area.
 * Last step before entering main app.
 */

import { useRouter } from 'expo-router';
import ProfileSetupScreen from '../../screens/ProfileSetupScreen';

export default function ProfileSetupRoute() {
  const router = useRouter();

  return (
    <ProfileSetupScreen
      onProfileComplete={() => router.replace('/(tabs)/home')}
    />
  );
}
