/**
 * apps/mobile/src/app/(auth)/role-selection.tsx
 *
 * Role selection route — fallback screen for edge cases where
 * the role was not captured during signup.
 */

import { useRouter } from 'expo-router';
import RoleSelectionScreen from '../../screens/RoleSelectionScreen';
import type { UserRole } from '../../services/profile';

export default function RoleSelectionRoute() {
  const router = useRouter();

  return (
    <RoleSelectionScreen
      onRoleSelected={(role: UserRole) =>
        router.replace({
          pathname: '/(auth)/profile-setup',
          params: { role },
        })
      }
    />
  );
}
