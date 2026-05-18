/**
 * useAuthGate — Reusable auth guard hook
 *
 * Returns `isGuest` flag and `requireAuth()` function.
 * Screens that need auth can call requireAuth() — if user is not
 * logged in, they get pushed to the login screen. If already logged in,
 * the function returns true so the screen can proceed.
 *
 * Usage:
 *   const { isGuest, requireAuth } = useAuthGate();
 *   // In a button handler:
 *   if (!requireAuth()) return; // exits early, user goes to login
 */

import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';

export function useAuthGate() {
  const router = useRouter();
  const { session, profile } = useAuthStore();

  const isGuest = !session;
  const isProvider = profile?.role === 'provider';
  const isCustomer = profile?.role === 'customer';

  /**
   * Check if user is authenticated. If not, push to login.
   * Returns true if authenticated, false if redirected.
   */
  const requireAuth = (): boolean => {
    if (!session) {
      router.push('/(auth)/login');
      return false;
    }
    return true;
  };

  return { isGuest, isProvider, isCustomer, session, profile, requireAuth };
}
