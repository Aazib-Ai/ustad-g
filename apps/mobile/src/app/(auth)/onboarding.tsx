/**
 * apps/mobile/src/app/(auth)/onboarding.tsx
 *
 * Onboarding route — shown once on first launch.
 * After completion, navigates to login and marks onboarding as seen.
 */

import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OnboardingScreen from '../../screens/OnboardingScreen';

const ONBOARDING_KEY = '@ustad_g_onboarding_seen';

export default function OnboardingRoute() {
  const router = useRouter();

  const handleComplete = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    } catch (e) {
      // Silent fail — worst case they see onboarding again
    }
    router.replace('/(auth)/login');
  };

  return <OnboardingScreen onComplete={handleComplete} />;
}
