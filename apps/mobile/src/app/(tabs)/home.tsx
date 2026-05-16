/**
 * apps/mobile/src/app/(tabs)/home.tsx
 *
 * Home tab screen — landing page for customers.
 * Shows greeting, service categories, hero banner, and recent providers.
 */

import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import HomeScreen from '../../screens/HomeScreen';

export default function HomeRoute() {
  return <HomeScreen />;
}
