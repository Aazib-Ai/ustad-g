/**
 * apps/mobile/src/app/_layout.tsx
 *
 * Root layout — the top-level Expo Router layout.
 *
 * Responsibilities:
 *   1. Load Inter font family (design.md §6)
 *   2. Initialize auth state (Zustand store)
 *   3. Show branded splash screen while loading
 *   4. Provide global navigation structure (Stack)
 *   5. Auth guard: redirect unauthenticated users to (auth)
 *   6. Set global theme (status bar, background)
 */

import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Font from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import { validateMobileEnv, devCheckNoServerSecrets } from '../lib/env';
import { ensureAvatarsBucket } from '../lib/ensureStorageBuckets';
import { colors, spacing, typography, ThemeProvider } from '../theme';
import LogoImage from '../components/ui/LogoImage';

export default function RootLayout() {
  const { initialize, isInitialized, isLoading, user, session } = useAuthStore();
  const initNotifications = useNotificationStore((s) => s.initialize);
  const cleanupNotifications = useNotificationStore((s) => s.cleanup);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    // Suppress harmless Expo Go "keep awake" error on some devices
    const { LogBox } = require('react-native');
    LogBox.ignoreLogs(['Unable to activate keep awake']);
  }, []);

  useEffect(() => {
    // Security checks (dev only)
    if (__DEV__) {
      try { validateMobileEnv(); } catch (e) { console.error(e); }
      devCheckNoServerSecrets();
    }

    // Load fonts + initialize auth in parallel
    Promise.all([
      Font.loadAsync({
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        Inter_700Bold,
        Inter_800ExtraBold,
      }),
      initialize(),
    ]).then(() => {
      setFontsLoaded(true);
    }).catch((err) => {
      console.warn('Font/Auth init error:', err);
      setFontsLoaded(true); // Continue with system fonts as fallback
    });
  }, []);

  // Initialize or cleanup notifications when auth state changes.
  // Also attempt bucket creation only when authenticated (anon key cannot create buckets).
  useEffect(() => {
    if (session && user?.id) {
      initNotifications(user.id);
      // Best-effort: create avatars bucket if it doesn't exist yet.
      // Requires the bucket to be pre-created via SQL migration if RLS blocks this.
      ensureAvatarsBucket();
    } else if (!session) {
      cleanupNotifications();
    }
  }, [session, user?.id]);

  // Show branded splash while initializing fonts and auth state
  if (!fontsLoaded || !isInitialized) {
    return (
      <View style={styles.splash}>
        <StatusBar style="dark" />
        <LogoImage variant="primary" style={styles.splashWordmark} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          {/* Entry point — handles redirect logic */}
          <Stack.Screen name="index" />

          {/* Auth flow (unauthenticated users) */}
          <Stack.Screen
            name="(auth)"
            options={{ animation: 'fade' }}
          />

          {/* Main app (authenticated users) */}
          <Stack.Screen
            name="(tabs)"
            options={{ animation: 'fade' }}
          />

          {/* Provider app (provider role) */}
          <Stack.Screen
            name="(provider-tabs)"
            options={{ animation: 'fade' }}
          />

          {/* Admin panel (admin role) */}
          <Stack.Screen
            name="(admin-tabs)"
            options={{ animation: 'fade' }}
          />

          {/* Modal screens — slide up from bottom */}
          <Stack.Screen
            name="provider-matching"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="provider-detail"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="booking-confirmation"
            options={{ presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: false }}
          />
          <Stack.Screen
            name="booking-detail"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="agent-trace"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="voice-agent"
            options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="gemini-voice"
            options={{
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
              headerShown: false,
              gestureEnabled: true,
              gestureDirection: 'vertical',
            }}
          />
          <Stack.Screen
            name="provider-portal"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="service-browse"
            options={{ animation: 'slide_from_right' }}
          />

          {/* Profile sub-screens */}
          <Stack.Screen
            name="personal-info"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="saved-locations"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="language"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="privacy-security"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="notifications-list"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="support"
            options={{ animation: 'slide_from_right' }}
          />

          {/* Real-time Chat */}
          <Stack.Screen
            name="chat-detail"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="customer-messages"
            options={{ animation: 'slide_from_right' }}
          />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashIcon: {
    marginBottom: spacing.md,
  },
  splashWordmark: {
    marginBottom: spacing.xl,
  },
  splashSpinner: {
    marginTop: spacing.lg,
  },
});
