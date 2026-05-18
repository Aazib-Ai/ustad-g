/**
 * AppScreen — Full-screen safe-area wrapper with themed background.
 *
 * new_design.md §3: Each screen has a subtle yellow radial gradient at top-right,
 * warm cream base background, and bottom padding for the floating nav.
 *
 * The top gradient is painted using a positioned View with a radial-like overlay.
 * (React Native doesn't support CSS radial-gradient natively; we simulate it with
 * a semi-transparent yellow ellipse absolutely positioned in the top-right.)
 */

import React from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, LIST_BOTTOM_PADDING, SCREEN_PADDING } from '../../theme';

interface AppScreenProps {
  children: React.ReactNode;
  /** Apply horizontal page padding (default true) */
  padded?: boolean;
  /** Extra style for the main content container */
  style?: ViewStyle;
  /** Show the subtle top yellow gradient glow (default true) */
  showTopGlow?: boolean;
}

export default function AppScreen({
  children,
  padded = true,
  style,
  showTopGlow = true,
}: AppScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.root}>

        {/* Subtle top-right yellow glow — new_design.md §3 */}
        {showTopGlow && <View style={styles.topGlow} pointerEvents="none" />}

        {/* Main content */}
        <View style={[styles.container, padded && styles.padded, style]}>
          {children}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  root: {
    flex: 1,
    backgroundColor: colors.background,
    position: 'relative',
  },
  // Simulated top-right yellow radial gradient glow
  // Matches: radial-gradient(circle at 82% 0%, rgba(255,194,26,0.22) ...)
  topGlow: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 194, 26, 0.18)',
    zIndex: 0,
  },
  container: {
    flex: 1,
    zIndex: 1,
  },
  padded: {
    paddingHorizontal: SCREEN_PADDING,
  },
});
