/**
 * VoiceWaveform — Real-time audio waveform visualizer
 *
 * Renders animated bars driven by audioLevels prop (0–1 per bar).
 * Two colour modes: 'user' (yellow accent) and 'gemini' (dark/charcoal).
 * Falls back to gentle idle animation when not speaking.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

interface VoiceWaveformProps {
  levels: number[];        // array of 0–1 amplitude values, one per bar
  mode: 'idle' | 'user' | 'gemini';
  barCount?: number;
  height?: number;
}

const BAR_COLORS = {
  idle:   'rgba(0,0,0,0.10)',
  user:   colors.accent,          // yellow
  gemini: colors.primary,         // black/charcoal
};

export default function VoiceWaveform({
  levels,
  mode,
  barCount = 28,
  height = 56,
}: VoiceWaveformProps) {
  const animValues = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.08))
  ).current;

  useEffect(() => {
    // Animate each bar to its target level with a short spring
    const anims = animValues.map((av, i) => {
      const target = levels[i % levels.length] ?? 0.08;
      return Animated.spring(av, {
        toValue: Math.max(0.06, Math.min(1, target)),
        speed: 30,
        bounciness: 0,
        useNativeDriver: true,
      });
    });
    Animated.parallel(anims).start();
  }, [levels]);

  const barColor = BAR_COLORS[mode];
  const maxBarHeight = height * 0.9;

  return (
    <View style={[styles.container, { height }]}>
      {animValues.map((av, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              backgroundColor: barColor,
              maxHeight: maxBarHeight,
              transform: [
                {
                  scaleY: av,
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 8,
  },
  bar: {
    width: 3.5,
    height: '90%',
    borderRadius: 4,
  },
});
