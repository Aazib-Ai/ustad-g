/**
 * SkeletonProviderCard — Shimmer loading placeholder for provider cards
 *
 * Shows animated pulsing placeholder blocks while providers load.
 * Matches the layout of ChatProviderCard for smooth transition.
 */

import React, { useEffect, useRef, memo } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

function ShimmerBlock({ width, height, borderRadius = 6, style }: {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: object;
}) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: width as number,
          height,
          borderRadius,
          backgroundColor: '#E8E4DC',
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
}

function SkeletonProviderCard({ index = 0 }: { index?: number }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Header row */}
      <View style={styles.headerRow}>
        {/* Avatar circle */}
        <ShimmerBlock width={42} height={42} borderRadius={21} />
        <View style={styles.headerText}>
          <ShimmerBlock width={140} height={14} />
          <ShimmerBlock width={90} height={10} style={{ marginTop: 6 }} />
        </View>
        {/* Trust score */}
        <ShimmerBlock width={36} height={36} borderRadius={18} />
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <ShimmerBlock width={60} height={10} />
        <ShimmerBlock width={50} height={10} />
        <ShimmerBlock width={70} height={10} />
      </View>

      {/* Price + button row */}
      <View style={styles.footerRow}>
        <ShimmerBlock width={80} height={12} />
        <ShimmerBlock width={80} height={32} borderRadius={16} />
      </View>
    </Animated.View>
  );
}

export default memo(SkeletonProviderCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FEFEFE',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  headerText: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
