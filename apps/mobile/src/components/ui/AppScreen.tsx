/**
 * AppScreen — Full-screen safe-area wrapper with themed background.
 */

import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, SCREEN_PADDING } from '../../theme';

interface AppScreenProps {
  children: React.ReactNode;
  /** Override horizontal padding (default: SCREEN_PADDING) */
  padded?: boolean;
  style?: ViewStyle;
}

export default function AppScreen({ children, padded = true, style }: AppScreenProps) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={[styles.container, padded && styles.padded, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: SCREEN_PADDING },
});
