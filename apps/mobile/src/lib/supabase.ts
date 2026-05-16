/**
 * apps/mobile/src/lib/supabase.ts
 *
 * Supabase client initialization for the mobile app.
 *
 * SECURITY:
 *   - Uses ONLY EXPO_PUBLIC_* variables (via mobileEnv)
 *   - Session persistence via AsyncStorage (secure on-device)
 *   - Auto-refresh tokens enabled
 *   - No service role key — all access governed by RLS
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { mobileEnv } from './env';

/**
 * Supabase client configured for React Native Expo.
 *
 * Features:
 *   - Persistent sessions across app restarts (AsyncStorage)
 *   - Automatic JWT token refresh
 *   - Auto-detect URL scheme for deep linking
 *   - Uses anon key + RLS (never service role key)
 */
export const supabase = createClient(
  mobileEnv.SUPABASE_URL,
  mobileEnv.SUPABASE_ANON_KEY,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false, // Required for React Native
    },
  }
);
