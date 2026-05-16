/**
 * apps/mobile/src/app/(auth)/role-selection.tsx
 *
 * Role selection route — shown after signup.
 */

import { useRouter } from 'expo-router';
import RoleSelectionScreen from '../../screens/RoleSelectionScreen';

export default function RoleSelectionRoute() {
  const router = useRouter();

  return (
    <RoleSelectionScreen
      onRoleSelected={() => router.replace('/(auth)/profile-setup')}
    />
  );
}
