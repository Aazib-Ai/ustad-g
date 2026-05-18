/**
 * apps/mobile/src/screens/OnboardingScreen.tsx
 *
 * 3-slide intro explaining the Ustad G value proposition.
 * design.md §12.1: Warm cream bg, large black typography,
 * service illustration, black rounded CTA.
 *
 * Slides:
 *   1. Trusted Ustads — find verified local service providers
 *   2. AI-Powered Matching — smart booking in your language
 *   3. Complete Transparency — see how AI found your provider
 *
 * Uses FlatList-based horizontal pager with dot indicators.
 * Persists "seen" state via AsyncStorage so it only shows once.
 */

import React, { useRef, useState, useCallback } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';
import { colors, spacing, radii, typography, shadows, TOUCH_TARGET } from '../theme';
import LogoImage from '../components/ui/LogoImage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Slide Data ─────────────────────────────────────────────────────

interface Slide {
  id: string;
  emoji: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
}

const slides: Slide[] = [
  {
    id: '1',
    emoji: '🏠',
    title: 'Trusted',
    highlight: 'Ustads',
    subtitle: 'For Every Home Need',
    description:
      'Find verified AC technicians, electricians, plumbers, tutors, and more — all trusted by your neighbors.',
  },
  {
    id: '2',
    emoji: '✨',
    title: 'AI-Powered',
    highlight: 'Matching',
    subtitle: 'Book in Your Language',
    description:
      'Just say "Mujhe kal subah AC wala chahiye" — our AI finds the best provider near you, instantly.',
  },
  {
    id: '3',
    emoji: '🛡️',
    title: 'Complete',
    highlight: 'Transparency',
    subtitle: 'See How AI Decides',
    description:
      'Every step — from understanding your request to ranking providers — is visible in the Agent Trace timeline.',
  },
];

// ─── Props ──────────────────────────────────────────────────────────

interface OnboardingScreenProps {
  onComplete: () => void;
}

// ─── Component ──────────────────────────────────────────────────────

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const isLastSlide = currentIndex === slides.length - 1;

  // ─── Viewability tracking ──────────────────────────────────────
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
    []
  );

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  // ─── Navigation ────────────────────────────────────────────────
  const goToNext = () => {
    if (isLastSlide) {
      onComplete();
    } else {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    }
  };

  const goToSkip = () => {
    onComplete();
  };

  // ─── Render Slide ──────────────────────────────────────────────
  const renderSlide = ({ item, index }: { item: Slide; index: number }) => {
    return (
      <View style={styles.slide}>
        {/* Icon — first slide uses real app logo, others use emoji circles */}
        {index === 0 ? (
          <View style={[styles.iconCircle, styles.iconCircleLogo]}>
            <LogoImage variant="icon-yellow" width={80} height={80} />
          </View>
        ) : (
          <View style={styles.iconCircle}>
            <Text style={styles.iconEmoji}>{item.emoji}</Text>
          </View>
        )}

        {/* Title */}
        <Text style={styles.title}>
          {item.title}{'\n'}
          <Text style={styles.titleHighlight}>{item.highlight}</Text>
        </Text>

        {/* Subtitle */}
        <Text style={styles.subtitle}>{item.subtitle}</Text>

        {/* Description */}
        <Text style={styles.description}>{item.description}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Skip button — hidden on last slide */}
      <View style={styles.skipContainer}>
        {!isLastSlide ? (
          <Pressable
            style={({ pressed }) => [styles.skipButton, pressed && styles.skipPressed]}
            onPress={goToSkip}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={32}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />

      {/* Bottom Controls */}
      <View style={styles.bottomSection}>
        {/* Dot Indicators */}
        <View style={styles.dotsContainer}>
          {slides.map((_, index) => {
            const inputRange = [
              (index - 1) * SCREEN_WIDTH,
              index * SCREEN_WIDTH,
              (index + 1) * SCREEN_WIDTH,
            ];

            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });

            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: colors.accent,
                  },
                ]}
              />
            );
          })}
        </View>

        {/* CTA Button */}
        <Pressable
          style={({ pressed }) => [
            styles.ctaButton,
            pressed && styles.ctaPressed,
          ]}
          onPress={goToNext}
        >
          <Text style={styles.ctaText}>
            {isLastSlide ? 'Get Started' : 'Next'}
          </Text>
          {!isLastSlide && <Text style={styles.ctaArrow}>→</Text>}
        </Pressable>

        {/* Sign In Link — only on last slide */}
        {isLastSlide && (
          <Pressable
            style={({ pressed }) => [
              styles.signInLink,
              pressed && styles.signInPressed,
            ]}
            onPress={goToSkip}
          >
            <Text style={styles.signInText}>
              Already have an account? <Text style={styles.signInBold}>Sign In</Text>
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Skip
  skipContainer: {
    paddingTop: 60,
    paddingHorizontal: spacing.lg,
    alignItems: 'flex-end',
    minHeight: 56,
  },
  skipButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
  },
  skipPressed: { opacity: 0.6 },
  skipText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
  },
  skipPlaceholder: { height: 36 },

  // Slide
  slide: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    borderWidth: 3,
    borderColor: colors.accent,
    ...shadows.lg,
  },
  iconCircleLogo: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  iconEmoji: {
    fontSize: 52,
  },
  title: {
    fontSize: typography.sizes.hero,
    fontWeight: typography.weights.extraBold,
    color: colors.primary,
    textAlign: 'center',
    lineHeight: 42,
    marginBottom: spacing.sm,
  },
  titleHighlight: {
    color: colors.accentDark,
  },
  subtitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 320,
  },

  // Bottom
  bottomSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 50,
    alignItems: 'center',
  },

  // Dots
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xl,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },

  // CTA
  ctaButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: 18,
    paddingHorizontal: spacing.xl,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 56,
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textOnPrimary,
  },
  ctaArrow: {
    fontSize: 20,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },

  // Sign In Link
  signInLink: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
  },
  signInPressed: { opacity: 0.6 },
  signInText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  signInBold: {
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
});
