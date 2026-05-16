/**
 * apps/mobile/src/app/_layout.tsx
 *
 * Root layout — the top-level Expo Router layout.
 *
 * Responsibilities:
 *   1. Initialize auth state (Zustand store)
 *   2. Show splash screen while loading
 *   3. Provide global navigation structure (Stack)
 *   4. Auth guard: redirect unauthenticated users to (auth)
 *   5. Set global theme (status bar, background)
 */

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { validateMobileEnv, devCheckNoServerSecrets } from '../lib/env';
import { colors } from '../theme';

export default function RootLayout() {
  const { initialize, isInitialized, isLoading } = useAuthStore();

  useEffect(() => {
    // Security checks (dev only)
    if (__DEV__) {
      try { validateMobileEnv(); } catch (e) { console.error(e); }
      devCheckNoServerSecrets();
    }

    // Initialize auth
    initialize();
  }, []);

  // Show splash while initializing
  if (!isInitialized || isLoading) {
    return (
      <View style={styles.splash}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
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
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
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
          name="provider-portal"
          options={{ animation: 'slide_from_right' }}
        />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
