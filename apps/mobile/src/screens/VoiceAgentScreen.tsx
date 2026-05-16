/**
 * VoiceAgentScreen — Voice-based service request interface.
 *
 * Full-screen modal with microphone animation.
 * Will connect to Groq for real-time speech-to-text + intent parsing.
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, SecondaryButton } from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';

export default function VoiceAgentScreen() {
  const router = useRouter();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      // Demo: set a sample transcript
      setTranscript('Mujhe kal subah G-13 mein AC technician chahiye');
    } else {
      setIsListening(true);
      setTranscript('');
    }
  };

  return (
    <AppScreen padded={true}>
      <View style={styles.container}>
        {/* Close button */}
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        {/* Title */}
        <Text style={styles.title}>Voice Assistant</Text>
        <Text style={styles.subtitle}>
          {isListening ? 'Listening...' : 'Tap the mic to start speaking'}
        </Text>

        {/* Mic Button */}
        <Pressable
          style={[styles.micBtn, isListening && styles.micBtnActive]}
          onPress={toggleListening}
        >
          <Text style={styles.micIcon}>🎙️</Text>
          {isListening && (
            <>
              <View style={[styles.ring, styles.ring1]} />
              <View style={[styles.ring, styles.ring2]} />
              <View style={[styles.ring, styles.ring3]} />
            </>
          )}
        </Pressable>

        {/* Transcript */}
        {transcript ? (
          <View style={styles.transcriptCard}>
            <Text style={styles.transcriptLabel}>You said:</Text>
            <Text style={styles.transcriptText}>"{transcript}"</Text>
            <SecondaryButton
              title="Find Providers →"
              accent
              onPress={() => {
                router.back();
                setTimeout(() => router.push('/provider-matching'), 300);
              }}
              style={styles.findBtn}
            />
          </View>
        ) : (
          <Text style={styles.hint}>
            Speak in English, Urdu, or Roman Urdu.{'\n'}
            Example: "Mujhe electrician chahiye I-8 mein"
          </Text>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.lg,
    right: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 20,
    color: colors.textSecondary,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginBottom: spacing.xxxl,
  },
  micBtn: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
    marginBottom: spacing.xxxl,
  },
  micBtnActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  micIcon: { fontSize: 48 },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: 1000,
    opacity: 0.2,
  },
  ring1: { width: 160, height: 160, borderRadius: 80 },
  ring2: { width: 200, height: 200, borderRadius: 100, opacity: 0.1 },
  ring3: { width: 240, height: 240, borderRadius: 120, opacity: 0.05 },
  transcriptCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    width: '100%',
    alignItems: 'center',
  },
  transcriptLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  transcriptText: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    fontStyle: 'italic',
  },
  findBtn: { width: '100%' },
  hint: {
    fontSize: typography.sizes.sm,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
