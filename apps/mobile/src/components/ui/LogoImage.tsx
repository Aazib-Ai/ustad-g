/**
 * apps/mobile/src/components/ui/LogoImage.tsx
 *
 * Centralised logo component — single source of truth for all
 * Ustad G logo assets.
 *
 * Variants (from brand sheet):
 *   'primary'      → icon + "Ustad G" wordmark side-by-side  (Login header)
 *   'mark'         → UG monogram, transparent bg              (Signup, Profile, Role)
 *   'icon-dark'    → App icon, black bg                       (Splash, Loader)
 *   'icon-yellow'  → App icon, yellow bg                      (Onboarding)
 *
 * Usage:
 *   <LogoImage variant="primary" />
 *   <LogoImage variant="mark" width={64} height={64} />
 */

import React from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, ImageSourcePropType } from 'react-native';

export type LogoVariant = 'primary' | 'mark' | 'icon-dark' | 'icon-yellow';

// ─── Asset sources ────────────────────────────────────────────────────
// Note: files were placed with double extension (.png.png) — referenced correctly below.
const SOURCES: Record<LogoVariant, ImageSourcePropType> = {
  'primary':      require('../../assets/images/logo-primary.png'),
  'mark':         require('../../assets/images/logo-mark.png'),
  'icon-dark':    require('../../assets/images/logo-icon-dark.png'),
  'icon-yellow':  require('../../assets/images/logo-icon-yellow.png'),
};

// ─── Default sizes (design spec) ─────────────────────────────────────
const DEFAULT_SIZES: Record<LogoVariant, { width: number; height: number }> = {
  'primary':      { width: 280, height: 80  },
  'mark':         { width: 72,  height: 72  },
  'icon-dark':    { width: 80,  height: 80  },
  'icon-yellow':  { width: 80,  height: 80  },
};

// ─── Props ────────────────────────────────────────────────────────────
interface LogoImageProps {
  variant?: LogoVariant;
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
}

// ─── Component ────────────────────────────────────────────────────────
export default function LogoImage({
  variant = 'mark',
  width,
  height,
  style,
}: LogoImageProps) {
  const defaults = DEFAULT_SIZES[variant];
  const w = width ?? defaults.width;
  const h = height ?? defaults.height;

  return (
    <Image
      source={SOURCES[variant]}
      style={[{ width: w, height: h }, style]}
      resizeMode="contain"
      accessibilityLabel="Ustad G Logo"
    />
  );
}

const styles = StyleSheet.create({});
